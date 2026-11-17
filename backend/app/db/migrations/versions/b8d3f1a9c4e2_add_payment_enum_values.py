"""Add payment values used by the current application."""

from alembic import op

revision = "b8d3f1a9c4e2"
down_revision = "a7c2e9f4b6d1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        for value in ("DAY_PASS", "SPACE", "TUITION"):
            op.execute(f"ALTER TYPE paymentkind ADD VALUE IF NOT EXISTS '{value}'")
        op.execute("ALTER TYPE paymentmethod ADD VALUE IF NOT EXISTS 'INVOICE'")


def downgrade() -> None:
    # PostgreSQL cannot remove enum values without replacing the type.
    pass
