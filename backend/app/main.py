from __future__ import annotations

import os
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import SQLModel, select
from sqlalchemy import text

from .database import init_db, get_session
from .env import (
    FRONTEND_ORIGIN,
)
from .models import Machine, PingHistory

# Response wrappers for consistent API shapes
class MachinesResponse(SQLModel):
    machines: list[Machine]

class MachineResponse(SQLModel):
    machine: Machine

class MachineHistoryResponse(SQLModel):
    history: list[PingHistory]

class CreateMachineRequest(SQLModel):
    server_name: str
    ip_address: str
    region: str
    application_name: str

class PingResponse(SQLModel):
    id: int
    status: str
    last_ping_time: Optional[datetime]
    name: str

def create_app() -> FastAPI:
    app = FastAPI(title="Machine Health Monitor API", version="0.1.0")

    # Basic CORS for local development; restrict in production as needed
    frontend_origin = FRONTEND_ORIGIN
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[frontend_origin, "*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.on_event("startup")
    async def on_startup() -> None:
        await init_db()

    @app.get("/health")
    async def health() -> str:
        return "ok"

    @app.get("/machines", response_model=MachinesResponse)
    async def list_machines(session: AsyncSession = Depends(get_session)) -> MachinesResponse:
        result = await session.execute(select(Machine))
        machines = result.scalars().all()
        return MachinesResponse(machines=list(machines))

    @app.get("/machines/{machine_id}/history", response_model=MachineHistoryResponse)
    async def machine_history(
        machine_id: int,
        since: Optional[datetime] = None,
        until: Optional[datetime] = None,
        hours: Optional[int] = None,
        session: AsyncSession = Depends(get_session)
    ) -> MachineHistoryResponse:
        result = await session.execute(select(Machine).where(Machine.id == machine_id))
        machine = result.scalar_one_or_none()
        if not machine:
            raise HTTPException(status_code=404, detail="Machine not found")
            
        # Determine time window
        window_until = until or datetime.now(timezone.utc)
        window_since = since
        if hours is not None and window_since is None:
            window_since = window_until - timedelta(hours=hours)

        stmt = select(PingHistory).where(PingHistory.machine_id == machine_id)
        if window_since is not None:
            stmt = stmt.where(PingHistory.ping_time >= window_since)
        if window_until is not None:
            stmt = stmt.where(PingHistory.ping_time <= window_until)
        stmt = stmt.order_by(PingHistory.ping_time.desc())

        result = await session.execute(stmt)
        history = result.scalars().all()
        return MachineHistoryResponse(history=list(history))

    @app.post("/ping/{machine_id}", response_model=PingResponse)
    async def ping_machine(
        machine_id: int,
        session: AsyncSession = Depends(get_session)
    ) -> PingResponse:
        # Actually ping the machine and record history
        from celery_worker.tasks import ping_and_status

        # Read machine data
        result = await session.execute(select(Machine).where(Machine.id == machine_id))
        machine = result.scalar_one_or_none()
        if not machine:
            raise HTTPException(status_code=404, detail="Machine not found")

        # Perform network I/O outside any DB transaction
        new_status = ping_and_status(machine.ip_address)

        # Persist updates
        now = datetime.now(timezone.utc)
        machine.status = new_status
        machine.last_ping_time = now
        
        # Add history record
        history = PingHistory(
            machine_id=machine_id,
            status=new_status,
            ping_time=now,
        )
        session.add(history)
        
        await session.commit()
        await session.refresh(machine)
        
        return PingResponse(
            id=machine.id,  # type: ignore[arg-type]
            status=machine.status,
            last_ping_time=machine.last_ping_time,
            name=machine.server_name,
        )

    @app.post("/machines", response_model=MachineResponse)
    async def create_machine(
        machine_data: CreateMachineRequest,
        session: AsyncSession = Depends(get_session)
    ) -> MachineResponse:
        # Create new machine
        machine = Machine(
            server_name=machine_data.server_name,
            ip_address=machine_data.ip_address,
            region=machine_data.region,
            application_name=machine_data.application_name,
            status="unknown",
            last_ping_time=None
        )
        session.add(machine)
        await session.commit()
        await session.refresh(machine)
        return MachineResponse(machine=machine)

    @app.delete("/machines/{machine_id}", response_model=None)
    async def delete_machine(
        machine_id: int,
        session: AsyncSession = Depends(get_session)
    ) -> dict[str, str]:
        # Find and delete machine
        result = await session.execute(select(Machine).where(Machine.id == machine_id))
        machine = result.scalar_one_or_none()
        if not machine:
            raise HTTPException(status_code=404, detail="Machine not found")

        # Delete associated history records first
        await session.execute(text("DELETE FROM pinghistory WHERE machine_id = :machine_id"), {"machine_id": machine_id})
        
        # Delete the machine
        await session.delete(machine)
        await session.commit()
        
        return {"message": "Machine deleted successfully"}

    return app

app = create_app()


