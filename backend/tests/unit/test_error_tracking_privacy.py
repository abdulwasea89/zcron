"""Error reports must never carry passwords, tokens, cookies, IPs or member data."""

from __future__ import annotations

import json

import pytest
import sentry_sdk
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from sentry_sdk.transport import Transport

from app.core.observability import _scrub, init_error_tracking

SECRETS = {
    "password": "SuperSecret-Password!42",
    "email": "victim@example.com",
    "reset_token": "SECRET-RESET-TOKEN-123",
    "cookie": "SECRET-SESSION-COOKIE-456",
    "bearer": "SECRET-BEARER-789",
    "ip": "198.51.100.77",
    "local_variable": "SECRET-LOCAL-VARIABLE-000",
}


class CapturingTransport(Transport):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.envelopes: list[str] = []

    def capture_envelope(self, envelope):
        self.envelopes.append(envelope.serialize().decode("utf-8", "replace"))


@pytest.fixture
def captured(monkeypatch):
    # The DSN is passed directly (not via SENTRY_DSN) so no other code started
    # during the test picks it up and tries to send to the fake address.
    monkeypatch.delenv("SENTRY_DSN", raising=False)
    transport = CapturingTransport()
    assert init_error_tracking("api", dsn="http://publickey@127.0.0.1:9/1", transport=transport, traces_sample_rate=1.0)
    yield transport
    sentry_sdk.get_client().close()
    sentry_sdk.init(dsn=None)


def test_crash_report_carries_the_error_but_no_secrets(captured):
    app = FastAPI()

    @app.post("/api/v1/auth/login")
    async def login(request: Request):
        body = await request.json()
        sensitive_local = SECRETS["local_variable"]  # noqa: F841 — must not be reported
        raise RuntimeError(f"login crashed for {'someone' if body.get('email') else 'nobody'}")

    client = TestClient(app, raise_server_exceptions=False)
    response = client.post(
        f"/api/v1/auth/login?reset_token={SECRETS['reset_token']}",
        json={"email": SECRETS["email"], "password": SECRETS["password"]},
        headers={
            "Authorization": f"Bearer {SECRETS['bearer']}",
            "Cookie": f"gym_access={SECRETS['cookie']}",
            "X-Forwarded-For": SECRETS["ip"],
        },
    )
    assert response.status_code == 500
    sentry_sdk.flush()

    sent = "\n".join(captured.envelopes)
    assert "login crashed for someone" in sent, "the error itself must still be reported"
    assert "/api/v1/auth/login" in sent, "the route must still be reported"
    leaked = [name for name, value in SECRETS.items() if value in sent]
    assert leaked == [], f"error report leaked: {leaked}"


def test_scrub_keeps_only_method_url_and_opaque_user_id():
    event = {
        "request": {
            "method": "POST",
            "url": "https://api.example.com/api/v1/auth/password-reset?token=abc",
            "query_string": "token=abc",
            "headers": {"Authorization": "Bearer x"},
            "cookies": {"gym_access": "x"},
            "data": {"password": "x"},
            "env": {"REMOTE_ADDR": "1.2.3.4"},
        },
        "user": {"id": "u-1", "email": "a@b.c", "ip_address": "1.2.3.4"},
        "extra": {"args": ["member data"], "kwargs": {"email": "a@b.c"}},
        "breadcrumbs": {"values": [{"data": {"url": "https://x.test/p?code=1", "http.query": "code=1"}}]},
    }
    scrubbed = _scrub(event)
    assert scrubbed["request"] == {"method": "POST", "url": "https://api.example.com/api/v1/auth/password-reset"}
    assert scrubbed["user"] == {"id": "u-1"}
    assert scrubbed["extra"] == {}
    assert json.dumps(scrubbed["breadcrumbs"]) == json.dumps({"values": [{"data": {"url": "https://x.test/p"}}]})


def test_disabled_without_dsn(monkeypatch):
    monkeypatch.delenv("SENTRY_DSN", raising=False)
    assert init_error_tracking("api") is False
