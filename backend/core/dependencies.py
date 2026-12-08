from __future__ import annotations

import os
from functools import lru_cache
from typing import Annotated

from fastapi import Depends

from mock_db import (
    AgencyRepository,
    MockAgencyRepository,
    MockDatabaseStore,
    MockScamReportRepository,
    MockVerificationLogRepository,
    ScamReportRepository,
    VerificationLogRepository,
    build_seed_data,
)


@lru_cache(maxsize=1)
def get_mock_store() -> MockDatabaseStore:
    persist_path = os.getenv("MOCK_DB_PATH")  # None = pure in-memory; set path for JSON persistence
    return MockDatabaseStore(persist_path=persist_path, seed_loader=build_seed_data)


def get_agency_repo(
    store: Annotated[MockDatabaseStore, Depends(get_mock_store)],
) -> AgencyRepository:
    return MockAgencyRepository(store)


def get_scam_report_repo(
    store: Annotated[MockDatabaseStore, Depends(get_mock_store)],
) -> ScamReportRepository:
    return MockScamReportRepository(store)


def get_verification_log_repo(
    store: Annotated[MockDatabaseStore, Depends(get_mock_store)],
) -> VerificationLogRepository:
    return MockVerificationLogRepository(store)