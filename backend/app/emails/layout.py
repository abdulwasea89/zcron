"""One minimal design for every email: black text on white, nothing else.

A greeting, a few short sentences, the one thing that matters, one button. Every
message gets a plain-text twin. All values are escaped, so a gym called
``Bell & Co`` can't break the markup, and only http(s) addresses become links.
"""

from __future__ import annotations

from dataclasses import dataclass
from html import escape

BRAND = "Zcron"
_FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
_MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"


@dataclass(frozen=True)
class Email:
    subject: str
    text: str
    html: str


def _is_link(value: str) -> bool:
    return value.startswith(("https://", "http://")) and not any(c.isspace() for c in value)


def _paragraph(text: str, *, size: int = 15) -> str:
    lines = "<br>".join(
        f'<a href="{escape(line)}" style="color:#000000;word-break:break-all">{escape(line)}</a>'
        if _is_link(line) else escape(line)
        for line in text.splitlines()
    )
    return f'<p style="margin:0 0 18px;font-size:{size}px;line-height:1.65;color:#000000">{lines}</p>'


def _code(code: str) -> str:
    # Short codes are shown large; long tokens wrap instead of overflowing.
    look = "font-size:34px;letter-spacing:.18em" if len(code) <= 12 else "font-size:14px"
    return (f'<p style="margin:28px 0;font-family:{_MONO};{look};line-height:1.3;font-weight:700;'
            f'color:#000000;word-break:break-all">{escape(code)}</p>')


def _details(rows: list[tuple[str, str]]) -> str:
    lines = "".join(
        f'<tr><td valign="top" style="padding:3px 24px 3px 0;font-size:15px;color:#000000">{escape(label)}</td>'
        f'<td valign="top" style="padding:3px 0;font-size:15px;font-weight:700;color:#000000">{escape(value)}</td></tr>'
        for label, value in rows
    )
    return f'<table role="presentation" cellspacing="0" cellpadding="0" style="margin:6px 0 24px">{lines}</table>'


def _button(label: str, url: str) -> str:
    if not _is_link(url):
        return _paragraph(url)
    return (
        '<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0"><tr>'
        '<td bgcolor="#000000" style="background:#000000">'
        f'<a href="{escape(url)}" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;'
        f'color:#ffffff;text-decoration:none">{escape(label)}</a></td></tr></table>'
        f'<p style="margin:0 0 18px;font-size:12px;line-height:1.6;color:#000000">Or open this link:<br>'
        f'<a href="{escape(url)}" style="color:#000000;word-break:break-all">{escape(url)}</a></p>'
    )


def _page(*, subject: str, content: str, sender: str | None) -> str:
    footer = f"{sender}, sent with {BRAND}" if sender else BRAND
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">'
        '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">'
        f"<title>{escape(subject)}</title></head>"
        f'<body style="margin:0;padding:0;background:#ffffff;font-family:{_FONT}">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#ffffff"><tr>'
        '<td align="center" style="padding:40px 24px">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px"><tr>'
        '<td align="left">'
        f'<p style="margin:0 0 36px;font-size:15px;font-weight:700;color:#000000">{escape(sender or BRAND)}</p>'
        f"{content}"
        f'<p style="margin:44px 0 0;font-size:12px;color:#000000">{escape(footer)}</p>'
        "</td></tr></table></td></tr></table></body></html>"
    )


def compose(
    subject: str, paragraphs: list[str], *, greeting: str = "Hi,", code: tuple[str, str] | None = None,
    details: list[tuple[str, str]] | None = None, button: tuple[str, str] | None = None,
    after: list[str] | None = None, sender: str | None = None,
) -> Email:
    """Build both versions from the same pieces. ``sender`` is the gym's name."""

    text = [greeting, *paragraphs]
    html = [_paragraph(greeting), *map(_paragraph, paragraphs)]
    if code:
        text.append(f"{code[0]}: {code[1]}")
        html.append(_code(code[1]))
    if details:
        text.append("\n".join(f"{label}: {value}" for label, value in details))
        html.append(_details(details))
    if button:
        text.append(f"{button[0]}:\n{button[1]}")
        html.append(_button(*button))
    for extra in after or []:
        text.append(extra)
        html.append(_paragraph(extra, size=13))
    text.append(sender or BRAND)
    return Email(subject=subject, text="\n\n".join(text),
                 html=_page(subject=subject, content="".join(html), sender=sender))


def from_text(subject: str, body: str) -> str:
    """The same design for messages written as plain text (including the ones
    gyms write themselves)."""

    blocks = []
    for block in (b.strip() for b in body.strip().split("\n\n")):
        if block:
            blocks.append(_button("Open", block) if _is_link(block) else _paragraph(block))
    return _page(subject=subject, content="".join(blocks), sender=None)
