from __future__ import annotations

import platform
import socket
import subprocess
from datetime import datetime, timezone, timedelta
from typing import List, Tuple
from concurrent.futures import ThreadPoolExecutor, as_completed

import asyncio
from sqlalchemy import text, delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.database import async_session
from app.models import Machine, PingHistory
from celery_worker.celery_app import celery_app


def _ping_host(ip_address: str, timeout_seconds: int = 1) -> bool:
    """Return True if host responds to a single ICMP echo request.

    Uses the system 'ping' utility for reliability inside containers.
    Falls back to a short TCP connect to port 80 if 'ping' is unavailable.
    """
    system = platform.system().lower()
    try:
        if system == "windows":
            # -n count, -w timeout(ms)
            cmd = ["ping", "-n", "1", "-w", str(timeout_seconds * 1000), ip_address]
        else:
            # -c count, -W timeout(s) wait per reply
            # Removed -w deadline since it can mask actual timeouts
            cmd = ["ping", "-c", "1", "-W", str(timeout_seconds), ip_address]
        
        # Capture output to check for timeouts
        result = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=False,
        )
        
        # Check both return code and output for timeout indicators
        if result.returncode != 0:
            return False
            
        output = result.stdout.lower()

        print("ping_host for %s output: %s" % (ip_address, output))
        # Check for common timeout indicators in ping output
        timeout_indicators = [
            "request timeout",
            "100% packet loss",
            "0 received",
            "destination host unreachable"
        ]
        return not any(indicator in output for indicator in timeout_indicators)
    except FileNotFoundError:
        # Fallback: attempt short TCP connects to common/service ports
        from app.env import TCP_PROBE_PORTS
        candidate_ports = TCP_PROBE_PORTS
        for port in candidate_ports:
            try:
                with socket.create_connection((ip_address, port), timeout=timeout_seconds):
                    return True
            except OSError:
                continue
        return False


def ping_and_status(ip_address: str) -> str:
    """Determine machine status by actually pinging the IP address.

    Returns 'online' if reachable, otherwise 'offline'.
    """
    is_reachable = _ping_host(ip_address)
    return "online" if is_reachable else "offline"


async def _async_ping_all_machines(max_workers: int = 32) -> int:
    """Async implementation of ping_all_machines."""
    # Step 1: Read machine ids and IPs
    async with async_session() as session:
        result = await session.execute(select(Machine.id, Machine.ip_address, Machine.status))
        machine_infos = [(row[0], row[1], row[2]) for row in result.all()]

    if not machine_infos:
        return 0

    # Step 2: Ping concurrently using ThreadPoolExecutor
    results: List[Tuple[int, str, datetime]] = []
    now = datetime.now(timezone.utc)
    
    # Create a loop for running blocking operations in threads
    loop = asyncio.get_event_loop()
    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        # Create futures for all ping operations
        futures = []
        for mid, ip, _ in machine_infos:
            future = loop.run_in_executor(executor, ping_and_status, ip)
            futures.append((future, mid))
        
        # Wait for all futures to complete
        for future, mid in futures:
            try:
                new_status = await future
            except Exception:
                new_status = "offline"
            
            print(f"Machine {mid} is {new_status}")
            results.append((mid, new_status, now))

    if not results:
        return 0

    # Step 3: Bulk update and insert in a single transaction
    # Convert to raw SQL for better performance with asyncpg
    update_stmt = text("""
        UPDATE machine 
        SET status = :status, 
            last_ping_time = :last_ping_time 
        WHERE id = :id
    """)
    
    insert_stmt = text("""
        INSERT INTO pinghistory (machine_id, status, ping_time)
        VALUES (:machine_id, :status, :ping_time)
    """)

    # Execute all updates in a single transaction
    async with async_session() as session:
        async with session.begin():
            # Batch the updates for better performance
            await session.execute(
                update_stmt,
                [{"id": mid, "status": status, "last_ping_time": ts} for mid, status, ts in results]
            )
            await session.execute(
                insert_stmt,
                [{"machine_id": mid, "status": status, "ping_time": ts} for mid, status, ts in results]
            )

    return len(results)

@celery_app.task(name="ping_all_machines_task")
def ping_all_machines_task(max_workers: int = 32) -> int:
    """Ping machines in parallel (thread pool) and update DB in bulk.
    
    This is a synchronous wrapper around the async implementation.
    Returns the number of machines processed.
    """
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        return loop.run_until_complete(_async_ping_all_machines(max_workers))
    finally:
        loop.close()


async def _async_cleanup_old_ping_history(days: int = 7) -> int:
    """Async implementation of cleanup_old_ping_history."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    
    # Use raw SQL for better performance with asyncpg
    stmt = text("""
        DELETE FROM pinghistory 
        WHERE ping_time < :cutoff
        RETURNING id
    """)
    
    # Execute in a transaction
    async with async_session() as session:
        async with session.begin():
            result = await session.execute(stmt, {"cutoff": cutoff})
            deleted = len(result.all())
            
    return deleted

@celery_app.task(name="cleanup_old_ping_history_task")
def cleanup_old_ping_history_task(days: int = 7) -> int:
    """Delete PingHistory rows older than the configured retention window.
    
    This is a synchronous wrapper around the async implementation.
    Returns the number of rows deleted.
    """
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        return loop.run_until_complete(_async_cleanup_old_ping_history(days))
    finally:
        loop.close()
