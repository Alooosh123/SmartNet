import httpx
import pytest

from services.mcp_server import SmartNetAdminBearerMiddleware, _task_policy


def test_mcp_task_policy_allows_only_declared_advisory_tasks():
    assert _task_policy("repository_audit") == "allowed_advisory"
    assert _task_policy("payment_approval") == "blocked_requires_human_approval"
    assert _task_policy("arbitrary_shell_command") == "unsupported"


@pytest.mark.asyncio
async def test_mcp_endpoint_rejects_requests_without_smartnet_bearer_token():
    downstream_called = False

    async def downstream(scope, receive, send):
        nonlocal downstream_called
        downstream_called = True

    middleware = SmartNetAdminBearerMiddleware(downstream)
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=middleware),
        base_url="http://test",
    ) as client:
        response = await client.post("/mcp", json={"jsonrpc": "2.0"})

    assert response.status_code == 401
    assert response.headers.get("www-authenticate") == "Bearer"
    assert downstream_called is False
