
"""add user preferences

Revision ID: 9d2c7a4b1e60
Revises: 852824a5ef34
"""

from alembic import op
import sqlalchemy as sa


revision = "9d2c7a4b1e60"
down_revision = "852824a5ef34"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column(
            "notifications",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
    )

    op.add_column(
        "users",
        sa.Column(
            "email_notifications",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )

    op.add_column(
        "users",
        sa.Column(
            "compact_mode",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )

    op.add_column(
        "users",
        sa.Column(
            "confirm_actions",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
    )


def downgrade():
    op.drop_column("users", "confirm_actions")
    op.drop_column("users", "compact_mode")
    op.drop_column("users", "email_notifications")
    op.drop_column("users", "notifications")
