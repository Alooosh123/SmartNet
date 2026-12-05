"""Guarded Dify Workflow API client for SmartNet's read-only advisory agents.

A single published Dify Workflow app receives the fixed agent ID and a minimized JSON
payload. The app API key is held server-side. Dify cannot choose arbitrary backend URLs,
and all operational mutations remain in FastAPI's deterministic approval paths.
"""
from __future__ import annotations

import json
from typing import Any
from urllib.parse import urlsplit

import httpx

from config.settings import settings
from services.n8n_agent_client import (
    AGENT_WEBHOOK_PATHS,
    TASK_TO_AGENT,
    N8nAgentTransportError,
    N8nIntegrationDisabled,
    _sanitize_payload_for_agent,
    _validate_payload,
)


class DifyIntegrationDisabled(N8nIntegrationDisabled):
    """Raised when Dify is selected but its server-side app configuration is incomplete."""


class DifyAgentTransportError(N8nAgentTransportError):
    """Raised when Dify rejects a request or returns an invalid workflow result."""

    def __init__(self, message: str, *, status_code: int | None = None, retry_after: str | None = None):
        super().__init__(message)
        self.status_code = status_code
        self.retry_after = retry_after


def _build_workflow_url(config: Any = settings) -> str:
    base_url = (getattr(config, "DIFY_BASE_URL", None) or "").rstrip("/")
    parsed = urlsplit(base_url)
    if (
        parsed.scheme not in {"http", "https"}
        or not parsed.hostname
        or parsed.username
        or parsed.password
        or parsed.query
        or parsed.fragment
        or parsed.path not in {"", "/"}
    ):
        raise DifyIntegrationDisabled("DIFY_BASE_URL must be configured as a safe HTTP(S) origin.")
    if getattr(config, "ENVIRONMENT", "development").lower() == "production" and parsed.scheme != "https":
        raise DifyIntegrationDisabled("Dify must use HTTPS in production.")
    return f"{base_url}/v1/workflows/run"


def _decode_result(outputs: Any, output_key: str) -> dict[str, Any]:
    if not isinstance(outputs, dict) or output_key not in outputs:
        raise DifyAgentTransportError("Dify workflow response is missing its configured result output.")
    raw_result = outputs[output_key]
    if isinstance(raw_result, str):
        try:
            result = json.loads(raw_result)
        except ValueError as exc:
            raise DifyAgentTransportError("Dify workflow result is not valid JSON.") from exc
    else:
        result = raw_result
    if not isinstance(result, dict):
        raise DifyAgentTransportError("Dify workflow result must be a JSON object.")
    return result


async def invoke_agent(
    agent_id: str,
    payload: dict[str, Any],
    *,
    config: Any = settings,
    transport: httpx.AsyncBaseTransport | None = None,
) -> dict[str, Any]:
    """Run the published SmartNet Agent Hub workflow for one allow-listed agent."""
    if not getattr(config, "DIFY_ENABLED", False):
        raise DifyIntegrationDisabled("The SmartNet Dify integration is disabled.")
    if str(agent_id) not in AGENT_WEBHOOK_PATHS:
        raise ValueError("Unknown SmartNet agent ID.")

    _validate_payload(payload)
    safe_payload = _sanitize_payload_for_agent(str(agent_id), payload)
    api_key = getattr(config, "DIFY_API_KEY", None)
    if not isinstance(api_key, str) or len(api_key.strip()) < 16:
        raise DifyIntegrationDisabled("The Dify Workflow app API key is not configured.")

    url = _build_workflow_url(config)
    inputs = {
        "agent_id": str(agent_id),
        "request_id": str(safe_payload.get("request_id") or "smartnet-system"),
        "payload_json": json.dumps(safe_payload, ensure_ascii=False, separators=(",", ":")),
    }
    body = {
        "inputs": inputs,
        "response_mode": "blocking",
        "user": "smartnet-admin",
    }
    timeout = float(getattr(config, "DIFY_TIMEOUT_SECONDS", 45))

    try:
        async with httpx.AsyncClient(
            timeout=timeout,
            follow_redirects=False,
            trust_env=False,
            transport=transport,
        ) as client:
            response = await client.post(
                url,
                json=body,
                headers={
                    "Accept": "application/json",
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}",
                },
            )
    except httpx.TimeoutException as exc:
        raise DifyAgentTransportError("Timed out while contacting the Dify Workflow app.") from exc
    except httpx.HTTPError as exc:
        raise DifyAgentTransportError("Could not contact the Dify Workflow app.") from exc

    if response.status_code < 200 or response.status_code >= 300:
        retry_after = response.headers.get("Retry-After")
        if response.status_code == 401:
            message = "Dify rejected the Workflow app API key (HTTP 401)."
        elif response.status_code == 403:
            message = "Dify denied access to this Workflow app (HTTP 403)."
        elif response.status_code == 429:
            message = "Dify or its configured model provider rate limit was reached (HTTP 429)."
        else:
            message = f"Dify Workflow app returned HTTP {response.status_code}."
        raise DifyAgentTransportError(
            message,
            status_code=response.status_code,
            retry_after=retry_after,
        )

    try:
        response_body = response.json()
    except ValueError as exc:
        raise DifyAgentTransportError("Dify Workflow app returned a non-JSON response.") from exc
    if not isinstance(response_body, dict):
        raise DifyAgentTransportError("Dify Workflow app response must be a JSON object.")

    workflow_data = response_body.get("data", response_body)
    if not isinstance(workflow_data, dict):
        raise DifyAgentTransportError("Dify Workflow app returned an invalid execution object.")
    run_status = workflow_data.get("status")
    if run_status != "succeeded":
        # Never treat partial, running, or failed workflow output as a completed advisory.
        raise DifyAgentTransportError(
            f"Dify Workflow app did not complete successfully (status={run_status or 'unknown'})."
        )

    outputs = workflow_data.get("outputs")
    output_key = getattr(config, "DIFY_OUTPUT_KEY", "result_json")
    result = _decode_result(outputs, output_key)

    # The 00 supervisor may recommend a child agent, but FastAPI remains the
    # authority for the route. Validate the recommendation against the fixed map
    # and then attach the canonical n8n-compatible path expected by the dispatcher.
    if str(agent_id) == "00" and result.get("status") == "dispatch_ready":
        task = payload.get("task")
        expected_id = TASK_TO_AGENT.get(str(task))
        if not expected_id:
            raise DifyAgentTransportError("Dify supervisor marked an unsupported task as dispatch-ready.")
        expected_slug = AGENT_WEBHOOK_PATHS[expected_id].split("/")[-1]
        if result.get("target_agent") != expected_slug:
            raise DifyAgentTransportError("Dify supervisor recommendation did not match SmartNet's fixed task map.")
        result["target_path"] = f"/webhook/{AGENT_WEBHOOK_PATHS[expected_id]}"

    result.setdefault("provider", "dify")
    result.setdefault("execution_authority", "read_only_advisory")
    result.setdefault("side_effects_performed", False)
    return result
