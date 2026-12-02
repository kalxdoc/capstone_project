# AGENTS.md — Provash Shield

Instructions for AI coding agents and for teammates. Read this file before changing anything.
If anything here conflicts with a request, say so and ask before proceeding.

## 0. Most important rule: do NOT touch existing code
Everything that already exists in this repository is **legacy code and is frozen**.
- Do not edit, refactor, rename, move, reformat, reorganise or "clean up" any existing file.
- Do not split large existing files (for example `frontend/src/App.tsx` or `frontend/src/index.css`). They stay as they are.
- Do not change existing function names, routes, file names, folder layout, styles or the result format.
- The 250-line limit applies to NEW files only. Existing files are exempt and are not a task.
- If a task seems to require changing an existing file, STOP and ask the user first. Show exactly which lines
  you want to change and why. Make the smallest possible edit only after the user says yes.
- Prefer adding new files that the legacy code can call, instead of changing the legacy code.
- Legacy = every file that existed at the git tag `legacy-baseline`. Check with
  `python scripts/check_file_length.py` (it lists any legacy file that was changed).
- To undo an accidental change: `git restore --source=legacy-baseline -- <file>`.

## 1. What this project is
Provash Shield helps Bangladeshi migrant workers check a recruiting agency, a job offer and a Schengen visa
sticker before paying. Bangla is the default language, English is the toggle.
Frontend: React + TypeScript + Vite. Backend: Python + FastAPI. Data: SQLite (`shield.db`).

## 2. Non-negotiable rules
- The visa check finds anomalies. It never proves a visa is genuine. Never use the word "genuine".
  Clean results say: "No problems found by this check. Not proof. Confirm with the embassy or visa center."
- Never store visa photos, passport data or voice recordings. Process in memory only. No personal data in logs.
- Never commit secrets (`.env`), `shield.db`, real datasets, or `node_modules` / `.venv`.
- Test data must be obviously fake (agencies RL9001 to RL9003, images labelled TEST SAMPLE).
- Do not invent agency data, statistics or legal limits. Cite the source and its date.
- Every result shows its source and date. Do not show numeric risk scores or internal thresholds.
- Do not build anything that helps create forged documents.

## 3. Where new code goes (existing code stays where it is)
Frontend, new files only:
```
frontend/src/screens/      one new screen per file (UI only)
frontend/src/components/   new small reusable UI pieces
frontend/src/hooks/        new controllers: state and calls to api
frontend/src/styles/       one new css file per new component or screen, imported by that component
frontend/src/api.ts        legacy: do not edit; add new calls in frontend/src/api/<feature>.ts
```
Backend, new files only:
```
backend/routers/           one new router file per feature
backend/services/          new logic files (do not edit existing service files)
backend/tests/             new test files
```
Connecting a new file to the app (one line in `App.tsx` or `main.py`) edits a legacy file.
Do not do it silently: propose the exact one-to-three line change and wait for approval.

## 4. Architecture rules for new files: keep UI and control separate
Frontend:
- UI components only render props. They never call `fetch` and never hold business rules.
- Controllers (hooks) own state, call the api files, and decide what happens next.
- User-facing text for new screens lives in its own dictionary file with both `en` and `bn`.
- Status colour is never the only signal: always icon + text + colour.
- Accessibility: 18px minimum Bangla text, 56px minimum touch targets.
Backend:
- A router parses input, calls one service function, returns the result. No logic in the router.
- Services hold logic and have no FastAPI imports.
- Reason texts live in data tables, separate from the code that picks them.
- Reuse the shared `Result` shape in `schemas.py`; do not change it.

## 5. Code quality limits for new files
- **A new file may not exceed 250 lines.** Split it before it reaches the limit.
- Functions: aim for 40 lines or fewer, one job each. One React component per file.
- No duplicated blocks, no dead code, no commented-out code. Names say what things are.
- Comments explain why, not what.
- TypeScript: no `any`. Python: type hints on public functions.
- Run the formatter only on files you created: `pnpm format` must not rewrite existing files.

## 6. Environment and versions
Keep every teammate on the same versions. Update this table when a version changes.
| Tool | Version | Check |
|---|---|---|
| Node.js | 22 LTS (20.19 or newer works) | `node -v` |
| pnpm | the version in `frontend/package.json` ("packageManager"), else latest 9+ | `pnpm -v` |
| Python | 3.12 (3.10 to 3.12 works) | `python --version` |
| Tesseract OCR | any recent 5.x | `tesseract --version` |
Dependencies:
- Ask before adding any dependency. Prefer the standard library or what is already installed.
- Frontend: commit `pnpm-lock.yaml`. Backend: after adding a package run
  `python -m pip freeze > requirements.lock.txt` and commit it.
- After any version or dependency change: update this table, add a line to `CHANGELOG.md`, and tell the team
  to re-run `pnpm install` and `python -m pip install -r requirements.txt`.

## 7. Setup and run (Windows PowerShell)
Backend (from `backend/`):
```
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python seed_demo.py
python -m pytest -v
python -m uvicorn main:app --reload --port 8000
```
Frontend (from `frontend/`):
```
pnpm install
pnpm dev        # http://localhost:8443 (port is fixed); /api is proxied to port 8000
pnpm build
```
Notes:
- If Windows Smart App Control blocks `pytest.exe` or `uvicorn.exe`, run them through Python as shown.
- Do not edit or delete the `.figma/` folder.
- Real agency data: `python scraper.py --inspect`, then `python scraper.py` (backend folder).

## 8. Workflow for agents
1. Read this file. List the files you plan to create or change before you start.
2. If any of them already exists, stop and ask the user (see section 0).
3. Make the smallest change that works. Add tests for new backend code.
4. Before finishing run: backend tests, `pnpm build`, and `python scripts/check_file_length.py`.
5. Commit with a clear message: `type: what changed` (feat, fix, test, docs, chore).
6. If you cannot run something, say so. Never claim it passed.

## 9. Definition of done
- Tests and build pass; every new file is within 250 lines; no legacy file changed (or the change was approved).
- UI and control are separate in the new code; new text is in both Bangla and English.
- Results show source, date and the "not proof" wording where required.
- No secrets or data files staged.
