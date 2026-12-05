from __future__ import annotations

import json
from types import SimpleNamespace

import httpx
import pytest

from services import dify_agent_client as client


def dify_config(**overrides):
    values = {
        "DIFY_ENABLED": True,
        "DIFY_BASE_URL": "https://api.dify.ai",
        "DIFY_API_KEY": "dify-app-key-" + ("x" * 40),
        "DIFY_TIMEOUT_SECONDS": 10,
        "DIFY_OUTPUT_KEY": "result_json",
        "ENVIRONMENT": "development",
    }
    values.update(overrides)
    return SimpleNamespace(**values)


def workflow_response(result: dict):
    return httpx.Response(
        200,
        json={
            "data": {
                "status": "succeeded",
                "outputs": {"result_json": json.dumps(result, ensure_ascii=False)},
            }
        },
    )


@pytest.mark.asyncio
async def test_dify_client_calls_fixed_workflow_endpoint_and_minimizes_payload():
    seen = {}

    async def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["method"] = request.method
        seen["authorization"] = request.headers.get("Authorization")
        seen["body"] = json.loads(request.read().decode("utf-8"))
        return workflow_response({"status": "ok", "summary": "read-only result"})

    result = await client.invoke_agent(
        "01",
        {
            "request_id": "test-request-001",
            "scope": "private-repository-data-must-not-be-sent",
        },
        config=dify_config(),
        transport=httpx.MockTransport(handler),
    )

    assert result["status"] == "ok"
    assert result["provider"] == "dify"
    assert seen["method"] == "POST"
    assert seen["url"] == "https://api.dify.ai/v1/workflows/run"
    assert seen["authorization"] == "Bearer " + dify_config().DIFY_API_KEY
    assert seen["body"]["response_mode"] == "blocking"
    assert seen["body"]["user"] == "smartnet-admin"
    assert seen["body"]["inputs"]["agent_id"] == "01"
    assert json.loads(seen["body"]["inputs"]["payload_json"]) == {
        "request_id": "test-request-001"
    }
    assert "private-repository-data-must-not-be-sent" not in str(seen["body"])


@pytest.mark.asyncio
async def test_dify_supervisor_route_is_checked_against_backend_allowlist():
    async def handler(_request: httpx.Request) -> httpx.Response:
        return workflow_response({
            "status": "dispatch_ready",
            "target_agent": "01-repository-auditor",
        })

    result = await client.invoke_agent(
        "00",
        {"task": "repository_audit", "request_id": "test-request-002"},
        config=dify_config(),
        transport=httpx.MockTransport(handler),
    )

    assert result["target_agent"] == "01-repository-auditor"
    assert result["target_path"] == "/webhook/smartnet/agents/01-repository-auditor"


@pytest.mark.asyncio
async def test_dify_supervisor_cannot_return_arbitrary_child_agent():
    async def handler(_request: httpx.Request) -> httpx.Response:
        return workflow_response({
            "status": "dispatch_ready",
            "target_agent": "12-release-preflight",
        })

    with pytest.raises(client.DifyAgentTransportError, match="fixed task map"):
        await client.invoke_agent(
            "00",
            {"task": "repository_audit", "request_id": "test-request-003"},
            config=dify_config(),
            transport=httpx.MockTransport(handler),
        )


@pytest.mark.asyncio
async def test_dify_client_fails_closed_when_disabled_or_agent_not_allowlisted():
    with pytest.raises(client.DifyIntegrationDisabled):
        await client.invoke_agent("01", {}, config=dify_config(DIFY_ENABLED=False))

    with pytest.raises(ValueError, match="Unknown SmartNet agent"):
        await client.invoke_agent("99", {}, config=dify_config())


@pytest.mark.asyncio
async def test_dify_client_rejects_large_payload_and_reserved_keys():
    with pytest.raises(ValueError, match="16 KiB"):
        await client.invoke_agent("01", {"data": "x" * 17_000}, config=dify_config())

    with pytest.raises(ValueError, match="reserved key"):
        await client.invoke_agent("01", {"constructor": "bad"}, config=dify_config())


@pytest.mark.asyncio
async def test_dify_client_returns_safe_status_for_401_and_429():
    async def unauthorized(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(401, json={"message": "invalid api key"})

    with pytest.raises(client.DifyAgentTransportError) as unauthorized_error:
        await client.invoke_agent(
            "01", {}, config=dify_config(), transport=httpx.MockTransport(unauthorized)
        )
    assert unauthorized_error.value.status_code == 401

    async def rate_limited(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, headers={"Retry-After": "30"}, json={"message": "rate limit"})

    with pytest.raises(client.DifyAgentTransportError) as rate_error:
        await client.invoke_agent(
            "01", {}, config=dify_config(), transport=httpx.MockTransport(rate_limited)
        )
    assert rate_error.value.status_code == 429
    assert rate_error.value.retry_after == "30"


@pytest.mark.asyncio
async def test_dify_client_rejects_redirects_failed_runs_and_non_json_outputs():
    async def redirect(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(307, headers={"Location": "https://attacker.invalid/"})

    with pytest.raises(client.DifyAgentTransportError, match="HTTP 307"):
        await client.invoke_agent(
            "01", {}, config=dify_config(), transport=httpx.MockTransport(redirect)
        )

    async def failed_run(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"data": {"status": "failed", "outputs": {}}})

    with pytest.raises(client.DifyAgentTransportError, match="did not complete"):
        await client.invoke_agent(
            "01", {}, config=dify_config(), transport=httpx.MockTransport(failed_run)
        )

    async def invalid_output(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={"data": {"status": "succeeded", "outputs": {"result_json": "not-json"}}},
        )

    with pytest.raises(client.DifyAgentTransportError, match="not valid JSON"):
        await client.invoke_agent(
            "01", {}, config=dify_config(), transport=httpx.MockTransport(invalid_output)
        )


@pytest.mark.asyncio
async def test_dify_production_requires_https_origin():
    with pytest.raises(client.DifyIntegrationDisabled, match="HTTPS"):
        await client.invoke_agent(
            "01",
            {},
            config=dify_config(DIFY_BASE_URL="http://dify.internal", ENVIRONMENT="production"),
        )


@pytest.mark.asyncio
async def test_dify_payment_data_is_redacted_before_leaving_smartnet():
    seen = {}

    async def handler(request: httpx.Request) -> httpx.Response:
        seen.update(json.loads(request.read().decode("utf-8")))
        return workflow_response({"status": "pending_independent_verification"})

    await client.invoke_agent(
        "08",
        {
            "request_id": "payment-safe-test",
            "provider": "private-wallet",
            "transaction_ref": "PRIVATE-REF-123",
            "amount": "123.45",
            "currency": "YER",
            "paid_at": "2026-12-01T10:00:00Z",
        },
        config=dify_config(),
        transport=httpx.MockTransport(handler),
    )

    serialized = json.dumps(seen)
    assert "PRIVATE-REF-123" not in serialized
    assert "123.45" not in serialized
    assert "YER" not in serialized
    assert "private-wallet" not in serialized
    safe_payload = json.loads(seen["inputs"]["payload_json"])
    assert safe_payload["transaction_ref_present"] is True
    assert safe_payload["amount_present"] is True
