from __future__ import annotations

from typing import Protocol

from .models import (
    AgencyRecord,
    ScamReportRecord,
    VerificationLogRecord,
    utc_now_iso,
)
from .store import MockDatabaseStore


# ---------- Contracts (Ports) ----------

class AgencyRepository(Protocol):
    def get_by_id(self, agency_id: str) -> AgencyRecord | None: ...
    def get_by_rl_number(self, rl_number: str) -> AgencyRecord | None: ...
    def search(self, query: str = "", status: str | None = None, limit: int = 50) -> list[AgencyRecord]: ...
    def create(self, record: AgencyRecord) -> AgencyRecord: ...


class ScamReportRepository(Protocol):
    def get_by_id(self, report_id: str) -> ScamReportRecord | None: ...
    def list_reports(
        self,
        status: str | None = None,
        category: str | None = None,
        phone: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[ScamReportRecord]: ...
    def create(self, record: ScamReportRecord) -> ScamReportRecord: ...
    def update_status(self, report_id: str, status: str) -> ScamReportRecord: ...


class VerificationLogRepository(Protocol):
    def list_recent(self, limit: int = 25) -> list[VerificationLogRecord]: ...
    def create(self, record: VerificationLogRecord) -> VerificationLogRecord: ...


# ---------- Mock Implementations (Adapters) ----------

class MockAgencyRepository:
    def __init__(self, store: MockDatabaseStore) -> None:
        self._store = store

    def get_by_id(self, agency_id: str) -> AgencyRecord | None:
        raw = self._store.get("agencies", agency_id)
        return AgencyRecord(**raw) if raw else None

    def get_by_rl_number(self, rl_number: str) -> AgencyRecord | None:
        needle = rl_number.strip().lower()
        matches = self._store.list_all(
            "agencies",
            predicate=lambda item: item.get("rl_number", "").strip().lower() == needle,
            limit=1,
        )
        return AgencyRecord(**matches[0]) if matches else None

    def search(
        self, query: str = "", status: str | None = None, limit: int = 50
    ) -> list[AgencyRecord]:
        q = query.strip().lower()

        def _matches(item: dict) -> bool:
            if status and item.get("status") != status:
                return False
            if not q:
                return True
            haystack = " ".join(
                filter(
                    None,
                    [
                        item.get("name"),
                        item.get("rl_number"),
                        item.get("contact_phone"),
                        item.get("address"),
                    ],
                )
            ).lower()
            return q in haystack

        rows = self._store.list_all("agencies", predicate=_matches, limit=limit)
        return [AgencyRecord(**row) for row in rows]

    def create(self, record: AgencyRecord) -> AgencyRecord:
        saved = self._store.insert(
            "agencies", record.to_dict(), unique_fields=("rl_number",)
        )
        return AgencyRecord(**saved)


class MockScamReportRepository:
    def __init__(self, store: MockDatabaseStore) -> None:
        self._store = store

    def get_by_id(self, report_id: str) -> ScamReportRecord | None:
        raw = self._store.get("scam_reports", report_id)
        return ScamReportRecord(**raw) if raw else None

    def list_reports(
        self,
        status: str | None = None,
        category: str | None = None,
        phone: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> list[ScamReportRecord]:
        normalized_phone = phone.strip() if phone else None

        def _matches(item: dict) -> bool:
            if status and item.get("status") != status:
                return False
            if category and item.get("category") != category:
                return False
            if normalized_phone and item.get("suspect_phone") != normalized_phone:
                return False
            return True

        rows = self._store.list_all(
            "scam_reports", predicate=_matches, limit=limit, offset=offset
        )
        return [ScamReportRecord(**row) for row in rows]

    def create(self, record: ScamReportRecord) -> ScamReportRecord:
        saved = self._store.insert("scam_reports", record.to_dict())
        return ScamReportRecord(**saved)

    def update_status(self, report_id: str, status: str) -> ScamReportRecord:
        updated = self._store.update(
            "scam_reports",
            report_id,
            {"status": status, "updated_at": utc_now_iso()},
        )
        return ScamReportRecord(**updated)


class MockVerificationLogRepository:
    def __init__(self, store: MockDatabaseStore) -> None:
        self._store = store

    def list_recent(self, limit: int = 25) -> list[VerificationLogRecord]:
        rows = self._store.list_all("verification_logs", limit=limit)
        return [VerificationLogRecord(**row) for row in rows]

    def create(self, record: VerificationLogRecord) -> VerificationLogRecord:
        saved = self._store.insert("verification_logs", record.to_dict())
        return VerificationLogRecord(**saved)