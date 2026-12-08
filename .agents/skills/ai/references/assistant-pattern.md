# Assistant Pattern

Use this reference before building or changing an in-app assistant (profile B in the AI Foundation): a chat that answers questions about the user's own data in the product and can prepare actions. A hybrid bot (profile D) is the same assistant with document search as one more tool (see `rag-qdrant.md`). A general bot (profile A) uses the same service and endpoints with no tools and its own reminder (see Service). It records what worked in ASAAS's shipped assistant (the Asaas fund: `C:\ayoub\asaas accounting\apps\server\src`, `application/assistant/AskAssistant.ts`, `interfaces/assistant/tools.ts`, `infrastructure/ai/OpenRouterChatModel.ts`). The default interface is the `asaas-ui` `AssistantWidget`; a project with its own front end keeps it and calls the same endpoints. This file is the server side. The Python below runs as written with the client from `llm-integration.md`.

## Rules that came from real failures

- **The model reads through tools, never the database.** Each tool wraps the same use case as the HTTP API, with the same permission checks, and returns only the fields the question needs.
- **Writes are proposals.** A write tool validates its arguments and returns a proposal card; it never saves. The user presses «تأكيد», and that goes through the product's normal endpoint with its normal checks. The assistant itself cannot save, edit or delete.
- **Filter tools by role on the server.** A user who can only view is never offered write tools. A tool the model asks for that was not offered is refused.
- **Never answer product data from memory, without forcing a tool on every message.** The fund first forced a lookup on the first step (`tool_choice: "required"`), because without it models answered later questions from memory and invented names and numbers. Forcing it on every message doubled the model calls for greetings, follow-ups, clarifying questions and out-of-scope requests. Now: `tool_choice: "auto"`, a prompt rule that every product name and number comes from a tool result in this turn, the reminder before the last message, and an evaluation case for every kind of data question that checks a tool was used. When the evaluation still shows invented data, add a data-intent gate (`needs_lookup`) that forces a tool only for messages that ask about records.
- **Few model steps.** Every step is a full model round trip. Design read tools around the questions people ask (a `member_overview` that returns balance, dues and last payments) rather than one tool per table, so most answers need one tool step. Reads the model asks for in the same step run concurrently; proposals run one at a time after them.
- **Short system prompt with a glossary** of the product's terms (see "Prompts for chat" in `llm-integration.md`), plus a reminder right before the last message: answer that message only, and take names and numbers from tool results.
- **One fixed refusal** for anything outside the product's scope, written in the prompt file.
- **Stream the answer.** The streaming endpoint shows a status line while tools run and the answer as it is written. The single-response endpoint stays for callers that render whole replies, and returns only the final answer.
- **Limits:** the last 8 messages, 1,500 characters per message, at most 5 tool steps, 8 seconds per tool call, 40 seconds per turn, 60 questions per user per hour.
- **Public bots** (a general bot on a public page) have no session: key the rate limit on a signed anonymous session cookie or the client IP instead of the user id, and offer no tool that reads user data.
- **Privacy:** trim personal fields (phone numbers, emails) from tool results the answer does not need; deny provider data collection.

## Contract with the interface

```text
POST /api/assistant          (behind the normal session check)
request:  { "messages": [ { "role": "user" | "assistant", "content": "..." } ] }
response: { "reply": "...", "attachments": [ { "type": "proposal", ... } ] }
errors:   429 with Retry-After when over the limit; 503 when the model is unavailable

POST /api/assistant/stream   (same request and checks)
response: text/event-stream with status, delta, done { status, attachments, sources } and error events
          (event shapes in llm-integration.md, Streaming)
```

`done.status` is `answered`, `unverified` (the turn searched documents and the answer cites none of them) or `incomplete` (the step or time limit stopped the turn).

The `asaas-ui` `AssistantWidget` streams when the site passes `askStream` (`frontend/asaas-ui/references/assistant.md`) and calls `POST /api/assistant` otherwise; serve both. A project that saves conversations adds `thread_id` to `done` so the next questions join the same conversation. Only show the assistant when the server has it switched on (for example `GET /api/assistant/status`), so the robot never leads nowhere.

## Service

```python
# modules/assistant/service.py
import asyncio
import json
import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from dataclasses import dataclass
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError

from modules.llm.citations import cited_numbers
from modules.llm.client import LLMClient

logger = logging.getLogger(__name__)

MAX_STEPS = 5
HISTORY_LIMIT = 8
TOOL_SECONDS = 8
TURN_SECONDS = 40  # the whole turn: every model step and tool call
REMINDER = "Answer the last message only. Take every product name and number from tool results in this turn."


class AssistantMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=1500)


class AskRequest(BaseModel):
    messages: list[AssistantMessage] = Field(min_length=1, max_length=40)


class AskResponse(BaseModel):
    reply: str
    attachments: list[dict[str, Any]] = []


@dataclass
class Tool:
    name: str
    description: str
    parameters: type[BaseModel]
    run: Callable[[Any, Any], Awaitable[dict[str, Any]]]  # (user, args) -> trimmed result
    writes: bool = False  # write tools only validate and return a proposal
    roles: set[str] | None = None  # None: every signed-in user; otherwise only these roles are offered the tool
    status: str = "Looking at your data…"  # shown while the tool runs; write it in the product's language

    def spec(self) -> dict[str, Any]:
        return {
            "type": "function",
            "function": {
                "name": self.name,
                "description": self.description,
                "parameters": self.parameters.model_json_schema(),
            },
        }


class AssistantService:
    def __init__(
        self,
        llm: LLMClient,
        tools: list[Tool],
        system_prompt: str,
        prompt_version: str,
        needs_lookup: Callable[[str], bool] | None = None,  # optional data-intent gate
        reminder: str = REMINDER,  # a general bot (no tools) passes its own, e.g. "use only facts from the instructions"
    ) -> None:
        self._llm = llm
        self._tools = tools
        self._system = system_prompt
        self._version = prompt_version
        self._needs_lookup = needs_lookup
        self._reminder = reminder

    async def ask(self, user: Any, request: AskRequest) -> AskResponse:
        """One whole reply, for callers that render whole replies."""
        parts: list[str] = []
        attachments: list[dict[str, Any]] = []
        async for event in self.events(user, request):
            if event["type"] == "status":
                parts = []  # text written before a tool call is not part of the final answer
            elif event["type"] == "text":
                parts.append(event["text"])
            elif event["type"] == "done":
                attachments = event["attachments"]
        return AskResponse(reply="".join(parts), attachments=attachments)

    async def events(self, user: Any, request: AskRequest) -> AsyncIterator[dict[str, Any]]:
        """Yields {"type": "status" | "text", "text": ...} while working, then one {"type": "done", ...}."""
        loop = asyncio.get_running_loop()
        turn_ends = loop.time() + TURN_SECONDS
        # Permissions are decided here, before the model sees anything.
        allowed = {t.name: t for t in self._tools if t.roles is None or user.role in t.roles}
        options: dict[str, Any] = {"tools": [t.spec() for t in allowed.values()]} if allowed else {}
        history = [m.model_dump() for m in request.messages[-HISTORY_LIMIT:]]
        # Fixed system prompt first (a cacheable prefix), then history, then the reminder before the last message.
        messages: list[dict[str, Any]] = [
            {"role": "system", "content": self._system},
            *history[:-1],
            {"role": "system", "content": self._reminder},
            history[-1],
        ]
        force = bool(allowed) and self._needs_lookup is not None and self._needs_lookup(history[-1]["content"])
        attachments: list[dict[str, Any]] = []
        sources: list[dict[str, Any]] = []
        used: list[str] = []
        steps = 0

        while steps < MAX_STEPS and (left := turn_ends - loop.time()) > 0:
            if options:
                options["tool_choice"] = "required" if steps == 0 and force else "auto"
            message: dict[str, Any] = {}
            written: list[str] = []
            async for event in self._llm.stream(
                messages, prompt_version=self._version, max_tokens=500, deadline_seconds=left, **options
            ):
                if event["type"] == "text":
                    written.append(event["text"])
                    yield event
                else:
                    message = event["message"]
            calls = message.get("tool_calls") or []
            if not calls:
                cited = cited_numbers("".join(written), len(sources))
                yield {
                    "type": "done",
                    "status": "unverified" if sources and not cited else "answered",
                    "attachments": attachments,
                    "sources": [{"n": n, "doc_id": sources[n - 1]["doc_id"], "title": sources[n - 1].get("title")} for n in cited],
                    "tools_used": used,
                    "steps": steps,
                }
                return

            messages.append({"role": "assistant", "content": message.get("content"), "tool_calls": calls})
            for label in dict.fromkeys(_status(allowed, call) for call in calls):
                yield {"type": "status", "text": label}
            results = await self._run_calls(user, allowed, calls, attachments)
            used += [call["function"]["name"] for call in calls]
            steps += 1
            for call, result in zip(calls, results):
                for source in result.get("sources", []):  # document hits (hybrid bots): number them for citation
                    sources.append(source)
                    source["n"] = len(sources)
                messages.append({"role": "tool", "tool_call_id": call["id"], "content": json.dumps(result, ensure_ascii=False)})

        # Only reached after a tool step or when the turn's time ran out, so no partial answer is pending.
        logger.warning("assistant stopped steps=%s prompt=%s", steps, self._version)
        yield {"type": "text", "text": "I could not finish that request. Please ask it in a simpler way."}
        yield {"type": "done", "status": "incomplete", "attachments": attachments, "sources": [], "tools_used": used, "steps": steps}

    async def _run_calls(self, user: Any, allowed: dict[str, Tool], calls: list[dict], attachments: list) -> list[dict[str, Any]]:
        """Reads run concurrently; proposals run one at a time afterwards. Results keep the order of the calls."""
        writes = [getattr(allowed.get(call["function"]["name"]), "writes", False) for call in calls]
        reads = [call for call, write in zip(calls, writes) if not write]
        read_results = iter(await asyncio.gather(*(self._run_tool(user, allowed, call, attachments) for call in reads)))
        return [
            await self._run_tool(user, allowed, call, attachments) if write else next(read_results)
            for call, write in zip(calls, writes)
        ]

    async def _run_tool(self, user: Any, allowed: dict[str, Tool], call: dict[str, Any], attachments: list) -> dict[str, Any]:
        name = call["function"]["name"]
        tool = allowed.get(name)
        if tool is None:  # the model asked for a tool this user does not have
            return {"error": f"Tool {name} is not available."}
        try:
            args = tool.parameters.model_validate_json(call["function"]["arguments"] or "{}")
        except ValidationError as error:
            return {"error": "Invalid arguments", "details": error.errors(include_url=False)}
        try:
            async with asyncio.timeout(TOOL_SECONDS):
                result = await tool.run(user, args)
        except TimeoutError:
            logger.warning("assistant tool timed out tool=%s", name)
            return {"error": "The tool took too long. Tell the user to try again later."}
        except Exception:
            logger.exception("assistant tool failed tool=%s", name)
            return {"error": "The tool failed. Tell the user to try again later."}
        if tool.writes:
            # A proposal card for the interface; the user confirms it through the normal endpoint.
            attachments.append({"type": "proposal", "tool": name, **result})
            return {"status": "proposal shown to the user; nothing has been saved"}
        return result


def _status(allowed: dict[str, Tool], call: dict[str, Any]) -> str:
    tool = allowed.get(call["function"]["name"])
    return tool.status if tool else Tool.status
```

Tools are defined next to the use cases they wrap, so they share the same permission checks. Tools that run concurrently must not share one database connection or session: each opens its own, as the Backend Foundation's `Database.connection()` does.

```python
# modules/fund/assistant_tools.py
from pydantic import BaseModel, Field

from modules.assistant.service import Tool
from modules.fund.service import FundService, MemberService  # the module's own use cases


class NoArgs(BaseModel):
    pass


class PaymentArgs(BaseModel):
    member_id: int
    amount: int = Field(gt=0)


async def get_balance(user, args: NoArgs) -> dict:
    return await FundService(...).balance_for(user)  # same checks as the API


async def propose_payment(user, args: PaymentArgs) -> dict:
    member = await MemberService(...).get_visible(user, args.member_id)  # same checks as the API
    return {"member_id": member["id"], "member_name": member["name"], "amount": args.amount}


TOOLS = [
    Tool("get_balance", "Current fund balance", NoArgs, get_balance, status="جاري قراءة الرصيد…"),
    Tool("record_payment", "Prepare a payment for the user to confirm", PaymentArgs,
         propose_payment, writes=True, roles={"editor", "admin"}, status="جاري تجهيز العملية…"),
]
```

A data-intent gate, only when the evaluation shows the model answering record questions without a tool. It is deterministic and costs no model call. Keep it narrow: a false match forces a tool on a message that needed none (a clarifying question, an out-of-scope request), so match the product's record words, not digits, and tune them with the evaluation set:

```python
# modules/fund/assistant_gate.py
import re

# Words that mean "look something up" in this product.
DATA_WORDS = re.compile(r"رصيد|مدفوع|دفعات|عضو|أعضاء|اشتراك|balance|paid|payments|member|dues", re.IGNORECASE)


def needs_lookup(text: str) -> bool:
    return bool(DATA_WORDS.search(text))
```

When routes need different prompts or models (for example a general persona and a records assistant), add a router before the assistant: deterministic rules first, or one fast-tier `structured` call with a `Literal` route and a small `max_tokens`. Do not add a router only to decide between tools; that is the model's tool choice.

## Router and rate limit

```python
# utils/rate_limit.py
import time
from collections import defaultdict, deque

from fastapi import HTTPException, status


class RateLimiter:
    """In-memory sliding window per key. Fine for one app instance; use the database or Redis for several."""

    def __init__(self, limit: int, window_seconds: float) -> None:
        self._limit = limit
        self._window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        now = time.monotonic()
        hits = self._hits[key]
        while hits and now - hits[0] > self._window:
            hits.popleft()
        if len(hits) >= self._limit:
            retry_after = int(self._window - (now - hits[0])) + 1
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many questions. Please wait and try again.",
                headers={"Retry-After": str(retry_after)},
            )
        hits.append(now)
```

```python
# modules/assistant/router.py
from collections.abc import AsyncIterator
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from modules.assistant.service import AskRequest, AskResponse, AssistantService
from modules.auth.dependencies import require_user
from modules.fund.assistant_tools import TOOLS
from modules.llm.client import LLMClient, LLMError
from modules.llm.dependencies import get_llm
from modules.llm.prompts import load_prompt
from utils.rate_limit import RateLimiter
from utils.sse import sse, sse_response

PROMPTS = Path(__file__).parent / "prompts"
assistant_limit = RateLimiter(limit=60, window_seconds=3600)

router = APIRouter(prefix="/assistant", tags=["assistant"])


def get_assistant(llm: LLMClient = Depends(get_llm)) -> AssistantService:
    system_prompt, version = load_prompt(PROMPTS, "assistant")
    return AssistantService(llm, TOOLS, system_prompt, version)


@router.post("", response_model=AskResponse)
async def ask(body: AskRequest, user=Depends(require_user), assistant: AssistantService = Depends(get_assistant)) -> AskResponse:
    assistant_limit.check(f"assistant:{user.id}")
    try:
        return await assistant.ask(user, body)
    except LLMError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@router.post("/stream")
async def ask_stream(body: AskRequest, user=Depends(require_user), assistant: AssistantService = Depends(get_assistant)) -> StreamingResponse:
    assistant_limit.check(f"assistant:{user.id}")  # 429 before the stream starts

    async def events() -> AsyncIterator[str]:
        try:
            async for event in assistant.events(user, body):
                if event["type"] == "text":
                    yield sse("delta", {"text": event["text"]})
                elif event["type"] == "status":
                    yield sse("status", {"text": event["text"]})
                else:  # done: what the interface renders, not internal tool names
                    yield sse("done", {key: event[key] for key in ("status", "attachments", "sources")})
        except LLMError as error:
            yield sse("error", {"message": str(error), "retryable": True})

    return sse_response(events())
```

`require_user` is the project's session dependency. Behaviour checked with a mock provider: a greeting takes one model call and no tool; an editor is offered both tools and gets a proposal attachment while the model is told nothing was saved; a viewer is offered only the read tool and a forced write call is refused; the gate forces a tool only for a data question; two reads in one step run concurrently; a hung tool returns an error after 8 seconds; invalid arguments return an error to the model; the loop stops after five steps or when the turn's time runs out, with status `incomplete`; text written before a tool call is left out of the single reply; over the limit returns 429; a provider outage returns 503, or an `error` event on the stream; an oversized message returns 422; a general bot (no tools, own reminder) answers in one call with no tool options sent.

A general bot (profile A) wires the same router with `AssistantService(llm, [], system_prompt, version, reminder="Answer the last message only. Use only facts from the instructions above.")`.

## Evaluate before shipping

Build the assistant's evaluation set (see `evaluation.md`) from real questions: lookups, comparisons, greetings and follow-ups, questions about other users the person may not see, out-of-scope requests, ambiguous requests, and write requests from each role. Check the tool chosen, the numbers in the reply against the database, the fixed refusal, that no proposal appears for a viewer, and the number of tool steps and time to first text against the feature's budget.
