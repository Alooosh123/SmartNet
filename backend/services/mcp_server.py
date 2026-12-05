"""Secure SmartNet MCP tools served through the existing FastAPI application.

The MCP surface is intentionally read-only/advisory. Mutating operations remain
inside SmartNet's existing approval-controlled HTTP and service layer.
"""
from __future__ import annotations

import logging
from contextvars import ContextVar
from types import SimpleNamespace
from typing import Any

from fastapi import HTTPException
from fastapi.responses import JSONResponse
from mcp.server import MCPServer
from mcp.server.transport_security import TransportSecuritySettings
from sqlalchemy import select, text

from api.dependencies import get_current_admin, get_current_user
from config.settings import settings
from database import models
from database.database import AsyncSessionLocal, engine
from services.n8n_agent_client import AGENT_NAMES, BLOCKED_TASKS, TASK_TO_AGENT

logger = logging.getLogger(__name__)
_current_admin_username: ContextVar[str | None] = ContextVar(
    "smartnet_mcp_admin_username",
    default=None,
)

mcp_server = MCPServer("SmartNet")


def _require_admin_username() -> str:
    """Return the verified administrator bound to this HTTP request."""
    username = _current_admin_username.get()
    if not username:
        raise ValueError("MCP request has no authenticated SmartNet administrator.")
    return username


def _task_policy(task: str) -> str:
    """Classify a task before it reaches the existing automation dispatcher."""
    if task in BLOCKED_TASKS:
        return "blocked_requires_human_approval"
    if task in TASK_TO_AGENT:
        return "allowed_advisory"
    return "unsupported"


@mcp_server.tool()
async def get_smartnet_system_status() -> dict[str, Any]:
    """Return SmartNet database readiness and the configured AI-agent runtime."""
    _require_admin_username()
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))

    runtime = settings.AGENT_RUNTIME
    runtime_enabled = (
        settings.N8N_ENABLED if runtime == "n8n"
        else settings.DIFY_ENABLED if runtime == "dify"
        else False
    )
    return {
        "application": "SmartNet",
        "status": "ready",
        "database": "connected",
        "agent_runtime": runtime,
        "agent_runtime_enabled": runtime_enabled,
        "mcp_enabled": settings.MCP_ENABLED,
    }


@mcp_server.tool()
async def get_smartnet_network_summary() -> dict[str, Any]:
    """Return the latest aggregate network metrics without subscriber identities."""
    _require_admin_username()
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(models.NetworkObservation)
            .order_by(models.NetworkObservation.id.desc())
            .limit(1)
        )
        observation = result.scalars().first()

    if observation is None:
        return {
            "status": "no_observation",
            "message": "SmartNet has not stored a network observation yet.",
        }

    observed_at = observation.observed_at.isoformat() if observation.observed_at else None
    return {
        "status": observation.status,
        "observed_at": observed_at,
        "router_board": observation.router_board,
        "router_version": observation.router_version,
        "cpu_load_pct": observation.cpu_load,
        "free_memory_mb": observation.free_memory_mb,
        "active_users_count": observation.active_users_count,
    }


@mcp_server.tool()
async def list_smartnet_agents() -> dict[str, Any]:
    """List the predefined advisory agents and the selected n8n/Dify runtime."""
    _require_admin_username()
    runtime = settings.AGENT_RUNTIME
    enabled = (
        settings.N8N_ENABLED if runtime == "n8n"
        else settings.DIFY_ENABLED if runtime == "dify"
        else False
    )
    return {
        "provider": runtime,
        "enabled": enabled,
        "execution_mode": "read_only_advisory",
        "agents": [
            {"id": agent_id, "name": AGENT_NAMES[agent_id]}
            for agent_id in sorted(AGENT_NAMES)
        ],
        "allowed_tasks": sorted(TASK_TO_AGENT),
        "blocked_tasks": sorted(BLOCKED_TASKS),
    }


@mcp_server.tool()
async def run_smartnet_advisory_task(
    task: str,
    payload: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Run one allow-listed advisory task through SmartNet's existing audited dispatcher.

    Blocked high-impact tasks are returned as human-approval-required and are never
    forwarded to n8n or Dify. This tool cannot execute RouterOS, payment, account,
    database restore, or deployment operations.
    """
    admin_username = _require_admin_username()
    policy = _task_policy(task)
    if policy == "unsupported":
        raise ValueError(
            "Unsupported task. Use one of the task names returned by list_smartnet_agents."
        )

    from api.routes.automation import AgentDispatchRequest, dispatch_agent_task

    try:
        request = AgentDispatchRequest(task=task, payload=payload or {})
        async with AsyncSessionLocal() as session:
            result = await dispatch_agent_task(
                request=request,
                admin=SimpleNamespace(username=admin_username),
                db=session,
            )
        if policy == "blocked_requires_human_approval":
            result.setdefault("execution_performed", False)
        return result
    except HTTPException as exc:
        raise ValueError(str(exc.detail)) from exc
    except ValueError:
        raise
    except Exception as exc:
        logger.exception("MCP advisory dispatch failed for task %s", task)
        raise RuntimeError(
            "SmartNet could not complete the advisory request. Check protected backend logs."
        ) from exc


class SmartNetAdminBearerMiddleware:
    """Require an active SmartNet administrator JWT on every MCP HTTP request."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        authorization_headers = [
            value.decode("latin-1")
            for key, value in scope.get("headers", [])
            if key.lower() == b"authorization"
        ]
        if len(authorization_headers) != 1:
            await JSONResponse(
                {"detail": "A SmartNet administrator Bearer token is required."},
                status_code=401,
                headers={"WWW-Authenticate": "Bearer"},
            )(scope, receive, send)
            return

        authorization = authorization_headers[0].strip()
        scheme, separator, token = authorization.partition(" ")
        if not separator or scheme.lower() != "bearer" or not token.strip():
            await JSONResponse(
                {"detail": "A SmartNet administrator Bearer token is required."},
                status_code=401,
                headers={"WWW-Authenticate": "Bearer"},
            )(scope, receive, send)
            return

        try:
            async with AsyncSessionLocal() as session:
                current_user = await get_current_user(token=token.strip(), db=session)
                admin = await get_current_admin(current_user)
        except HTTPException as exc:
            status_code = exc.status_code if exc.status_code in {401, 403} else 503
            detail = (
                "An active SmartNet administrator account is required."
                if status_code == 403
                else "SmartNet authentication could not be completed."
            )
            await JSONResponse(
                {"detail": detail},
                status_code=status_code,
                headers={"WWW-Authenticate": "Bearer"} if status_code == 401 else None,
            )(scope, receive, send)
            return
        except Exception:
            logger.exception("MCP administrator authentication failed.")
            await JSONResponse(
                {"detail": "SmartNet authentication is temporarily unavailable."},
                status_code=503,
            )(scope, receive, send)
            return

        context_token = _current_admin_username.set(admin.username)
        try:
            await self.app(scope, receive, send)
        finally:
            _current_admin_username.reset(context_token)


def create_mcp_http_app():
    """Build the MCP Streamable HTTP sub-application mounted at /mcp."""
    security = TransportSecuritySettings(
        allowed_hosts=settings.MCP_ALLOWED_HOSTS,
        allowed_origins=settings.MCP_ALLOWED_ORIGINS,
    )
    return mcp_server.streamable_http_app(
        streamable_http_path="/",
        json_response=True,
        stateless_http=True,
        max_request_body_size=64 * 1024,
        transport_security=security,
    )
