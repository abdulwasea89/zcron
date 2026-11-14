"""Shared response schemas."""

from __future__ import annotations

from pydantic import BaseModel


class Message(BaseModel):
    message: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    organization_id: str | None = None
    role: str | None = None


class VerifyEmailOut(BaseModel):
    """Email verified: a session on the owner's locked setup workspace."""

    message: str
    access_token: str
    refresh_token: str
    organization_id: str
