"""Every email renders both ways, and user text can never become markup."""

from __future__ import annotations

import pytest

from app.emails import templates
from app.emails.layout import from_text
from scripts.preview_emails import SAMPLES


@pytest.mark.parametrize("name", sorted(SAMPLES))
def test_every_email_has_subject_text_and_html(name):
    email = SAMPLES[name]()
    assert email.subject and len(email.subject) < 90 and "\n" not in email.subject
    assert email.text.startswith("Hi") and "None" not in email.text
    assert email.html.startswith("<!doctype html>")


def test_gym_text_is_escaped_and_only_web_addresses_link():
    email = templates.application_declined("Bell & <b>Co</b>", '<script>alert(1)</script>')
    assert "<script>" not in email.html and "<b>Co</b>" not in email.html and "Bell &amp;" in email.html
    assert 'href="javascript:' not in from_text("Hi", "javascript:alert(1)")


def test_secrets_in_links_stay_out_of_server_logs():
    email = templates.password_reset("a@b.com", "secret-token")
    assert "/forgot-password#" in email.text and "?token=" not in email.text
