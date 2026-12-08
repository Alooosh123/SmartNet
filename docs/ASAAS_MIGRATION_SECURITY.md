# SmartNet — ASAAS standards migration and security review

This increment incorporates the supplied ASAAS skills bundle (168 files, source fb894f3). It preserves existing public endpoints, SQLAlchemy/Alembic, MariaDB in production, SQLite locally, and Dify/n8n instead of introducing an unneeded agent framework.

## Implemented
- UI: source ASAAS tokens, Thmanyah typography, logos and glass treatment integrated into existing React JSX screens; persistent light/dark switch, keyboard focus, reduced motion, RTL and assistant artwork. Existing network, registration, payment and download flows retained. This is a targeted kit integration, not a complete conversion to the TypeScript component library or English localization.
- Backend: card request schemas, ownership-scoped read repository and deterministic plan policy under modules/cards; shared image validation; existing route interfaces preserved. Other domains retain their original layout.
- Agent layer: fixed provider routing; supervisor sends only the supported task and request ID; unknown context dropped; 60-second per-invocation deadline; typed status, bounded JSON result, and rejection of unverified execution/authority claims. Chat descriptions no longer promise writes from conversation. Existing authorization and human approval remain in FastAPI. No migration to CrewAI: the existing bounded workflows already meet the separation requirement.

## Security findings and disposition
| Finding | Remediation in this increment | Verification |
|---|---|---|
| Custom-card route lacked semiannual batch cap | Apply 100-card cap before external side effects | New regression test |
| Uploads read whole files before size checks; declared MIME could mismatch receipt | Bounded read; validate byte/pixel budget and actual format | New image contract tests |
| Raw card creation exceptions returned to clients | Log server-side; return generic actionable error | Source review |
| Private credential PDF lacked explicit cache policy | Set private, no-store | Existing ownership tests, header assertion recommended |
| Card/custom, image upload and chat missing route limits | Shared per-IP rate budgets | New route-policy test |
| Supervisor passed arbitrary user-supplied context | Allow-list task and request ID | New sanitizer test |
| Provider output could claim operational authority | Validate result and reject unverified execution claims; no fallback | New runtime tests |

## Coverage ledger
| Boundary | Evidence in this pass | Remaining verification |
|---|---|---|
| Browser/React | Source and asset integration; Playwright journey and theme test configured | Real devices, accessibility audit, all administrative pages |
| FastAPI/auth/cards | Inspected auth/authorization, upload and card flows; regression coverage added | Full auth and wallet route review, concurrent quotas and tenant isolation under load |
| SQLAlchemy/SQLite/MariaDB | Existing migrations and CI jobs preserved; scoped repository query | Production migration, encrypted backups, recovery and concurrency |
| MikroTik API-SSL/network control | Existing approval rules and TLS design reviewed in documentation | Actual router, least-privilege account, failed partial writes and recovery |
| AI/n8n/Dify/MCP | Inspected dispatcher, provider clients, sanitized data paths and chat guidance | Live provider evaluation, prompt-injection suite, response streaming limit, optional MCP sessions |
| Android wallet collector | Inventoried source and build manifests | Device/notification/transport inspection and signed APK on real phone |
| CI/deployment | Existing dependency, secret-history, safety, browser and MariaDB workflows retained | Verify results for selected commit; actual Caddy/HTTPS/service install and rollback |
| Payment and file lifecycle | Manual review design and receipt validation inspected | Real settlement/replay, full audit of wallet processing, file retention and restore |
| Skill kit/assets | Versioned provenance, fonts bundled in application source | Full supply-chain review of kit scripts and distribution terms |

## Decision
This is a scoped remediation and migration increment. No claim of complete security, full backend restructuring, full component conversion, production readiness or live-provider validation. Retain production gates in FIELD_ACCEPTANCE_AR.md. CI outcomes must be read from the exact revision; passing CI is not field acceptance. Do not send real financial data or router credentials to the test environment.
