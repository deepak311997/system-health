from __future__ import annotations

from datetime import datetime
from typing import Optional
import re
from pydantic import validator

from sqlmodel import Field, SQLModel


class Machine(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    region: str = Field(index=True, description="Environment (Production/Development/UAT)", nullable=False)
    application_name: str = Field(index=True, description="Application system name", nullable=False)
    server_name: str = Field(index=True, description="Server identifier", nullable=False)
    ip_address: str = Field(index=True, description="IPv4/IPv6 address", nullable=False)
    status: str = Field(default="offline", description="online|offline")
    last_ping_time: Optional[datetime] = Field(default=None, index=True)

    @validator("ip_address")
    def validate_ip_address(cls, v):
        # IPv4 validation pattern
        ipv4_pattern = r"^(\d{1,3}\.){3}\d{1,3}$"
        # IPv6 validation pattern
        ipv6_pattern = r"^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$"
        
        if not re.match(ipv4_pattern, v) and not re.match(ipv6_pattern, v):
            raise ValueError("Invalid IP address format")
            
        # Additional validation for IPv4 octets
        if re.match(ipv4_pattern, v):
            octets = v.split(".")
            if not all(0 <= int(octet) <= 255 for octet in octets):
                raise ValueError("IPv4 octets must be between 0 and 255")
                
        return v

    @validator("region")
    def validate_region(cls, v):
        if not v.strip():
            raise ValueError("Region cannot be empty")
        return v.strip()

    @validator("application_name")
    def validate_application_name(cls, v):
        if not v.strip():
            raise ValueError("Application name cannot be empty")
        return v.strip()

    @validator("server_name")
    def validate_server_name(cls, v):
        if not v.strip():
            raise ValueError("Server name cannot be empty")
        return v.strip()


class PingHistory(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    machine_id: int = Field(index=True, foreign_key="machine.id")
    status: str = Field(description="online|offline")
    ping_time: datetime = Field(default_factory=datetime.utcnow, index=True)


