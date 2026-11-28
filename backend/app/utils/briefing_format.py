"""Shared presentation for emailed and PDF workspace briefings."""

import re
from html import escape

HEADINGS = {
    "AI summary", "Workspace overview", "Workspace overview (UTC)",
    "Collections and expenses", "All-time collections and expenses", "Members by status",
}


def clean_line(line: str) -> str:
    line = line.replace("**", "").replace("__", "")
    line = re.sub(r"\b[0-9a-fA-F]{32,}\b", "[record]", line)
    return line.translate(str.maketrans({"\u2011": "-", "\u2013": "-", "\u2014": "-", "\u2019": "'", "\u2018": "'", "\u201c": '"', "\u201d": '"', "\u2022": "-", "\u00a0": " "}))


def briefing_html(org_name: str, body: str) -> str:
    blocks = []
    for line in body.splitlines():
        line = clean_line(line.strip())
        if not line:
            continue
        if line in HEADINGS:
            blocks.append(f'<h2 style="font-size:15px;margin:24px 0 10px;color:#172033">{escape(line)}</h2>')
        elif ": " in line and not line.startswith("-"):
            label, value = line.split(": ", 1)
            blocks.append(f'<div style="padding:7px 0;border-bottom:1px solid #e9edf2"><span style="color:#526174">{escape(label)}</span><strong style="float:right;color:#172033">{escape(value)}</strong></div>')
        else:
            blocks.append(f'<p style="margin:8px 0;line-height:1.6">{escape(line)}</p>')
    return (f'<div style="background:#f3f5f8;padding:24px 12px;font-family:Arial,sans-serif;color:#172033">'
            f'<div style="max-width:600px;margin:auto;background:#fff;border:1px solid #e3e8ef;border-radius:12px;overflow:hidden">'
            f'<div style="background:#192338;color:white;padding:26px 30px"><div style="font-size:12px;letter-spacing:.08em">ZCRON</div>'
            f'<h1 style="font-size:23px;margin:12px 0 4px">Workspace report</h1><div style="color:#d2dae8">{escape(org_name)}</div></div>'
            f'<div style="padding:8px 30px 26px;font-size:14px">{"".join(blocks)}'
            f'<p style="margin-top:24px;color:#64748b;font-size:12px">A PDF copy is attached. You can change this schedule in Settings.</p></div></div></div>')
