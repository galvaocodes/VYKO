"""Add account-scoped wellness records and synchronization versions."""
from alembic import op
import sqlalchemy as sa

revision = "d5e24bb4e713"
down_revision = "b28371e61d42"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "wellness_states",
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("generation", sa.Integer(), nullable=False),
        sa.Column("revision", sa.Integer(), nullable=False),
    )
    op.create_table(
        "wellness_records",
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("area", sa.String(16), primary_key=True),
        sa.Column("key", sa.String(220), primary_key=True),
        sa.Column("revision", sa.Integer(), nullable=False),
        sa.Column("created_revision", sa.Integer(), nullable=False),
        sa.Column("value", sa.JSON(none_as_null=True)),
    )
    op.create_index("ix_wellness_records_revision", "wellness_records", ["user_id", "area", "revision"])


def downgrade():
    op.drop_index("ix_wellness_records_revision", table_name="wellness_records")
    op.drop_table("wellness_records")
    op.drop_table("wellness_states")
