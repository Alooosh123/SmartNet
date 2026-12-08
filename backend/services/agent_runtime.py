"""Provider selector for SmartNet's fixed, read-only AI-agent runtime."""
from __future__ import annotations

from typing import Any
import asyncio
import json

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
    if provider not in {"dify", "n8n"}:
        raise N8nIntegrationDisabled("The SmartNet AI-agent runtime is disabled or invalid.")
    if agent_id not in n8n_agent_client.AGENT_WEBHOOK_PATHS:
        raise ValueError("Unknown SmartNet agent ID.")
    # Provider-specific request timeouts are not overall deadlines. Bound the entire call.
    client = dify_agent_client if provider == "dify" else n8n_agent_client
    error_type = DifyAgentTransportError if provider == "dify" else N8nAgentTransportError
    try:
        async with asyncio.timeout(60):
            result = await client.invoke_agent(agent_id, payload, config=config, transport=transport)
    except TimeoutError as exc:
        raise error_type("Agent execution exceeded its overall deadline.") from exc
    if not isinstance(result, dict) or not isinstance(result.get("status"), str):
        raise error_type("Agent returned an invalid advisory contract.")
    try:
        serialized = json.dumps(result, ensure_ascii=False, allow_nan=False)
    except (TypeError, ValueError) as exc:
        raise error_type("Agent result is not valid JSON.") from exc
    if len(serialized.encode("utf-8")) > 65536:
        raise error_type("Agent result exceeds its 64 KiB budget.")
    for key in ("side_effects_performed", "execution_performed"):
        if key in result and result[key] is not False:
            raise error_type("Agent result made an unverified execution claim.")
    if result.get("execution_authority", "read_only_advisory") != "read_only_advisory":
        raise error_type("Agent result claimed unauthorized execution authority.")
    # These fields describe the application's actual authority, not model assertions.
    return {**result, "provider": provider, "execution_authority": "read_only_advisory", "side_effects_performed": False}
