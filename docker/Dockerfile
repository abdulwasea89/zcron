# Acron backend: the API, Celery worker and Celery beat all run from this image.
# Build context is backend/:  docker build -f docker/Dockerfile backend
FROM python:3.15-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH="/opt/venv/bin:$PATH"

WORKDIR /app

# curl: container healthcheck. imagemagick: receipt image processing.
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl imagemagick \
    && rm -rf /var/lib/apt/lists/*

# Exact versions from uv.lock, without dev tools. Copied before the source so
# code changes don't reinstall dependencies.
COPY --from=ghcr.io/astral-sh/uv:0.13.10 /uv /usr/local/bin/uv
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

COPY alembic.ini ./
COPY app ./app

# Never run as root inside the container.
RUN useradd --system --uid 10001 --home-dir /app acron && chown -R acron /app
USER acron

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl --fail --silent http://127.0.0.1:8000/health || exit 1

# Default: the API. --proxy-headers is off on purpose: the app reads the client
# IP itself from X-Forwarded-For, trusting only TRUSTED_PROXY_HOPS from the right.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2", "--no-server-header"]
