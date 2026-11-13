"""Staff notes on a member, shown in the member activity timeline.

Notes are append-only so the timeline stays a trustworthy record of what staff
knew and when; a correction is a new note. Only roles holding MANAGE_MEMBERS
read or write them because notes can contain sensitive context.
"""

from __future__ import annotations

from sqlalchemy import UniqueConstraint
from sqlmodel import Field

from app.models.base import TimestampModel, UUIDModel


class MemberNote(UUIDModel, TimestampModel, table=True):
    __tablename__ = "member_notes"
    __table_args__ = (
        UniqueConstraint("organization_id", "author_user_id", "idempotency_key", name="uq_member_note_idempotency"),
    )

    organization_id: str = Field(index=True, foreign_key="organizations.id")
    member_id: str = Field(index=True, foreign_key="organization_members.id")
    author_user_id: str = Field(foreign_key="users.id")
    body: str = Field(max_length=2000)
    idempotency_key: str | None = Field(default=None, max_length=128)
