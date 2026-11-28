"""Report settings survive the profile update response and reload."""

from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.api.v1.routes import auth
from app.core.constants import Role
from app.models.membership import OrganizationMember
from app.models.user import User
from app.schemas.auth import ProfileUpdate


@pytest.mark.asyncio
async def test_report_preferences_round_trip(monkeypatch):
    user = User(id="user-1", email="owner@example.com", full_name="Owner", hashed_password="unused")
    member = OrganizationMember(id="member-1", organization_id="org-1", user_id=user.id, role=Role.OWNER)
    result = SimpleNamespace(scalar_one_or_none=lambda: member)
    session = SimpleNamespace(get=AsyncMock(return_value=user), execute=AsyncMock(return_value=result),
                              add=lambda _value: None, flush=AsyncMock())
    monkeypatch.setattr(auth, "record_audit", AsyncMock())
    data = ProfileUpdate(daily_brief_email=True, daily_brief_time=737, daily_brief_days=65, daily_brief_interval=40)

    saved = await auth.update_profile(data, SimpleNamespace(user_id=user.id, org_id="org-1", role=Role.OWNER), session)
    reloaded = auth._profile_out(user, member)
    for profile in (saved, reloaded):
        assert (profile.daily_brief_email, profile.daily_brief_time, profile.daily_brief_days, profile.daily_brief_interval) == (True, 737, 65, 40)
