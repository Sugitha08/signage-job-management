"""move services to outlets

Revision ID: 8aebb3349464
Revises: 09a3a5f75570
Create Date: 2026-12-25 09:31:45.137178

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa



# revision identifiers, used by Alembic.
revision: str = '8aebb3349464'
down_revision: Union[str, Sequence[str], None] = '09a3a5f75570'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


SERVICES = ("recce", "printing", "installation")


def upgrade():
    for name in SERVICES:
        op.add_column(
            "outlets",
            sa.Column(name, sa.Boolean(), nullable=False, server_default=sa.false()),
        )

    # Copy each job's choices to its outlets
    for name in SERVICES:
        op.execute(
            f"UPDATE outlets SET {name} = "
            f"(SELECT {name} FROM job_orders WHERE job_orders.id = outlets.job_id)"
        )

    for name in SERVICES:
        op.drop_column("job_orders", name)


def downgrade():
    for name in SERVICES:
        op.add_column(
            "job_orders",
            sa.Column(name, sa.Boolean(), nullable=False, server_default=sa.false()),
        )

    # A job gets a service if any of its outlets had it
    for name in SERVICES:
        op.execute(
            f"UPDATE job_orders SET {name} = EXISTS "
            f"(SELECT 1 FROM outlets WHERE outlets.job_id = job_orders.id "
            f"AND outlets.{name})"
        )

    for name in SERVICES:
        op.drop_column("outlets", name)
