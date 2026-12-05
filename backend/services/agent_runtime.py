"""Provider selector for SmartNet's fixed, read-only AI-agent runtime."""
from __future__ import annotations

from typing import Any

import httpx

from config.settings import settings
from services import dify_agent_client, n8n_agent_client

# Re-export the existing error types so API routes keep one stable exception contract.
N8nAgentTransportError = n8n_agent_client.N8nAgentTransportError
N8nIntegrationDisabled = n8n_agent_client.N8nIntegrationDisabled
DifyAgentTransportError = dify_agent_client.DifyAgentTransportError
DifyIntegrationDisabled = dify_agent_client.DifyIntegrationDisabled


async def invoke_agent(
    agent_id: str,
    payload: dict[str, Any],
    *,
    config: Any = settings,
    transport: httpx.AsyncBaseTransport | None = None,
) -> dict[str, Any]:
    """Dispatch to the explicitly configured provider; never auto-fallback on errors."""
    provider = str(getattr(config, "AGENT_RUNTIME", "n8n")).strip().lower()
    if provider == "dify":
        return await dify_agent_client.invoke_agent(
            agent_id, payload, config=config, transport=transport
        )
    if provider == "n8n":
        return await n8n_agent_client.invoke_agent(
            agent_id, payload, config=config, transport=transport
        )
    if provider == "none":
        raise N8nIntegrationDisabled("The SmartNet AI-agent runtime is disabled.")
    raise N8nIntegrationDisabled("AGENT_RUNTIME must be n8n, dify, or none.")
