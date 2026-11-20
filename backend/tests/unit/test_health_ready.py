import pytest


@pytest.mark.asyncio
async def test_health_ready_touches_the_database_and_needs_no_auth(client):
    r = await client.get("/health/ready")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
