"""Add encrypted staff bank accounts for payroll bank-transfer exports."""
from alembic import op
import sqlalchemy as sa

revision = "t7u8v9w0x1y2"
down_revision = "s6t7u8v9w0x1"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "staff_bank_accounts",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("organization_id", sa.String(), sa.ForeignKey("organizations.id"), nullable=False),
        sa.Column("staff_member_id", sa.String(), sa.ForeignKey("organization_members.id"), nullable=False),
        sa.Column("account_holder", sa.String(120), nullable=False),
        sa.Column("bank_name", sa.String(120), nullable=False),
        sa.Column("account_last4", sa.String(4), nullable=False),
        sa.Column("encrypted_details", sa.String(), nullable=False),
        sa.Column("updated_by", sa.String(), sa.ForeignKey("users.id"), nullable=True),
        sa.UniqueConstraint("organization_id", "staff_member_id", name="uq_staff_bank_account_member"),
    )
    for column in ("id", "organization_id", "staff_member_id"):
        op.create_index(f"ix_staff_bank_accounts_{column}", "staff_bank_accounts", [column])
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE staff_bank_accounts ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE staff_bank_accounts FORCE ROW LEVEL SECURITY")
        op.execute(
            "CREATE POLICY acron_tenant_scope ON staff_bank_accounts FOR ALL "
            "USING (current_setting('app.rls_bypass', true) = 'on' OR "
            "organization_id::text = nullif(current_setting('app.organization_id', true), '')) "
            "WITH CHECK (current_setting('app.rls_bypass', true) = 'on' OR "
            "organization_id::text = nullif(current_setting('app.organization_id', true), ''))"
        )


def downgrade():
    op.drop_table("staff_bank_accounts")
