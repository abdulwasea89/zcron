"""Add repeating briefing interval."""
from alembic import op
import sqlalchemy as sa

revision = "d7b1c3e5f901"
down_revision = "c9e4a2b8d7f1"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("organization_members", sa.Column("daily_brief_interval", sa.Integer(), nullable=False, server_default="0"))


def downgrade():
    op.drop_column("organization_members", "daily_brief_interval")
