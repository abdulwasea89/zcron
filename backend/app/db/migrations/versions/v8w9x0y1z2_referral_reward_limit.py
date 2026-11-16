"""Referral program: cap rewards per member per month or year.

Revision ID: v8w9x0y1z2
Revises: t7u8v9w0x1y2
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op
import sqlalchemy as sa


revision: str = "v8w9x0y1z2"
down_revision: str | None = "t7u8v9w0x1y2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("referral_programs", sa.Column("reward_limit", sa.Integer(), nullable=True))
    op.add_column("referral_programs", sa.Column("reward_limit_period", sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column("referral_programs", "reward_limit_period")
    op.drop_column("referral_programs", "reward_limit")
