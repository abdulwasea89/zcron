"""Safepay: per-gym payment accounts and provider references on payments."""
from alembic import op
import sqlalchemy as sa

revision = "g1b2c3d4e5f6"
down_revision = "f5a6b7c8d9e1"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "gym_payment_accounts",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.Column("organization_id", sa.String(), sa.ForeignKey("organizations.id"), nullable=False),
        sa.Column("provider", sa.String(), nullable=False),
        sa.Column("environment", sa.String(), nullable=False),
        sa.Column("public_key", sa.String(), nullable=False),
        sa.Column("secret_key_ciphertext", sa.String(), nullable=False),
        sa.Column("webhook_secret_ciphertext", sa.String(), nullable=False),
        sa.Column("webhook_token", sa.String(), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False),
        sa.UniqueConstraint("organization_id", "provider", name="uq_gym_payment_account_provider"),
    )
    op.create_index("ix_gym_payment_accounts_id", "gym_payment_accounts", ["id"])
    op.create_index("ix_gym_payment_accounts_organization_id", "gym_payment_accounts", ["organization_id"])
    op.create_index("ix_gym_payment_accounts_webhook_token", "gym_payment_accounts", ["webhook_token"], unique=True)
    op.add_column("payments", sa.Column("provider", sa.String(), nullable=True))
    op.add_column("payments", sa.Column("provider_reference", sa.String(), nullable=True))
    op.add_column("payments", sa.Column("provider_error", sa.String(), nullable=True))
    op.create_index("ix_payments_provider_reference", "payments", ["provider_reference"], unique=True)
    if op.get_bind().dialect.name == "postgresql":
        op.execute("ALTER TABLE gym_payment_accounts ENABLE ROW LEVEL SECURITY")
        op.execute("ALTER TABLE gym_payment_accounts FORCE ROW LEVEL SECURITY")
        op.execute(
            "CREATE POLICY acron_tenant_scope ON gym_payment_accounts FOR ALL "
            "USING (current_setting('app.rls_bypass', true) = 'on' OR "
            "organization_id::text = nullif(current_setting('app.organization_id', true), '')) "
            "WITH CHECK (current_setting('app.rls_bypass', true) = 'on' OR "
            "organization_id::text = nullif(current_setting('app.organization_id', true), ''))"
        )


def downgrade():
    op.drop_index("ix_payments_provider_reference", "payments")
    op.drop_column("payments", "provider_error")
    op.drop_column("payments", "provider_reference")
    op.drop_column("payments", "provider")
    op.drop_table("gym_payment_accounts")
