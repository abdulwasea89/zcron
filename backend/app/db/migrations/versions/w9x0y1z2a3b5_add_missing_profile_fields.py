"""Add profile and task fields used by current application models."""

from alembic import op
import sqlalchemy as sa

revision = "w9x0y1z2a3b5"
down_revision = "v8w9x0y1z2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    gender = sa.Enum("MALE", "FEMALE", "OTHER", name="gender")
    if op.get_bind().dialect.name == "postgresql":
        gender.create(op.get_bind(), checkfirst=True)
    for name in ("cnic", "phone", "occupation", "education", "address", "city", "emergency_contact", "last_org_id"):
        op.add_column("users", sa.Column(name, sa.String(), nullable=True))
    op.add_column("users", sa.Column("date_of_birth", sa.Date(), nullable=True))
    op.add_column("users", sa.Column("gender", gender, nullable=True))
    op.create_index("ix_users_cnic", "users", ["cnic"])
    op.add_column("organization_members", sa.Column("display_name", sa.String(), nullable=True))
    op.add_column("tasks", sa.Column("description", sa.String(), nullable=True))


def downgrade() -> None:
    op.drop_column("tasks", "description")
    op.drop_column("organization_members", "display_name")
    op.drop_index("ix_users_cnic", table_name="users")
    for name in ("gender", "date_of_birth", "last_org_id", "emergency_contact", "city", "address", "education", "occupation", "phone", "cnic"):
        op.drop_column("users", name)
    if op.get_bind().dialect.name == "postgresql":
        sa.Enum(name="gender").drop(op.get_bind(), checkfirst=True)
