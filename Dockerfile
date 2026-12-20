FROM node:22-slim AS web
WORKDIR /ui
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim
COPY --from=ghcr.io/astral-sh/uv:0.13.6 /uv /usr/local/bin/uv
WORKDIR /app
ENV PYTHONUNBUFFERED=1 PORT=8000 NADIR_DATA_DIR=/app/data
COPY requirements.txt ./
RUN uv pip install --system --no-cache -r requirements.txt
COPY nadir_planner/ nadir_planner/
COPY --from=web /ui/dist frontend/dist
RUN useradd --create-home nadir && mkdir -p /app/data /app/logs && chown nadir /app/data /app/logs
USER nadir
EXPOSE 8000

# $PORT lets Render choose the port; defaults to 8000
CMD ["sh", "-c", "uvicorn nadir_planner.api.main:app --host 0.0.0.0 --port ${PORT}"]
