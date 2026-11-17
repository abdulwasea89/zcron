"""Referral program and reward API schemas."""

from __future__ import annotations

from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ReferralProgramUpdate(BaseModel):
    enabled: bool
    reward_description: str = Field(min_length=3, max_length=200)
    reward_amount: Decimal = Field(default=Decimal("0.00"), ge=0, le=100000, max_digits=8, decimal_places=2)
    # Max rewards one member can earn per period; both None = unlimited.
    reward_limit: int | None = Field(default=None, ge=1, le=1000)
    reward_limit_period: Literal["month", "year"] | None = None

    @model_validator(mode="after")
    def _limit_needs_period(self) -> "ReferralProgramUpdate":
        if (self.reward_limit is None) != (self.reward_limit_period is None):
            raise ValueError("Set both a reward limit and its period (month or year), or neither.")
        return self


class ReferralProgramOut(BaseModel):
    enabled: bool
    reward_description: str
    reward_amount: Decimal = Decimal("0.00")
    reward_currency: str = "USD"
    reward_limit: int | None = None
    reward_limit_period: str | None = None


class ReferralAdminItem(BaseModel):
    id: str
    referrer_name: str
    referrer_email: str
    referred_name: str
    referred_email: str
    status: str
    reward_description: str
    qualified_at: datetime | None
    rewards: list[dict]


class ReferralAdminOverview(BaseModel):
    program: ReferralProgramOut
    referrals: list[ReferralAdminItem]
    pending_rewards: int
    qualified_count: int


class MemberReferralItem(BaseModel):
    id: str
    referred_name: str | None
    status: str
    reward_description: str
    created_at: datetime


class MemberReferralOverview(BaseModel):
    enabled: bool
    code: str | None
    organization_code: str
    reward_description: str
    # The program's cap, and how many more rewards this member can still earn
    # in the current period (None when there's no cap).
    reward_limit: int | None = None
    reward_limit_period: str | None = None
    rewards_left: int | None = None
    referrals: list[MemberReferralItem]
    earned_rewards: list[dict]


class ReferralRewardOut(BaseModel):
    id: str
    description: str
    status: str
    earned_at: datetime
    fulfilled_at: datetime | None
    amount_minor: int = 0
    currency: str = "USD"
