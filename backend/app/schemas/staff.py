"""Staff schemas: invites, shifts, tasks (Sections 15.2, 16.2, 17.1)."""

from __future__ import annotations

from datetime import datetime, time, timezone
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.constants import Role


class StaffInviteCreate(BaseModel):
    role: Role = Role.TRAINER
    email: str | None = None


class StaffInviteOut(BaseModel):
    id: str
    code: str
    role: str
    email: str | None
    used: bool


class StaffDirectoryOut(BaseModel):
    user_id: str
    member_id: str
    name: str
    role: Role


class InviteEmailUpdate(BaseModel):
    email: str


class InviteRoleUpdate(BaseModel):
    role: str


class StaffInviteRedeem(BaseModel):
    # Codes are long tokens that mail clients soft-wrap; see RedeemInvite.
    code: str = Field(min_length=1, max_length=256)
    full_name: str
    password: str
    # Required when the email already has an account with two-step sign-in.
    mfa_code: str | None = None

    @field_validator("code")
    @classmethod
    def _strip_code(cls, v: str) -> str:
        cleaned = "".join(v.split())
        if not cleaned:
            raise ValueError("Invite code is required.")
        return cleaned


class ShiftOut(BaseModel):
    id: str
    staff_member_id: str
    checked_in_at: datetime
    checked_out_at: datetime | None
    status: str
    hours: float


class ShiftScheduleCreate(BaseModel):
    staff_member_id: str
    starts_at: datetime
    ends_at: datetime
    note: str | None = Field(default=None, max_length=300)

    @model_validator(mode="after")
    def validate_times(self):
        starts = self.starts_at.astimezone(timezone.utc) if self.starts_at.tzinfo else self.starts_at.replace(tzinfo=timezone.utc)
        ends = self.ends_at.astimezone(timezone.utc) if self.ends_at.tzinfo else self.ends_at.replace(tzinfo=timezone.utc)
        if ends <= starts:
            raise ValueError("Shift end must be after its start.")
        return self


class ShiftScheduleOut(BaseModel):
    id: str
    staff_member_id: str
    starts_at: datetime
    ends_at: datetime
    note: str | None


class TrainerAvailabilityCreate(BaseModel):
    trainer_member_id: str
    weekday: int = Field(ge=0, le=6)
    start_time: time
    end_time: time

    @model_validator(mode="after")
    def validate_window(self):
        if self.end_time <= self.start_time:
            raise ValueError("Availability end must be after its start.")
        return self


class TrainerAvailabilityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    trainer_member_id: str
    weekday: int
    start_time: time
    end_time: time


class TrainerMatchOut(BaseModel):
    trainer_member_id: str
    name: str
    assigned_clients: int
    already_assigned: bool


class TrainerSessionCreate(BaseModel):
    client_member_id: str
    package_id: str | None = None
    performed_at: datetime
    duration_minutes: int = Field(ge=1, le=300)
    focus: str = Field(min_length=2, max_length=160)
    notes: str = Field(default="", max_length=4000)

    @field_validator("focus")
    @classmethod
    def nonblank_focus(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Workout focus must contain at least two characters.")
        return value


class TrainerSessionOut(BaseModel):
    id: str
    client_member_id: str
    client_name: str
    performed_at: datetime
    duration_minutes: int
    focus: str
    notes: str
    package_id: str | None = None


class TrainerPackageCreate(BaseModel):
    member_id: str = Field(min_length=1, max_length=128)
    trainer_member_id: str = Field(min_length=1, max_length=128)
    name: str = Field(min_length=2, max_length=100)
    total_sessions: int = Field(ge=1, le=100)
    expires_at: datetime | None = None

    @field_validator("name")
    @classmethod
    def nonblank_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Package name must contain at least two characters.")
        return value

    @field_validator("expires_at")
    @classmethod
    def normalize_expiry(cls, value: datetime | None) -> datetime | None:
        return value.astimezone(timezone.utc).replace(tzinfo=None) if value and value.tzinfo else value


class TrainerPackageOut(BaseModel):
    id: str
    member_id: str
    member_name: str
    trainer_member_id: str
    trainer_name: str
    name: str
    total_sessions: int
    used_sessions: int
    remaining_sessions: int
    expires_at: datetime | None
    status: str


class CompensationUpdate(BaseModel):
    fixed_monthly_salary: Decimal | None = Field(default=None, max_digits=14, decimal_places=2, ge=0)
    hourly_rate: Decimal | None = Field(default=None, max_digits=14, decimal_places=2, ge=0)
    per_class_rate: Decimal | None = Field(default=None, max_digits=14, decimal_places=2, ge=0)
    commission_rate: Decimal | None = Field(default=None, max_digits=8, decimal_places=6, ge=0, le=1)


class TaskCreateIn(BaseModel):
    title: str
    description: str | None = None
    assignee_member_id: str | None = None
    deadline: datetime | None = None


class TaskUpdateIn(BaseModel):
    title: str | None = None
    description: str | None = None
    assignee_member_id: str | None = None
    deadline: datetime | None = None


class TaskOut(BaseModel):
    id: str
    title: str
    description: str | None
    assignee_member_id: str | None
    deadline: datetime | None
    done: bool
