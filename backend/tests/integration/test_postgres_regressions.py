"""Run against a migrated disposable PostgreSQL database via TEST_POSTGRES_URL."""

import os
from uuid import uuid4
from datetime import datetime

import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import create_async_engine

from tests.helpers import provision_org

pytestmark = pytest.mark.skipif(
    not os.getenv("TEST_POSTGRES_URL"), reason="Requires a migrated disposable PostgreSQL database"
)


@pytest_asyncio.fixture
async def engine():
    engine = create_async_engine(
        os.environ["TEST_POSTGRES_URL"],
        connect_args={"ssl": os.getenv("TEST_POSTGRES_SSL", "require")}, hide_parameters=True,
    )
    yield engine
    await engine.dispose()


@pytest.mark.asyncio
async def test_timezone_class_and_analytics_on_postgres(client):
    _, headers, _ = await provision_org(client, email=f"pg-{uuid4().hex}@example.com", name="Postgres gym")
    response = await client.post("/api/v1/classes", headers=headers, json={
        "title": "Timezone regression", "starts_at": "2026-11-26T16:23:00+05:00",
        "ends_at": "2026-11-26T17:23:00+05:00", "capacity": 10,
    })
    assert response.status_code == 201, response.text
    assert datetime.fromisoformat(response.json()["starts_at"]) == datetime(2026, 11, 26, 11, 23)
    for path in ("/api/v1/analytics/revenue", "/api/v1/analytics/period?date_from=2026-11-01&date_to=2026-11-30"):
        result = await client.get(path, headers=headers)
        assert result.status_code == 200, result.text
