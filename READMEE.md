# Provash Shield (প্রবাস শিল্ড)

A Bangla and English mobile web app that helps Bangladeshi migrant workers and their families check a recruiting agency, a job offer, and a Schengen visa sticker before paying any money. Capstone project.

> The visa check looks for warning signs. It is not proof of validity. Always confirm with the embassy or visa center.

## Status (update weekly)
| Feature | Status |
|---|---|
| Agency check (name and license number against registry) | Working with test data; OEP scraper ready |
| Visa sticker check (typed code lines, camera & photo OCR) | Working (camera and image upload) |
| Offer red-flag check (fees, contract terms) | Prototype screen only |
| Agent behavior quiz | Prototype in the app |
| Hosting (Docker / HTTPS) | Dockerfile ready; web deployment next |

Daily progress: see [JOURNAL.md](JOURNAL.md). Task board: see the project board linked by your team.

## How it works
1. The user enters recruiting agency details, or scans/uploads/types the two code lines (MRZ) on a visa sticker.
2. The backend matches the agency against the SQLite registry, or extracts and validates the MRZ lines (layout, check digits, dates).
3. The app returns a clear result with the reason, data source and date, and a "not proof" reminder.

## Tech stack
- **Frontend:** React 19, TypeScript 5.7, Vite 8, Tailwind CSS 4 (`pnpm`)
- **Backend:** Python 3.12, FastAPI, Uvicorn, SQLite, OpenCV, Tesseract OCR, RapidFuzz
- **Tests:** pytest, httpx

## Repository layout
```text
frontend/    React + Vite app (UI, screens, API calls)
backend/     FastAPI app (main.py, app_server.py, schemas.py, services/, tests/, scraper.py)
scripts/     Helper scripts (file length check)
Dockerfile   Multi-stage build (frontend + FastAPI + Tesseract)
AGENTS.md    Rules for AI agents and teammates
JOURNAL.md   Day-by-day work log
```
Requirements

Node.js 22 LTS + pnpm (corepack enable)

Python 3.12

Tesseract OCR (with English eng.traineddata)

Run locally (Windows PowerShell)
1. Backend (backend/)
```
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python seed_demo.py
python -m pytest -v
python -m uvicorn main:app --reload --port 8000
```
Optional — refresh OEP agency data (https://www.oep.gov.bd/agencies):
```
python scraper.py --inspect
python scraper.py
```
Windows Tesseract note: If OCR returns an Error opening data file ... eng.traineddata, point TESSDATA_PREFIX to your Tesseract tessdata folder and restart the terminal:
```
[Environment]::SetEnvironmentVariable("TESSDATA_PREFIX", "C:\Program Files\Tesseract-OCR\tessdata", "User")
```
2. Frontend (frontend/)
Open a second terminal while the backend stays running:
```
cd frontend
pnpm install
pnpm dev
```
App: http://localhost:8443 (or the Local: URL printed by Vite)

API docs: http://localhost:8000/docs

Run with Docker (Production / Web Hosting)The root Dockerfile builds the React frontend and serves both the UI and FastAPI API from a single container using app_server:app:
PowerShell 
```
docker build -t provash-shield .
docker run -p 10000:10000 provash-shield
```
Then open http://localhost:10000.
Test dataDemo agencies:
 RL9001 (active), RL9002 (cancelled), RL9003 (expired). 
 Other numbers return "not found" until the OEP snapshot is loaded. Generate sample MRZ images with python make_test_image.py or see tests/test_mrz.py.
 API summary
 ```
 Endpoint,Purpose
GET /api/v1/health,Server health check
POST /api/v1/agency/verify,Check agency name and license number
POST /api/v1/visa/mrz,Validate two typed MRZ code lines
POST /api/v1/visa/analyze,Read and validate MRZ lines from a JPEG/PNG photo (max 8 MB)
 ```
 Data sources
 Public sources only: the OEP agency list (license status and validity date), BMET published lists, and ministry announcements. Every result shows its source and snapshot date.
 Privacy and limits
 photos, passport details, and voice are processed in memory and never saved to disk.
 Results are guidance, not a guarantee. The visa check cannot verify holograms, security paper, or official government records.Do not commit .env, shield.db, or real personal datasets.
 
 Team
 Md Shafin Ahmed: Backend, API, and Dataset, hosting
 Fahim Morshed: Documentation and frontend
 Rakibul Hasan: MRZ and Image Processing
 
 RoadmapReal agency data refresh, offer red-flag check logic, evaluation on a test set, HTTPS web deployment, final report, and demo.

 ### 1. Updated `backend/requirements.txt`

This pins your direct dependencies to minimum versions matching the exact packages currently passing in your `.venv` (while avoiding strict `==` pins that can break between Windows and Linux Docker builds):

```txt
# Web API & server
fastapi>=0.163.1
uvicorn[standard]>=0.54.0
python-multipart>=0.0.34
pydantic>=2.14.3

# Image processing & MRZ OCR
opencv-python-headless>=5.1.0.95
numpy>=2.5.5
pytesseract>=0.3.13
pillow>=13.0.0

# Registry matching & OEP scraping
rapidfuzz>=3.14.6
beautifulsoup4>=4.15.0
requests>=2.34.2

# Testing
pytest>=9.2.0
httpx>=0.28.1

```

---

### 2. Updated `README.md`

This cleans up the duplicated PowerShell commands, updates the feature status and tech stack versions, adds the Windows `TESSDATA_PREFIX` fix, removes the word `"genuine"`, and documents your Docker single-service deployment:

```markdown
# Provash Shield (প্রবাস শিল্ড)

A Bangla and English mobile web app that helps Bangladeshi migrant workers and their families check a recruiting agency, a job offer, and a Schengen visa sticker before paying any money. Capstone project.

> The visa check looks for warning signs. It is not proof of validity. Always confirm with the embassy or visa center.

## Status (update weekly)
| Feature | Status |
|---|---|
| Agency check (name and license number against registry) | Working with test data; OEP scraper ready |
| Visa sticker check (typed code lines, camera & photo OCR) | Working (camera and image upload) |
| Offer red-flag check (fees, contract terms) | Prototype screen only |
| Agent behavior quiz | Prototype in the app |
| Hosting (Docker / HTTPS) | Dockerfile ready; web deployment next |

Daily progress: see [JOURNAL.md](JOURNAL.md). Task board: see the project board linked by your team.

## How it works
1. The user enters recruiting agency details, or scans/uploads/types the two code lines (MRZ) on a visa sticker.
2. The backend matches the agency against the SQLite registry, or extracts and validates the MRZ lines (layout, check digits, dates).
3. The app returns a clear result with the reason, data source and date, and a "not proof" reminder.

## Tech stack
- **Frontend:** React 19, TypeScript 5.7, Vite 8, Tailwind CSS 4 (`pnpm`)
- **Backend:** Python 3.12, FastAPI, Uvicorn, SQLite, OpenCV, Tesseract OCR, RapidFuzz
- **Tests:** pytest, httpx

## Repository layout
```text
frontend/    React + Vite app (UI, screens, API calls)
backend/     FastAPI app (main.py, app_server.py, schemas.py, services/, tests/, scraper.py)
scripts/     Helper scripts (file length check)
Dockerfile   Multi-stage build (frontend + FastAPI + Tesseract)
AGENTS.md    Rules for AI agents and teammates
JOURNAL.md   Day-by-day work log

```

## Requirements

* **Node.js** 22 LTS + **pnpm** (`corepack enable`)
* **Python** 3.12
* **Tesseract OCR** (with English `eng.traineddata`)

## Run locally (Windows PowerShell)

### 1. Backend (`backend/`)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python seed_demo.py
python -m pytest -v
python -m uvicorn main:app --reload --port 8000

```

**Optional — refresh OEP agency data (`https://www.oep.gov.bd/agencies`):**

```powershell
python scraper.py --inspect
python scraper.py

```

**Windows Tesseract note:** If OCR returns an `Error opening data file ... eng.traineddata`, point `TESSDATA_PREFIX` to your Tesseract `tessdata` folder and restart the terminal:

```powershell
[Environment]::SetEnvironmentVariable("TESSDATA_PREFIX", "C:\Program Files\Tesseract-OCR\tessdata", "User")

```

### 2. Frontend (`frontend/`)

Open a **second terminal** while the backend stays running:

```powershell
cd frontend
pnpm install
pnpm dev

```

* **App:** `http://localhost:8443` (or the `Local:` URL printed by Vite)
* **API docs:** `http://localhost:8000/docs`

## Run with Docker (Production / Web Hosting)

The root `Dockerfile` builds the React frontend and serves both the UI and FastAPI API from a single container using `app_server:app`:

```powershell
docker build -t provash-shield .
docker run -p 10000:10000 provash-shield

```

Then open `http://localhost:10000`.

## Test data

Demo agencies: `RL9001` (active), `RL9002` (cancelled), `RL9003` (expired). Other numbers return "not found" until the OEP snapshot is loaded. Generate sample MRZ images with `python make_test_image.py` or see `tests/test_mrz.py`.

## API summary

| Endpoint | Purpose |
| --- | --- |
| `GET /api/v1/health` | Server health check |
| `POST /api/v1/agency/verify` | Check agency name and license number |
| `POST /api/v1/visa/mrz` | Validate two typed MRZ code lines |
| `POST /api/v1/visa/analyze` | Read and validate MRZ lines from a JPEG/PNG photo (max 8 MB) |

## Data sources

Public sources only: the OEP agency list (license status and validity date), BMET published lists, and ministry announcements. Every result shows its source and snapshot date.

## Privacy and limits

* Photos, passport details, and voice are processed in memory and never saved to disk.
* Results are guidance, not a guarantee. The visa check cannot verify holograms, security paper, or official government records.
* Do not commit `.env`, `shield.db`, or real personal datasets.

## Team

* **Fahim Morshed:** Documentation and Diagrams
* **Md Shafin Ahmed:** Frontend, Backend, API, and Data
* **Rakibul Hasan:** MRZ and Image Processing

## Roadmap

Real agency data refresh, offer red-flag check logic, evaluation on a test set, HTTPS web deployment, final report, and demo.

```

---

### Quick Catch Before Deploying
Your `Dockerfile` currently uses `FROM python:3.11-slim` while your `README.md` specifies Python 3.12[cite: 25, 27]. Changing that single line in `Dockerfile` to `FROM python:3.12-slim` ensures your hosted container matches your local Python environment and avoids wheel-compatibility surprises with `numpy>=2.5` and `opencv-python-headless>=5.1`.

```