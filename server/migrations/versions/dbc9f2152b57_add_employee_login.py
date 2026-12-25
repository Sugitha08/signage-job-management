"""add employee login

Revision ID: dbc9f2152b57
Revises: cc6c98e61623
Create Date: 2026-12-25 11:59:09.390977

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'dbc9f2152b57'
down_revision: Union[str, Sequence[str], None] = 'cc6c98e61623'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.add_column("employees", sa.Column("username", sa.String(50), nullable=True))
    op.add_column("employees", sa.Column("password_hash", sa.String(100), nullable=True))
    op.create_index("ix_employees_username", "employees", ["username"], unique=True)

def downgrade():
    op.drop_index("ix_employees_username", "employees")
    op.drop_column("employees", "password_hash")
    op.drop_column("employees", "username")
