"""Add per-workspace briefing schedule preferences."""

from alembic import op
import sqlalchemy as sa

revision = "c9e4a2b8d7f1"
down_revision = "b8d3f1a9c4e2"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("organization_members", sa.Column("daily_brief_time", sa.Integer(), nullable=False, server_default="540"))
    op.add_column("organization_members", sa.Column("daily_brief_days", sa.Integer(), nullable=False, server_default="127"))


def downgrade():
    op.drop_column("organization_members", "daily_brief_days")
    op.drop_column("organization_members", "daily_brief_time")
