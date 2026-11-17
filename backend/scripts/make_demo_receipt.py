"""Generate a cash-payment receipt image for testing the AI receipt upload.

Defaults match the demo gym (DEMO-GYM-2026, Iron Pulse Boxing) and its
Monthly Unlimited plan, so the receipt passes the plan / gym-name / date
cross-checks. Every run gets a fresh receipt number, so re-uploads are not
caught by the "receipt # used before" check (the image hash still differs
because the number changes).

Usage (needs Pillow; the system python3 has it):
    python3 backend/scripts/make_demo_receipt.py
    python3 backend/scripts/make_demo_receipt.py --date 2026-11-14 --out ~/Pictures/receipt.png
"""

from __future__ import annotations

import argparse
import random
from datetime import date, datetime
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    try:
        return ImageFont.truetype(str(FONT_DIR / name), size)
    except OSError:
        return ImageFont.load_default(size)


def build(args: argparse.Namespace) -> Path:
    paid_on = date.fromisoformat(args.date) if args.date else date.today()
    receipt_no = args.receipt_no or f"IPB-{paid_on:%Y%m%d}-{random.randint(1000, 9999)}"
    amount = f"${args.amount:,.2f}"

    W, H = 760, 1120
    img = Image.new("RGB", (W, H), "#fbfaf6")
    d = ImageDraw.Draw(img)
    mono, mono_b = font("DejaVuSansMono.ttf", 24), font("DejaVuSansMono-Bold.ttf", 24)
    title, big = font("DejaVuSans-Bold.ttf", 44), font("DejaVuSansMono-Bold.ttf", 40)
    small = font("DejaVuSansMono.ttf", 20)

    y = 60

    def center(text: str, f, color="#111", gap=12):
        nonlocal y
        w = d.textlength(text, font=f)
        d.text(((W - w) / 2, y), text, font=f, fill=color)
        y += f.size + gap

    def rule():
        nonlocal y
        y += 8
        for x in range(50, W - 50, 16):
            d.line([(x, y), (x + 8, y)], fill="#888", width=2)
        y += 26

    def row(label: str, value: str, f=mono, vf=None):
        nonlocal y
        d.text((60, y), label, font=f, fill="#333")
        vf = vf or f
        d.text((W - 60 - d.textlength(value, font=vf), y), value, font=vf, fill="#111")
        y += f.size + 18

    center(args.gym, title)
    center(args.address, small, "#444", 6)
    center(f"Gym code: {args.org_code}", small, "#444")
    y += 10
    center("PAYMENT RECEIPT", mono_b)
    rule()
    row("Receipt #", receipt_no)
    row("Date", f"{paid_on:%b %d, %Y}")
    row("Time", datetime.now().strftime("%I:%M %p"))
    rule()
    row("Received from", args.payer)
    row("Email", args.email, small)
    row("Membership", args.plan)
    row("Billing", "Monthly")
    row("Payment method", args.method)
    rule()
    row("Subtotal", amount)
    row("Tax", "$0.00")
    y += 6
    row("TOTAL PAID", amount, mono_b, big)
    rule()
    center(f"Paid to: {args.gym}", mono)
    center("Received by: Front desk", mono, "#333")
    y += 30
    d.line([(W - 330, y + 40), (W - 70, y + 40)], fill="#333", width=2)
    d.text((W - 330, y + 48), "Authorized signature", font=small, fill="#555")
    y += 120
    center("Thank you for training with us!", mono, "#333")

    # A little ink grain so it reads as a photographed paper receipt.
    px = img.load()
    rnd = random.Random(receipt_no)
    for _ in range(9000):
        x, yy = rnd.randrange(W), rnd.randrange(H)
        r, g, b = px[x, yy]
        n = rnd.randint(-10, 10)
        px[x, yy] = (max(0, min(255, r + n)), max(0, min(255, g + n)), max(0, min(255, b + n)))

    out = Path(args.out or f"receipt-{receipt_no}.png").expanduser()
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, "PNG")
    print(f"Saved {out.resolve()}  ({receipt_no}, {amount}, {paid_on})")
    return out


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--gym", default="Iron Pulse Boxing")
    p.add_argument("--org-code", default="DEMO-GYM-2026")
    p.add_argument("--address", default="214 Bowery, New York, NY")
    p.add_argument("--payer", default="Abdul Wasea")
    p.add_argument("--email", default="abdulwasea5678@gmail.com")
    p.add_argument("--plan", default="Monthly Unlimited")
    p.add_argument("--amount", type=float, default=149.00)
    p.add_argument("--method", default="Cash")
    p.add_argument("--date", help="YYYY-MM-DD, default today")
    p.add_argument("--receipt-no", help="default: random IPB-YYYYMMDD-NNNN")
    p.add_argument("--out", help="output .png path")
    build(p.parse_args())


if __name__ == "__main__":
    main()
