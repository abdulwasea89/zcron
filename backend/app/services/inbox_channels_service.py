"""Secure per-workspace inbox provider connections."""

from __future__ import annotations

import json
import secrets
import re
import smtplib
from email.utils import parseaddr
from typing import Any

import httpx
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.core.config import settings
from app.core.security import now_utc
from app.models.inbox_channel import InboxChannelConnection

CHANNELS = {"email", "sms", "whatsapp", "telegram", "line", "instagram", "messenger", "wechat", "web_chat"}


def _fernet() -> Fernet:
    if not settings.inbox_encryption_key:
        raise HTTPException(
            status_code=503,
            detail="Inbox credential encryption is not configured. Set INBOX_ENCRYPTION_KEY in the backend environment.",
        )
    try:
        return Fernet(settings.inbox_encryption_key.encode())
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=503, detail="INBOX_ENCRYPTION_KEY is invalid.") from exc


def encrypt_credentials(credentials: dict[str, Any]) -> str:
    return _fernet().encrypt(json.dumps(credentials, separators=(",", ":")).encode()).decode()


def decrypt_credentials(connection: InboxChannelConnection) -> dict[str, Any]:
    try:
        raw = _fernet().decrypt(connection.credentials_ciphertext.encode())
        value = json.loads(raw)
    except (InvalidToken, ValueError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=500, detail="Saved inbox credentials cannot be decrypted.") from exc
    if not isinstance(value, dict):
        raise HTTPException(status_code=500, detail="Saved inbox credentials are invalid.")
    return value


async def _verify_email(credentials: dict[str, Any]) -> None:
    if credentials.get("host"):
        def verify_smtp() -> None:
            with smtplib.SMTP(credentials["host"], int(credentials["port"]), timeout=12) as server:
                if credentials.get("use_tls", True):
                    server.starttls()
                server.login(credentials["username"], credentials["password"])
                server.noop()

        import asyncio

        try:
            await asyncio.to_thread(verify_smtp)
        except Exception as exc:
            raise HTTPException(status_code=422, detail="Could not authenticate with this SMTP server.") from exc
    if credentials.get("resend_api_key"):
        try:
            async with httpx.AsyncClient(timeout=12) as client:
                response = await client.get("https://api.resend.com/domains", headers={"Authorization": f"Bearer {credentials['resend_api_key']}"})
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise HTTPException(status_code=422, detail="Resend could not verify this API key.") from exc


async def _verify_twilio(credentials: dict[str, Any]) -> None:
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(
                f"https://api.twilio.com/2010-04-01/Accounts/{credentials['account_sid']}.json",
                auth=(credentials["account_sid"], credentials["auth_token"]),
            )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=422, detail="Twilio could not verify these account credentials.") from exc


async def _telegram_request(token: str, method: str, payload: dict | None = None) -> dict:
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.post(
                f"https://api.telegram.org/bot{token}/{method}", json=payload or {}
            )
        response.raise_for_status()
        result = response.json()
        if not result.get("ok"):
            raise ValueError("Telegram returned an unsuccessful response")
        return result
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=422, detail="Telegram could not verify or configure this bot.") from exc


TELEGRAM_WEBHOOK_PORTS = {443, 80, 88, 8443}


async def _verify_telegram(credentials: dict[str, Any], public_base_url: str) -> None:
    """Check the bot token with getMe and that Telegram can reach our webhook.

    The hosted Bot API only delivers webhooks over HTTPS to ports 443, 80, 88,
    or 8443.
    """

    from urllib.parse import urlsplit

    port = urlsplit(public_base_url).port or 443
    if port not in TELEGRAM_WEBHOOK_PORTS:
        raise HTTPException(status_code=422, detail="Telegram only delivers webhooks to ports 443, 80, 88, or 8443. "
                            "Change INBOX_PUBLIC_WEBHOOK_BASE_URL before connecting Telegram.")
    bot = (await _telegram_request(credentials["bot_token"], "getMe")).get("result") or {}
    if not bot.get("is_bot"):
        raise HTTPException(status_code=422, detail="This token does not belong to a Telegram bot.")
    if bot.get("username"):
        credentials["account_name"] = f"@{str(bot['username'])[:60]}"


async def _verify_line(credentials: dict[str, Any]) -> None:
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(
                "https://api.line.me/v2/bot/info",
                headers={"Authorization": f"Bearer {credentials['access_token']}"},
            )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=422, detail="LINE could not verify this channel access token.") from exc


def _meta_ok(response: httpx.Response) -> dict:
    response.raise_for_status()
    payload = response.json()
    if not isinstance(payload, dict) or "error" in payload:
        raise ValueError("Meta returned an error")
    return payload


async def _connect_messenger(credentials: dict[str, Any]) -> None:
    """Verify the Page token and subscribe the Page to this app's webhooks.

    Without the subscription (POST /{PAGE-ID}/subscribed_apps) Meta never
    delivers the Page's messages, even when the app-level webhook is set.
    """

    base = f"https://graph.facebook.com/{settings.inbox_meta_graph_version}/{credentials['sender_id']}"
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            page = _meta_ok(await client.get(base, params={"fields": "id,name", "access_token": credentials["page_access_token"]}))
            if str(page.get("id")) != credentials["sender_id"]:
                raise ValueError("Meta page id mismatch")
            if page.get("name"):
                credentials["account_name"] = str(page["name"])[:120]
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        raise HTTPException(status_code=422, detail="Meta could not verify this Facebook Page ID and Page access token.") from exc
    fields = "messages,leadgen" if credentials.get("lead_form_ids") else "messages"
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            result = _meta_ok(await client.post(f"{base}/subscribed_apps", params={
                "subscribed_fields": fields, "access_token": credentials["page_access_token"]}))
        if str(result.get("success")).lower() != "true":
            raise ValueError("Meta did not confirm the subscription")
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=422,
            detail="Meta verified the Page but would not subscribe it to messages. The Page token needs the "
                   "pages_messaging and pages_manage_metadata permissions.",
        ) from exc


async def _connect_instagram(credentials: dict[str, Any]) -> None:
    """Verify the Instagram User token, learn the account ID, and subscribe it.

    Instagram API with Instagram Login: ``GET /me?fields=user_id,username``
    returns ``user_id``, the professional account ID that webhooks report as
    ``entry.id``; ``POST /me/subscribed_apps`` turns on message webhooks.
    """

    base = f"https://graph.instagram.com/{settings.inbox_meta_graph_version}"
    headers = {"Authorization": f"Bearer {credentials['access_token']}"}
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            payload = _meta_ok(await client.get(f"{base}/me", params={"fields": "user_id,username"}, headers=headers))
        profile = payload["data"][0] if isinstance(payload.get("data"), list) and payload["data"] else payload
        user_id = str(profile.get("user_id") or "").strip()
        if not user_id:
            raise ValueError("Instagram did not return the account ID")
    except (httpx.HTTPError, ValueError, KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=422, detail="Instagram could not verify this access token. Use a long-lived "
                            "Instagram User access token with instagram_business_manage_messages.") from exc
    if credentials.get("sender_id") and credentials["sender_id"] != user_id:
        raise HTTPException(status_code=422, detail="This access token belongs to a different Instagram account than the account ID entered.")
    credentials["sender_id"] = user_id
    if profile.get("username"):
        credentials["account_name"] = f"@{str(profile['username'])[:60]}"
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            result = _meta_ok(await client.post(f"{base}/me/subscribed_apps",
                                                params={"subscribed_fields": "messages"}, headers=headers))
        if str(result.get("success")).lower() != "true":
            raise ValueError("Instagram did not confirm the subscription")
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=422, detail="Instagram verified the account but would not subscribe it to "
                            "message webhooks. Check the instagram_business_manage_messages permission.") from exc


async def _verify_wechat(credentials: dict[str, Any]) -> None:
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(
                "https://api.weixin.qq.com/cgi-bin/token",
                params={"grant_type": "client_credential", "appid": credentials["app_id"], "secret": credentials["app_secret"]},
            )
        response.raise_for_status()
        if not response.json().get("access_token"):
            raise ValueError("WeChat did not return an access token")
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(status_code=422, detail="WeChat could not verify this Official Account.") from exc


def _validate(channel: str, source: dict[str, Any]) -> dict[str, Any]:
    if channel not in CHANNELS:
        raise HTTPException(status_code=404, detail="This inbox channel cannot be connected yet.")
    allowed = {
        "email": {"host", "port", "username", "password", "from_email", "use_tls", "resend_api_key", "inbound_webhook_secret"},
        "sms": {"account_sid", "auth_token", "from_number", "forward_to_number"},
        "whatsapp": {"account_sid", "auth_token", "from_number"},
        "telegram": {"bot_token"},
        "line": {"access_token", "channel_secret"},
        "instagram": {"sender_id", "access_token", "page_access_token", "app_secret", "verify_token"},
        "messenger": {"sender_id", "page_access_token", "app_secret", "verify_token", "lead_form_ids"},
        "wechat": {"app_id", "app_secret", "verify_token"},
        "web_chat": {"enabled"},
    }[channel]
    creds = {str(key): value for key, value in source.items() if key in allowed and value is not None}
    if channel == "email":
        creds["host"] = str(creds.get("host", "")).strip()
        creds["username"] = str(creds.get("username", "")).strip()
        creds["from_email"] = str(creds.get("from_email", "")).strip()
        creds["resend_api_key"] = str(creds.get("resend_api_key", "")).strip()
        creds["inbound_webhook_secret"] = str(creds.get("inbound_webhook_secret", "")).strip()
        smtp_ready = all(creds.get(key) for key in ("host", "port", "username", "password"))
        if not (smtp_ready or creds["resend_api_key"]) or not creds["from_email"]:
            raise HTTPException(status_code=422, detail="Provide complete SMTP credentials or a Resend API key, plus a sender email.")
        if not smtp_ready:
            for key in ("host", "port", "username", "password"):
                creds.pop(key, None)
        if "@" not in parseaddr(creds["from_email"])[1]:
            raise HTTPException(status_code=422, detail="Enter a valid sender email address.")
        if smtp_ready:
            try:
                creds["port"] = int(creds["port"])
            except (ValueError, TypeError) as exc:
                raise HTTPException(status_code=422, detail="SMTP port must be a number.") from exc
        tls = creds.get("use_tls", True)
        creds["use_tls"] = tls if isinstance(tls, bool) else str(tls).lower() not in {"0", "false", "off", "no"}
    elif channel in ("sms", "whatsapp"):
        required = ("account_sid", "auth_token", "from_number")
        for key in required:
            creds[key] = str(creds.get(key, "")).strip()
        if not all(creds[key] for key in required):
            raise HTTPException(status_code=422, detail="Enter the Twilio Account SID, Auth Token, and sender number.")
        if channel == "whatsapp" and not creds["from_number"].startswith("whatsapp:"):
            creds["from_number"] = f"whatsapp:{creds['from_number']}"
        if channel == "sms":
            forward_to = str(creds.get("forward_to_number", "")).strip()
            if forward_to and (not forward_to.startswith("+") or not forward_to[1:].isdigit() or not 7 <= len(forward_to[1:]) <= 15):
                raise HTTPException(status_code=422, detail="Enter the gym call-forward number in international format, such as +14155550123.")
            if forward_to:
                creds["forward_to_number"] = forward_to
            else:
                creds.pop("forward_to_number", None)
    elif channel == "telegram":
        creds["bot_token"] = str(creds.get("bot_token", "")).strip()
        if not creds["bot_token"]:
            raise HTTPException(status_code=422, detail="Enter the Telegram bot token.")
    elif channel == "line":
        for key in ("access_token", "channel_secret"):
            creds[key] = str(creds.get(key, "")).strip()
        if not creds["access_token"] or not creds["channel_secret"]:
            raise HTTPException(status_code=422, detail="Enter the LINE channel access token and channel secret.")
    elif channel == "instagram":
        # Older connections stored the token as page_access_token.
        creds["access_token"] = str(creds.pop("access_token", "") or creds.pop("page_access_token", "")).strip()
        creds.pop("page_access_token", None)
        for key in ("sender_id", "app_secret", "verify_token"):
            creds[key] = str(creds.get(key, "")).strip()
        if not all(creds[key] for key in ("access_token", "app_secret", "verify_token")):
            raise HTTPException(status_code=422, detail="Enter the Instagram access token, Instagram app secret, and webhook verify token.")
        if creds["sender_id"] and not creds["sender_id"].isdigit():
            raise HTTPException(status_code=422, detail="The Instagram account ID is numeric. Leave it blank to detect it from the token.")
        if not creds["sender_id"]:
            creds.pop("sender_id")
    elif channel == "messenger":
        for key in ("sender_id", "page_access_token", "app_secret", "verify_token"):
            creds[key] = str(creds.get(key, "")).strip()
        if not all(creds[key] for key in ("sender_id", "page_access_token", "app_secret", "verify_token")):
            raise HTTPException(status_code=422, detail="Enter the Facebook Page ID, Page access token, app secret, and webhook verify token.")
        if not creds["sender_id"].isdigit():
            raise HTTPException(status_code=422, detail="The Facebook Page ID is numeric.")
        if channel == "messenger":
            forms = list(dict.fromkeys(item.strip() for item in str(creds.get("lead_form_ids", "")).split(",") if item.strip()))
            if len(forms) > 20 or any(not re.fullmatch(r"\d{1,32}", item) for item in forms):
                raise HTTPException(status_code=422, detail="Enter up to 20 numeric Facebook lead form IDs, separated by commas.")
            if forms:
                creds["lead_form_ids"] = ",".join(forms)
            else:
                creds.pop("lead_form_ids", None)
    elif channel == "wechat":
        for key in ("app_id", "app_secret", "verify_token"):
            creds[key] = str(creds.get(key, "")).strip()
        if not all(creds.values()):
            raise HTTPException(status_code=422, detail="Enter the WeChat App ID, App Secret, and webhook token.")
    elif channel == "web_chat":
        if source.get("enabled") is not True:
            raise HTTPException(status_code=422, detail="Enable the member web chat before connecting it.")
        creds = {"enabled": True}
    return creds


async def _connection(session: AsyncSession, org_id: str, channel: str):
    return (
        await session.execute(
            select(InboxChannelConnection).where(
                InboxChannelConnection.organization_id == org_id,
                InboxChannelConnection.channel == channel,
            )
        )
    ).scalar_one_or_none()


def webhook_url(org_id: str, channel: str, token: str | None = None) -> str | None:
    if channel == "web_chat":
        return None
    if channel == "email":
        return f"{settings.inbox_public_webhook_base_url.rstrip('/')}/api/v1/inbox/webhooks/{org_id}/resend" if settings.inbox_public_webhook_base_url else None
    if not settings.inbox_public_webhook_base_url:
        return None
    suffix = "twilio" if channel in ("sms", "whatsapp") else "meta" if channel in ("instagram", "messenger") else channel
    url = f"{settings.inbox_public_webhook_base_url.rstrip('/')}/api/v1/inbox/webhooks/{org_id}/{suffix}"
    if channel in {"instagram", "messenger"}:
        url = f"{url}/{channel}"
    return f"{url}?hook={token}" if token and channel in {"line", "instagram", "messenger", "wechat"} else url


async def list_connections(session: AsyncSession, org_id: str) -> list[dict]:
    rows = (
        await session.execute(
            select(InboxChannelConnection).where(InboxChannelConnection.organization_id == org_id)
        )
    ).scalars().all()
    by_channel = {row.channel: row for row in rows}
    from app.models.organization import Organization
    org = await session.get(Organization, org_id)
    return [
        {
            "channel": channel,
            "connected": channel in by_channel,
            "connected_at": by_channel[channel].connected_at if channel in by_channel else None,
            "webhook_url": (
                f"{settings.frontend_url.rstrip('/')}/chat/{org.org_code}"
                if channel == "web_chat" and channel in by_channel and org
                else webhook_url(org_id, channel, by_channel[channel].webhook_token if channel in by_channel else None)
                if channel != "email" or (channel in by_channel and decrypt_credentials(by_channel[channel]).get("inbound_webhook_secret"))
                else None
            ),
            "voice_webhook_url": (
                f"{settings.inbox_public_webhook_base_url.rstrip('/')}/api/v1/inbox/webhooks/{org_id}/twilio/voice"
                if channel == "sms" and channel in by_channel and decrypt_credentials(by_channel[channel]).get("forward_to_number")
                and settings.inbox_public_webhook_base_url else None
            ),
            "account_name": (
                decrypt_credentials(by_channel[channel]).get("account_name")
                if channel in by_channel and channel in {"instagram", "messenger", "telegram"} else None
            ),
        }
        for channel in sorted(CHANNELS)
    ]


async def connect(
    session: AsyncSession, *, org_id: str, channel: str, source: dict[str, Any]
) -> dict:
    creds = _validate(channel, source)
    if (channel in {"sms", "whatsapp", "telegram", "line", "instagram", "messenger", "wechat"} or (channel == "email" and creds.get("inbound_webhook_secret"))) and not settings.inbox_public_webhook_base_url.startswith("https://"):
        raise HTTPException(
            status_code=422,
            detail="Set INBOX_PUBLIC_WEBHOOK_BASE_URL to your public HTTPS API origin before connecting inbound messaging channels.",
        )
    if channel == "email":
        await _verify_email(creds)
    elif channel in ("sms", "whatsapp"):
        await _verify_twilio(creds)
    elif channel == "line":
        await _verify_line(creds)
    elif channel == "messenger":
        await _connect_messenger(creds)
    elif channel == "instagram":
        await _connect_instagram(creds)
    elif channel == "telegram":
        await _verify_telegram(creds, settings.inbox_public_webhook_base_url)
    elif channel == "wechat":
        await _verify_wechat(creds)

    hook_token = secrets.token_urlsafe(32) if channel in {"line", "instagram", "messenger", "wechat"} else None
    url = webhook_url(org_id, channel, hook_token)
    if channel == "email" and not creds.get("inbound_webhook_secret"):
        url = None
    if channel == "web_chat":
        from app.models.organization import Organization
        org = await session.get(Organization, org_id)
        url = f"{settings.frontend_url.rstrip('/')}/chat/{org.org_code}" if org else None
    if channel == "telegram":
        creds["webhook_secret"] = secrets.token_urlsafe(32).replace(".", "_")
        await _telegram_request(
            creds["bot_token"], "setWebhook",
            {"url": url, "secret_token": creds["webhook_secret"], "allowed_updates": ["message"]},
        )

    cipher = encrypt_credentials(creds)
    row = await _connection(session, org_id, channel)
    if row is None:
        row = InboxChannelConnection(
            organization_id=org_id, channel=channel, credentials_ciphertext=cipher,
            webhook_token=hook_token,
        )
    else:
        row.credentials_ciphertext = cipher
        row.webhook_token = hook_token
        row.connected_at = now_utc()
    session.add(row)
    await session.flush()
    voice_url = (
        f"{settings.inbox_public_webhook_base_url.rstrip('/')}/api/v1/inbox/webhooks/{org_id}/twilio/voice"
        if channel == "sms" and creds.get("forward_to_number") and settings.inbox_public_webhook_base_url else None
    )
    return {
        "channel": channel, "connected": True, "connected_at": row.connected_at,
        "webhook_url": url, "voice_webhook_url": voice_url, "account_name": creds.get("account_name"),
    }


async def disconnect(session: AsyncSession, *, org_id: str, channel: str) -> None:
    if channel not in CHANNELS:
        raise HTTPException(status_code=404, detail="This inbox channel cannot be disconnected here.")
    row = await _connection(session, org_id, channel)
    if row is None:
        return
    if channel == "telegram":
        creds = decrypt_credentials(row)
        try:
            await _telegram_request(creds["bot_token"], "deleteWebhook")
        except HTTPException:
            # Allow owners to remove stale/revoked bot credentials even if the
            # provider no longer accepts an API request with the saved token.
            pass
    await session.delete(row)


async def get_credentials(session: AsyncSession, org_id: str, channel: str) -> dict | None:
    row = await _connection(session, org_id, channel)
    return decrypt_credentials(row) if row else None


async def get_connection(session: AsyncSession, org_id: str, channel: str):
    return await _connection(session, org_id, channel)
