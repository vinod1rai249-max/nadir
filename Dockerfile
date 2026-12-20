# Stage 1: build the React app
FROM node:22-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: FastAPI + built frontend
FROM python:3.11-slim
COPY --from=ghcr.io/astral-sh/uv:0.13.6 /uv /usr/local/bin/uv
WORKDIR /app
COPY requirements.txt ./
RUN uv pip install --system --no-cache -r requirements.txt
COPY nadir_planner ./nadir_planner
COPY --from=frontend /app/frontend/dist ./frontend/dist
RUN useradd --create-home nadir && mkdir -p /app/data && chown nadir /app/data
USER nadir
ENV PORT=8000 NADIR_DATA_DIR=/app/data PYTHONUNBUFFERED=1
EXPOSE 8000
CMD ["sh", "-c", "uvicorn nadir_planner.api.main:app --host 0.0.0.0 --port ${PORT}"]
