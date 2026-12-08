from __future__ import annotations

import copy
import json
import os
import tempfile
import threading
from pathlib import Path
from typing import Any, Callable


class DuplicateRecordError(ValueError):
    """Raised when a unique constraint is violated in the mock store."""


class RecordNotFoundError(KeyError):
    """Raised when a requested record ID does not exist."""


class MockDatabaseStore:
    """
    Standalone, thread-safe in-memory document store with optional JSON file persistence.
    Returns deep copies on read/write so callers cannot mutate internal state by reference.
    """

    COLLECTIONS = ("agencies", "scam_reports", "verification_logs")

    def __init__(
        self,
        persist_path: str | Path | None = None,
        seed_loader: Callable[[], dict[str, dict[str, dict[str, Any]]]] | None = None,
    ) -> None:
        self._lock = threading.RLock()
        self._persist_path = Path(persist_path) if persist_path else None
        self._seed_loader = seed_loader
        self._data: dict[str, dict[str, dict[str, Any]]] = self._empty_state()
        self._initialize()

    def _empty_state(self) -> dict[str, dict[str, dict[str, Any]]]:
        return {name: {} for name in self.COLLECTIONS}

    def _initialize(self) -> None:
        with self._lock:
            if self._persist_path and self._persist_path.exists():
                raw = json.loads(self._persist_path.read_text(encoding="utf-8"))
                self._data = {
                    name: dict(raw.get(name, {})) for name in self.COLLECTIONS
                }
            elif self._seed_loader:
                self._data = self._seed_loader()
                self._flush()

    def _flush(self) -> None:
        if not self._persist_path:
            return
        self._persist_path.parent.mkdir(parents=True, exist_ok=True)
        # Atomic write to prevent corrupting JSON on concurrent requests or crashes
        fd, tmp_path = tempfile.mkstemp(
            dir=str(self._persist_path.parent), suffix=".tmp"
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
                json.dump(self._data, tmp_file, indent=2, ensure_ascii=False)
            os.replace(tmp_path, self._persist_path)
        except Exception:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
            raise

    def reset(self, reseed: bool = True) -> None:
        """Reset all collections—ideal for deterministic QA and pytest fixtures."""
        with self._lock:
            self._data = (
                self._seed_loader()
                if (reseed and self._seed_loader)
                else self._empty_state()
            )
            self._flush()

    def snapshot(self) -> dict[str, dict[str, dict[str, Any]]]:
        with self._lock:
            return copy.deepcopy(self._data)

    def insert(
        self,
        collection: str,
        record: dict[str, Any],
        unique_fields: tuple[str, ...] = (),
    ) -> dict[str, Any]:
        with self._lock:
            bucket = self._data[collection]
            rec_id = record["id"]
            if rec_id in bucket:
                raise DuplicateRecordError(f"Duplicate id '{rec_id}' in {collection}")

            for field_name in unique_fields:
                value = record.get(field_name)
                if value is None:
                    continue
                normalized = str(value).strip().lower()
                for existing in bucket.values():
                    existing_val = existing.get(field_name)
                    if existing_val is not None and str(existing_val).strip().lower() == normalized:
                        raise DuplicateRecordError(
                            f"Duplicate {field_name}='{value}' in {collection}"
                        )

            stored = copy.deepcopy(record)
            bucket[rec_id] = stored
            self._flush()
            return copy.deepcopy(stored)

    def get(self, collection: str, record_id: str) -> dict[str, Any] | None:
        with self._lock:
            item = self._data[collection].get(record_id)
            return copy.deepcopy(item) if item is not None else None

    def list_all(
        self,
        collection: str,
        predicate: Callable[[dict[str, Any]], bool] | None = None,
        sort_key: str = "created_at",
        descending: bool = True,
        limit: int | None = None,
        offset: int = 0,
    ) -> list[dict[str, Any]]:
        with self._lock:
            items = list(self._data[collection].values())
            if predicate:
                items = [item for item in items if predicate(item)]
            items.sort(key=lambda item: item.get(sort_key, ""), reverse=descending)
            if offset:
                items = items[offset:]
            if limit is not None:
                items = items[:limit]
            return copy.deepcopy(items)

    def update(
        self,
        collection: str,
        record_id: str,
        updates: dict[str, Any],
    ) -> dict[str, Any]:
        with self._lock:
            bucket = self._data[collection]
            if record_id not in bucket:
                raise RecordNotFoundError(f"{collection}:{record_id} not found")
            bucket[record_id].update(copy.deepcopy(updates))
            self._flush()
            return copy.deepcopy(bucket[record_id])

    def delete(self, collection: str, record_id: str) -> bool:
        with self._lock:
            bucket = self._data[collection]
            if record_id not in bucket:
                return False
            del bucket[record_id]
            self._flush()
            return True