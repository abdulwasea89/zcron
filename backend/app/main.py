"""FastAPI application entrypoint for the Gym Operations Platform backend.

Wires configuration, the database lifespan, and the versioned API router. On
startup it ensures tables exist (via ``init_db``) so the app runs out-of-the-box
with the default SQLite database; in production Alembic migrations manage schema.
"""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

import logging

from dotenv import load_dotenv
from jose import jwt as jose_jwt
from traceroot import Integration, observe, using_attributes

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import register_v1
from app.agent.checkpointer import close_checkpointer
from app.core.config import settings
from app.core.console_logging import configure_console_logging
from app.db.session import engine, init_db
from app.realtime.manager import manager as realtime_manager

configure_console_logging()

logger = logging.getLogger("acron")


@asynccontextmanager    
async def lifespan(app: FastAPI):
    # uvicorn imports this module, so there is no __main__ block: initialise
    # TraceRoot at framework startup (not import) so tests stay trace-free.
    load_dotenv(Path(__file__).resolve().parent.parent / ".env.local")
    if not _is_production:
        import traceroot
        traceroot.initialize(integrations=[Integration.LANGCHAIN])
    # Create tables for local/dev SQLite so the app is runnable immediately.
    if settings.is_sqlite:
        await init_db()
    await realtime_manager.start()
    yield
    # Release the assistant's Postgres checkpoint pool (no-op for the memory
    # saver) before the DB engine itself is disposed.
    await close_checkpointer()
    await realtime_manager.stop()
    await engine.dispose()


_is_production = settings.app_env.strip().lower() in {"prod", "production"}

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    lifespan=lifespan,
    debug=settings.debug and not _is_production,
    # Do not publish the route/schema catalogue in production. API access is
    # still protected at each endpoint; this only disables interactive docs.
    docs_url=None if _is_production else "/docs",
    redoc_url=None if _is_production else "/redoc",
    openapi_url=None if _is_production else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Organization-Id", "Idempotency-Key"],
    max_age=600,
)

register_v1(app, settings.api_v1_prefix)


if not _is_production:

    @observe(name="http.request", type="agent")
    async def _traced_call(request: Request, call_next):
        return await call_next(request)

    @app.middleware("http")
    async def trace_request(request: Request, call_next):
        """Outermost span per request; user/org taken from the (unverified) bearer claims."""

        user_id = session_id = None
        auth = request.headers.get("authorization", "")
        if auth.lower().startswith("bearer "):
            try:
                claims = jose_jwt.get_unverified_claims(auth[7:])
                user_id, session_id = claims.get("sub"), claims.get("org_id")
            except Exception:  # noqa: BLE001 — tracing must never break a request
                pass
        with using_attributes(user_id=user_id, session_id=session_id):
            return await _traced_call(request, call_next)


@app.get("/", include_in_schema=False)
async def root() -> dict[str, str]:
    return {"message": "Welcome to the API!"}


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Return clean JSON for unhandled errors — traceback goes to terminal only."""
    logger.exception("%s %s failed", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )


@app.get("/health", tags=["health"])
async def health() -> dict[str, str]:
    return {"status": "ok", "app": settings.app_name, "env": settings.app_env}


@app.get("/health/ready", tags=["health"])
async def health_ready() -> dict[str, str]:
    """Warm-up probe: boots the function and wakes the database.

    Serverless cold starts and a sleeping Neon compute cost many seconds on
    the first real request. Clients call this at launch, while the user is
    still typing, so sign-in finds both already warm. No tenant data is read.
    """

    from sqlalchemy import text

    async with engine.connect() as conn:
        await conn.execute(text("SELECT 1"))
    return {"status": "ok"}
