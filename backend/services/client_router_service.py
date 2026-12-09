"""Account-bound RouterOS connections; credentials are deliberately volatile.

No arbitrary addresses, DNS, alternate ports or sharing of the central router.
The operator assigns an exact unique RFC1918 IPv4 address per subscriber.
"""
import ipaddress
from threading import RLock

from fastapi import HTTPException
from config.settings import settings
from services.mikrotik_service import MikroTikService, mikrotik_service

_connections = {}
_lock = RLock()
_private_ranges = tuple(ipaddress.ip_network(s) for s in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))


def approved_ip(username, raw_ip):
    try:
        ip = ipaddress.IPv4Address(raw_ip)
    except (ValueError, TypeError):
        raise HTTPException(400, "أدخل عنوان IPv4 صالحاً.")
    address = str(ip)
    if not any(ip in net for net in _private_ranges):
        raise HTTPException(400, "يجب أن يكون عنوان الراوتر ضمن شبكة خاصة.")
    assignments = settings.CLIENT_ROUTER_IPS
    if assignments.get(username) != address or list(assignments.values()).count(address) != 1:
        raise HTTPException(403, "عنوان الراوتر غير مخصص لحسابك. تواصل مع الإدارة.")
    if address in {settings.MIKROTIK_HOST, settings.MIKROTIK_READONLY_HOST}:
        raise HTTPException(403, "عنوان الراوتر المركزي محجوز للإدارة.")
    return address


def bind_router(user, host, username, password):
    if settings.MIKROTIK_DEMO_MODE:
        raise HTTPException(409, "الربط الحقيقي غير متاح في وضع المحاكاة. يلزم إعداد الشبكة من الإدارة.")
    address = approved_ip(user["username"], host)
    service = MikroTikService(connection_config={"host": address, "username": username, "password": password, "port": 8729})
    try:
        status = service.get_status()
        profiles = service.get_profiles()
    except Exception:
        raise HTTPException(503, "تعذر الاتصال عبر API-SSL أو التحقق من الشهادة أو صلاحيات الحساب.")
    with _lock:
        _connections[user["id"]] = (user["username"], address, service)
    return {"connected": True, "host": address, "profiles": profiles, "status": {key:status.get(key) for key in ("version","uptime","cpu-load","board-name")}}


def connection_info(user):
    with _lock:
        entry = _connections.get(user["id"])
    if entry is None or entry[0] != user["username"]:
        return {"connected": False, "host": None, "demo": settings.MIKROTIK_DEMO_MODE}
    if settings.MIKROTIK_DEMO_MODE:
        return {"connected": False, "host": None, "demo": True}
    try:
        approved_ip(user["username"], entry[1])
    except HTTPException:
        forget_router(user)
        return {"connected": False, "host": None, "demo": False}
    return {"connected": True, "host": entry[1], "demo": False}


def forget_router(user):
    with _lock:
        _connections.pop(user["id"], None)


def service_for_user(user):
    if user.get("role") == "admin" or settings.MIKROTIK_DEMO_MODE:
        return mikrotik_service
    info = connection_info(user)
    if not info["connected"]:
        raise HTTPException(409, "اربط راوتر شبكتك أولاً. لا يمكن استخدام راوتر الإدارة.")
    with _lock:
        entry = _connections.get(user["id"])
    if entry is None or entry[0] != user["username"] or entry[1] != info["host"]:
        raise HTTPException(409, "أعد ربط الراوتر.")
    return entry[2]
