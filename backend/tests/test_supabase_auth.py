"""Supabase Auth contract: trust server metadata, not browser-editable fields."""
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.core import supabase_auth
from app.core.config import Settings

UID = "11111111-1111-4111-8111-111111111111"


def test_supabase_requires_configuration():
    with pytest.raises(ValueError, match="Supabase Auth requires"):
        Settings(_env_file=None, auth_mode="supabase", supabase_url="", supabase_publishable_key="")


def test_role_only_from_app_metadata():
    user = {"id": UID, "email": "example@example.com", "email_confirmed_at": "2026-01-01",
            "user_metadata": {"maarg_role": "admin"}, "app_metadata": {"maarg_role": "driver"}}
    with patch.object(supabase_auth, "_request", return_value=user):
        claims = supabase_auth.verify_access_token("test-token")
    assert claims == {"uid": UID, "email": "example@example.com", "role": "driver"}


@pytest.mark.parametrize("extra", [{"is_anonymous": True}, {"email_confirmed_at": None}])
def test_anonymous_and_unconfirmed_accounts_refused(extra):
    user = {"id": UID, "email": "example@example.com", "email_confirmed_at": "2026-01-01", **extra}
    with patch.object(supabase_auth, "_request", return_value=user):
        with pytest.raises(HTTPException) as exc:
            supabase_auth.verify_access_token("test-token")
    assert exc.value.status_code == 401
