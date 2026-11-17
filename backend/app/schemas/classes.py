"""Class session & booking schemas (Sections 8, 9, 15).

Members book published class sessions; a trainer check-in gates per-class
payroll. Bookings are idempotent (Security Rule #2).
"""

from __future__ import annotations

from datetime import datetime, timezone

from pydantic import BaseModel, field_validator


class ClassSessionCreate(BaseModel):
    title: str
    trainer_member_id: str | None = None
    starts_at: datetime
    ends_at: datetime | None = None
    capacity: int = 20

    @field_validator("starts_at", "ends_at")
    @classmethod
    def normalize_utc(cls, value: datetime | None) -> datetime | None:
        if value is not None and value.utcoffset() is not None:
            return value.astimezone(timezone.utc).replace(tzinfo=None)
        return value


class ClassSessionOut(BaseModel):
    id: str
    title: str
    trainer_member_id: str | None
    starts_at: datetime
    ends_at: datetime | None
    capacity: int
    booked_count: int
    trainer_checked_in: bool
    cancelled: bool


class BookingCreate(BaseModel):
    class_session_id: str


class WaitlistCreate(BaseModel):
    member_id: str


class BookingOut(BaseModel):
    id: str
    class_session_id: str
    member_id: str
    status: str


class BookingWithMember(BaseModel):
    booking_id: str
    class_session_id: str
    member_id: str
    member_name: str | None
    member_email: str
    status: str
    reminder_created_at: datetime | None = None
    reminder_email_accepted: bool = False


class MyBookingOut(BaseModel):
    """A member's booking joined with its session (self-service, member role)."""

    booking_id: str
    status: str
    class_session: ClassSessionOut
