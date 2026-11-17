"""Build docs/Acron_Launch_Readiness_and_User_Flows.pdf.

Run from the repo root:  python3 docs/tools/build_launch_report.py
Requires reportlab and the DejaVu fonts (fonts-dejavu on Debian/Ubuntu).
Edit the content below when a feature's status changes, then rebuild.
"""
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import registerFontFamily
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table,
                                TableStyle, PageBreak, KeepTogether, NextPageTemplate)
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.graphics.shapes import Drawing, Rect, String, Line, Polygon

OUT = sys.argv[1] if len(sys.argv) > 1 else str(Path(__file__).resolve().parents[1] / "Acron_Launch_Readiness_and_User_Flows.pdf")
REPORT_DATE = "14 November 2026"
FD = "/usr/share/fonts/truetype/dejavu/"
pdfmetrics.registerFont(TTFont("Sans", FD + "DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("Sans-Bold", FD + "DejaVuSans-Bold.ttf"))
pdfmetrics.registerFont(TTFont("Sans-It", FD + "DejaVuSans-Oblique.ttf"))
pdfmetrics.registerFont(TTFont("Mono", FD + "DejaVuSansMono.ttf"))
registerFontFamily("Sans", normal="Sans", bold="Sans-Bold", italic="Sans-It", boldItalic="Sans-Bold")

INK = colors.HexColor("#14161a"); MUTED = colors.HexColor("#5b616e"); RULE = colors.HexColor("#d9dce1")
BRAND = colors.HexColor("#1f4fd1"); SOFT = colors.HexColor("#f3f5f8")
STATUS = {
    "BUILT":      (colors.HexColor("#1d7a46"), colors.HexColor("#e3f4ea"), "Works in the code today"),
    "UNVERIFIED": (colors.HexColor("#1f5fae"), colors.HexColor("#e2edf9"), "Built, but never run against the live provider (Stripe, email, SMS...)"),
    "PARTIAL":    (colors.HexColor("#9a6200"), colors.HexColor("#fbf0d9"), "Some of it exists; a piece the flow needs is missing"),
    "MISSING":    (colors.HexColor("#b42318"), colors.HexColor("#fde7e5"), "Not built; the flow breaks or the step is skipped"),
    "CHANGED":    (colors.HexColor("#6b3fb5"), colors.HexColor("#efe8fb"), "Built differently from CLAUDE.md on purpose; spec or code must be aligned"),
    "RISK":       (colors.HexColor("#7a1010"), colors.HexColor("#f8dada"), "Exists but unsafe to ship as-is"),
}

ss = {}
ss["body"] = ParagraphStyle("body", fontName="Sans", fontSize=9.2, leading=13.4, textColor=INK, spaceAfter=5)
ss["small"] = ParagraphStyle("small", parent=ss["body"], fontSize=7.9, leading=10.6, spaceAfter=0)
ss["cell"] = ParagraphStyle("cell", parent=ss["body"], fontSize=8, leading=10.6, spaceAfter=0)
ss["h1"] = ParagraphStyle("h1", fontName="Sans-Bold", fontSize=19, leading=24, textColor=INK, spaceBefore=4, spaceAfter=8)
ss["h2"] = ParagraphStyle("h2", fontName="Sans-Bold", fontSize=13, leading=17, textColor=INK, spaceBefore=12, spaceAfter=5, keepWithNext=1)
ss["h3"] = ParagraphStyle("h3", fontName="Sans-Bold", fontSize=10.2, leading=14, textColor=BRAND, spaceBefore=8, spaceAfter=3, keepWithNext=1)
ss["why"] = ParagraphStyle("why", parent=ss["body"], backColor=SOFT, borderPadding=(6, 8, 6, 8), leftIndent=8, rightIndent=8,
                           spaceBefore=4, spaceAfter=10, textColor=INK)
ss["bullet"] = ParagraphStyle("bullet", parent=ss["body"], leftIndent=12, bulletIndent=2, spaceAfter=2.5)


def P(t, s="body"): return Paragraph(t, ss[s])
def B(t): return Paragraph(t, ss["bullet"], bulletText="•")
def code(t): return f'<font name="Mono" size="7.4" color="#3b4150">{t}</font>'


def chip(status):
    fg, bg, _ = STATUS[status]
    t = Table([[Paragraph(f'<font name="Sans-Bold" size="6.8" color="{fg.hexval()}">{status}</font>', ss["cell"])]],
              colWidths=[19 * mm], rowHeights=[5.2 * mm])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), bg), ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                           ("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 1),
                           ("RIGHTPADDING", (0, 0), (-1, -1), 1), ("TOPPADDING", (0, 0), (-1, -1), 0),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    return t


def grid(header, rows, widths, status_col=None, zebra=True):
    data = [[Paragraph(f"<b>{h}</b>", ss["cell"]) for h in header]]
    for r in rows:
        data.append([chip(c) if i == status_col else Paragraph(c, ss["cell"]) if isinstance(c, str) else c
                     for i, c in enumerate(r)])
    t = Table(data, colWidths=widths, repeatRows=1)
    st = [("FONT", (0, 0), (-1, -1), "Sans", 8), ("VALIGN", (0, 0), (-1, -1), "TOP"),
          ("LINEBELOW", (0, 0), (-1, 0), 0.8, INK), ("LINEBELOW", (0, 1), (-1, -1), 0.3, RULE),
          ("TOPPADDING", (0, 0), (-1, -1), 3.2), ("BOTTOMPADDING", (0, 0), (-1, -1), 3.2),
          ("LEFTPADDING", (0, 0), (-1, -1), 3.5), ("RIGHTPADDING", (0, 0), (-1, -1), 3.5)]
    if zebra:
        for i in range(2, len(data), 2):
            st.append(("BACKGROUND", (0, i), (-1, i), colors.HexColor("#fafbfc")))
    t.setStyle(TableStyle(st))
    return t


W = A4[0] - 36 * mm


def journey(steps):
    per_row = 5
    bw, bh, gap = (W - (per_row - 1) * 8) / per_row, 15 * mm, 8
    rows = (len(steps) + per_row - 1) // per_row
    h = rows * (bh + 7 * mm) - 3 * mm
    d = Drawing(W, h)
    for i, (label, status) in enumerate(steps):
        r, c = divmod(i, per_row)
        x = c * (bw + gap); y = h - (r + 1) * bh - r * 7 * mm
        fg, bg, _ = STATUS[status]
        d.add(Rect(x, y, bw, bh, fillColor=bg, strokeColor=fg, strokeWidth=0.9, rx=3, ry=3))
        d.add(Rect(x, y + bh - 2.2, bw, 2.2, fillColor=fg, strokeColor=None))
        d.add(String(x + 4, y + bh - 10, f"{i + 1}", fontName="Sans-Bold", fontSize=7, fillColor=fg))
        d.add(String(x + bw - 4, y + bh - 10, status, fontName="Sans-Bold", fontSize=5.6, fillColor=fg, textAnchor="end"))
        lines, cur = [], ""
        for w_ in label.split():
            test = (cur + " " + w_).strip()
            if pdfmetrics.stringWidth(test, "Sans", 7) > bw - 8:
                lines.append(cur); cur = w_
            else:
                cur = test
        lines.append(cur)
        for j, ln in enumerate(lines[:3]):
            d.add(String(x + 4, y + bh - 19 - j * 8.2, ln, fontName="Sans", fontSize=7, fillColor=INK))
        if c < per_row - 1 and i < len(steps) - 1:
            ax = x + bw + 1; ay = y + bh / 2
            d.add(Line(ax, ay, ax + gap - 3, ay, strokeColor=MUTED, strokeWidth=0.8))
            d.add(Polygon([ax + gap - 2, ay, ax + gap - 5, ay + 2, ax + gap - 5, ay - 2], fillColor=MUTED, strokeColor=None))
    return d


def flow(title, who, why, steps, notes=None):
    out = [KeepTogether([P(title, "h3"), P(f"<b>Who:</b> {who}", "small"), Spacer(1, 3),
                         P(f"<b>Why this flow exists.</b> {why}", "why"),
                         journey([(s[0], s[2]) for s in steps])]), Spacer(1, 6)]
    rows = [[str(i + 1), f"<b>{s[0]}</b>", s[1], s[2], s[3]] for i, s in enumerate(steps)]
    out.append(grid(["#", "Step", "Where", "Status", "What happens / evidence"], rows,
                    [7.5 * mm, 36 * mm, 22 * mm, 21 * mm, W - 86.5 * mm], status_col=3))
    if notes:
        out.append(Spacer(1, 4))
        out.extend(B(n) for n in notes)
    out.append(Spacer(1, 8))
    return out


class Doc(BaseDocTemplate):
    def afterFlowable(self, f):
        if isinstance(f, Paragraph) and f.style.name in ("h1", "h2"):
            lvl = 0 if f.style.name == "h1" else 1
            key = f"k{id(f)}"
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(f.getPlainText(), key, level=lvl, closed=lvl > 0)
            self.notify("TOCEntry", (lvl, f.getPlainText(), self.page, key))


def on_page(c, d):
    c.saveState()
    c.setFont("Sans", 7.2); c.setFillColor(MUTED)
    c.drawString(18 * mm, 11 * mm, f"Acron · Launch readiness & user-flow manual · {REPORT_DATE}")
    c.drawRightString(A4[0] - 18 * mm, 11 * mm, f"{d.page}")
    c.setStrokeColor(RULE); c.setLineWidth(0.4); c.line(18 * mm, 14 * mm, A4[0] - 18 * mm, 14 * mm)
    c.restoreState()


def on_cover(c, d):
    c.saveState()
    c.setFillColor(colors.HexColor("#0f1a33")); c.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
    c.setFillColor(BRAND); c.rect(0, A4[1] - 9 * mm, A4[0], 9 * mm, fill=1, stroke=0)
    x = 22 * mm
    c.setFillColor(colors.HexColor("#8fb0ff")); c.setFont("Sans-Bold", 9)
    c.drawString(x, A4[1] - 60 * mm, "ACRON · GYM OPERATIONS PLATFORM")
    c.setFillColor(colors.white); c.setFont("Sans-Bold", 30)
    c.drawString(x, A4[1] - 78 * mm, "Launch Readiness")
    c.drawString(x, A4[1] - 92 * mm, "& User-Flow Manual")
    c.setFont("Sans", 11.5); c.setFillColor(colors.HexColor("#c9d4ee"))
    for i, ln in enumerate(["How owners, managers, front desk, trainers and members use",
                            "Acron on web and mobile — every step of every journey",
                            "marked as built, partial, missing or unverified, with the",
                            "launch blockers that stand between today and first customers."]):
        c.drawString(x, A4[1] - 110 * mm - i * 16, ln)
    y = 70 * mm
    c.setFillColor(colors.HexColor("#9fb0d3"))
    for i, (k, v) in enumerate([("Date", REPORT_DATE),
                                ("Scope", "backend/ (FastAPI) · frontend/ (Next.js web portal) · mobileapp/ (Expo)"),
                                ("Sources", "CLAUDE.md spec, docs/, FEATURE_DELIVERY_LEDGER, V1 plan, gap audit, code"),
                                ("Method", "Static code and document review — no live Stripe/email/device runs")]):
        c.setFont("Sans-Bold", 8.5); c.drawString(x, y - i * 14, k.upper())
        c.setFont("Sans", 8.5); c.drawString(x + 24 * mm, y - i * 14, v)
    c.restoreState()


doc = Doc(OUT, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=17 * mm, bottomMargin=20 * mm,
          title="Acron — Launch Readiness & User-Flow Manual", author="Acron")
frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="f")
doc.addPageTemplates([PageTemplate("cover", [frame], onPage=on_cover), PageTemplate("main", [frame], onPage=on_page)])

S = [NextPageTemplate("main"), PageBreak()]
S.append(Paragraph("Contents", ParagraphStyle("toch", parent=ss["h1"])))
toc = TableOfContents()
toc.levelStyles = [ParagraphStyle("t0", fontName="Sans-Bold", fontSize=9.5, leading=15, leftIndent=0),
                   ParagraphStyle("t1", fontName="Sans", fontSize=8.6, leading=12.5, leftIndent=12, textColor=MUTED)]
S += [toc, PageBreak()]

# ------------------------------------------------------------------ 1 Exec summary
S.append(P("1. Executive summary", "h1"))
S.append(P("<b>Verdict: Acron is feature-rich but not launch-ready.</b> The web portal is close: the twelve Version 1 "
           "priorities in <i>docs/V1_GYM_ADMIN_PLAN.md</i> are implemented and tested, and the public site, member "
           "timeline, payroll outputs, analytics comparisons and assistant citations have since been built. What stops a "
           "launch is mostly (a) money and messaging never having been run against live providers, (b) no production "
           "infrastructure, and (c) mobile gaps such as push notifications, the gym switcher and store setup. "
           "Members can now <b>renew by card</b> and <b>upload a cash receipt</b> in the app."))
S.append(P("Readiness by surface", "h2"))
S.append(grid(["Surface", "Readiness", "Summary"], [
    ["<b>Backend API</b>", "PARTIAL", "Broad, tested business logic (over 680 tests, idempotency, audit, tenancy). Missing: push-token storage, object storage. Stripe, email and SMS never run live."],
    ["<b>Web portal</b>", "PARTIAL", "Strongest surface: about 40 admin pages plus a public site (legal text needs review). Missing: role-aware navigation. Must hide: half-built retail."],
    ["<b>Mobile app</b>", "MISSING", "Registration (now Stripe-hosted checkout), signup, login, renewal by card, receipt upload, classes, cash logging and approvals work. Blockers: push never reaches a device; no gym switcher; not configured for the App Store or Play Store."],
    ["<b>Infrastructure</b>", "MISSING", "infra/prod is empty. No proven Postgres + RLS deployment, workers, backups, staging or error monitoring. Uploaded files are stored as database blobs."],
], [30 * mm, 22 * mm, W - 52 * mm], status_col=1))
S.append(P("Top 10 launch blockers", "h2"))
S.append(grid(["#", "Blocker", "Surface", "Why it blocks launch"], [
    ["1", "Member card payments never run live", "Mobile + API", "Renewal by card is built (Stripe payment sheet on the gym's account, confirmed with Stripe, extends running terms) but has not been run with real keys. Mobile member signup still sends a stub card."],
    ["2", "Receipts need staff review capacity", "Mobile + Web", "Members upload receipts from the app; every receipt waits for staff to confirm the transfer, so someone must work the review queue daily."],
    ["3", "Push notifications never delivered", "Mobile + API", "The app never requests an Expo token and the backend has no column to store one, so " + code("integrations/push.py") + " always falls back to the log stub."],
    ["4", "Stripe never run end to end", "API + Web", "SaaS checkout, Connect onboarding, member payment, refunds, failed-payment grace, 3-D Secure and webhooks are all unverified with real keys."],
    ["5", "No production infrastructure", "Infra", "Postgres with RLS tested, Redis, Celery worker + beat, backups with a tested restore, staging, TLS and domain."],
    ["6", "Files stored in the database", "API", "Receipt images and signed waivers are LargeBinary columns. Move them to S3/R2 with signed URLs."],
    ["7", "Email and SMS not live", "API", "Verification codes, welcome, invoices and campaigns are untested with a real provider. Signup fails if the code never arrives."],
    ["8", "Mobile not store-ready", "Mobile", "No eas.json; the name, slug and scheme are “mobileapp”; no bundle ID or package; default icon and splash; no camera or photo permission strings."],
    ["9", "Legal pages need final details (public site now built)", "Web", "Landing, pricing, privacy, terms, refund and contact pages exist. Before launch: set the support email and legal entity, and have a lawyer review the text."],
    ["10", "Unsafe leftovers", "Web", "Retail POS is half-built (the ledger says “Do not deploy”). The dev-only /scratch page has been deleted, and a second workspace now stays locked until paid."],
], [7.5 * mm, 39 * mm, 22 * mm, W - 68.5 * mm]))
S.append(P("How to read this manual", "h2"))
S.append(P("Each user journey in Section 4 starts with <b>why</b> the user goes through it, then shows a colour-coded "
           "journey strip and a step table. Each step names the surface (Web, Mobile or API) and a status:"))
S.append(grid(["Status", "Meaning"], [[k, v[2]] for k, v in STATUS.items()], [24 * mm, W - 24 * mm], status_col=0, zebra=False))
S.append(PageBreak())

# ------------------------------------------------------------------ 2 Who uses Acron
S.append(P("2. Who uses Acron and where", "h1"))
S.append(P("Acron serves three money flows: the gym pays Acron (SaaS), members pay the gym (Stripe Connect Standard; "
           "Acron never touches this money), and the gym pays staff (payroll tracking). Each gym is an isolated tenant. "
           "Five roles share it:"))
S.append(grid(["Role", "Primary surface", "What they come to do", "Mobile experience today"], [
    ["<b>Owner</b>", "Web (full power) + mobile quick actions", "Register and pay for the gym, set it up, create plans, run payroll, see revenue, approve things, control security and billing.", "Admin tabs: dashboard, approvals, tasks, gym status, revenue. Also Stripe and rotate-code screens (see 5.3)."],
    ["<b>Manager</b>", "Web", "Run daily operations: members, plans, approvals, refunds, classes, leads, inbox, retention. No payroll, settings or compensation.", "Same admin tabs as the owner."],
    ["<b>Front desk</b>", "Mobile + web", "Check members in, log cash, approve receipts, handle walk-ins and lockers, reconcile the till at end of day.", "Staff tabs: dashboard, shift, cash, receipts."],
    ["<b>Trainer</b>", "Mobile + web", "Clock shifts, teach classes, log personal-training sessions, see their pay and request advances.", "Same staff tabs as front desk, including a Cash tab the trainer is not permitted to use."],
    ["<b>Member</b>", "Mobile (web for joining)", "Join a gym, pay, book classes, pause or change plans, prove offline payments, switch between gyms.", "Member tabs: dashboard, classes, space, payments, profile."],
], [22 * mm, 30 * mm, 62 * mm, W - 114 * mm]))
S.append(P("Role permissions: spec vs code", "h2"))
S.append(grid(["Capability", "Spec says", "Code does", "Status"], [
    ["Archive plans (manager)", "Confirm only; owner archives", "Manager has full ARCHIVE_PLANS", "CHANGED"],
    ["Process refunds (manager)", "Limited", "Manager has full PROCESS_REFUNDS (no cap found)", "CHANGED"],
    ["Web navigation", "Each role sees its tools", "Sidebar filters by industry module only, not by role. Trainers and front desk see every link and get errors from the API.", "PARTIAL"],
], [38 * mm, 40 * mm, W - 100 * mm, 22 * mm], status_col=3))
S.append(PageBreak())

# ------------------------------------------------------------------ 3 big picture
S.append(P("3. The life of a gym on Acron (big picture)", "h1"))
S.append(P("Read this first. It is the order in which the journeys in Section 4 happen for a new customer."))
S.append(journey([("Owner registers + pays SaaS", "UNVERIFIED"), ("Setup checklist", "BUILT"),
                  ("Connect Stripe", "UNVERIFIED"), ("Create & publish plans", "BUILT"), ("Invite staff, import members", "BUILT"),
                  ("Members join + pay", "UNVERIFIED"), ("Daily ops: check-in, cash, classes", "BUILT"),
                  ("Receipts & approvals", "BUILT"), ("Renewals & expiry", "UNVERIFIED"), ("Payroll & pay stubs", "BUILT")]))
S.append(Spacer(1, 8))
S.append(P("Renewals now work in the app by card or receipt, but no card payment has been run against real Stripe keys yet. "
           "The front of the funnel (registration and signup) is in the same state."))
S.append(PageBreak())

# ------------------------------------------------------------------ 4 flows
S.append(P("4. User journeys — step by step", "h1"))
S.append(P("4.1 Owner journeys", "h2"))
S += flow("Flow A — Register a gym", "Owner (new customer). Web " + code("/register") + " or mobile " + code("(auth)/register/*"),
          "This is how a gym becomes a paying tenant. It creates the organization, the owner account and the gym's org code that members later use to join. Nothing else in Acron works until it is done.",
          [("Find Acron and pricing", "Web", "BUILT", "Public landing, pricing, privacy, terms, refund and contact pages. Legal text awaits review."),
           ("Name, email, strong password", "Web + Mobile", "BUILT", "12+ chars, mixed case, numbers, symbols. Checked against Have I Been Pwned."),
           ("Verify 6-digit email code", "Web + Mobile", "UNVERIFIED", "Verifying now signs the owner into the locked setup workspace (web previously bounced to login). Live email delivery not verified."),
           ("Enter gym details", "Web + Mobile", "BUILT", "Name, industry, address, country, timezone, currency, hours, logo, accent colour."),
           ("Choose tier", "Web + Mobile", "CHANGED", "Starter and Pro are self-serve. Enterprise is sales-assisted."),
           ("Pay first month", "Web + Mobile", "UNVERIFIED", "Stripe-hosted Checkout on both web and mobile; the workspace unlocks only when Stripe confirms the payment. Never run with real keys."),
           ("Organization provisioned", "API", "BUILT", "Tenant org_id, unique org code, owner role."),
           ("Welcome email", "API", "UNVERIFIED", "Welcome logic exists; live sending unverified."),
           ("Add another gym", "Web", "BUILT", "Creates a locked workspace that unlocks only after Stripe-hosted checkout, the same as the first. Enterprise goes through sales.")])
S += flow("Flow B — Set up the gym (setup checklist)", "Owner; manager for plans and staff. Mostly web.",
          "A new gym cannot take members until it can receive money and has something to sell. The checklist walks the owner through exactly those steps.",
          [("See checklist on dashboard", "Web + Mobile", "BUILT", code("/organizations/me/checklist")),
           ("Connect Stripe (Connect Standard)", "Web + Mobile", "UNVERIFIED", "Onboarding redirect and status handling exist. The mobile entry point conflicts with the web-only rule (5.3)."),
           ("Create & publish plans", "Web", "BUILT", "Recurring, pack and drop-in plans. Live price changes need confirmation and warn about likely typos; members saved above a corrected price can be moved down."),
           ("Choose enrollment mode", "Web + Mobile", "BUILT", "Open, approval-required or invite-only."),
           ("Invite staff, set pay rates", "Web", "BUILT", code("/app/staff")),
           ("Import existing members", "Web", "BUILT", "CSV/XLSX mapping, preview and duplicate review, plus each member's current plan and end date (or classes left). Payment and visit history are not imported."),
           ("Publish waivers / health forms", "Web", "BUILT", code("/app/forms"))])
S += flow("Flow C — Run the gym day to day (web)", "Owner and manager. Web portal " + code("/app/*"),
          "This is where most of the gym's work happens: the dashboard, queues (approvals, receipts, inbox), money (payments, refunds, invoices) and growth (leads, retention, campaigns).",
          [("Morning dashboard + daily brief", "Web", "BUILT", "Headline metrics with month-to-date revenue versus last month, checklist and quick actions."),
           ("Clear approvals queue", "Web + Mobile", "BUILT", "Applicants, freeze and plan-change requests."),
           ("Review receipts", "Web + Mobile", "CHANGED", "Every receipt goes to staff review; auto-approval is off by design."),
           ("Payments, refunds, disputes", "Web", "UNVERIFIED", "Built; live Stripe refunds unverified."),
           ("Member invoices / receivables", "Web", "BUILT", "Create, send, record partial payments, void with a reason."),
           ("Classes, attendance, walk-ins", "Web", "BUILT", "Sessions, capacity, waitlist, check-in roster, visitors, lockers."),
           ("Leads & shared inbox", "Web", "UNVERIFIED", "Instagram, Messenger and Telegram match the official APIs and tests; provider accounts not yet connected."),
           ("Retention & win-back", "Web", "BUILT", "Rule-based risk, assigned cases, consent-aware win-back."),
           ("Analytics & reports", "Web", "BUILT", "Date ranges in the gym time zone, comparison with the previous period or last year, drill-down to payments, refunds and members."),
           ("Audit log", "Web", "BUILT", "Searchable, hash-chained, records sensitive reads."),
           ("Ask the assistant", "Web", "BUILT", "Answers cite the records and pages they read, with read time and links. Every write action pauses on a confirmation card showing the exact details."),
           ("Retail / POS", "Web + API", "RISK", "Inventory foundation only. Hide it until finished.")])
S += flow("Flow D — Owner quick actions on the phone", "Owner and manager. Mobile " + code("(admin)/*"),
          "Owners are rarely at a desk. The phone is for quick decisions; anything financial or structural stays on the web.",
          [("Glance at headline numbers", "Mobile", "BUILT", "Today's check-ins, revenue and pending counts."),
           ("Approve / reject items", "Mobile", "BUILT", code("(admin)/approvals.tsx")),
           ("Toggle gym open / closed / half-day", "Mobile", "BUILT", code("(admin)/gym-status.tsx")),
           ("Create & assign tasks", "Mobile", "BUILT", code("(admin)/tasks.tsx")),
           ("Search & view a member", "Mobile", "MISSING", "No screen."),
           ("Send a quick announcement", "Mobile", "MISSING", "No announcement feature."),
           ("“Available on the web portal” notice", "Mobile", "MISSING", "Web-only actions are absent rather than explained."),
           ("Rotate org code / connect Stripe", "Mobile", "CHANGED", "Both write from the phone; CLAUDE.md lists them as web-only.")])
S += flow("Flow E — Run payroll", "Owner only. Web " + code("/app/payroll") + "; trainers read results on " + code("/app/my-pay"),
          "Trainers are paid from fixed salary, tracked hours, classes taught and commission. Payroll turns tracked work into an auditable statement and produces what the owner needs to pay people.",
          [("Set compensation per staff", "Web", "BUILT", "Fixed, hourly, per-class and commission."),
           ("Generate draft for period", "Web + worker", "BUILT", code("POST /payroll/runs")),
           ("Adjust entries with a note", "Web", "BUILT", "Bonus, deductions and payout method; audited."),
           ("Recurring bonuses / deductions", "API", "MISSING", "Not automated."),
           ("Lock & finalize", "Web", "BUILT", "No edits afterwards."),
           ("Pay-stub PDF", "Web + API", "BUILT", "Rendered on demand from the locked entry; email links to My pay without pay figures."),
           ("Bank-transfer bulk CSV", "Web", "BUILT", "Encrypted staff bank details, formula-safe, audited; missing details flagged."),
           ("Record payout & reconcile", "Web", "PARTIAL", "Built for owners; trainers cannot confirm cash receipt in the app."),
           ("Trainer sees statements", "Web / Mobile", "PARTIAL", "Web My pay has statements and stub PDFs. Mobile has nothing."),
           ("Advance requests", "Web", "BUILT", "Staff request on My pay; owner approves with a repayment schedule; drafts deduct it.")])
S += flow("Flow F — Acron subscription (the gym pays Acron)", "Owner. Web " + code("/app/billing"),
          "This is Acron's own revenue. A failed card must protect Acron (read-only, then suspend) without hurting members on day one.",
          [("Monthly auto-charge", "API", "UNVERIFIED", "Platform Stripe subscription."),
           ("Failed charge notice", "Web", "PARTIAL", "Dashboard notices exist; push cannot be delivered."),
           ("Day 6 read-only", "API", "BUILT", code("require_writable_org")),
           ("Day 30 suspended", "API", "BUILT", "Locks members out."),
           ("Upgrade / downgrade / cancel / resume", "Web", "UNVERIFIED", "Customer Portal not enabled yet."),
           ("Invoice history & PDFs", "Web", "BUILT", "Real Stripe invoices."),
           ("Day 90 archive & delete", "API", "PARTIAL", "Retention deletion not confirmed in this review.")])
S.append(P("4.2 Manager", "h2"))
S.append(P("Managers use the same web portal and mobile admin tabs as owners, minus payroll, settings, staff compensation "
           "and SaaS billing. The spec's “confirm-only archive” and “limited refunds” are not enforced (Section 2)."))
S.append(P("4.3 Front desk", "h2"))
S += flow("Flow G — A front-desk shift", "Front desk. Mobile " + code("(staff)/*") + " + web",
          "Front desk is where money and people physically enter the gym; every cash payment must reconcile at day's end.",
          [("Start shift (clock in)", "Mobile", "BUILT", "Hours feed payroll."),
           ("Check members in", "Web", "PARTIAL", "Web roster only; no mobile check-in screen."),
           ("Handle walk-ins / day passes / lockers", "Web", "BUILT", code("/app/front-desk")),
           ("Log cash payment", "Mobile + Web", "BUILT", "Idempotent with an offline queue. A repeat for the same member and plan within 15 minutes needs confirmation; a genuine second payment extends the term."),
           ("Member gets receipt PDF + push", "API", "MISSING", "No receipt PDF email; push not delivered."),
           ("Approve member receipts", "Mobile + Web", "BUILT", "Review queue."),
           ("Invite a member", "Web", "PARTIAL", "No mobile invite."),
           ("End-of-day cash reconciliation", "Mobile + Web", "BUILT", "Per currency, discrepancies logged."),
           ("3 discrepancies in 30 days → alert", "API", "BUILT", code("cash_service.py")),
           ("End shift", "Mobile", "BUILT", "Over 8 hours flagged.")])
S.append(P("4.4 Trainer", "h2"))
S += flow("Flow H — A trainer's week", "Trainer. Mobile " + code("(staff)/*") + " + web",
          "Trainers want to know where to be, get credit for their work, and see what they will be paid.",
          [("Log in → staff tabs", "Mobile", "PARTIAL", "Shares front-desk tabs, including Cash."),
           ("Clock in / out", "Mobile", "BUILT", "Feeds payroll."),
           ("See my classes & roster", "Web", "PARTIAL", "No mobile schedule."),
           ("Log PT sessions / credits", "Web", "PARTIAL", "Web only."),
           ("Tasks (incl. assign to self)", "Mobile + Web", "BUILT", "Staff dashboard."),
           ("View pay statements", "Web", "BUILT", "My pay with stub PDFs; not on mobile."),
           ("Request a pay advance", "Web", "BUILT", "My pay → Request an advance; not on mobile.")])
S.append(P("4.5 Member", "h2"))
S += flow("Flow I — Join a gym (open enrollment)", "Prospect → member. Mobile or web " + code("/join/[orgCode]"),
          "The gym's revenue entry point: quick, but protected by rate limits, CAPTCHA, email verification and idempotency.",
          [("Get org code / link", "Offline + Web", "BUILT", "Flyer code, join link, inquiry and chat pages."),
           ("Enter code; anti-abuse checks", "Web + Mobile", "UNVERIFIED", "CAPTCHA provider must be configured."),
           ("Email + 6-digit verification", "Web + Mobile", "UNVERIFIED", "Depends on live email."),
           ("Set password", "Web + Mobile", "BUILT", "Same rules as owners."),
           ("Pick a published public plan", "Web + Mobile", "BUILT", "Quote includes tax, fees, promo codes."),
           ("Pay (idempotent)", "Web + Mobile", "UNVERIFIED", "Never run live."),
           ("Complete profile", "Mobile", "BUILT", "Name, phone, emergency contact."),
           ("Land on dashboard", "Mobile", "BUILT", "Status banner, classes, payments.")],
          ["<b>Imported members</b> now activate with their code and land in their imported membership (active, or expired and asked to renew)."])
S += flow("Flow J — Log in and status routing", "Returning member. Mobile",
          "Login needs the org code; membership status decides what the member can do.",
          [("Org code + email + password", "Mobile", "BUILT", "Vague error on failure."),
           ("MFA / magic link / recovery", "Mobile", "BUILT", ""),
           ("Active → dashboard", "Mobile", "BUILT", ""),
           ("Grace → “payment due” banner", "Mobile", "BUILT", ""),
           ("Expired → Payment Required screen", "Mobile", "BUILT", "Banner with Pay now (card renewal) and Upload receipt (Flow K)."),
           ("Frozen → pause / unfreeze", "Mobile", "BUILT", ""),
           ("Banned → blocked", "API", "BUILT", "")])
S += flow("Flow K — Expired member renews (card or cash receipt)", "Member with expired or grace status. Mobile.",
          "The journey the product pitch is built on: pay by card in the app, or prove a cash payment with a photo.",
          [("See expired banner", "Mobile", "BUILT", "Pay now / Upload receipt buttons."),
           ("Tap “Pay now” → pay by card", "Mobile + API", "UNVERIFIED", "Renew screen: choose a plan, pay in Stripe's payment sheet on the gym's account; the API confirms with Stripe and extends a running term (no overlap). Webhook completes it if the app closes."),
           ("Tap “Upload receipt”", "Mobile", "BUILT", "Camera or photo library, plan choice, 10 MB check, JPEG instead of HEIC; duplicate warning shown."),
           ("OCR, duplicate & cross-checks", "API", "BUILT", "Local OCR, dHash, cross-checks."),
           ("Auto-approve at ≥ 95%", "API", "CHANGED", "Off by design; staff confirm every receipt."),
           ("Staff approves → reactivated", "Web + Mobile", "BUILT", ""),
           ("Member notified", "API", "MISSING", "Push not delivered.")])
S += flow("Flow L — Everyday member use", "Active member. Mobile",
          "Self-serve actions save front-desk time.",
          [("Book / cancel a class", "Mobile", "BUILT", ""),
           ("Join a waitlist", "Mobile", "PARTIAL", "No waitlist state in the app."),
           ("Class reminders", "API", "PARTIAL", "Push not delivered."),
           ("Payment history", "Mobile", "BUILT", ""),
           ("Pause membership", "Mobile", "BUILT", ""),
           ("Change plan (with payment)", "Mobile", "BUILT", ""),
           ("Cancel / resume membership", "API", "PARTIAL", "No mobile screen."),
           ("In-app notifications", "Mobile", "BUILT", "")])
S += flow("Flow M — Member of several gyms", "Member with memberships at multiple gyms.",
          "Each membership is fully separate; the switcher must make the current gym unmistakable.",
          [("List my gyms", "API", "BUILT", code("GET /auth/my-organizations")),
           ("Switch on web", "Web", "BUILT", "OrgSwitcher"),
           ("Switch on mobile", "Mobile", "MISSING", "No switcher."),
           ("Re-brand to target gym", "Mobile", "PARTIAL", "No way to switch."),
           ("Re-auth if stricter MFA", "API", "PARTIAL", "Not confirmed.")])
S.append(P("4.6 Platform behaviours every flow depends on", "h2"))
S.append(grid(["Behaviour", "Status", "Notes"], [
    ["Idempotency on state changes", "BUILT", "Client keys, cached replays, Stripe passthrough."],
    ["Stuck-payment reconciliation", "BUILT", "Every 2 minutes plus a 5-minute pending recheck."],
    ["Membership expiry & reminders", "BUILT", "Hourly job."],
    ["Real-time sync (WebSocket)", "BUILT", "Web and mobile subscribe to events."],
    ["Feedback messages", "BUILT", "Errors and confirmations show as toasts; load failures keep an inline retry."],
    ["Push notifications", "MISSING", "No token registration or storage."],
    ["Email / SMS / WhatsApp", "UNVERIFIED", "No live provider run."],
    ["Tenant isolation (JWT + header + RLS)", "UNVERIFIED", "RLS policies untested on Postgres."],
    ["Session revocation", "BUILT", "Web Settings; no mobile view."],
    ["File storage", "RISK", "Receipt images and signed forms in Postgres blobs."],
    ["Error monitoring", "MISSING", "No Sentry."],
], [46 * mm, 22 * mm, W - 68 * mm], status_col=1))
S.append(PageBreak())

# ------------------------------------------------------------------ 5 inventories
S.append(P("5. Feature inventory by surface", "h1"))
S.append(P("5.1 Web portal pages", "h2"))
web = [
    ["/register, /login, /forgot-password, /magic-link, /recover-codes", "All", "Account access", "BUILT", ""],
    ["/join/[orgCode], /redeem, /inquiry, /chat", "Prospects", "Public join, invite redeem, lead capture", "BUILT", ""],
    ["/, /pricing, /privacy, /terms, /refund-policy, /contact", "Public", "Landing, pricing, legal, contact", "BUILT", "Set support email and legal entity; lawyer review."],
    ["/app (dashboard)", "All staff", "Metrics, checklist, role-aware widgets", "BUILT", "Month-to-date revenue context; no per-widget freshness."],
    ["/app/onboarding", "Owner", "Setup progress", "BUILT", ""],
    ["/app/members, /members/[id]", "Owner, Mgr", "Directory, import, invite, profiles, activity timeline, staff notes", "BUILT", "Import brings current memberships, not payment or visit history."],
    ["/app/approvals", "Owner, Mgr", "Applicant / freeze / change queue", "BUILT", "No queue age or batch triage."],
    ["/app/plans", "Owner, Mgr", "Plan builder", "BUILT", "Price changes previewed and confirmed; corrected prices applied to members."],
    ["/app/payments", "Owner, Mgr", "Payments, refunds, disputes", "UNVERIFIED", "Live Stripe."],
    ["/app/gym-invoices", "Owner, Mgr", "Member invoices", "BUILT", ""],
    ["/app/cash", "Owner, Mgr, FD", "Cash log + reconciliation", "BUILT", "Duplicate-payment confirmation."],
    ["/app/receipts", "Owner, Mgr, FD", "Receipt review", "BUILT", "No link from decision to payment."],
    ["/app/expenses", "Owner, Mgr", "Expense ledger", "BUILT", ""],
    ["/app/payroll", "Owner", "Runs, adjust, lock, finalize, pay stubs, bank file, advances, bank details", "BUILT", "Bank file maps to each bank's template; recurring bonuses not automated."],
    ["/app/my-pay", "Staff", "Own pay statements, stub PDFs, advance requests", "BUILT", ""],
    ["/app/staff", "Owner, Mgr", "Staff, roles, shifts, rates", "BUILT", ""],
    ["/app/training", "Trainer, Mgr", "PT credits & sessions", "BUILT", ""],
    ["/app/classes, /app/attendance", "Owner, Mgr, FD", "Sessions, waitlist, check-in", "BUILT", ""],
    ["/app/front-desk", "Owner, Mgr, FD", "Walk-ins, day passes, lockers", "BUILT", ""],
    ["/app/leads, /app/referrals", "Owner, Mgr", "Pipeline, referral program", "BUILT", "No owner or overdue queue on leads."],
    ["/app/inbox", "Owner, Mgr, FD", "Shared inbox: SMS, WhatsApp, email, Instagram, Messenger, Telegram", "UNVERIFIED", "Instagram, Messenger and Telegram match official docs and tests; awaiting a live connection (docs/runbook/inbox-social-channels.md)."],
    ["/app/retention, /app/campaigns", "Owner, Mgr", "Risk cases, win-back, campaigns", "BUILT", ""],
    ["/app/analytics", "Owner, Mgr", "Collections, members, reports for any date range", "BUILT", "Comparison with previous period or last year; drill-down to payments, refunds and members; CSV export."],
    ["/app/audit", "Owner, Mgr", "Audit log", "BUILT", ""],
    ["/app/assistant", "Owner, Mgr", "AI assistant", "BUILT", "Answers cite records and pages with read time; write actions need approval on a detailed confirmation card."],
    ["/app/forms", "Owner, Mgr", "Waivers & health forms", "BUILT", ""],
    ["/app/billing", "Owner", "Acron subscription", "UNVERIFIED", "Customer Portal not enabled."],
    ["/app/settings (dialog), /app/account", "Owner / all", "Org, security, sessions, MFA", "BUILT", "Settings are scattered."],
    ["/app/companies, /invoices, /space", "Office vertical", "Companies, contracts, desks", "BUILT", "Not gym-critical."],
    ["/app/create-gym", "Owner", "Add another workspace", "BUILT", "Locked until paid through Stripe checkout; Enterprise via sales."],
]
S.append(grid(["Route", "Who", "Purpose", "Status", "Gap"], web, [46 * mm, 22 * mm, 42 * mm, 21 * mm, W - 131 * mm], status_col=3))
S.append(P("5.2 Mobile app screens", "h2"))
mob = [
    ["(auth)/register/* (7 steps)", "Owner", "Register gym + pay", "UNVERIFIED", "Now pays on Stripe-hosted Checkout like web (was a stub card that could never charge). Run once with Stripe test keys."],
    ["(auth)/join/*", "Prospect", "Join a gym", "UNVERIFIED", "Live Stripe and email."],
    ["(auth)/login, mfa, magic-link, recover-codes, forgot-password, redeem", "All", "Access", "BUILT", ""],
    ["(member)/dashboard", "Member", "Status, quick actions", "BUILT", "Pay now opens card renewal; Upload receipt opens the camera flow."],
    ["(member)/classes", "Member", "Book / cancel", "BUILT", "No waitlist state."],
    ["(member)/payments", "Member", "History", "BUILT", "History; paying happens on Renew."],
    ["(member)/membership-pause, membership-change", "Member", "Pause / change plan", "BUILT", ""],
    ["(member)/onboarding, profile", "Member", "Profile, emergency contact", "BUILT", ""],
    ["(staff)/dashboard, shift", "Trainer, FD", "Clock in/out, tasks, metrics", "BUILT", ""],
    ["(staff)/cash-log", "FD", "Log cash, reconcile, offline queue", "BUILT", "Duplicate-payment confirmation; shown to trainers who cannot use it."],
    ["(staff)/receipts", "FD", "Receipt review", "BUILT", ""],
    ["(admin)/dashboard, approvals, tasks, gym-status", "Owner, Mgr", "Quick actions", "BUILT", ""],
    ["gym-settings/stripe, rotate-code", "Owner", "Stripe Connect, code rotation", "CHANGED", "Spec says web-only."],
    ["notifications", "All", "In-app notification centre", "BUILT", "No device push."],
    ["(member)/upload-receipt", "Member", "Prove offline payment", "BUILT", "Camera or photos; staff confirm before renewal."],
    ["(member)/renew", "Member", "Renew by card", "UNVERIFIED", "Stripe payment sheet on the gym's account; run once with test keys."],
    ["Gym switcher", "Member, staff", "Multi-gym", "MISSING", "API ready."],
    ["Trainer schedule, PT log, pay history, advances", "Trainer", "Trainer self-service", "MISSING", "On web; not on mobile."],
    ["Store config, crash reporting", "—", "Release readiness", "MISSING", ""],
]
S.append(grid(["Screen", "Who", "Purpose", "Status", "Gap"], mob, [52 * mm, 24 * mm, 36 * mm, 21 * mm, W - 133 * mm], status_col=3))
S.append(P("5.3 Spec deviations that need a decision", "h2"))
S.append(grid(["Topic", "CLAUDE.md says", "Code does", "Recommendation"], [
    ["Receipt auto-approval", "≥ 95% auto-approves", "Never auto-approves", "Keep the code; update the spec and walkthrough."],
    ["Receipt AI engine", "GPT-4o Vision / Tesseract", "Local OCR + dHash", "Fine for v1."],
    ["Mobile Stripe & code rotation", "Web only", "Available on mobile", "Remove from mobile, or amend rule 7."],
    ["Manager refunds / archive", "Limited / confirm-only", "Full permission", "Add a refund cap and owner confirmation."],
    ["Enterprise tier", "Selectable", "Sales-assisted", "Show “Contact sales”."],
], [32 * mm, 38 * mm, 46 * mm, W - 116 * mm]))
S.append(PageBreak())

# ------------------------------------------------------------------ 6 plan
S.append(P("6. What to build before launch", "h1"))
S.append(P("6.1 Launch blockers — with fix", "h2"))
S.append(grid(["Area", "Work item", "Surface", "Rough size"], [
    ["Renewals", "Done. Remaining: run a card renewal with Stripe test keys; replace the stub card in mobile member signup", "Mobile", "1 day"],
    ["Receipts", "Done. Remaining: move receipt images to object storage (see Storage)", "API", "—"],
    ["Push", "Register Expo tokens, store per device, send on payment, approval and reminders", "Mobile + API", "2–3 days"],
    ["Multi-gym", "Header gym switcher using the existing endpoints", "Mobile", "2 days"],
    ["Stripe", "Configure keys, webhooks, Customer Portal; run every money scenario in test mode", "API + Web", "3–5 days"],
    ["Storage", "Move receipt and form blobs to S3/R2 with signed URLs", "API", "2–3 days"],
    ["Infrastructure", "Postgres + RLS tests, Redis, Celery worker + beat, backups, staging, TLS", "Infra", "4–6 days"],
    ["Messaging", "Live email provider; connect social inbox channels per the runbook", "API", "1–2 days"],
    ["Store release", "eas.json, IDs, icons, permission strings, privacy manifest, listings", "Mobile", "2 days + review"],
    ["Public site", "Done. Remaining: support email, legal entity, lawyer review of legal pages", "Web", "0.5 day"],
    ["Clean-up", "Feature-flag retail; role-aware sidebar", "Web", "1 day"],
    ["Monitoring", "Sentry on API, web and mobile; uptime check", "All", "1 day"],
], [24 * mm, W - 70 * mm, 24 * mm, 22 * mm]))
S.append(P("6.2 Important but not blocking (first month after launch)", "h2"))
for t in ["Payroll: advances and pay stubs on mobile, trainer cash-payout confirmation, automated recurring bonuses.",
          "Cash payment receipt PDF emailed to the member.",
          "Mobile staff: member check-in, member invite, trainer schedule and PT log; hide the Cash tab from trainers.",
          "Mobile member: cancel/resume, waitlist state, dedicated Payment Required screen, biometric unlock.",
          "Owner mobile: member search/profile, announcements, “available on web” notices.",
          "Receipt → payment linkage; lead owner and overdue queue; inbox wait-time indicators.",
          "Enforce manager refund limit and confirm-only archive."]:
    S.append(B(t))
S.append(P("6.3 After launch (competitor parity)", "h2"))
S.append(P("Retail POS, door/turnstile access, self-check-in kiosk, personal-training self-booking, workout programming, "
           "nutrition, multi-location, marketing automation builder, custom lead pipelines, full migration import, report "
           "builder, gift cards, branded apps, video library, website builder, spot selection, martial-arts ranks, franchise "
           "tools, accounting."))
S.append(P("6.4 Lessons from Lightfield", "h2"))
for t in ["<b>Agent drafts, human approves.</b> The assistant now works this way: every write pauses on a detailed confirmation card. Extend it to win-back messages and lead follow-ups.",
          "<b>Migration as acquisition.</b> Import plans, payment history and attendance from Mindbody, Glofox and PushPress. Current memberships already import.",
          "<b>“Ask” with evidence.</b> Done: assistant answers link the records and pages they read, with the time the data was read.",
          "<b>Named skills.</b> Morning brief, Who's at risk this week, Unpaid members, End-of-day cash check."]:
    S.append(B(t))
S.append(P("6.5 Suggested four-week path to first customers", "h2"))
S.append(grid(["Week", "Focus", "Exit criteria"], [
    ["1", "Push tokens, mobile member signup on the payment sheet, role-aware sidebar", "An expired test member renews by card and by receipt on a real phone and gets a push."],
    ["2", "Stripe end to end, object storage, production + staging deploy, Sentry", "Every Stripe scenario passes in test mode; staging live on Postgres with RLS tests green."],
    ["3", "Gym switcher, store submission, legal review, live email, social inbox connections", "Store builds approved; a new owner can find, buy and set up Acron unaided."],
    ["4", "Walkthroughs per role on staging, fix findings, onboard 3–5 pilot gyms", "Each role completes its flows without help; pilots take real member payments."],
], [12 * mm, 70 * mm, W - 82 * mm]))
S.append(P("Method and limits", "h2"))
S.append(P(f"Static review of the repository on {REPORT_DATE} plus Lightfield's public homepage. No live Stripe, email, "
           "SMS, device or app-store run was performed. A BUILT status means the code path exists and is tested, not that "
           "it was exercised in production.", "small"))

doc.multiBuild(S)
print("ok", OUT)
