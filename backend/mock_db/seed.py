from __future__ import annotations

from typing import Any

from .models import AgencyRecord, ScamReportRecord, VerificationLogRecord


def build_seed_data() -> dict[str, dict[str, dict[str, Any]]]:
    """Deterministic fixtures so manual QA and automated tests share known IDs."""
    agencies = [
        AgencyRecord(
            id="agn_seed_001",
            rl_number="RL-1042",
            name="Dhaka Global Overseas Ltd.",
            status="verified",
            country_focus=["Saudi Arabia", "UAE", "Qatar"],
            contact_phone="+8801711000101",
            address="Purana Paltan, Dhaka",
            created_at="2026-01-10T09:00:00+00:00",
            updated_at="2026-01-10T09:00:00+00:00",
        ),
        AgencyRecord(
            id="agn_seed_002",
            rl_number="RL-2088",
            name="QuickFly Manpower Services",
            status="suspended",
            country_focus=["Malaysia", "Oman"],
            contact_phone="+8801811000202",
            address="Fakirapool, Dhaka",
            created_at="2026-02-14T11:30:00+00:00",
            updated_at="2026-03-01T14:00:00+00:00",
        ),
        AgencyRecord(
            id="agn_seed_003",
            rl_number="RL-9999",
            name="Horizon Fake Recruiters",
            status="revoked",
            country_focus=["Italy", "Romania"],
            contact_phone="+8801911000303",
            address="Unknown",
            created_at="2026-03-05T08:15:00+00:00",
            updated_at="2026-04-02T10:00:00+00:00",
        ),
    ]

    reports = [
        ScamReportRecord(
            id="rep_seed_001",
            title="Advance fee demanded for fake Europe work permit",
            category="fake_visa",
            description="Agent asked for 450,000 BDT cash before providing any verifiable visa reference.",
            suspect_name="Broker X",
            suspect_phone="+8801911000303",
            rl_number="RL-9999",
            destination_country="Italy",
            severity="high",
            status="confirmed",
            created_at="2026-04-12T12:00:00+00:00",
            updated_at="2026-04-13T09:00:00+00:00",
        ),
        ScamReportRecord(
            id="rep_seed_002",
            title="Excessive migration fee above government cap",
            category="overcharging",
            description="Charged double the approved migration cost with no official receipt.",
            suspect_name="QuickFly Sub-Agent",
            suspect_phone="+8801811000202",
            rl_number="RL-2088",
            destination_country="Malaysia",
            severity="medium",
            status="under_review",
            created_at="2026-05-01T15:45:00+00:00",
            updated_at="2026-05-01T15:45:00+00:00",
        ),
    ]

    logs = [
        VerificationLogRecord(
            id="chk_seed_001",
            check_type="agency",
            query_value="RL-1042",
            risk_level="low",
            risk_score=12,
            summary="Active verified recruiting license with no confirmed scam reports.",
            flags=[],
            created_at="2026-05-10T10:00:00+00:00",
        ),
        VerificationLogRecord(
            id="chk_seed_002",
            check_type="phone",
            query_value="+8801911000303",
            risk_level="high",
            risk_score=92,
            summary="Phone number matches a confirmed fake-visa scam report and revoked agency.",
            flags=["revoked_agency_match", "confirmed_scam_report"],
            created_at="2026-05-11T14:20:00+00:00",
        ),
    ]

    return {
        "agencies": {item.id: item.to_dict() for item in agencies},
        "scam_reports": {item.id: item.to_dict() for item in reports},
        "verification_logs": {item.id: item.to_dict() for item in logs},
    }