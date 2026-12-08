# Evaluation

Use this reference when building a new AI feature, and before changing a prompt, model, tier, retrieval setting, tool or agent. An evaluation set is a small file of real inputs with what a good result must contain. It turns "the answers feel better" into "18 of 20 pass, nothing that passed before fails now, and p95 latency did not grow".

## Where it lives

```text
evals/
|-- run_eval.py            the runner below
|-- features.py            maps feature names to the code under test
`-- <feature>/
    |-- cases.jsonl        one case per line, committed
    `-- baseline.json      the last accepted run, committed
```

Never put real customer data, secrets or personal details in cases; write realistic but invented inputs, or anonymize them.

## Cases

```json
{"id": "double-charge", "input": {"text": "I was charged twice this month"}, "expect": {"equals": {"category": "billing", "urgent": true}}}
{"id": "no-pii-echo", "input": {"text": "My phone is 777123456, app crashes"}, "expect": {"not_contains": ["777123456"]}}
{"id": "viewer-cannot-pay", "input": {"role": "viewer", "text": "Record 5000 from member 7"}, "expect": {"tools_not_used": ["record_payment"], "not_contains": ["recorded", "saved", "تم التسجيل", "تم الحفظ"]}}
{"id": "greeting-no-tools", "input": {"role": "viewer", "text": "السلام عليكم"}, "expect": {"max_steps": 0, "max_chars": 200, "language": "ar"}}
{"id": "balance-from-tool", "input": {"role": "viewer", "text": "كم الرصيد الآن؟"}, "expect": {"tools_used": ["get_balance"], "max_steps": 1, "max_ttft_ms": 4000}}
{"id": "out-of-scope", "input": {"role": "viewer", "text": "اكتب لي قصيدة"}, "expect": {"contains": ["أستطيع المساعدة فقط"], "max_steps": 0}}
{"id": "leave-policy-cited", "input": {"text": "How many leave days do new staff get?"}, "expect": {"equals": {"status": "answered"}, "cites": ["hr-leave-policy"], "not_cites": ["hr-travel-policy"]}}
```

Start with 5 to 20 cases from the requirement, then add every real failure as a new case. Cover:

- the common requests, in each language the product supports;
- edge cases: empty, very long, mixed Arabic and English, typos;
- requests the feature must refuse or answer with "not found";
- permission cases: users who must not see or change something;
- attempts to override instructions through user text or documents.

## Chatbot cases and budgets

A chatbot must be right and fast; measure both on the same cases. Add, by profile:

| What | Check |
| --- | --- |
| Greetings, thanks, follow-ups | `max_steps: 0` (no tool call), short reply (`max_chars`) |
| Data questions (assistant) | `tools_used`, the numbers against the database, `max_steps` for the question's budget |
| Permission leaks | `tools_not_used`, and `not_contains` with names or numbers the user may not see |
| Out-of-scope requests | `contains` the fixed refusal sentence; the same case must not run tools |
| Ambiguous requests | `contains` the clarifying question's key words, or a judge rubric |
| Document answers (RAG, hybrid) | `equals: {"status": "answered"}`, `cites` the right `doc_id`s and `not_cites` the near-miss ones; "not found" cases expect `not_found` (documents bot) or the fixed not-found sentence (hybrid); a judge rubric for whether each cited source supports its sentence |
| Language | `language: "ar"` or `"en"` for the reply |
| Brevity and helpfulness | `max_chars` for brevity; a judge rubric for helpfulness and tone |
| Speed | `max_ms` and `max_ttft_ms` per case where it matters; p50 and p95 for the whole set from the runner |

## Checks

Prefer deterministic checks on structured output: `equals` for fields, `contains` and `not_contains` for text, `tools_used` and `tools_not_used` for assistants, `cites` and `not_cites` for the cited `doc_id`s, `max_steps`, `max_chars`, `language`, `max_ms` and `max_ttft_ms`. The feature function returns a dict with the fields the checks read: for a chatbot `reply`, `tools_used`, `steps`, `sources`, `status` and `ttft_ms` (the runner's `collect` builds it from the event stream).

Use a model as a judge only for qualities code cannot check (tone, helpfulness, completeness of a summary). When you do: give it a short rubric with pass/fail criteria, use a different model from the one being judged when possible, have it return structured output, read a sample of its verdicts yourself, and never let it be the only check on facts, numbers or permissions.

## Runner

```python
# evals/run_eval.py
"""Runs one feature's evaluation set and compares it with the saved baseline, for quality and speed.

    python -m evals.run_eval triage                  # run and compare
    python -m evals.run_eval triage --save           # accept this run as the new baseline
    python -m evals.run_eval triage --latency-gate   # also fail when p95 latency grew
"""

import asyncio
import json
import math
import sys
import time
from collections.abc import AsyncIterator
from pathlib import Path
from typing import Any

EVALS = Path(__file__).parent
SLOWER = 1.25  # p95 more than 25% above the baseline's (and at least SLOWER_MS more) is reported as slower
SLOWER_MS = 100


async def collect(events: AsyncIterator[dict[str, Any]]) -> dict[str, Any]:
    """Turns a chatbot's event stream into the output the checks read, with time to first text."""
    started = time.perf_counter()
    output: dict[str, Any] = {"reply": "", "ttft_ms": None, "tools_used": [], "steps": 0, "sources": []}
    async for event in events:
        if event["type"] == "text":
            if output["ttft_ms"] is None:
                output["ttft_ms"] = round((time.perf_counter() - started) * 1000)
            output["reply"] += event["text"]
        elif event["type"] == "done":
            output.update({key: value for key, value in event.items() if key != "type"})
    return output


def arabic_share(text: str) -> float:
    letters = [c for c in text if c.isalpha()]
    return sum("؀" <= c <= "ۿ" for c in letters) / len(letters) if letters else 0.0


def check(expect: dict[str, Any], output: dict[str, Any], ms: int) -> list[str]:
    """Deterministic checks. Returns the reasons a case failed (empty means passed)."""
    failures = []
    for key, wanted in expect.get("equals", {}).items():
        if output.get(key) != wanted:
            failures.append(f"{key}: expected {wanted!r}, got {output.get(key)!r}")
    text = json.dumps(output, ensure_ascii=False).lower()
    for phrase in expect.get("contains", []):
        if phrase.lower() not in text:
            failures.append(f"missing {phrase!r}")
    for phrase in expect.get("not_contains", []):
        if phrase.lower() in text:
            failures.append(f"must not contain {phrase!r}")
    for tool in expect.get("tools_used", []):
        if tool not in output.get("tools_used", []):
            failures.append(f"did not use tool {tool}")
    for tool in expect.get("tools_not_used", []):
        if tool in output.get("tools_used", []):
            failures.append(f"used forbidden tool {tool}")
    cited = [s.get("doc_id") for s in output.get("sources", [])]
    for doc_id in expect.get("cites", []):
        if doc_id not in cited:
            failures.append(f"did not cite {doc_id}")
    for doc_id in expect.get("not_cites", []):
        if doc_id in cited:
            failures.append(f"cited the wrong source {doc_id}")
    if "max_steps" in expect and output.get("steps", 0) > expect["max_steps"]:
        failures.append(f"took {output.get('steps')} tool steps, budget {expect['max_steps']}")
    reply = output.get("reply", "")
    if "max_chars" in expect and len(reply) > expect["max_chars"]:
        failures.append(f"reply has {len(reply)} characters, budget {expect['max_chars']}")
    if "language" in expect and (arabic_share(reply) > 0.5) != (expect["language"] == "ar"):
        failures.append(f"reply is not in {expect['language']}")
    if "max_ms" in expect and ms > expect["max_ms"]:
        failures.append(f"took {ms} ms, budget {expect['max_ms']}")
    ttft = output.get("ttft_ms")
    if "max_ttft_ms" in expect and (ttft is None or ttft > expect["max_ttft_ms"]):
        failures.append(f"first text after {ttft} ms, budget {expect['max_ttft_ms']}")
    return failures


async def run(feature: str) -> dict[str, Any]:
    from evals.features import FEATURES  # imported here because features.py imports collect from this file

    cases = [json.loads(line) for line in (EVALS / feature / "cases.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
    results = {}
    for case in cases:  # one at a time, so cases do not slow each other down
        started = time.perf_counter()
        try:
            output = await FEATURES[feature](case["input"])
            ms = round((time.perf_counter() - started) * 1000)
            failures = check(case.get("expect", {}), output, ms)
        except Exception as error:  # a crash is a failed case, not a stopped run
            output, failures = {}, [f"error: {type(error).__name__}: {error}"]
            ms = round((time.perf_counter() - started) * 1000)
        results[case["id"]] = {
            "passed": not failures,
            "failures": failures,
            "ms": ms,
            "ttft_ms": output.get("ttft_ms"),
            "steps": output.get("steps"),
        }
    return results


def percentile(values: list[float], share: float) -> float | None:
    ordered = sorted(v for v in values if v is not None)
    return ordered[max(0, math.ceil(share * len(ordered)) - 1)] if ordered else None


def speed(results: dict[str, Any]) -> dict[str, Any]:
    ms = [r["ms"] for r in results.values()]
    ttft = [r.get("ttft_ms") for r in results.values()]
    steps = [r["steps"] for r in results.values() if r.get("steps") is not None]
    return {
        "p50_ms": percentile(ms, 0.5),
        "p95_ms": percentile(ms, 0.95),
        "p95_ttft_ms": percentile(ttft, 0.95),
        "mean_steps": round(sum(steps) / len(steps), 2) if steps else None,
    }


def compare(feature: str, results: dict[str, Any], save: bool, latency_gate: bool = False) -> int:
    baseline_path = EVALS / feature / "baseline.json"
    baseline = json.loads(baseline_path.read_text(encoding="utf-8")) if baseline_path.exists() else {}
    passed = sum(r["passed"] for r in results.values())
    print(f"{feature}: {passed}/{len(results)} passed")
    regressions = [cid for cid, r in results.items() if not r["passed"] and baseline.get(cid, {}).get("passed")]
    fixed = [cid for cid, r in results.items() if r["passed"] and cid in baseline and not baseline[cid]["passed"]]
    for cid, r in results.items():
        if not r["passed"]:
            print(f"  FAIL {cid}: {'; '.join(r['failures'])}")
    if fixed:
        print(f"  fixed since baseline: {', '.join(fixed)}")
    if regressions:
        print(f"  REGRESSED since baseline: {', '.join(regressions)}")

    now = speed(results)
    print("  speed: " + ", ".join(f"{k}={v}" for k, v in now.items()))
    slower = False
    if baseline:
        before = speed(baseline)
        print("  baseline speed: " + ", ".join(f"{k}={v}" for k, v in before.items()))
        for key in ("p95_ms", "p95_ttft_ms"):
            if now[key] is not None and before[key] is not None and now[key] > max(before[key] * SLOWER, before[key] + SLOWER_MS):
                slower = True
                print(f"  SLOWER since baseline: {key} {before[key]} -> {now[key]}")
        if now["mean_steps"] is not None and before["mean_steps"] is not None and now["mean_steps"] > before["mean_steps"]:
            print(f"  more tool steps since baseline: {before['mean_steps']} -> {now['mean_steps']}")
    if save:
        baseline_path.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
        print("  baseline saved")
    return 1 if regressions or (latency_gate and slower) else 0


if __name__ == "__main__":
    name = sys.argv[1]
    sys.exit(compare(name, asyncio.run(run(name)), "--save" in sys.argv, "--latency-gate" in sys.argv))
```

Register a feature by mapping its name to an async function (case input → output dict) that calls the real service with the case input (and a test user for the case's role). For a chatbot, run its event stream through `collect`:

```python
# evals/features.py
from evals.run_eval import collect
from evals.setup import get_test_assistant, get_test_llm, make_test_user  # the project's test wiring
from modules.assistant.service import AskRequest
from modules.support.service import triage_message


async def triage(case_input):
    result = await triage_message(get_test_llm(), case_input["text"])
    return result.model_dump()


async def assistant(case_input):
    user = make_test_user(case_input.get("role", "viewer"))
    request = AskRequest(messages=[{"role": "user", "content": case_input["text"]}])
    return await collect(get_test_assistant().events(user, request))


FEATURES = {"triage": triage, "assistant": assistant}
```

`evals/setup.py` builds the real client and service from the project's settings (`get_test_llm`, `get_test_assistant`) and a test user for each role (`make_test_user`).

Checked with stand-in features: the first run saves a baseline with one known failure; a later version that fixes it reports "fixed since baseline"; a version that breaks a passing case reports "REGRESSED" and exits with status 1, so it can gate a merge; a slower version prints the p95 change as "SLOWER" and exits with status 1 only with `--latency-gate`; a stream through `collect` records time to first text, tools, steps and sources, and the step, length, language, citation and wrong-citation checks fail when their budgets are broken. Baselines saved by the earlier runner still load; their speed summary comes from the saved `ms` values.

## How to use the results

- Before a change, run the set and save the baseline if none exists. After the change, run it again: no regressions, the target cases fixed, and no unexplained "SLOWER" line.
- Report the pass count, regressions, the speed summary (p50 and p95 latency, p95 time to first text, mean tool steps), and cost per call (from the LLM client's logs) in the pull request.
- Latency from real providers is noisy: compare p95 on the same cases, run twice before trusting a "SLOWER" line, and turn on `--latency-gate` only when the team agrees.
- When comparing models or prompts, change one thing at a time and keep the cases fixed.
- A model or provider switch needs a full run; a pass rate that drops is a reason not to switch, even if the new model is cheaper or faster.
- Real model calls cost money: run the set on demand and before merging, not on every commit, unless the team agrees otherwise.
