"""Store one planned task per account and day."""
from alembic import op
import sqlalchemy as sa

revision = "b28371e61d42"
down_revision = "9d2c7a4b1e60"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "daily_priorities",
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("task_id", sa.Uuid(), sa.ForeignKey("tasks.id", ondelete="SET NULL"), nullable=True),
    )


def downgrade():
    op.drop_table("daily_priorities")
