"""Supabase Auth adapter. All role claims come from server-managed app_metadata."""
from __future__ import annotations

import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import UUID

from fastapi import HTTPException

from app.core.config import settings


def _request(path: str, key: str, bearer: str, method: str = "GET", payload=None):
    if not settings.supabase_url or not key:
        raise HTTPException(503, "Supabase Auth is not configured")
    request = Request(
        settings.supabase_url.rstrip("/") + "/auth/v1" + path,
        data=json.dumps(payload).encode() if payload is not None else None,
        headers={"apikey": key, "Authorization": "Bearer " + bearer,
                 "Accept": "application/json", "Content-Type": "application/json"},
        method=method,
    )
    try:
        with urlopen(request, timeout=8) as response:
            return json.load(response)
    except HTTPError as exc:
        if exc.code in (400, 401, 403, 404):
            raise HTTPException(401, "Supabase authentication failed",
                                headers={"WWW-Authenticate": "Bearer"}) from None
        raise HTTPException(503, "Supabase Auth is temporarily unavailable") from None
    except (URLError, TimeoutError, ValueError):
        raise HTTPException(503, "Supabase Auth is temporarily unavailable") from None


def verify_access_token(token: str) -> dict:
    user = _request("/user", settings.supabase_publishable_key, token)
    try:
        uid = str(UUID(user["id"]))
    except (KeyError, TypeError, ValueError):
        raise HTTPException(401, "Supabase user identity is invalid") from None
    if user.get("is_anonymous") or not user.get("email_confirmed_at"):
        raise HTTPException(401, "A confirmed email account is required")
    metadata = user.get("app_metadata")
    return {"uid": uid, "email": user.get("email"),
            "role": metadata.get("maarg_role") if isinstance(metadata, dict) else None}


def set_role(uid: str, role: str) -> dict:
    try:
        uid = str(UUID(uid))
    except (TypeError, ValueError):
        raise ValueError("Invalid Supabase user ID") from None
    key = settings.supabase_service_role_key
    if not key:
        raise RuntimeError("SUPABASE_SERVICE_ROLE_KEY is not configured")
    _request("/admin/users/" + uid, key, key, "PUT",
             {"app_metadata": {"maarg_role": role.lower()}})
    return {"uid": uid, "role": role}
