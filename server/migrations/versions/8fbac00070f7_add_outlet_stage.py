"""add outlet stage

Revision ID: 8fbac00070f7
Revises: 8aebb3349464
Create Date: 2026-12-25 09:43:16.723261

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8fbac00070f7'
down_revision: Union[str, Sequence[str], None] = '8aebb3349464'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.add_column("outlets", sa.Column("stage", sa.String(20), nullable=True))

def downgrade():
    op.drop_column("outlets", "stage")
