"""Production entrypoint: serves FastAPI, built React frontend, and runs startup scraper."""
import os
import subprocess
import sys
import threading
from pathlib import Path

from fastapi.staticfiles import StaticFiles

from main import app  # Keeps all /api/v1/* routes intact

BACKEND_DIR = Path(__file__).parent
FRONTEND_DIR = Path(os.getenv('FRONTEND_DIST', '/app/frontend_dist'))
SCRAPER_SCRIPT = BACKEND_DIR / 'scraper.py'


def _run_scraper_in_background() -> None:
    if not SCRAPER_SCRIPT.is_file():
        print(f'[startup] Scraper not found at {SCRAPER_SCRIPT}, skipping.')
        return
    try:
        print('[startup] Running scraper.py to refresh agency statuses...')
        subprocess.run(
            [sys.executable, str(SCRAPER_SCRIPT)],
            cwd=str(BACKEND_DIR),
            check=True,
            timeout=240,
        )
        print('[startup] Scraper finished updating shield.db.')
    except Exception as exc:
        print(f'[startup] Scraper failed ({exc}); continuing with existing shield.db.')


threading.Thread(target=_run_scraper_in_background, daemon=True).start()

if FRONTEND_DIR.is_dir():
    app.mount('/', StaticFiles(directory=str(FRONTEND_DIR), html=True), name='frontend')