"""add recce fields

Revision ID: cc6c98e61623
Revises: 8fbac00070f7
Create Date: 2026-12-25 10:06:22.597984

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'cc6c98e61623'
down_revision: Union[str, Sequence[str], None] = '8fbac00070f7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade():
    op.add_column("outlets", sa.Column("recce_submitted", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("product_items", sa.Column("photo_url", sa.String(255), nullable=True))

def downgrade():
    op.drop_column("product_items", "photo_url")
    op.drop_column("outlets", "recce_submitted")