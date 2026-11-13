"""Add append-only staff notes on members."""
from alembic import op
import sqlalchemy as sa

revision = "s6t7u8v9w0x1"
down_revision = "o3p4q5r6s7t8"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "member_notes",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("organization_id", sa.String(), sa.ForeignKey("organizations.id"), nullable=False),
        sa.Column("member_id", sa.String(), sa.ForeignKey("organization_members.id"), nullable=False),
        sa.Column("author_user_id", sa.String(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("body", sa.String(2000), nullable=False),
        sa.Column("idempotency_key", sa.String(128), nullable=True),
        sa.UniqueConstraint("organization_id", "author_user_id", "idempotency_key", name="uq_member_note_idempotency"),
    )
    for column in ("id", "organization_id", "member_id"):
        op.create_index(f"ix_member_notes_{column}", "member_notes", [column])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE member_notes ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE member_notes FORCE ROW LEVEL SECURITY")
        op.execute(
            "CREATE POLICY acron_tenant_scope ON member_notes FOR ALL "
            "USING (current_setting('app.rls_bypass', true) = 'on' OR "
            "organization_id::text = nullif(current_setting('app.organization_id', true), '')) "
            "WITH CHECK (current_setting('app.rls_bypass', true) = 'on' OR "
            "organization_id::text = nullif(current_setting('app.organization_id', true), ''))"
        )


def downgrade():
    op.drop_table("member_notes")
