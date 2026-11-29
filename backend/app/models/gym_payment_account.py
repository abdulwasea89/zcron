"""A gym's own payment-provider account (Safepay), with encrypted secrets.

Money goes straight to the gym: the platform only holds the keys needed to
start payments on the gym's behalf and to verify the provider's webhooks.
"""

from __future__ import annotations

from sqlmodel import Field, UniqueConstraint

from app.models.base import TimestampModel, UUIDModel


class GymPaymentAccount(UUIDModel, TimestampModel, table=True):
    __tablename__ = "gym_payment_accounts"
    __table_args__ = (
        UniqueConstraint("organization_id", "provider", name="uq_gym_payment_account_provider"),
    )

    organization_id: str = Field(index=True, foreign_key="organizations.id")
    provider: str = "safepay"
    environment: str = "sandbox"  # sandbox | production
    public_key: str
    secret_key_ciphertext: str
    webhook_secret_ciphertext: str
    webhook_token: str = Field(index=True, unique=True)  # identifies the gym in the webhook URL
    enabled: bool = True
