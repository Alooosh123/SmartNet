from __future__ import annotations

from types import SimpleNamespace

import pytest

from services import agent_runtime, dify_agent_client, n8n_agent_client


@pytest.mark.asyncio
async def test_agent_runtime_uses_dify_when_explicitly_selected(monkeypatch):
    calls = []

    async def fake_dify(agent_id, payload, **kwargs):
        calls.append((agent_id, payload, kwargs))
        return {"status": "ok", "provider": "dify"}

    async def fail_n8n(*_args, **_kwargs):
        raise AssertionError("n8n must not be invoked when Dify is selected")

    monkeypatch.setattr(dify_agent_client, "invoke_agent", fake_dify)
    monkeypatch.setattr(n8n_agent_client, "invoke_agent", fail_n8n)

    result = await agent_runtime.invoke_agent(
        "01",
        {"request_id": "runtime-test"},
        config=SimpleNamespace(AGENT_RUNTIME="dify"),
    )

    assert result["provider"] == "dify"
    assert calls[0][0] == "01"


@pytest.mark.asyncio
async def test_agent_runtime_keeps_n8n_available_when_explicitly_selected(monkeypatch):
    calls = []

    async def fake_n8n(agent_id, payload, **kwargs):
        calls.append(agent_id)
        return {"status": "ok", "provider": "n8n"}

    monkeypatch.setattr(n8n_agent_client, "invoke_agent", fake_n8n)

    result = await agent_runtime.invoke_agent(
        "02",
        {"request_id": "runtime-test"},
        config=SimpleNamespace(AGENT_RUNTIME="n8n"),
    )

    assert result["provider"] == "n8n"
    assert calls == ["02"]


@pytest.mark.asyncio
async def test_agent_runtime_fails_closed_when_disabled():
    with pytest.raises(agent_runtime.N8nIntegrationDisabled, match="disabled"):
        await agent_runtime.invoke_agent(
            "01",
            {},
            config=SimpleNamespace(AGENT_RUNTIME="none"),
        )
