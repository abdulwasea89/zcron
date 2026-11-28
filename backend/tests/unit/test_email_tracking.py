import base64

import pytest

from app.integrations import email
from app.utils.briefing_format import briefing_html
from app.utils.pdf import render_briefing_pdf


@pytest.mark.asyncio
async def test_resend_campaign_sender_returns_provider_message_id(monkeypatch):
    async def run_inline(function, *args, **kwargs):
        return function(*args, **kwargs)

    monkeypatch.setattr(email.settings, "smtp_host", "")
    monkeypatch.setattr(email.settings, "smtp_user", "")
    monkeypatch.setattr(email.settings, "smtp_password", "")
    monkeypatch.setattr(email.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(email, "_send_sync", lambda _params: {"id": "email-123"})
    monkeypatch.setattr(email.asyncio, "to_thread", run_inline)

    result = await email.send_email_tracked_safe("member@example.com", "Gym update", "Hello")

    assert result.accepted is True
    assert result.provider_message_id == "email-123"


@pytest.mark.asyncio
async def test_resend_receives_pdf_attachment(monkeypatch):
    sent = []

    async def run_inline(function, *args, **kwargs):
        return function(*args, **kwargs)

    monkeypatch.setattr(email.settings, "smtp_host", "")
    monkeypatch.setattr(email.settings, "smtp_user", "")
    monkeypatch.setattr(email.settings, "smtp_password", "")
    monkeypatch.setattr(email.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(email, "_send_sync", lambda params: sent.append(params) or {"id": "123"})
    monkeypatch.setattr(email.asyncio, "to_thread", run_inline)
    await email.send_email_tracked("owner@example.com", "Brief", "Hello", pdf_attachment=("brief.pdf", b"%PDF-test"))
    assert sent[0]["attachments"][0]["filename"] == "brief.pdf"
    assert base64.b64decode(sent[0]["attachments"][0]["content"]) == b"%PDF-test"


def test_briefing_pdf_keeps_long_reports_across_pages():
    pdf = render_briefing_pdf("Daily brief", "\n".join(f"Report line {i}" for i in range(45)))
    assert b"/Count 2" in pdf
    assert b"Report line 44" in pdf


def test_briefing_formats_text_without_markup_or_unescaped_html():
    text = "AI summary\n**Headline:** Eight check‑ins\n\nWorkspace overview (UTC)\nActive members: 7"
    pdf = render_briefing_pdf("Gym report", text)
    html = briefing_html("Gym <West>", text)
    assert b"**" not in pdf and b"check-ins" in pdf
    assert "**" not in html and "Gym &lt;West&gt;" in html
    assert "Active members" in html and "<strong" in html
