"""Seed default compute plans

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-06
"""
import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    plans_table = sa.table(
        "plans",
        sa.column("id", sa.UUID),
        sa.column("name", sa.String),
        sa.column("vcpu", sa.Integer),
        sa.column("ram_gb", sa.Integer),
        sa.column("disk_gb", sa.Integer),
        sa.column("price_per_hour", sa.Numeric),
    )
    op.bulk_insert(
        plans_table,
        [
            {
                "id": uuid.uuid4(),
                "name": "standard-1",
                "vcpu": 1,
                "ram_gb": 2,
                "disk_gb": 25,
                "price_per_hour": 0.0150,
            },
            {
                "id": uuid.uuid4(),
                "name": "standard-2",
                "vcpu": 2,
                "ram_gb": 4,
                "disk_gb": 50,
                "price_per_hour": 0.0300,
            },
            {
                "id": uuid.uuid4(),
                "name": "standard-4",
                "vcpu": 4,
                "ram_gb": 8,
                "disk_gb": 100,
                "price_per_hour": 0.0600,
            },
        ],
    )


def downgrade() -> None:
    op.execute("DELETE FROM plans WHERE name IN ('standard-1', 'standard-2', 'standard-4')")
