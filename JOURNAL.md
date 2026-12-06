# Project Journal: Provash Shield

**Team:** Md. Shafin Ahmed (Member A, backend API and other work), Fahim Morshed (Member B, UI/UX and scraping), Rakibul (Member C, NLP, visa check and dataset).
**Entries below are by:** Md. Shafin Ahmed, unless another name is shown.

> **Note on how this journal was written.** It was reconstructed on 2026-12-05 from the chat record with the AI assistant,
> file timestamps, screenshots and commit information. Dates marked **(confirmed)** have evidence. Dates marked **~** are
> estimates of the working day. Before submission, check the `~` dates against the real commit history:
> `git log --date=short --pretty=format:"%ad  %h  %s" --reverse`
> From 2026-12-05 onward, entries are written the same day.

## Feature timeline

| Feature | Started | Finished | Status |
|---|---|---|---|
| Proposal and scope | 2026-10-06 (confirmed) | 2026-10-06 | Done |
| Pitch deck (12 slides) | ~2026-11-09 | ~2026-11-09 | Done |
| Data source research (BMET, OEP, BAIRA) | ~2026-11-10 | ~2026-11-10 | Done |
| Mobile UI prototype (Figma Make) | ~2026-11-11 | ~2026-11-12 | Done |
| Visa module scope (advisor requirement) | ~2026-11-13 | ~2026-11-13 | Done (design) |
| Roadmap, architecture, team split | ~2026-11-14 | ~2026-11-14 | Done |
| Frontend export, local run, layout fix | 2026-11-17 (confirmed) | 2026-11-17 | Done |
| Backend API: agency check, visa code-line check | 2026-11-17 (confirmed) | 2026-11-17 | Done (test data; date logic pending) |
| App connected to backend, 13 tests passing | 2026-11-17 (confirmed) | 2026-11-17 | Done |
| Code pushed to GitHub | 2026-11-17 (confirmed) | 2026-11-17 | Done |
| OEP agency scraper | ~2026-11-18 | ~2026-11-26 (working) | Done (live checks pending) |
| AI agent rules (AGENTS.md, 250-line rule) | ~2026-11-21 | ~2026-11-29 (frozen-code version) | Done |
| Notion workspace | 2026-11-25 (confirmed) | 2026-11-25 | Done |
| Visa dataset plan and workarounds | ~2026-11-27 | ~2026-11-28 | Done (plan); collection not started |
| Hosting pack (Docker, daily data refresh) | ~2026-12-01 | ~2026-12-02 | Built; not deployed |
| Visa photo reader and camera test | ~2026-12-03 | ~2026-12-04 | Tested; waiting for approval to wire in |
| Deployment (live HTTPS) | not started | | To do |

## Daily log

### 2026-10-06 (confirmed): Proposal
- Done: wrote the capstone proposal: problem, buyers, three functions (agency check, red-flag checks, community reports), architecture, 6-week plan, revenue model, risks.
- Left to do: add sourced statistics from BMET, ILO or BRAC; confirm scope with the advisor.
- Evidence: proposal document dated 6 Oct 2026.

### ~2026-11-09: Idea review and pitch deck
- Done: reviewed the idea and added the missing parts (evaluation measures, privacy, risk handling). Built a 12-slide pitch deck that shows only categories of red flags, not scoring details.
- Left to do: insert one sourced statistic on the problem slide.
- Evidence: Provash_Shield_Pitch.pptx.

### ~2026-11-10: LLM cost and data source research
- Done: planned API cost (rules first, small model only where needed, caching). Researched agency data: BMET PDF lists with RL numbers, RAIMS, BAIRA, ministry cancellation notices, and the OEP agency page with license status.
- Left to do: choose how to collect the data.
- Blockers: no official API.

### ~2026-11-11 to ~2026-11-12: Mobile UI prototype
- Done: wrote the Figma prompt (11 screens, Bangla and English, voice-first, large text, status shown by icon, label and colour). Built the Figma Make prototype. Made an 8-slide progress deck. Learned how to export and run the code locally.
- Left to do: export the code and connect it to a backend.

### ~2026-11-13: Visa module scope
- Done: turned the advisor's requirement into anomaly detection: read and validate the two code lines (check digits, wrong characters, date fields), photo checks, and agent-behavior questions. Corrected the date rule (a visa can be valid longer than the allowed stay). Decided the tool never proves a visa is genuine.
- Left to do: build the validator and a test set.

### ~2026-11-14: Roadmap, architecture and team split
- Done: wrote a roadmap document: scope and priorities, architecture, API contract, code skeletons, 6-week plan, team split for three members, risks, demo script, and a setup runbook. Decided to scrape the OEP list into our own database and plan hosting.
- Left to do: set up the repository and run everything locally.

### 2026-11-17 (confirmed): Frontend and backend running; first commit
- Done: exported the Figma Make code into `frontend/` and ran it on localhost:8443 with pnpm. Fixed the cramped desktop layout (phone-sized column, pinned bottom bar) and added the API proxy and `api.ts`. Built the backend (FastAPI): agency check, visa code-line check, photo upload, shared result format. Ran the tests: 13 passed. Started the API on port 8000 and tried the agency check on its docs page, then in the app (RL9001, RL9002, RL9999 gave the expected results). Committed and pushed to GitHub (commit fc942f9).
- Left to do: real agency data; offer check; community reports; voice input.
- Blockers: pnpm could not find package.json because the export had not been copied in; Windows Smart App Control blocked `pytest.exe` (fixed by running `python -m pytest`).
- Evidence: screenshots of the app on 192.168.1.103:8443, 13 passed, API docs page, and the Git commit.

### ~2026-11-18: Progress email and next steps
- Done: drafted a progress email for my uncle (done, left to do, screenshots, repository link). Listed the next steps in priority order.
- Left to do: send the email with screenshots.

### ~2026-11-19: OEP scraper written
- Done: built the scraper for the OEP agency list: reads the table by its column names, refuses to change the database if the row count is far below the page's total, records every status change, and can export a CSV. Made the registry safer (any status other than Active should never show as verified).
- Left to do: run it on the live page and check one agency per status.

### ~2026-11-21: AI agent rules
- Done: wrote AGENTS.md (project rules, UI and control separated, no file over 250 lines, setup, versions) and a file-length check script.
- Left to do: use it with the coding agent.

### ~2026-11-23: README and journal drafted
- Done: wrote a README (status table, setup, API summary, privacy limits) and a first journal with a task list for importing into Notion.
- Left to do: commit them; choose the journal tool.

### 2026-11-25 (confirmed): Notion workspace
- Done: built a numbered Notion workspace (00 Dashboard to 11 Daily Journal): task board with owners (37 tasks), requirements tracker (18 items), 6-week roadmap, team page, bug tracker and journal. Roles set: Shafin backend and other, Fahim UI/UX and scraping, Rakibul NLP and visa check.
- Left to do: fill in the journal dates; keep the board current.
- Evidence: screenshots of the Notion workspace dated 25 Nov 2026.

### ~2026-11-26: Scraper working; real-data testing plan
- Done: scraper confirmed working. Planned the testing steps: counts, spot checks per status, number typing variants, name matching, an offline failure test.
- Left to do: run the spot checks; commit the scraper.

### ~2026-11-27 to ~2026-11-28: Free vision APIs, dataset and workarounds
- Done: decided not to use free chatbot APIs as the fraud detector (weak at forgery, privacy risk on free tiers, limits). They remain an optional comparison on non-personal test images. Researched visa and ID datasets (a Kaggle forged-character set, the EU's authentic-document register, SIDTD, SynID, FantasyID, MIDV). Chose a dataset plan: public specimens, synthetic anomalies marked TEST SAMPLE, phone photos of printed specimens, consented and anonymised photos only. Wrote the Sprint 2 plan (two weeks, tasks per member).
- Left to do: Rakibul collects and labels the data.
- Blockers: no public set of real forged Schengen stickers exists.

### ~2026-11-29: Coding agent changed existing files; frozen-code rules
- Done: the agent started refactoring existing files because the first rules file told it to. Restored the files and rewrote the rules: existing code is frozen, the 250-line limit applies only to new files, new work goes in new files. Added a check script that reports any changed existing file, using the git tag `legacy-baseline`.
- Left to do: tag the baseline after committing.

### ~2026-11-30: Repository review
- Done: reviewed the committed snapshot: no secrets or database files tracked; backend and frontend match the tested versions; tab title set. Found: old agent file still had the refactor plan, scraper not committed, README was a placeholder.
- Left to do: fix those and commit.

### ~2026-12-01 to ~2026-12-02: Hosting pack and next testing stage
- Done: built a hosting pack: Dockerfile, a daily GitHub Actions job that scrapes, exports a CSV snapshot only when data changes and redeploys, a start-up loader that rebuilds the database, a local Windows refresh script, and 3 new tests. Defined the testing stages (real data, phone test, failure test, post-deploy smoke test, user test).
- Left to do: apply the pack, deploy the backend and frontend, run the workflow once.
- Blockers: the OEP site may block GitHub's servers (then use the local script).

### ~2026-12-03: MRZ photo reader and camera test
- Done: tested the code-line reading with synthetic photos. Check-digit rules work. The old photo reader read 0 of 12 exactly. Wrote a new reader as a new file: 10 of 12 exact, 12 of 12 edited stickers caught, 0 false warnings on genuine ones. Wrote 6 tests and a camera test page. Confirmed the phone camera path (photo from the camera app) needs no HTTPS; a live preview does.
- Left to do: approve the one-line import change; test with real phone photos.
- Blockers: only synthetic images were tested; O versus 0 cannot be caught from a photo.

### 2026-12-04 (confirmed): Git merge
- Done: merged branches in Git (merge commit message edited in Vim at 23:55).
- Left to do: check `git log` and the merged result; tag `legacy-baseline`.
- Evidence: screenshot of the merge message, dated 04/12/2026.

### 2026-12-05: Journal reconstructed
- Done: reconstructed this journal and the feature timeline; summarised decisions, facts and remaining tasks for the next work session.
- Left to do: replace the `~` dates with real commit dates; add daily entries from today; Fahim and Rakibul add their own entries.

## What is still to do (as of 2026-12-05)
- Apply the packs, run `python -m pytest -v`, commit, and tag `legacy-baseline`.
- Real-data checks, then deploy the backend and frontend and run the live smoke test.
- Offer check, Bangla text review, usability test.
- Final report, slides with real screenshots, demo script and backup recording.

## Entry template (copy for each working day)
```
### YYYY-MM-DD: short title
- Done:
- Left to do:
- Blockers:
- Evidence: commit hash, screenshot or file
```
