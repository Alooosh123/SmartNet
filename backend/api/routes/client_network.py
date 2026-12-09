"""Subscriber-scoped network settings and card categories."""
import json
import uuid
import asyncio
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, SecretStr
from config.settings import settings
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from api.dependencies import get_current_user, get_current_cards_user
from database import database, models
from services.client_router_service import bind_router, connection_info, forget_router, service_for_user

router = APIRouter(prefix="/client/network", tags=["client-network"])


def require_client(user):
    if user.get("role") != "client":
        raise HTTPException(403, "هذه الوظيفة خاصة بحساب المشترك.")


class RouterInput(BaseModel):
    host: str = Field(min_length=7, max_length=15)
    username: str = Field(min_length=1, max_length=120)
    password: SecretStr = Field(min_length=1, max_length=256)


class CategoryInput(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    profile: str = Field(min_length=1, max_length=80)


@router.get("/router")
async def router_info(user=Depends(get_current_user)):
    require_client(user)
    return connection_info(user)


@router.post("/router")
async def connect_router(payload: RouterInput, user=Depends(get_current_user), db: AsyncSession=Depends(database.get_db)):
    require_client(user)
    result = await asyncio.to_thread(bind_router, user, payload.host.strip(), payload.username.strip(), payload.password.get_secret_value())
    db.add(models.AuditLog(action="client_router_connected", performed_by=user["username"], details="Subscriber API-SSL connection verified"))
    await db.commit()
    return result


@router.delete("/router")
async def disconnect_router(user=Depends(get_current_user)):
    require_client(user)
    forget_router(user)
    return {"connected": False}


@router.get("/profiles")
async def profiles(user=Depends(get_current_cards_user)):
    require_client(user)
    service = service_for_user(user)
    try:
        return {"profiles": await asyncio.to_thread(service.get_profiles)}
    except Exception:
        raise HTTPException(503, "تعذر جلب فئات الراوتر.")


def category_prefix(user):
    return f"client_category:{user['id']}:"


@router.get("/categories")
async def categories(user=Depends(get_current_cards_user), db: AsyncSession=Depends(database.get_db)):
    require_client(user)
    rows = (await db.execute(select(models.SystemSetting).where(models.SystemSetting.key.startswith(category_prefix(user))))).scalars().all()
    return [{"id": row.key.rsplit(":", 1)[1], **json.loads(row.value)} for row in rows]


@router.post("/categories")
async def add_category(payload: CategoryInput, user=Depends(get_current_cards_user), db: AsyncSession=Depends(database.get_db)):
    require_client(user)
    name, profile = payload.name.strip(), payload.profile.strip()
    if not name or not profile:
        raise HTTPException(400, "أدخل اسم الفئة واسم Profile.")
    if not settings.MIKROTIK_DEMO_MODE:
        service = service_for_user(user)
        try:
            available = await asyncio.to_thread(service.get_profiles)
        except Exception:
            raise HTTPException(503, "تعذر جلب فئات الراوتر.")
        if profile not in available:
            raise HTTPException(400, "يجب اختيار Profile موجود على راوتر شبكتك.")
    rows = await categories(user, db)
    if len(rows) >= 50:
        raise HTTPException(400, "الحد الأقصى 50 فئة لكل حساب.")
    if any(row["name"] == name for row in rows):
        raise HTTPException(409, "اسم الفئة موجود مسبقاً.")
    identifier = uuid.uuid4().hex
    value = {"name": name, "profile": profile}
    db.add(models.SystemSetting(key=category_prefix(user)+identifier, value=json.dumps(value, ensure_ascii=False)))
    await db.commit()
    return {"id": identifier, **value}


@router.delete("/categories/{identifier}")
async def delete_category(identifier: str, user=Depends(get_current_cards_user), db: AsyncSession=Depends(database.get_db)):
    require_client(user)
    if len(identifier) != 32 or any(ch not in "0123456789abcdef" for ch in identifier):
        raise HTTPException(404, "الفئة غير موجودة.")
    row = await db.get(models.SystemSetting, category_prefix(user)+identifier)
    if row is None:
        raise HTTPException(404, "الفئة غير موجودة.")
    await db.delete(row)
    await db.commit()
    return {"ok": True}
