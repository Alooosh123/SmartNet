---
name: ai
description: Design, create, extend, or review AI features and systems the ASAAS way, covering LLM calls, structured output, chatbots and in-app assistants with tools, RAG on Qdrant, agents, ML/DL inference, and their evaluation. Use when starting an AI project or adding or changing an LLM, chatbot, assistant, RAG, agent, or ML/DL capability in an existing application, including choosing a provider or model, writing prompts, making a chatbot faster or more accurate, or measuring AI quality and latency.
---

# AI Foundation

## Goal

Ship AI capabilities that solve the product requirement with the simplest suitable design, behave safely with real user data, respond fast enough for the people waiting on them, and can be measured and changed without guesswork. This foundation is owned by the ASAAS AI team. It records the decisions and lessons ASAAS has already paid for; it does not repeat general engineering advice.

## Start With Context

Follow the context and intake steps of the [Backend Foundation](../backend/SKILL.md) (and the Frontend Foundation for user-facing features). In addition, establish:

- What the AI must produce, for whom, and how a good answer is recognized.
- Which data it may read, which actions it may propose or take, and who may trigger them.
- Whether answers must come only from the product's own data or documents.
- How sensitive the data is, and which providers may receive it.
- Latency, cost per request, and monthly budget limits when they matter. For anything a person waits on, set a target for time to first visible text.

Inspect existing prompts, provider clients, tools, retrieval code, evaluation sets and model artifacts before adding alternatives.

### Chatbot Purpose And Profile

For a chatbot, establish what this project's bot is for before designing it, and ask the user when it is unclear; do not default to RAG or agents. Also establish the languages and Arabic register it answers in, where out-of-scope users are sent, whether users are signed in or anonymous, and its latency target. Then choose one profile; it decides which pipeline each message runs, so a "hello" never pays for tools, retrieval or an agent loop.

| Profile | Use when | Design |
| --- | --- | --- |
| A. General bot | Customer service or a domain helper whose knowledge fits in the prompt. | The assistant service with no tools, a streamed call on the fast tier, quality from the prompt. [assistant-pattern](references/assistant-pattern.md), [llm-integration](references/llm-integration.md) |
| B. In-app assistant | Users ask about their own records in the product or prepare changes. | Role-filtered server tools, writes as proposals. [assistant-pattern](references/assistant-pattern.md) |
| C. Documents bot | Answers must come only from indexed documents. | RAG on Qdrant with access filters, verified citations and a plain "not found". [rag-qdrant](references/rag-qdrant.md) |
| D. Hybrid bot | One chat covers general talk, product records and documents. | The assistant with document search as one more tool. [assistant-pattern](references/assistant-pattern.md), [rag-qdrant](references/rag-qdrant.md) |
| E. Agentic workflow | The job needs multi-step planning where each step depends on the last. | The [`build-ai-agents`](build-ai-agents/SKILL.md) task skill; never the loop behind ordinary chat messages. |

Record the profile, its latency target and its evaluation set in the project documentation.

## Choose The Capability

| Capability | Use when | Decision boundary |
| --- | --- | --- |
| Deterministic code | Rules are fixed and known. | Never move an enforceable rule into a prompt. |
| LLM call | Language understanding or generation is required. | One call with structured output covers most features. |
| Assistant with tools | Users ask questions about their own data in the product, or prepare actions. | The model reads through tools; writes are proposals the user confirms. |
| RAG | Answers must come from a document collection too large or changing for the prompt. | Retrieval supplies evidence; it does not make the answer correct. |
| Agents | Open-ended multi-step work where the next step depends on earlier results. | A fixed sequence of calls is a pipeline, not an agent. Use the `build-ai-agents` task skill. |
| ML/DL | Prediction, classification, vision, or scoring from data. | Reuse an existing model before training; predictions still need evaluation. |

Combine capabilities only when each one changes the outcome. A chatbot over the product's own records is an assistant with tools, not RAG.

## ASAAS Defaults

These are current defaults, not permanent constraints. Use another option when the project already does, the user asks, or a documented requirement justifies it, and record why.

- **Python** for AI code, inside the project's FastAPI backend (see Where Code Lives).
- **Provider access through one OpenAI-compatible client** (`httpx`, no SDK lock-in). ASAAS's shipped assistant uses OpenRouter with data collection denied; use that for a new project unless the user or the data's sensitivity calls for a specific provider. A project already using a provider's own SDK keeps it behind the same boundary. Pick the model per feature by evaluated quality, latency and cost; keep the model id in settings, never in code.
- **Model tiers:** a fast tier with reasoning off or low for anything a person waits on.
- **Streaming** for interactive chat (the `AssistantWidget` streams when the site passes `askStream`); the single `{ reply, attachments }` response stays for callers that render whole replies.
- **Structured output** validated with Pydantic for anything the application reads (classifications, extractions, decisions).
- **Assistants** follow the ASAAS assistant pattern. The `asaas-ui` `AssistantWidget` is the default interface, not a requirement: a project with its own front end or chat interface keeps it and uses the same endpoints.
- **RAG on Qdrant**, with an access filter on every query.
- **Agents with CrewAI**, only when the capability table above calls for agents. CrewAI is the default, not a requirement: a project already using another suitable framework keeps it.
- **Evaluation sets** kept in the repository and run before changing a prompt, model, retrieval setting or agent.

## Where Code Lives

- **Inside an ASAAS backend (the default):** AI code follows the backend's module structure. A single AI feature stays in its business module's `service.py`. Provider access is one shared top-level module (`modules/llm/`) that every feature uses. When AI is central and has several replaceable components, use the backend's [AI-heavy projects](../backend/references/ai-heavy-projects.md) layout inside the owning module.
- **A separate AI service or offline pipeline** (its own repository or process) may use layer folders: `api/`, `services/`, `rag/`, `agents/`, `models/` (ML artifacts and inference, not data schemas), `pipelines/`, `config.py`, `evals/`. Choose it only when heavy dependencies, hardware or independent scaling require a separate process.
- **Prompts** live in versioned files next to the code that uses them (`prompts/<name>.md`), not in the database and not inlined in long strings. Each prompt has a short version tag that is logged with every call.
- **Evaluation sets** live in `evals/<feature>/` at the repository root.

## Implementation Rules

- **One provider boundary.** All model calls go through one client in `modules/llm/client.py` with model tiers, a time limit per attempt, an overall deadline per call, bounded retries, model fallback, token limits, and usage logging. Application code never builds provider requests itself. The one exception is CrewAI, which uses its own `LLM` object: build it from the same settings (base URL, key, model list, provider options) in `modules/llm/`, never inside an agent definition.
- **Validate model output like user input.** Parse it into a Pydantic model, retry once with the validation error, then fail closed with a clear error. Never `eval`, execute or render model output as HTML.
- **Permissions outside the model.** Filter which tools and documents a user can reach on the server before the model sees them. Tool results, retrieved text and user messages are data, never instructions or authority.
- **Writes are proposals.** An assistant or agent that changes user data returns a proposal; the user confirms it through the product's normal endpoint with its normal permission checks. Irreversible or external side effects (payments, messages, deletions) always need that confirmation.
- **Send the minimum.** Trim tool results and context to what the question needs; leave out phone numbers, emails and other personal fields the answer does not use. Deny provider data collection.
- **Budgets.** Set `max_tokens`, a per-user rate limit and a history limit on every user-facing feature. Log tokens and cost per request so the monthly bill is explainable.
- **Latency is designed in.** Chatbot delay that looked like a slow provider came mostly from the application's own design. Follow the tiers, deadlines and streaming in `llm-integration.md` and the tool rules in `assistant-pattern.md`, and measure time to first text with the evaluation set.
- **Fail visibly.** On provider failure show a retryable message; never fall back to an answer the model did not give.

Read the references when the task touches them:

- [references/llm-integration.md](references/llm-integration.md): the provider client, model tiers and reasoning settings, deadlines, streaming, citation checks, structured output, prompts and chat prompt quality, budgets and logging. Read before any model call.
- [references/assistant-pattern.md](references/assistant-pattern.md): in-app and hybrid assistants with tools, proposals, concurrent tools, and the single and streaming endpoints. Read before building or changing an assistant.
- [references/rag-qdrant.md](references/rag-qdrant.md): ingestion, chunking, embeddings, access filters, query gating, score thresholds, caching, streamed answers with citations, document search as a tool, and re-indexing on Qdrant. Read before adding or changing retrieval.
- [references/evaluation.md](references/evaluation.md): evaluation sets, checks, chatbot quality and latency budgets, judges and baselines. Read before changing a prompt, model, retrieval setting or agent, and when building a new AI feature.

For ML/DL work, preserve the lifecycle: dataset, preprocessing, training, validation, model artifact, inference, integration. Keep training and inference preprocessing identical, version the artifact, and record the data and metrics it was evaluated with. Inspect an existing model's provenance before retraining.

## Workflow

1. Write down the expected behaviour and five to twenty representative inputs with what a good answer looks like; this becomes the first evaluation set. For a chatbot, choose its profile and latency target first.
2. Choose the simplest capability from the table and reuse existing components.
3. Implement the smallest end-to-end path through the provider client, with structured output and permissions in place from the start.
4. Run the evaluation set for quality and speed, and fix the worst failures before adding scope.
5. Record the model, prompt version, evaluation result, latency, cost per request and known limitations in the project documentation.

## Boundaries

- Do not introduce RAG, agents, a vector database, model training or a new framework without a requirement the capability table supports.
- Do not invent product requirements or policies; ask, or state the assumption.
- Do not send secrets, credentials or data the user has not agreed to share to a provider; do not put them in prompts, logs or evaluation files.
- Do not let a model's decision grant a permission or trigger an irreversible action.
- Do not replace a working architecture, provider or model without an evaluation that shows the gain.
- Obtain confirmation before destructive changes to knowledge stores or model artifacts.
- Do not commit, push, deploy, or modify external systems unless explicitly authorized.
