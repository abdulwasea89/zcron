# UI research — Acron mobile

> Historical research snapshot: version references below describe the app at the time of the redesign; the current app uses Expo SDK 58.

Research behind the November 2026 redesign. It records what was read, what was learned, and which decisions it drove. Verified findings are kept separate from design judgement.

## 1. What the product is (Phase 1)

Acron is a multi-tenant gym operations platform. The mobile app serves four roles through Expo Router groups:

| Group | Users | Primary jobs |
|---|---|---|
| `(member)` | Gym members (and office seat-holders) | Know if access is active, book classes, pay or upload a cash receipt, manage plan |
| `(staff)` | Trainers, front desk | Start/finish shift, log cash, review receipts, reconcile |
| `(admin)` | Owners, managers | Today's revenue and check-ins, approve signups and receipts, gym status, tasks |
| `(auth)` | Everyone | Register a gym (7 steps), join a gym (5 steps), sign in, MFA, recovery |

**Stack:** Expo SDK 54, RN 0.81, Expo Router 6, HeroUI Native 1.0 on Uniwind (Tailwind v4), Reanimated 4, Zustand.

`AGENTS.md` points at SDK 56 docs, and `scripts/sdk56/` holds a prepared upgrade, but the installed app is SDK 54. The redesign stays on 54 and adds no SDK-56-only APIs, so the upgrade path is unaffected.

### Screen inventory

The redesign touched every screen through the shared primitives. The table lists the direct, screen-level changes.

| Screen | Problems found | Change | Priority |
|---|---|---|---|
| Welcome `index` | Dark hero panel competed with the two entry paths; Saira wordmark unrelated to web brand | Serif editorial statement on paper, paths grouped as one choice, pinned sign-in | High |
| Sign in / all auth steps (19) | Form wrapped in a card on a card; title weight-heavy | Flat form (fields carry borders), serif title, mono step rail | High |
| Member home | Shortcuts duplicated two tab destinations; upcoming classes buried below them; four rainbow tiles | Pass card → Coming up → Manage membership (non-tab actions only) | High |
| Classes | Tall card per session with identical icon; "Available" in alarm orange; one session per ~200pt | Timetable rows: time column, capacity rail, Booked/Full states | High |
| Payments | Every row titled "Member Fee"; "Succeeded" badge on every row; heavy month headers | Rows titled by method; badges only for exceptions; refunds struck through; mono month labels | High |
| Admin home | Checklist above revenue even when setup is optional; "Club tools" duplicated Status/Tasks tabs; 5 arbitrary checklist colors | Revenue focal; tappable "Needs your decision" counts; checklist leads only when signup is blocked | High |
| Approvals | Approve/Reject equal-weight red/green slabs, left-aligned labels, hard-coded white | Filled primary Approve, quiet Reject (it opens a reason dialog) | Medium |
| Staff home | Mono labels wrapped; revenue tinted as if a status | Short labels + "Today" hint; neutral figures, warning only for pending | Medium |
| Notifications | Category tiles used dark-only colors, so light mode was broken; read/unread swapped backgrounds | Single grouped panel, semantic tones, unread = dot + weight | Medium |
| Shift | Proportional digits jittered every second | Mono timer (`accessibilityRole="timer"`) | Medium |
| Gym status | Selection ring hard-coded hex; radio semantics missing | Status-colored ring via tokens, `radio` role on the pressable | Low |
| Rotate code, Stripe, Revenue, Cash log, Receipts, Tasks, Profile | Hard-coded hex, ad-hoc type sizes | Tokens, `Code`/`Eyebrow`/serif roles, pill FAB | Low |
| `join/*`, `register/payment`, `register/verify` | **Crash:** `router.replace` during render ("navigate before mounting the Root Layout") on deep link / restored state | Declarative `<Redirect>` | High (bug) |

## 2. Sources and access (Phase 2)

| Source | Access | What was usable |
|---|---|---|
| Muzli shots: Zenvest, Deuce, fintech banking, sneaker marketplace, Olinex, payments, meditation | Pages load, but the text extractor gets only captions. The Zenvest and Deuce descriptions were read; the images themselves could not be analysed in this session. | Zenvest: "multi-currency card stack" focal object over a transaction sheet. Deuce: home leads with one live card, schedule split into upcoming/live/completed. The earlier pass (`docs/design-guideline.md`, prior version) reviewed screenshots of all 8 that the user supplied. Its observations are reused here, not re-verified. |
| muz.li inspiration article | Read | Generic principles only (platform conventions, consistency, readability). No specific patterns. |
| NN/g — mobile navigation patterns | Read | Tab bars keep options visible; labels on icons recommended; more than ~5 options shrinks targets. Mostly expert judgement; one cited study (the "Menu" label). |
| NN/g — form error reporting | Read | Errors inline next to the field, on blur not keystroke, colour **plus** icon, say how to fix. |
| NN/g — skeleton screens | Read | Skeleton for full-page loads under 10s; spinner for 2–10s single modules; nothing under 1s. |
| NN/g — progressive disclosure | Read | Two levels maximum; staged disclosure (wizards) suits linear tasks with independent steps; defer payment fields. |
| UX Movement — button size and spacing | Read | 42–72px targets, with accuracy dropping outside that range. Based on a 2007 study of adults aged 50–85; the author argues it generalises. |
| uilaws.com | Read | Fitts, Hick, proximity, contrast, consistency, Jakob, as one-line principles. |
| Built for Mars — UX Bites | Read (titles + lessons) | TikTok refreshes only once new content is ready; Claude shows usage in context; deliberate friction before destructive actions. |
| growth.design — case studies index | Read (teasers only) | Headspace JTBD onboarding, Adobe/Typeform offboarding, Blinkist and Mine trial conversion. Teasers only, so treated as pointers, not evidence. |
| HeroUI Native docs | 404 at the given URL | The installed package source in `node_modules/heroui-native` served as the reference instead. |
| Mobbin, Pttrns, Screensdesign, React Native Paper, gluestack, RN Reusables, RN UI Lib, Expo UI | Not fetched | Mobbin and Screensdesign need a login. The library sites weren't needed, because the decision (below) was to keep HeroUI Native. |

**Web portal (`../frontend/app/globals.css`, `layout.tsx`)** was the most consequential input. It's the same product's other interface, and it uses a different identity from the mobile app.

## 3. Synthesis (Phase 3)

| Pattern | Seen in | Why it works | Fit for Acron | Adaptation |
|---|---|---|---|---|
| One focal object per screen | Zenvest card stack, Deuce live-match card, fintech balance cards | Gives the eye a start point, and answers the screen's main question before anything else | **Strong.** Every role has one question: "am I active?", "what came in today?", "what's my total?" | `SummaryCard`, a deep evergreen "pass", used once per screen |
| Timetable rows by time | Deuce schedule tabs; calendar apps generally (Jakob's law) | People look up a class by when it is, not what it is | **Strong** for Classes | Time column, title, capacity rail |
| Exceptions-only status | Banking transaction lists | A badge on every row is noise; anomalies should stand out | **Strong** for Payments | Badge only when not `succeeded` |
| Labelled bottom tabs, ≤5 | NN/g | Visible, recognisable, thumb-reachable | Already in place | Kept; active tab gets brand capsule + ink |
| Inline errors with icon, on blur | NN/g | Lower memory load; colour-blind safe | Partly in place: `Input` shows the error inline, below its field, with a red border, and errors take precedence over focus (checked). | No error icon yet, and validation timing is decided per screen (see limitations) |
| Deliberate friction on destructive actions | Built for Mars | Prevents accidental loss | Approvals | Reject became the secondary action and goes through the reason dialog |
| Glassmorphism, neon accents, floating everything | Several Muzli concepts | Visually appealing | **Rejected.** Hurts contrast and legibility for a work tool used under gym lighting | — |
| Product photography and illustration | Sneaker and meditation shots | Strong mood | **Rejected.** No real imagery exists, and invented imagery would be decoration | Texture comes from type and a static ring ornament instead |
| Card stack / carousel of multiple passes | Zenvest | Shows multiple accounts | **Deferred.** Multi-gym members could use it, but the org switcher is a separate flow | Noted under limitations |

## 4. Art direction decision (Phase 4)

| Direction | For Acron | Verdict |
|---|---|---|
| A — Refined minimalism | Calm, legible, works for operational screens | Too anonymous alone; nothing ties it to Acron |
| B — Expressive modern | Energy suits a fitness brand | Conflicts with a tool that handles money and staff pay; high-contrast colour fights status colour |
| **C — Premium native, with the web portal's editorial voice** | Native controls, Dynamic Type and platform rendering, plus the serif/mono/green identity owners already see on the web | **Chosen** |

**Rationale.** `CLAUDE.md` defines Acron as one product with three interfaces. The web portal already set an identity: Instrument Serif display, a sans body, JetBrains Mono micro-labels, warm off-white, one green brand, square data and pill actions. The mobile app had a second identity (burnt orange, cool porcelain, Saira). An owner moving between laptop and phone saw two products. Adopting the web identity, adapted to native conventions, fixes that at zero cost to usability.

**Native adaptations:**
- Body text stays on the system sans (SF Pro / Roboto), not Inter, so it follows platform rendering and text-size settings.
- The serif is used only at display sizes (≥ 26pt), where it reads well on a phone.
- The live timer uses mono, because proportional digits jitter as they tick.

## 5. Library decision (Phase 2D)

Keep **HeroUI Native**. It's already integrated with Uniwind and Reanimated 4, its tokens are CSS variables that can be re-themed, and it provides the accessible primitives in use (Dialog, Skeleton, BottomSheet, Chip). Adding Paper, gluestack, Reusables or UI Lib would mean two competing token systems. The only new dependencies are the two Google Font packages, which replace `@expo-google-fonts/saira`.

## 6. Revision 2 — owner feedback on a real device (same day)

On an Android phone in dark mode, the owner judged the serif/mono direction (section 4) to "suck" next to their references (Zenvest, a meditation app, a fitness planner, Mobbin captures of Instagram, Apple Books and Sumeria, and later Shopify's dock). Diagnosis from their screenshots:

| Problem on device | Cause | Fix |
|---|---|---|
| Gloomy, flat | Green-black on green-black, hairline borders on every card | Light tinted canvas; white borderless cards with soft shadow; neutral charcoal dark mode |
| Dated / "newspaper" | Condensed serif at large size; mono uppercase labels | Plus Jakarta Sans throughout; sentence-case labels |
| Header ate the screen | Two-line serif greeting plus 44pt refresh and bell slabs; it scrolled away | Pinned compact header; greeting moved to the context line; refresh moved to pull-to-refresh |
| Tab labels truncated ("Ho…", "Profi…") | Lime capsule plus labels at a large font scale | Shopify-style dock: icon-only pill with a grey current-tab disc, profile separate |
| "US$0.00" | Hermes ignores `currencyDisplay: narrowSymbol` | Strip `US$` → `$` after formatting |
| Notifications boxed | Grouped card | Full-bleed rows, hairline borders, New/Earlier sections |

**What this changed in the reasoning.** Section 4 put brand parity with the web portal ahead of the owner's taste for this audience. The owner's references are the stronger signal for a consumer-facing member app, so the mobile identity now follows them. The web/mobile link is kept through the green brand and the deep-green hero.
