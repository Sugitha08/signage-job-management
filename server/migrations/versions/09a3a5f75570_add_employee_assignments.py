"""add employee assignments

Revision ID: 09a3a5f75570
Revises: 
Create Date: 2026-12-25 00:53:04.582497

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '09a3a5f75570'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("job_orders", recreate="always") as batch_op:

        batch_op.add_column(
            sa.Column("recce_employee_id", sa.Integer(), nullable=True)
        )

        batch_op.create_foreign_key(
            "fk_job_orders_recce_employee",
            "employees",
            ["recce_employee_id"],
            ["id"]
        )


def downgrade() -> None:
    with op.batch_alter_table("job_orders", recreate="always") as batch_op:

        batch_op.drop_constraint(
            "fk_job_orders_recce_employee",
            type_="foreignkey"
        )

        batch_op.drop_column("recce_employee_id")
