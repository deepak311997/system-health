"""sqlite setup and initial data

Revision ID: 0001_sqlite_setup
Revises: 
Create Date: 2025-08-13 00:00:00.000000
"""
from __future__ import annotations

from pathlib import Path
from alembic import op
import sqlalchemy as sa
from sqlalchemy import text

# revision identifiers, used by Alembic.
revision = "0001_sqlite_setup"
down_revision = None
branch_labels = None
depends_on = None

def upgrade() -> None:
    # Create tables with SQLite-compatible settings
    op.create_table(
        "machine",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("region", sa.String(), nullable=False),
        sa.Column("application_name", sa.String(), nullable=False),
        sa.Column("server_name", sa.String(), nullable=False),
        sa.Column("ip_address", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False, server_default="offline"),
        sa.Column("last_ping_time", sa.DateTime(), nullable=True)
    )
    
    # Create indices
    op.create_index("ix_machine_region", "machine", ["region"])
    op.create_index("ix_machine_application_name", "machine", ["application_name"])
    op.create_index("ix_machine_server_name", "machine", ["server_name"])
    op.create_index("ix_machine_ip_address", "machine", ["ip_address"])
    op.create_index("ix_machine_last_ping_time", "machine", ["last_ping_time"])

    op.create_table(
        "pinghistory",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("machine_id", sa.Integer(), sa.ForeignKey("machine.id", ondelete="CASCADE"), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("ping_time", sa.DateTime(), nullable=False)
    )
    
    op.create_index("ix_pinghistory_machine_id", "pinghistory", ["machine_id"])
    op.create_index("ix_pinghistory_ping_time", "pinghistory", ["ping_time"])

    # Load initial data if available
    data_path = Path(__file__).resolve().parents[2] / "app" / "data" / "network_ips.txt"
    if data_path.exists():
        with data_path.open("r", encoding="utf-8") as f:
            for line in f:
                parts = line.strip().split(",")
                if len(parts) == 4:  # Ensure we have all required fields
                    region, app_name, server_name, ip = parts
                    op.get_bind().execute(
                        text("""
                            INSERT INTO machine (region, application_name, server_name, ip_address, status)
                            VALUES (:region, :app_name, :server_name, :ip, 'offline')
                        """).bindparams(
                            region=region.strip(),
                            app_name=app_name.strip(),
                            server_name=server_name.strip(),
                            ip=ip.strip()
                        )
                    )

def downgrade() -> None:
    # Drop tables and their indices
    op.drop_table("pinghistory")
    op.drop_table("machine")
