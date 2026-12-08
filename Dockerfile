# Stage 1: Build the React (Vite + pnpm) frontend
FROM node:22-slim AS frontend-builder
WORKDIR /frontend
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
COPY frontend/package.json frontend/pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile || pnpm install
COPY frontend/ ./
RUN pnpm build
# Stage 2: FastAPI backend + Tesseract OCR + built frontend
FROM python:3.12-slim
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
  tesseract-ocr \
  libglib2.0-0 \
  && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r ./backend/requirements.txt

COPY backend/ ./backend/
COPY --from=frontend-builder /frontend/dist ./frontend_dist

WORKDIR /app/backend
ENV FRONTEND_DIST=/app/frontend_dist

CMD sh -c "\
  if [ -f load_snapshot.py ]; then python load_snapshot.py; \
  elif [ -f seed_demo.py ]; then python seed_demo.py; fi && \
  exec python -m uvicorn app_server:app --host 0.0.0.0 --port ${PORT:-10000}"
