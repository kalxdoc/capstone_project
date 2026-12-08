from __future__ import annotations

from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:10]}"


@dataclass
class AgencyRecord:
    rl_number: str
    name: str
    status: str = "verified"  # verified | suspended | revoked | unverified
    country_focus: list[str] = field(default_factory=list)
    contact_phone: str | None = None
    address: str | None = None
    id: str = field(default_factory=lambda: new_id("agn"))
    created_at: str = field(default_factory=utc_now_iso)
    updated_at: str = field(default_factory=utc_now_iso)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class ScamReportRecord:
    title: str
    category: str  # fake_visa | overcharging | unregistered_agent | contract_fraud
    description: str
    suspect_name: str | None = None
    suspect_phone: str | None = None
    rl_number: str | None = None
    destination_country: str | None = None
    severity: str = "medium"  # low | medium | high | critical
    status: str = "pending"  # pending | under_review | confirmed | dismissed
    evidence_urls: list[str] = field(default_factory=list)
    id: str = field(default_factory=lambda: new_id("rep"))
    created_at: str = field(default_factory=utc_now_iso)
    updated_at: str = field(default_factory=utc_now_iso)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class VerificationLogRecord:
    check_type: str  # agency | visa | job_offer | phone
    query_value: str
    risk_level: str  # low | medium | high
    risk_score: int  # 0-100
    summary: str
    flags: list[str] = field(default_factory=list)
    id: str = field(default_factory=lambda: new_id("chk"))
    created_at: str = field(default_factory=utc_now_iso)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)