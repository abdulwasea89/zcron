"""Rotate refresh tokens on every use.

Existing sessions start at generation 0 with no rotation time; their current
refresh token keeps working once and is replaced on its next use.
"""
from alembic import op
import sqlalchemy as sa

revision = "f5a6b7c8d9e1"
down_revision = "d7b1c3e5f901"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("auth_sessions", sa.Column("refresh_generation", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("auth_sessions", sa.Column("refresh_rotated_at", sa.DateTime(), nullable=True))


def downgrade():
    op.drop_column("auth_sessions", "refresh_rotated_at")
    op.drop_column("auth_sessions", "refresh_generation")
