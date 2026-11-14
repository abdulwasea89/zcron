"""Instagram, Messenger, and Telegram inbox channels against their documented APIs.

Provider HTTP is replaced by a recording fake so each request can be checked
against the official contract:

- Messenger Send API: POST graph.facebook.com/{v}/{PAGE-ID}/messages with the
  Page token as ``access_token`` and ``messaging_type`` RESPONSE; Pages are
  subscribed with POST /{PAGE-ID}/subscribed_apps.
- Instagram API with Instagram Login: POST graph.instagram.com/{v}/{IG_ID}/messages
  with a bearer Instagram User token, ``GET /me?fields=user_id,username`` and
  ``POST /me/subscribed_apps``; text is limited to 1000 bytes.
- Telegram Bot API: getMe, setWebhook with ``secret_token``, the
  ``X-Telegram-Bot-Api-Secret-Token`` header, and 1-4096 character messages.
- Meta webhooks: ``hub.*`` verification and an ``X-Hub-Signature-256`` HMAC
  of the raw body with the app secret.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import uuid

import httpx
import pytest
from cryptography.fernet import Fernet
from sqlmodel import select

from app.api.v1.routes import inbox_webhooks
from app.core.config import settings
from app.core.constants import Channel
from app.integrations import inbox_channels
from app.integrations.inbox_channels import InboxDeliveryError, deliver
from app.models.inbox import InboxConversation, InboxMessage
from app.services import inbox_channels_service
from tests.integration.test_inbox import _provision_gym

VERSION = settings.inbox_meta_graph_version


class FakeProvider:
    """Records provider calls and answers from a route table."""

    def __init__(self, routes: dict[tuple[str, str], tuple[int, dict]]):
        self.routes = routes
        self.calls: list[dict] = []

    def client(self, **_kwargs):
        provider = self

        class Client:
            async def __aenter__(self):
                return self

            async def __aexit__(self, *_args):
                return None

            async def _send(self, method, url, **kwargs):
                provider.calls.append({"method": method, "url": url, **kwargs})
                for (route_method, prefix), (status, body) in provider.routes.items():
                    if route_method == method and url.startswith(prefix):
                        return httpx.Response(status, json=body, request=httpx.Request(method, url))
                raise AssertionError(f"Unexpected provider call {method} {url}")

            async def get(self, url, **kwargs):
                return await self._send("GET", url, **kwargs)

            async def post(self, url, **kwargs):
                return await self._send("POST", url, **kwargs)

        return Client()


def _install(monkeypatch, provider: FakeProvider) -> None:
    monkeypatch.setattr(inbox_channels_service.httpx, "AsyncClient", provider.client)
    monkeypatch.setattr(inbox_channels.httpx, "AsyncClient", provider.client)


def _configure(monkeypatch, base_url="https://api.example.test") -> None:
    from app.services import organizations_service

    monkeypatch.setattr(organizations_service.platform_stripe, "live", False)
    monkeypatch.setattr(organizations_service.connect_stripe, "live", False)
    monkeypatch.setattr(settings, "inbox_encryption_key", Fernet.generate_key().decode())
    monkeypatch.setattr(settings, "inbox_public_webhook_base_url", base_url)


def _signed(secret: str, payload: dict) -> tuple[bytes, dict]:
    raw = json.dumps(payload).encode()
    signature = "sha256=" + hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest()
    return raw, {"X-Hub-Signature-256": signature, "Content-Type": "application/json"}


async def _messages(db, org_id: str, channel: Channel, direction="inbound") -> list[tuple[InboxConversation, InboxMessage]]:
    return (await db.execute(select(InboxConversation, InboxMessage).join(
        InboxMessage, InboxMessage.conversation_id == InboxConversation.id,
    ).where(InboxConversation.organization_id == org_id, InboxConversation.channel == channel,
            InboxMessage.direction == direction))).all()


# ----------------------------------------------------------------- outbound
@pytest.mark.asyncio
async def test_messenger_reply_matches_send_api(monkeypatch):
    provider = FakeProvider({("POST", f"https://graph.facebook.com/{VERSION}/123/messages"):
                             (200, {"recipient_id": "PSID", "message_id": "m_1"})})
    _install(monkeypatch, provider)
    receipt = await deliver(Channel.MESSENGER, "PSID", "See you at 6!",
                            {"sender_id": "123", "page_access_token": "page-token"})
    assert receipt.provider_message_id == "m_1"
    call = provider.calls[0]
    assert call["params"] == {"access_token": "page-token"}
    assert call["json"] == {"recipient": {"id": "PSID"}, "messaging_type": "RESPONSE", "message": {"text": "See you at 6!"}}


@pytest.mark.asyncio
async def test_meta_errors_are_explained(monkeypatch):
    provider = FakeProvider({("POST", "https://graph.facebook.com/"):
                             (400, {"error": {"code": 190, "message": "Error validating access token"}})})
    _install(monkeypatch, provider)
    with pytest.raises(InboxDeliveryError, match="expired or was revoked"):
        await deliver(Channel.MESSENGER, "PSID", "Hi", {"sender_id": "123", "page_access_token": "old"})


@pytest.mark.asyncio
async def test_instagram_reply_uses_instagram_login_api(monkeypatch):
    provider = FakeProvider({("POST", f"https://graph.instagram.com/{VERSION}/1789/messages"):
                             (200, {"recipient_id": "IGSID", "message_id": "ig_1"})})
    _install(monkeypatch, provider)
    receipt = await deliver(Channel.INSTAGRAM, "IGSID", "Welcome!", {"sender_id": "1789", "access_token": "ig-token"})
    assert receipt.provider_message_id == "ig_1"
    call = provider.calls[0]
    assert call["headers"] == {"Authorization": "Bearer ig-token"}
    assert "params" not in call  # the token never goes in the URL
    assert call["json"] == {"recipient": {"id": "IGSID"}, "message": {"text": "Welcome!"}}
    # Connections saved before this change stored the token as page_access_token.
    await deliver(Channel.INSTAGRAM, "IGSID", "Hi", {"sender_id": "1789", "page_access_token": "legacy"})
    assert provider.calls[-1]["headers"] == {"Authorization": "Bearer legacy"}


@pytest.mark.asyncio
async def test_text_limits_are_enforced_before_calling_providers(monkeypatch):
    provider = FakeProvider({})
    _install(monkeypatch, provider)
    with pytest.raises(InboxDeliveryError, match="1000 bytes"):
        await deliver(Channel.INSTAGRAM, "IGSID", "é" * 501, {"sender_id": "1", "access_token": "t"})
    with pytest.raises(InboxDeliveryError, match="4096"):
        await deliver(Channel.TELEGRAM, "42", "x" * 4097, {"bot_token": "t"})
    assert provider.calls == []


@pytest.mark.asyncio
async def test_telegram_reply_and_rejection(monkeypatch):
    provider = FakeProvider({("POST", "https://api.telegram.org/botgood/sendMessage"):
                             (200, {"ok": True, "result": {"message_id": 77}}),
                             ("POST", "https://api.telegram.org/botblocked/sendMessage"):
                             (403, {"ok": False, "description": "Forbidden: bot was blocked by the user"})})
    _install(monkeypatch, provider)
    receipt = await deliver(Channel.TELEGRAM, "42", "Class moved to 7pm", {"bot_token": "good"})
    assert receipt.provider_message_id == "77"
    assert provider.calls[0]["json"] == {"chat_id": "42", "text": "Class moved to 7pm"}
    with pytest.raises(InboxDeliveryError, match="blocked by the user"):
        await deliver(Channel.TELEGRAM, "42", "Hi", {"bot_token": "blocked"})


# ------------------------------------------------- connect + inbound webhooks
@pytest.mark.asyncio
async def test_instagram_connect_detects_account_subscribes_and_receives(client, db, monkeypatch):
    _configure(monkeypatch)
    base = f"https://graph.instagram.com/{VERSION}"
    provider = FakeProvider({
        ("GET", f"{base}/me"): (200, {"user_id": "17841400000", "username": "ironpulse"}),
        ("POST", f"{base}/me/subscribed_apps"): (200, {"success": True}),
        ("POST", f"{base}/17841400000/messages"): (200, {"recipient_id": "IGSID-9", "message_id": "ig_ack"}),
    })
    _install(monkeypatch, provider)
    headers, org_id, _code = await _provision_gym(client, owner_email="ig-owner@inbox.com")

    connected = await client.put("/api/v1/inbox/channels/instagram", headers=headers, json={"credentials": {
        "access_token": "ig-token", "app_secret": "ig-secret", "verify_token": "verify-me"}})
    assert connected.status_code == 200, connected.text
    body = connected.json()
    assert body["account_name"] == "@ironpulse"
    assert body["webhook_url"].startswith(f"https://api.example.test/api/v1/inbox/webhooks/{org_id}/meta/instagram?hook=")
    assert provider.calls[0]["params"] == {"fields": "user_id,username"}
    assert provider.calls[1]["params"] == {"subscribed_fields": "messages"}
    assert all(call["headers"] == {"Authorization": "Bearer ig-token"} for call in provider.calls)
    listed = (await client.get("/api/v1/inbox/channels", headers=headers)).json()
    assert next(c for c in listed if c["channel"] == "instagram")["account_name"] == "@ironpulse"

    path = body["webhook_url"].removeprefix("https://api.example.test")
    challenge = await client.get(path + "&hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=1158201444")
    assert challenge.status_code == 200 and challenge.text == "1158201444"
    assert (await client.get(path + "&hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1")).status_code == 403

    event = {"object": "instagram", "entry": [{"id": "17841400000", "time": 1, "messaging": [
        {"sender": {"id": "IGSID-9"}, "recipient": {"id": "17841400000"}, "timestamp": 1,
         "message": {"mid": "mid.ig.1", "text": "Do you have a trial class?"}},
        {"sender": {"id": "17841400000"}, "recipient": {"id": "IGSID-9"}, "timestamp": 2,
         "message": {"mid": "mid.ig.echo", "text": "Our own reply", "is_echo": True}},
    ]}]}
    raw, sig = _signed("ig-secret", event)
    assert (await client.post(path, content=raw, headers={**sig, "X-Hub-Signature-256": "sha256=bad"})).status_code == 403
    for _ in range(2):  # Meta retries deliveries; the second must not duplicate.
        assert (await client.post(path, content=raw, headers=sig)).status_code == 200
    rows = await _messages(db, org_id, Channel.INSTAGRAM)
    assert [(c.contact_handle, m.body) for c, m in rows] == [("IGSID-9", "Do you have a trial class?")]
    # The first inbound message gets one automatic acknowledgement via the Instagram API.
    acks = [c for c in provider.calls if c["url"].endswith("/17841400000/messages")]
    assert len(acks) == 1 and acks[0]["json"]["recipient"] == {"id": "IGSID-9"}
    assert acks[0]["headers"] == {"Authorization": "Bearer ig-token"}
    (ack,) = [m for _c, m in await _messages(db, org_id, Channel.INSTAGRAM, "outbound")]
    assert ack.delivery_status == "sent" and ack.external_id == "ig_ack"

    other = {"object": "instagram", "entry": [{"id": "999", "messaging": [
        {"sender": {"id": "x"}, "message": {"mid": "mid.other", "text": "Not this account"}}]}]}
    raw, sig = _signed("ig-secret", other)
    assert (await client.post(path, content=raw, headers=sig)).status_code == 200
    assert len(await _messages(db, org_id, Channel.INSTAGRAM)) == 1


@pytest.mark.asyncio
async def test_instagram_connect_rejects_mismatched_account_and_failed_subscription(client, monkeypatch):
    _configure(monkeypatch)
    base = f"https://graph.instagram.com/{VERSION}"
    headers, _org_id, _code = await _provision_gym(client, owner_email="ig-bad@inbox.com")
    _install(monkeypatch, FakeProvider({("GET", f"{base}/me"): (200, {"user_id": "111", "username": "a"})}))
    mismatch = await client.put("/api/v1/inbox/channels/instagram", headers=headers, json={"credentials": {
        "sender_id": "222", "access_token": "t", "app_secret": "s", "verify_token": "v"}})
    assert mismatch.status_code == 422 and "different Instagram account" in mismatch.json()["detail"]

    _install(monkeypatch, FakeProvider({("GET", f"{base}/me"): (200, {"user_id": "111"}),
                                        ("POST", f"{base}/me/subscribed_apps"): (403, {"error": {"code": 200}})}))
    refused = await client.put("/api/v1/inbox/channels/instagram", headers=headers, json={"credentials": {
        "access_token": "t", "app_secret": "s", "verify_token": "v"}})
    assert refused.status_code == 422 and "subscribe" in refused.json()["detail"]
    listed = (await client.get("/api/v1/inbox/channels", headers=headers)).json()
    assert not next(c for c in listed if c["channel"] == "instagram")["connected"]


@pytest.mark.asyncio
async def test_messenger_connect_subscribes_page_and_receives(client, db, monkeypatch):
    _configure(monkeypatch)
    page = f"https://graph.facebook.com/{VERSION}/1050"
    provider = FakeProvider({
        ("GET", page): (200, {"id": "1050", "name": "Iron Pulse Boxing"}),
        ("POST", f"{page}/subscribed_apps"): (200, {"success": True}),
        ("POST", f"{page}/messages"): (200, {"recipient_id": "PSID-5", "message_id": "m_ack"}),
    })
    _install(monkeypatch, provider)
    headers, org_id, _code = await _provision_gym(client, owner_email="fb-owner@inbox.com")
    connected = await client.put("/api/v1/inbox/channels/messenger", headers=headers, json={"credentials": {
        "sender_id": "1050", "page_access_token": "page-token", "app_secret": "app-secret",
        "verify_token": "verify-me", "lead_form_ids": "777"}})
    assert connected.status_code == 200, connected.text
    assert connected.json()["account_name"] == "Iron Pulse Boxing"
    subscribe = provider.calls[1]
    assert subscribe["params"] == {"subscribed_fields": "messages,leadgen", "access_token": "page-token"}

    path = connected.json()["webhook_url"].removeprefix("https://api.example.test")
    event = {"object": "page", "entry": [{"id": "1050", "time": 1, "messaging": [
        {"sender": {"id": "PSID-5"}, "recipient": {"id": "1050"}, "timestamp": 1,
         "message": {"mid": "mid.fb.1", "text": "What time do you open?"}}]}]}
    raw, sig = _signed("app-secret", event)
    assert (await client.post(path, content=raw, headers=sig)).status_code == 200
    rows = await _messages(db, org_id, Channel.MESSENGER)
    assert [(c.contact_handle, m.body) for c, m in rows] == [("PSID-5", "What time do you open?")]
    ack = next(c for c in provider.calls if c["url"] == f"{page}/messages")
    assert ack["json"]["messaging_type"] == "RESPONSE" and ack["json"]["recipient"] == {"id": "PSID-5"}
    # The hook token in the URL is required even with a valid signature.
    bare = path.split("?")[0]
    assert (await client.post(bare, content=raw, headers=sig)).status_code == 403


@pytest.mark.asyncio
async def test_messenger_connect_explains_missing_permissions(client, monkeypatch):
    _configure(monkeypatch)
    page = f"https://graph.facebook.com/{VERSION}/1050"
    _install(monkeypatch, FakeProvider({("GET", page): (200, {"id": "1050"}),
                                        ("POST", f"{page}/subscribed_apps"): (403, {"error": {"code": 200}})}))
    headers, _org_id, _code = await _provision_gym(client, owner_email="fb-perm@inbox.com")
    r = await client.put("/api/v1/inbox/channels/messenger", headers=headers, json={"credentials": {
        "sender_id": "1050", "page_access_token": "t", "app_secret": "s", "verify_token": "v"}})
    assert r.status_code == 422 and "pages_manage_metadata" in r.json()["detail"]
    bad_id = await client.put("/api/v1/inbox/channels/messenger", headers=headers, json={"credentials": {
        "sender_id": "my-page", "page_access_token": "t", "app_secret": "s", "verify_token": "v"}})
    assert bad_id.status_code == 422


@pytest.mark.asyncio
async def test_telegram_connect_sets_secret_webhook_and_receives(client, db, monkeypatch):
    _configure(monkeypatch)
    provider = FakeProvider({
        ("POST", "https://api.telegram.org/bot123:ABC/getMe"): (200, {"ok": True, "result": {"is_bot": True, "username": "IronPulseBot"}}),
        ("POST", "https://api.telegram.org/bot123:ABC/setWebhook"): (200, {"ok": True, "result": True}),
        ("POST", "https://api.telegram.org/bot123:ABC/sendMessage"): (200, {"ok": True, "result": {"message_id": 10}}),
    })
    _install(monkeypatch, provider)
    headers, org_id, _code = await _provision_gym(client, owner_email="tg-owner@inbox.com")
    connected = await client.put("/api/v1/inbox/channels/telegram", headers=headers,
                                 json={"credentials": {"bot_token": "123:ABC"}})
    assert connected.status_code == 200, connected.text
    assert connected.json()["account_name"] == "@IronPulseBot"
    hook = provider.calls[1]["json"]
    assert hook["url"] == f"https://api.example.test/api/v1/inbox/webhooks/{org_id}/telegram"
    secret = hook["secret_token"]
    assert 1 <= len(secret) <= 256 and all(ch.isalnum() or ch in "_-" for ch in secret)

    update = {"update_id": 1, "message": {"message_id": 9, "from": {"first_name": "Sam", "last_name": "Lee"},
                                          "chat": {"id": 4242, "type": "private"}, "text": "Is parking free?"}}
    path = f"/api/v1/inbox/webhooks/{org_id}/telegram"
    assert (await client.post(path, json=update, headers={"X-Telegram-Bot-Api-Secret-Token": "wrong"})).status_code == 403
    for _ in range(2):
        assert (await client.post(path, json=update, headers={"X-Telegram-Bot-Api-Secret-Token": secret})).status_code == 200
    rows = await _messages(db, org_id, Channel.TELEGRAM)
    assert [(c.contact_handle, m.body) for c, m in rows] == [("4242", "Is parking free?")]
    acks = [c for c in provider.calls if c["url"].endswith("/sendMessage")]
    assert len(acks) == 1 and acks[0]["json"]["chat_id"] == "4242"


@pytest.mark.asyncio
async def test_telegram_connect_rejects_unsupported_port_and_non_bot(client, monkeypatch):
    _configure(monkeypatch, base_url="https://api.example.test:8080")
    _install(monkeypatch, FakeProvider({}))
    headers, _org_id, _code = await _provision_gym(client, owner_email=f"tg-{uuid.uuid4().hex[:6]}@inbox.com")
    port = await client.put("/api/v1/inbox/channels/telegram", headers=headers, json={"credentials": {"bot_token": "1:A"}})
    assert port.status_code == 422 and "8443" in port.json()["detail"]

    monkeypatch.setattr(settings, "inbox_public_webhook_base_url", "https://api.example.test:8443")
    _install(monkeypatch, FakeProvider({("POST", "https://api.telegram.org/bot1:A/getMe"): (200, {"ok": True, "result": {"is_bot": False}})}))
    not_bot = await client.put("/api/v1/inbox/channels/telegram", headers=headers, json={"credentials": {"bot_token": "1:A"}})
    assert not_bot.status_code == 422


def test_webhook_module_reads_the_same_settings():
    # The handlers build signature URLs from settings; keep them on one object.
    assert inbox_webhooks.settings is settings and inbox_channels_service.settings is settings
