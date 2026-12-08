# backend/mock_db/__main__.py
"""Run standalone: `python -m mock_db status` or `python -m mock_db reset`."""
import json
import os
import sys

from .seed import build_seed_data
from .store import MockDatabaseStore


def main() -> None:
    db_path = os.getenv("MOCK_DB_PATH", "mock_db/data/mock_db.json")
    store = MockDatabaseStore(persist_path=db_path, seed_loader=build_seed_data)
    command = sys.argv[1] if len(sys.argv) > 1 else "status"

    if command == "reset":
        store.reset(reseed=True)
        print(f"Reset and reseeded mock DB at {db_path}")
    elif command == "dump":
        print(json.dumps(store.snapshot(), indent=2))
    else:
        snap = store.snapshot()
        counts = {k: len(v) for k, v in snap.items()}
        print(f"Mock DB ({db_path}): {counts}")


if __name__ == "__main__":
    main()