"""Membership plan schemas (Section 6, multi-industry Phase 0)."""

from __future__ import annotations

from pydantic import BaseModel, Field, field_validator

from app.core.constants import PlanBillingType, PlanVisibility, TaxMode
from app.core.industry import OfferKind


class PlanCreate(BaseModel):
    name: str
    public_description: str | None = None
    internal_notes: str | None = None
    price: float = Field(default=0.0, ge=0, allow_inf_nan=False)
    joining_fee: float = Field(default=0.0, ge=0, allow_inf_nan=False)
    currency: str | None = None  # defaults to org currency
    tax_mode: TaxMode = TaxMode.INCLUSIVE
    tax_rate: float = Field(default=0.0, ge=0, le=1, allow_inf_nan=False)
    billing_type: PlanBillingType = PlanBillingType.RECURRING
    cycle_length: int | None = 1
    cycle_unit: str | None = "month"
    auto_renew: bool = True
    trial_days: int = 0
    pack_size: int | None = None
    validity_days: int | None = None
    audience: str = "standard"
    family_capacity: int | None = Field(default=None, ge=2, le=20)
    off_peak_start: str | None = None
    off_peak_end: str | None = None
    included_credits: int | None = Field(default=None, ge=1)
    inclusions_json: str | None = None
    rules_json: str | None = None
    visibility: PlanVisibility = PlanVisibility.PUBLIC
    featured: bool = False
    # Multi-industry offer shape. Defaults to the org's industry offer kind
    # (membership for gym, space for office, course for academy). The industry
    # spec object is validated server-side against the industry JSON Schema.
    offer_kind: OfferKind | None = None
    spec: dict | None = None


class PlanUpdate(BaseModel):
    # Required to change the price of a published, paused, or archived plan.
    # The plans page sets it only after the owner reviews the change preview.
    confirm_price_change: bool = False
    name: str | None = None
    public_description: str | None = None
    internal_notes: str | None = None
    price: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    joining_fee: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    tax_mode: TaxMode | None = None
    tax_rate: float | None = Field(default=None, ge=0, le=1, allow_inf_nan=False)

    @field_validator("price", "joining_fee", "tax_mode", "tax_rate")
    @classmethod
    def pricing_cannot_be_cleared(cls, value):
        if value is None:
            raise ValueError("Pricing and tax settings cannot be cleared; use zero for no charge or tax.")
        return value

    billing_type: PlanBillingType | None = None
    cycle_length: int | None = None
    cycle_unit: str | None = None
    auto_renew: bool | None = None
    trial_days: int | None = None
    pack_size: int | None = None
    validity_days: int | None = None
    audience: str | None = None
    family_capacity: int | None = Field(default=None, ge=2, le=20)
    off_peak_start: str | None = None
    off_peak_end: str | None = None
    included_credits: int | None = Field(default=None, ge=1)
    inclusions_json: str | None = None
    rules_json: str | None = None
    visibility: PlanVisibility | None = None
    featured: bool | None = None
    # Multi-industry offer shape — kept in lockstep with PlanCreate so an edit
    # can change billing type and the vertical spec, not just the core columns.
    offer_kind: OfferKind | None = None
    spec: dict | None = None


class ArchiveRequest(BaseModel):
    replacement_plan_id: str | None = None


class PlanOut(BaseModel):
    id: str
    name: str
    public_description: str | None
    price: float
    joining_fee: float
    currency: str
    tax_mode: str
    tax_rate: float
    billing_type: str
    visibility: str
    status: str
    featured: bool
    cycle_length: int | None = None
    cycle_unit: str | None = None
    pack_size: int | None = None
    validity_days: int | None = None
    audience: str = "standard"
    family_capacity: int | None = None
    off_peak_start: str | None = None
    off_peak_end: str | None = None
    included_credits: int | None = None
    offer_kind: str = "membership"
    spec: dict | None = None
    # AI-written summary, recorded on first view. Null until generated.
    summary: str | None = None


class PriceChangePreview(BaseModel):
    current_price: float
    new_price: float
    currency: str
    members_on_plan: int  # current subscriptions, who keep the price they joined at
    ratio: float | None  # new / current; None when the current price is zero
    unusual: bool  # at least 3x higher or lower: a likely typo


class LegacyPriceGroup(BaseModel):
    plan_id: str
    plan_name: str
    currency: str
    current_price: float
    members_above_current: int
    highest_member_price: float


class LowerMemberPricesIn(BaseModel):
    # The plan price the owner saw; refused if the plan changed in between.
    expected_price: float = Field(ge=0, allow_inf_nan=False)


class LowerMemberPricesOut(BaseModel):
    updated: int
    new_price: float
