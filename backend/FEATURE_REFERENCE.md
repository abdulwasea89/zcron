# Backend feature and API reference

This document describes the backend code as of 2026-11-08. It is an implementation inventory, not a promise that an external provider, a mobile screen, or a deployed environment has been verified. The API catalogue and field dictionary below are derived from the FastAPI OpenAPI schema; the feature descriptions are based on the mounted routes and their services. See `FEATURE_DELIVERY_LEDGER.md` for work that is explicitly incomplete.

## How to read this document

- **Input** means request body fields, query parameters, path variables, headers, or uploaded files. In the catalogue, `!` means required; `?` means optional. A body model's exact fields are in the field dictionary.
- **Output** means the declared response shape where one exists. Some routes return plain dictionaries, files, streams, redirects, or provider acknowledgements; their exact content is determined by the handler and is not fully described by OpenAPI.
- The API base prefix is the configured `api_v1_prefix` (`/api/v1` by default). Catalogue paths show the full default path, including that prefix; `/health` is outside it.
- OpenAPI may mark an authorization or organization header as optional because a cookie or dependency can supply the context. That does not make a protected operation public; route authorization still applies.
- Common error responses include validation errors, unauthenticated/forbidden access, missing tenant records, conflicts, rate limits, provider failures, and server errors. Their conditions vary by operation.
- A listed endpoint is evidence of an API capability, not evidence that its connected provider, scheduled worker, hardware, or client UI has been tested live.

## Platform rules and shared behavior

| Area | How it works | Inputs | Outputs and effects |
|---|---|---|---|
| Tenant scope | Authenticated work is scoped to an organization. The API uses org scoped tokens/context, tenant filters, and PostgreSQL row level policies. A user can switch among authorized organizations. | Bearer token or session cookie and organization context where required. | Only that organization's data; authorization errors for a mismatch or insufficient role. |
| Access control | Routes require member, staff, manager, owner, or other role capabilities through dependencies and service checks. Public signup, lead capture, chat, and provider webhooks use separate trust checks. | Identity, role, org, sometimes an invitation, public org code, or webhook signature. | Allowed action or an error. |
| Idempotency | Financial and many other mutations accept an `Idempotency-Key`. A key and request hash identify a retry; completed calls can replay a stored result, while conflicting or unfinished calls are rejected or reconciled. Check each route for whether the header is required. | Header plus request content. | One logical operation and replay/conflict response. |
| Money and currencies | SaaS charges use platform Stripe. Member card payments use the gym's Stripe Connect account. Cash, transfers, refunds, expenses, payroll, and invoices have separate records. Amount and tax rules depend on the request and plan. | Amount/currency, plan or invoice, payer, payment method, provider identifiers. | Payment, refund, ledger or invoice records and status changes. |
| Audit and realtime | Important mutations write audit events; some member, payment, inbox, and status changes publish realtime notifications. The audit API also checks hash chain integrity. | Actor and action context; websocket ticket for realtime. | Stored audit history, event stream, or integrity result. |
| Background work | Celery tasks handle payment recovery/reconciliation, receipt processing, payroll, campaigns, reminders, leads, onboarding, NPS, retention, celebrations, and gamification. | Database state, schedules, provider configuration. | Updated records, emails/push/messages, or review queues. Task execution needs a running worker and broker. |

## Feature workflows

### Accounts, organizations, and billing

| Feature | How it works | Main input | Main output |
|---|---|---|---|
| Owner registration and login | Register, verify email, sign in, refresh, request/reset password, and inspect or revoke sessions. Member login also checks gym context. Magic links, MFA enrollment/confirmation/disable, recovery codes, and websocket tickets are available. | Name, email, password, verification or reset code, MFA code, org code/context. | Tokens, profile/session data, verification status, or access errors. |
| Multi organization ownership | An authorized owner lists their gyms and switches org context; each membership and billing relationship remains separate. | Target organization ID. | New org scoped token/context and organization list. |
| Gym setup | Checkout/onboarding and gym registration create organization details. Owners can inspect checklist, change gym name/status/enrollment mode, rotate public code, configure invoice settings, and connect Stripe. | Gym details, industry, currency/timezone, tier or checkout session, enrollment mode, Stripe return data. | Organization record, setup checklist, new code, Connect onboarding link/status. |
| Industries | A public industry catalogue supplies vertical metadata and offer JSON schema. | Industry key. | Industry details and allowed offer shape. |
| SaaS subscription | Owners inspect status/subscription/invoices, launch billing portal, confirm checkout, upgrade, downgrade, cancel, resume, or cancel a scheduled change. | Tier, checkout confirmation, cancellation data, idempotency key. | Billing status, provider URL or invoice data/PDF. Provider callbacks update state. |

### Membership, plans, and member records

| Feature | How it works | Main input | Main output |
|---|---|---|---|
| Plans and pricing | Staff create and edit plans, generate summaries, publish/pause/resume, duplicate, archive/unarchive, or delete where permitted. Plans include recurring, pack and other offer shapes, joining fees, tax, visibility, audience, family capacity, off peak hours, and credits. Promotions feed quotes. | Plan name, price/currency, billing cycle, tax, inclusions, offer spec, visibility, promotion. | Plan record/list and quoted amount. Archived plans can require a replacement for existing members. |
| Member signup | Public flow resolves gym code, verifies email, sets a password, shows eligible plans and a quote, then takes payment or enters approval/invite flow. Web signup can start/confirm a payment intent. | Org code, email/code/password, invite, plan, payment intent or offline claim, profile fields. | Signup state, member account, payment status and eventual membership entitlement. |
| Member billing and vault | A member sees payment configuration, recurring billing status, saved method setup, membership vault, payment history and credits. They can cancel/resume, request a plan change, respond to a save offer, pay a change charge, or request/withdraw a pause. | Consent, method setup result, requested plan/offer, payment confirmation, freeze dates/reason. | Billing and request statuses, price options, credits and vault records. Some changes require staff approval. |
| Member administration | Staff search/filter members, inspect details/activity, update profile/tags/status/role/email, approve prospects, invite and resend invitations, import CSV with preview, link family members, and assign trainers. | Member ID, search/filter, edited fields, CSV file, decision, invite email, trainer ID. | Member directory/detail, import counts/errors, request queues and updated relationships. |
| Privacy and consent | Staff record data subject requests and review/decision checks, inspect/update marketing consent, and export a member's data subject to access checks. | Member/request ID, request type, review evidence, decision, consent values. | Request status, consent record, export file. |
| Forms and waivers | Staff create versioned gym forms, archive them, record member acceptance, and retrieve acceptance evidence. | Form title/content/version, member ID, accepted version/evidence. | Active forms and immutable acceptance/evidence records. |

### Visits, scheduling, and staff

| Feature | How it works | Main input | Main output |
|---|---|---|---|
| Attendance | Staff can search a roster, record check in, sync device events, view today's visits and summaries, and assign/remove a member card. Card check in resolves the assigned card. | Member/card ID, event timestamp/device data, filters. | Attendance event, visits, roster and counts. Card API alone is not a complete turnstile integration. |
| Classes | Staff create/cancel sessions, check in the trainer, inspect bookings, mark attendance/no show, and cancel bookings. Members book, cancel, view bookings, or join a waitlist; reminders run in workers. | Session time/capacity/trainer, member/booking ID, waitlist request. | Session, booking/waitlist state, attendance and reminder effects. |
| Space reservations | Staff create/cancel available slots. Members see availability, reserve/cancel slots, and inspect their bookings. | Slot time/capacity/resource, member and booking IDs. | Slot list and booking state. |
| Front desk | Staff log visitors and checkout, manage lockers, assign/release them, and see a front desk summary. | Visitor identity/contact/purpose, locker label and assignee. | Visitor and locker records with occupancy status. |
| Staff operations | Manage invites and roles, compensation, trainer availability, session logs and packages, schedules, shifts, tasks, performance and trainer matching. Staff can see their own shifts. | Invite/contact/role, compensation rates, weekly availability, session dates, package credits, shift times, task details. | Staff directory/invites, schedules, task/session records and performance summaries. Trainer sessions here are logs; the delivery ledger marks full appointment booking unfinished. |
| Payroll | Staff request advances; owners review/decide. Owners create pay runs, adjust entries, lock/finalize/pay, and reconcile individual payouts. Staff view their own statements. | Pay period, staff compensation/activity, adjustment/advance, payout reference. | Draft/final pay entries, net totals, advance statuses and pay statements. Actual payout depends on configured payment process. |

### Payments, accounting, and revenue

| Feature | How it works | Main input | Main output |
|---|---|---|---|
| Member card payments | Signup and recurring flows use Stripe Connect. Payment APIs list member/staff views, verify a card payment, and request refunds; webhooks and recovery workers reconcile provider state. | Member/plan/payment ID, Stripe intent/event, refund amount/reason, idempotency key. | Payment/refund record, membership billing state, error or pending state. |
| Cash and offline payments | Front desk searches members, gets quotes and family payer options, logs a payment, downloads a receipt, and reconciles counted cash against recorded cash. | Member/plan, amount/method/date, payer, cash count and notes. | Payment, PDF receipt, cash history and reconciliation difference. |
| Receipt review | Member uploads a payment proof image; worker extracts and checks fields/duplicates, then staff review, reject, request info, or reverse. A spot audit can run. A receipt is a claim until settlement is confirmed through the review path. | Image, member/plan claim, reviewer decision, verified amount/settlement flag. | Receipt status, confidence/flags, review queue and possible payment/membership update. |
| Expenses and operating report | Owners/staff record expenses, attach/download receipt files, void records, export CSV, and inspect an operating report. | Category, amount/currency/tax/date/vendor/notes, receipt file, void reason, filters. | Expense ledger, CSV, receipt, operating totals. |
| Disputes and evidence | Finance routes list disputes, submit evidence or file, export payment/refund CSV, and package payment evidence ZIP. | Dispute/payment ID, evidence text or upload. | Dispute status, provider submission result and export files. |
| Member invoices | Create/send gym invoices, record payments and void invoices. Invoice settings are held at org level. | Recipient, line/amount/due date, payment amount/method, void reason. | Invoice state and payment records. |
| Company invoicing | Office vertical manages company contracts/seat holders and issues sequential B2B invoices, sends them, records payment, voids/reopens, and allows company members to view theirs. | Company/contract, invoice period, payment record and decision. | Company invoices, balances and payment history. |
| Retail inventory | Staff list/create products and adjust stock with a reason. Quantity adjustment is conditional to prevent negative inventory. | SKU/name/currency/price, adjustment delta/reason. | Product/stock record. The delivery ledger explicitly says checkout, POS payment/refund, and frontend are unfinished. |

### Growth, engagement, and communication

| Feature | How it works | Main input | Main output |
|---|---|---|---|
| Leads and trials | Staff create/search/update leads, record first contact/missed calls, book trial slots, inspect history and followups, manage templates, and measure response speed. Public form and Google Ads, TikTok, and external form webhooks can capture leads through configured integrations. | Contact, source/consent, desired service, booking time/status, followup template, provider credentials/webhook data. | Lead, activity timeline, trial booking and speed report. |
| Campaigns | Staff create segmented in app, email, SMS or WhatsApp campaigns, preview recipients, schedule/send/cancel and inspect delivery/performance. Payment attribution can be added/removed. | Title/subject/body/channel, member status/plan/tag/inactivity filters, send limit, WhatsApp template, schedule, payment ID. | Campaign/delivery state, targeted/sent/suppressed/failed counts, attributed revenue. This is a fixed campaign API, not the unfinished automation builder. |
| Unified inbox | Public visitors can start/read/send chat. Staff ingest, list, assign, reply, retry failed delivery, change status and request a draft. Channel connections and webhooks handle Twilio, Telegram, Line, Meta, WeChat and Resend events where configured. | Org code, conversation/message, channel credentials, recipient/assignee, provider webhook payload. | Conversation/messages, delivery state and inbox statistics. |
| Notifications | Members/staff list notifications, see unread count, mark one/all read; workers create and send alerts. | Notification ID and user context. | Notification list and updated read state. |
| Referrals | Owners set a referral program and inspect referrals/rewards. Members view their referral overview; staff fulfill a reward. | Program settings, referral/reward ID. | Referral status, credit/reward overview and fulfillment state. |
| Onboarding and inactivity | Member journey tracks milestones/status; staff see summary and update journeys. Configurable inactivity ladder defines followup rungs, roster, and manual completion. | Member/milestone ID, journey status, inactivity day/rung configuration. | Journey progress and followup roster. |
| Retention and win back | Staff see at risk/dropped members, risk reasons, retention cases, wins, lapsed list and recovery/lost outcomes. A win back campaign can target lapsed members. | Member ID, case owner/status/notes, campaign message, recovery/loss outcome. | Risk and retention metrics, case history, campaign results. |
| NPS, challenges, celebrations | Members respond to surveys and see challenge/leaderboard progress. Staff inspect NPS summary/clusters/responses, create/status challenges, and run/view celebrations. Workers generate scheduled surveys, streaks and celebrations. | NPS score/comment, challenge rules/dates, member activity/events. | Survey results, leaderboard, challenge and celebration records. |

### Reporting, assistant, and integrations

| Feature | How it works | Main input | Main output |
|---|---|---|---|
| Analytics | Dashboard headline and revenue endpoints aggregate tenant data. Owners can hide/restore attention cards. Separate finance, campaign, lead, retention and staff reports cover their domains. | Date range/currency/filter and attention key. | Totals, trends, revenue groups and attention preferences. |
| Assistant | Users create/list/delete conversations, stream messages, resume a paused action, give feedback and request a weekly briefing. The agent reads scoped business data and can propose guarded write tools. | Conversation/message, feedback, resume decision, authenticated org context. | Conversation record, server sent event stream, briefing or tool result. LLM provider and checkpoint configuration determine availability. |
| Audit and realtime | Owners inspect audit actions, paginated logs and hash integrity. Authorized clients connect to a websocket for org events. | Filters/page, websocket ticket. | Audit rows/integrity result, live events. |
| Stripe/provider webhooks | Platform and Connect webhook routes verify and process provider events. Messaging and lead webhooks are separate. | Signed provider request. | Acknowledgement plus asynchronous or transactional state updates. |

## Explicitly unfinished product areas

The delivery ledger lists the following as incomplete or not started: retail checkout/POS, door/turnstile access, member kiosk, full personal training appointments, workout programming, nutrition coaching, multi location administration and cross location entitlements, editable marketing automation, custom lead pipelines, complete migration, custom report builder, gift cards, branded apps, content/video library, discovery marketplace, website/SEO builder, class spot selection, martial arts progression, franchise administration, and full accounting/bank reconciliation. Existing API fragments in a related area do not make these complete.

## API catalogue

The following section is generated from the application's OpenAPI schema. For each operation it lists the exact mounted method/path, path/query/header inputs, request content type/body schema, and declared successful response. See the field dictionary for model properties, required fields, types, enum values and schema constraints. Application rules such as conditional fields and permissions are enforced in route/service code and may be stricter than these shapes.
### analytics

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/analytics/dashboard/hidden-attention` | Hidden Attention | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/analytics/dashboard/hidden-attention` | Hide Attention | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: DashboardHideIn | 200 application/json: — |
| `DELETE /api/v1/analytics/dashboard/hidden-attention` | Restore Attention | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/analytics/headline` | Headline | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: HeadlineMetrics |
| `GET /api/v1/analytics/revenue` | Revenue | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: RevenueAnalytics |

### assistant

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/assistant/conversations` | List Conversations | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ConversationOut] |
| `POST /api/v1/assistant/conversations` | Create Conversation | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ConversationCreate | 201 application/json: ConversationDetailOut |
| `GET /api/v1/assistant/conversations/{conversation_id}` | Get Conversation | path `conversation_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ConversationDetailOut |
| `DELETE /api/v1/assistant/conversations/{conversation_id}` | Delete Conversation | path `conversation_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `POST /api/v1/assistant/messages/{message_id}/feedback` | Set Message Feedback | path `message_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: FeedbackRequest | 200 application/json: app__schemas__assistant__MessageOut |
| `POST /api/v1/assistant/briefing` | Weekly Briefing | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: BriefingOut |
| `POST /api/v1/assistant/conversations/{conversation_id}/stream` | Stream Reply | path `conversation_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: StreamRequest | 200 application/json: — |
| `POST /api/v1/assistant/conversations/{conversation_id}/resume` | Resume Reply | path `conversation_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ResumeRequest | 200 application/json: — |

### attendance

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `POST /api/v1/attendance/card/check-in` | Card Check In | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: AttendanceCardCheckIn | 201 application/json: CheckInOut |
| `PUT /api/v1/attendance/members/{member_id}/card` | Assign Attendance Card | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: AttendanceCardAssign | 204: no declared body |
| `DELETE /api/v1/attendance/members/{member_id}/card` | Remove Attendance Card | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 204: no declared body |
| `GET /api/v1/attendance/members` | Search Members | query `q`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[AttendanceMember] |
| `GET /api/v1/attendance/roster` | Roster | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[AttendanceMember] |
| `POST /api/v1/attendance/sync` | Sync | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: SyncIn | 200 application/json: SyncOut |
| `POST /api/v1/attendance/check-in` | Check In | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CheckInCreate | 201 application/json: CheckInOut |
| `GET /api/v1/attendance/today` | Today | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[AttendanceOut] |
| `GET /api/v1/attendance/members/{member_id}/visits` | Member Visits | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[AttendanceOut] |
| `GET /api/v1/attendance/summary` | Summary | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: AttendanceSummary |

### audit

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/audit/integrity` | Audit Integrity | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/audit` | List Audit Logs | query `action`?: string / null<br>query `entity_type`?: string / null<br>query `entity_id`?: string / null<br>query `actor_user_id`?: string / null<br>query `search`?: string / null<br>query `date_from`?: string / null<br>query `date_to`?: string / null<br>query `page`?: integer<br>query `page_size`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: AuditLogPage |
| `GET /api/v1/audit/actions` | List Actions | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[AuditActionGroup] |

### auth

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/auth/me` | Get Me | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/auth/me/profile` | Get Profile | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ProfileOut |
| `PATCH /api/v1/auth/me/profile` | Update Profile | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ProfileUpdate | 200 application/json: ProfileOut |
| `GET /api/v1/auth/my-organizations` | Get My Organizations | header `authorization`?: string / null | 200 application/json: — |
| `POST /api/v1/auth/switch-org` | Switch Org | header `authorization`?: string / null<br>body (application/json)!: SwitchOrgRequest | 200 application/json: LoginResponse |
| `POST /api/v1/auth/recover-codes` | Recover Codes | body (application/json)!: RecoverCodesRequest | 200 application/json: Message |
| `POST /api/v1/auth/register` | Register Owner | body (application/json)!: OwnerRegisterStart | 201 application/json: Message |
| `POST /api/v1/auth/verify-email` | Verify Email | body (application/json)!: EmailVerifyRequest | 200 application/json: Message |
| `POST /api/v1/auth/resend-code` | Resend Code | body (application/json)!: ResendCodeRequest | 200 application/json: Message |
| `POST /api/v1/auth/login` | Login | body (application/json)!: LoginRequest | 200 application/json: LoginResponse |
| `POST /api/v1/auth/member-login` | Member Login | body (application/json)!: MemberLoginRequest | 200 application/json: LoginResponse |
| `POST /api/v1/auth/magic-link/request` | Magic Link Request | body (application/json)!: MagicLinkRequest | 200 application/json: Message |
| `POST /api/v1/auth/magic-link/verify` | Magic Link Verify | body (application/json)!: MagicLinkVerify | 200 application/json: LoginResponse |
| `POST /api/v1/auth/refresh` | Refresh | body (application/json)!: RefreshRequest | 200 application/json: LoginResponse |
| `POST /api/v1/auth/password-reset/request` | Password Reset Request | body (application/json)!: PasswordResetRequest | 200 application/json: Message |
| `POST /api/v1/auth/password-reset/confirm` | Password Reset Confirm | body (application/json)!: PasswordResetConfirm | 200 application/json: Message |
| `GET /api/v1/auth/sessions` | List Sessions | header `authorization`?: string / null | 200 application/json: list[SessionInfo] |
| `DELETE /api/v1/auth/sessions/{session_id}` | Revoke Session | path `session_id`!: string<br>header `authorization`?: string / null | 200 application/json: Message |
| `GET /api/v1/auth/admin/sessions` | Admin List Sessions | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[AdminSessionInfo] |
| `DELETE /api/v1/auth/admin/sessions/{session_id}` | Admin Revoke Session | path `session_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `POST /api/v1/auth/ws-ticket` | Websocket Ticket | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/auth/mfa` | Mfa Status | header `authorization`?: string / null | 200 application/json: MfaStatus |
| `POST /api/v1/auth/mfa/enroll` | Mfa Enroll | header `authorization`?: string / null | 200 application/json: MfaEnrollResponse |
| `POST /api/v1/auth/mfa/confirm` | Mfa Confirm | header `authorization`?: string / null<br>body (application/json)!: MfaConfirm | 200 application/json: Message |
| `POST /api/v1/auth/mfa/disable` | Mfa Disable | header `authorization`?: string / null<br>body (application/json)!: MfaDisable | 200 application/json: Message |

### campaigns

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/campaigns/{campaign_id}/performance` | Campaign Performance | path `campaign_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/campaigns/{campaign_id}/payments` | Attribute Campaign Payment | path `campaign_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CampaignPaymentIn | 200 application/json: — |
| `DELETE /api/v1/campaigns/{campaign_id}/payments/{payment_id}` | Remove Campaign Payment | path `campaign_id`!: string<br>path `payment_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/campaigns` | Create Campaign | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CampaignCreateIn | 201 application/json: CampaignOut |
| `GET /api/v1/campaigns` | List Campaigns | query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[CampaignListOut] |
| `GET /api/v1/campaigns/preview/{campaign_id}` | Preview Campaign | path `campaign_id`!: string<br>query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: CampaignPreviewOut |
| `POST /api/v1/campaigns/{campaign_id}/schedule` | Schedule Campaign | path `campaign_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CampaignScheduleIn | 200 application/json: CampaignOut |
| `POST /api/v1/campaigns/{campaign_id}/send` | Send Campaign | path `campaign_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: CampaignRunOut |
| `POST /api/v1/campaigns/{campaign_id}/cancel` | Cancel Campaign | path `campaign_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: CampaignOut |
| `GET /api/v1/campaigns/{campaign_id}` | Campaign Detail | path `campaign_id`!: string<br>query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: CampaignDetailOut |

### cash

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/cash/history` | Cash History | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[CashHistoryOut] |
| `GET /api/v1/cash/members` | Search Cash Members | query `q`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[CashMemberOut] |
| `POST /api/v1/cash/log` | Log Cash Payment | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CashPaymentLog | 201 application/json: CashPaymentOut |
| `GET /api/v1/cash/members/{member_id}/family-payers` | Family Payers | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[CashMemberOut] |
| `POST /api/v1/cash/quote` | Cash Quote | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CashQuoteRequest | 200 application/json: PriceQuoteOut |
| `GET /api/v1/cash/payments/{payment_id}/receipt` | Cash Payment Receipt | path `payment_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/cash/reconcile` | Reconcile | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ReconciliationRequest | 201 application/json: ReconciliationOut |

### celebrations

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/celebrations/upcoming` | Upcoming | query `days`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[UpcomingCelebrationOut] |
| `GET /api/v1/celebrations/recent` | Recent | query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[CelebrationOut] |
| `POST /api/v1/celebrations/run` | Run Now | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: map |

### challenges

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/challenges/me` | My Gamification | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberGamificationOut |
| `GET /api/v1/challenges/leaderboard` | Leaderboard | query `period`?: week / month / all<br>query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[LeaderboardEntryOut] |
| `POST /api/v1/challenges` | Create Challenge | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ChallengeCreateIn | 201 application/json: ChallengeOut |
| `POST /api/v1/challenges/{challenge_id}/status` | Set Status | path `challenge_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ChallengeStatusIn | 200 application/json: ChallengeOut |
| `GET /api/v1/challenges/admin` | List Challenges | query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ChallengeCountOut] |
| `GET /api/v1/challenges/admin/{challenge_id}` | Challenge Detail | path `challenge_id`!: string<br>query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ChallengeDetailOut |

### classes

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/classes` | List Classes | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ClassSessionOut] |
| `POST /api/v1/classes` | Create Class | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ClassSessionCreate | 201 application/json: ClassSessionOut |
| `GET /api/v1/classes/my-bookings` | My Bookings | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MyBookingOut] |
| `POST /api/v1/classes/{class_id}/cancel` | Cancel Class | path `class_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ClassSessionOut |
| `POST /api/v1/classes/{class_id}/check-in` | Trainer Check In | path `class_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ClassSessionOut |
| `GET /api/v1/classes/{class_id}/bookings` | List Bookings | path `class_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[BookingWithMember] |
| `POST /api/v1/classes/{class_id}/bookings/{booking_id}/attend` | Mark Attended | path `class_id`!: string<br>path `booking_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: BookingOut |
| `POST /api/v1/classes/{class_id}/bookings/{booking_id}/no-show` | Mark No Show | path `class_id`!: string<br>path `booking_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: BookingOut |
| `POST /api/v1/classes/{class_id}/bookings/{booking_id}/cancel` | Cancel Booking By Staff | path `class_id`!: string<br>path `booking_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: BookingOut |
| `POST /api/v1/classes/{class_id}/waitlist` | Add To Waitlist | path `class_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: WaitlistCreate | 201 application/json: BookingOut |
| `POST /api/v1/classes/book` | Book Class | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: BookingCreate | 200 application/json: BookingOut |
| `DELETE /api/v1/classes/bookings/{booking_id}` | Cancel Booking | path `booking_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |

### companies

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/companies` | List Companies | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[CompanyListItem] |
| `POST /api/v1/companies` | Create Company | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CompanyCreate | 201 application/json: CompanyOut |
| `GET /api/v1/companies/{company_id}` | Company Detail | path `company_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: CompanyDetailOut |
| `PATCH /api/v1/companies/{company_id}` | Update Company | path `company_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CompanyUpdate | 200 application/json: CompanyOut |
| `POST /api/v1/companies/{company_id}/deactivate` | Deactivate Company | path `company_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: CompanyOut |
| `GET /api/v1/companies/{company_id}/contracts` | List Contracts | path `company_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ContractOut] |
| `POST /api/v1/companies/{company_id}/contracts` | Create Contract | path `company_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ContractCreate | 201 application/json: ContractOut |
| `POST /api/v1/companies/{company_id}/contracts/{contract_id}/end` | End Contract | path `company_id`!: string<br>path `contract_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ContractOut |
| `POST /api/v1/companies/{company_id}/seat-holders` | Invite Seat Holder | path `company_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: SeatHolderInvite | 201 application/json: SeatHolderInviteOut |
| `POST /api/v1/companies/{company_id}/seat-holders/{member_id}/resend` | Resend Seat Holder Invite | path `company_id`!: string<br>path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: SeatHolderInviteOut |

### expenses

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/expenses` | List Expenses | query `date_from`?: string (date) / null<br>query `date_to`?: string (date) / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ExpenseListOut |
| `POST /api/v1/expenses` | Create Expense | header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ExpenseCreate | 201 application/json: ExpenseOut |
| `GET /api/v1/expenses/export.csv` | Export Expenses | query `date_from`?: string (date) / null<br>query `date_to`?: string (date) / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/expenses/{expense_id}/receipt` | Attach Receipt | path `expense_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (multipart/form-data)!: Body_attach_receipt_api_v1_expenses__expense_id__receipt_post | 201 application/json: Message |
| `GET /api/v1/expenses/{expense_id}/receipt` | Download Receipt | path `expense_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/expenses/{expense_id}/void` | Void Expense | path `expense_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ExpenseVoid | 200 application/json: Message |

### finance

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/finance/operating-report` | Operating Report | query `date_from`!: string (date)<br>query `date_to`!: string (date)<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/finance/disputes` | List Disputes | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/finance/disputes/{dispute_id}/evidence` | Submit Dispute Evidence | path `dispute_id`!: string<br>header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: DisputeEvidenceRequest | 200 application/json: — |
| `POST /api/v1/finance/disputes/{dispute_id}/evidence-file` | Upload Dispute Evidence File | path `dispute_id`!: string<br>header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (multipart/form-data)!: Body_upload_dispute_evidence_file_api_v1_finance_disputes__dispute_id__evidence_file_post | 200 application/json: — |
| `GET /api/v1/finance/payments.csv` | Export Payments | query `date_from`!: string (date)<br>query `date_to`!: string (date)<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/finance/refunds.csv` | Export Refunds | query `date_from`!: string (date)<br>query `date_to`!: string (date)<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/finance/payments/{payment_id}/evidence.zip` | Payment Evidence | path `payment_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |

### front-desk

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/front-desk/summary` | Summary | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/front-desk/visitors` | List Visitors | query `day`?: string (date) / null<br>query `in_only`?: boolean<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[VisitorOut] |
| `POST /api/v1/front-desk/visitors` | Log Visitor | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: VisitorLogIn | 201 application/json: VisitorOut |
| `POST /api/v1/front-desk/visitors/{visitor_id}/check-out` | Check Out | path `visitor_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: VisitorOut |
| `GET /api/v1/front-desk/lockers` | List Lockers | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[LockerOut] |
| `POST /api/v1/front-desk/lockers` | Create Locker | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LockerIn | 201 application/json: LockerOut |
| `POST /api/v1/front-desk/lockers/{locker_id}/assign` | Assign Locker | path `locker_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LockerAssignIn | 200 application/json: LockerOut |
| `POST /api/v1/front-desk/lockers/{locker_id}/release` | Release Locker | path `locker_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: LockerOut |

### gym-forms

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/gym-forms/forms` | List Forms | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[GymFormOut] |
| `POST /api/v1/gym-forms/forms` | Create Form | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: GymFormCreate | 201 application/json: GymFormOut |
| `POST /api/v1/gym-forms/forms/{form_id}/versions` | Create Form Version | path `form_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: GymFormCreate | 201 application/json: GymFormOut |
| `POST /api/v1/gym-forms/forms/{form_id}/archive` | Archive Form | path `form_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: GymFormOut |
| `GET /api/v1/gym-forms/collection-forms` | Collection Forms | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[GymFormOption] |
| `POST /api/v1/gym-forms/members/{member_id}/acceptances` | Record Acceptance | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (multipart/form-data)!: Body_record_acceptance_api_v1_gym_forms_members__member_id__acceptances_post | 201 application/json: GymFormAcceptanceOut |
| `GET /api/v1/gym-forms/members/{member_id}/acceptances` | Member Acceptances | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[GymFormAcceptanceOut] |
| `GET /api/v1/gym-forms/acceptances/{acceptance_id}/evidence` | Acceptance Evidence | path `acceptance_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |

### gym-invoices

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/gym-invoices` | List Invoices | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[GymInvoiceOut] |
| `POST /api/v1/gym-invoices` | Create Invoice | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: GymInvoiceCreate | 201 application/json: GymInvoiceOut |
| `POST /api/v1/gym-invoices/{invoice_id}/send` | Send Invoice | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: GymInvoiceOut |
| `POST /api/v1/gym-invoices/{invoice_id}/payments` | Record Payment | path `invoice_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: GymInvoicePaymentCreate | 200 application/json: GymInvoiceOut |
| `POST /api/v1/gym-invoices/{invoice_id}/void` | Void Invoice | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: GymInvoiceVoid | 200 application/json: GymInvoiceOut |

### health

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /health` | Health | — | 200 application/json: map[string, string] |

### inactivity-ladder

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/inactivity-ladder/config` | Get Config | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[LadderRungOut] |
| `GET /api/v1/inactivity-ladder/roster` | Roster | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MemberLadderOut] |
| `PATCH /api/v1/inactivity-ladder/config/{day}` | Update Rung | path `day`!: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LadderRungUpdateIn | 200 application/json: LadderRungOut |
| `GET /api/v1/inactivity-ladder/members/{member_id}` | Member Ladder | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberLadderOut |
| `POST /api/v1/inactivity-ladder/members/{member_id}/rungs/{day}/complete` | Complete Rung | path `member_id`!: string<br>path `day`!: integer<br>query `skip`?: boolean<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberLadderOut |

### inbox

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/inbox/public/{org_code}` | Public Chat Info | path `org_code`!: string | 200 application/json: — |
| `POST /api/v1/inbox/public/{org_code}/conversations` | Public Chat Start | path `org_code`!: string<br>body (application/json)!: PublicChatStart | 201 application/json: — |
| `GET /api/v1/inbox/public/conversations/{conversation_id}` | Public Chat Read | path `conversation_id`!: string<br>header `authorization`?: string / null | 200 application/json: — |
| `POST /api/v1/inbox/public/conversations/{conversation_id}/messages` | Public Chat Message | path `conversation_id`!: string<br>header `authorization`?: string / null<br>body (application/json)!: PublicChatMessage | 201 application/json: — |
| `GET /api/v1/inbox/conversations` | List Conversations | query `status`?: string / null<br>query `channel`?: string / null<br>query `assigned_to`?: string / null<br>query `unassigned`?: boolean<br>query `q`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ConversationSummary] |
| `GET /api/v1/inbox/stats` | Stats | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: InboxStats |
| `POST /api/v1/inbox/conversations/ingest` | Ingest | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: InboundCreate | 201 application/json: ConversationDetail |
| `GET /api/v1/inbox/conversations/{conversation_id}` | Get Conversation | path `conversation_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ConversationDetail |
| `POST /api/v1/inbox/conversations/{conversation_id}/reply` | Reply | path `conversation_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ReplyCreate | 200 application/json: ConversationDetail |
| `POST /api/v1/inbox/conversations/{conversation_id}/messages/{message_id}/retry` | Retry Reply Delivery | path `conversation_id`!: string<br>path `message_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ConversationDetail |
| `POST /api/v1/inbox/conversations/{conversation_id}/assign` | Assign | path `conversation_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: AssignCreate | 200 application/json: ConversationDetail |
| `POST /api/v1/inbox/conversations/{conversation_id}/status` | Set Status | path `conversation_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: StatusCreate | 200 application/json: ConversationDetail |
| `POST /api/v1/inbox/conversations/{conversation_id}/draft` | Draft | path `conversation_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: DraftOut |

### inbox-channels

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/inbox/channels` | List Channels | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `PUT /api/v1/inbox/channels/{channel}` | Connect Channel | path `channel`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: InboxChannelConnectIn | 200 application/json: — |
| `DELETE /api/v1/inbox/channels/{channel}` | Disconnect Channel | path `channel`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 204: no declared body |

### inbox-webhooks

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `POST /api/v1/inbox/webhooks/{org_id}/twilio` | Twilio Inbound | path `org_id`!: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/telegram` | Telegram Inbound | path `org_id`!: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/line` | Line Inbound | path `org_id`!: string<br>query `hook`?: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/twilio/status` | Twilio Status | path `org_id`!: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/twilio/voice` | Twilio Voice | path `org_id`!: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/twilio/voice/status` | Twilio Voice Status | path `org_id`!: string | 200 application/json: — |
| `GET /api/v1/inbox/webhooks/{org_id}/meta/{channel}` | Meta Verify | path `org_id`!: string<br>path `channel`!: string<br>query `hook`?: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/meta/{channel}` | Meta Inbound | path `org_id`!: string<br>path `channel`!: string<br>query `hook`?: string | 200 application/json: — |
| `GET /api/v1/inbox/webhooks/{org_id}/wechat` | Wechat Verify | path `org_id`!: string<br>query `hook`?: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/wechat` | Wechat Inbound | path `org_id`!: string<br>query `hook`?: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/{org_id}/resend` | Resend Inbound | path `org_id`!: string | 200 application/json: — |
| `POST /api/v1/inbox/webhooks/resend/status` | Resend Delivery Status | — | 200 application/json: — |

### industries

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/industries` | List Industries | — | 200 application/json: list[map] |
| `GET /api/v1/industries/{key}` | Industry Detail | path `key`!: string | 200 application/json: map |
| `GET /api/v1/industries/{key}/offer-schema` | Industry Offer Schema | path `key`!: string | 200 application/json: map |

### invoices

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/invoices` | List Invoices | query `status`?: string / null<br>query `company_id`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[app__schemas__invoices__InvoiceOut] |
| `GET /api/v1/invoices/my-company` | My Company Invoices | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[app__schemas__invoices__InvoiceOut] |
| `GET /api/v1/invoices/{invoice_id}` | Get Invoice | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: app__schemas__invoices__InvoiceOut |
| `GET /api/v1/invoices/{invoice_id}/payments` | Invoice Payments | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[InvoicePaymentOut] |
| `POST /api/v1/invoices/issue` | Issue Next | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: InvoiceIssue | 201 application/json: app__schemas__invoices__InvoiceOut |
| `POST /api/v1/invoices/{invoice_id}/send` | Send Invoice | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: app__schemas__invoices__InvoiceOut |
| `POST /api/v1/invoices/{invoice_id}/record-payment` | Record Payment | path `invoice_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: InvoiceRecordPayment | 200 application/json: app__schemas__invoices__InvoiceOut |
| `POST /api/v1/invoices/{invoice_id}/void` | Void Invoice | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: app__schemas__invoices__InvoiceOut |
| `POST /api/v1/invoices/{invoice_id}/reopen` | Reopen Invoice | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: app__schemas__invoices__InvoiceOut |

### leads

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/leads/capture-integrations` | List Capture Integrations | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `PUT /api/v1/leads/capture-integrations/tiktok/credentials` | Configure Tiktok Credentials | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TikTokCredentials | 200 application/json: — |
| `PUT /api/v1/leads/capture-integrations/{provider}` | Connect Capture Integration | path `provider`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `DELETE /api/v1/leads/capture-integrations/{provider}` | Disconnect Capture Integration | path `provider`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 204: no declared body |
| `POST /api/v1/leads/webhooks/google_ads/{org_id}` | Google Ads Lead Webhook | path `org_id`!: string | 200 application/json: — |
| `POST /api/v1/leads/webhooks/external_form/{org_id}` | External Form Lead Webhook | path `org_id`!: string | 200 application/json: — |
| `POST /api/v1/leads/webhooks/tiktok/{org_id}` | Tiktok Lead Webhook | path `org_id`!: string | 200 application/json: — |
| `GET /api/v1/leads/public/{org_code}` | Public Inquiry Info | path `org_code`!: string | 200 application/json: — |
| `POST /api/v1/leads/public/{org_code}` | Submit Public Inquiry | path `org_code`!: string<br>body (application/json)!: PublicLeadInquiry | 201 application/json: — |
| `POST /api/v1/leads/{lead_id}/missed-call` | Log Missed Call | path `lead_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: LeadMissedCallOut |
| `POST /api/v1/leads/{lead_id}/first-contact` | Log First Contact | path `lead_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LeadFirstContactIn | 200 application/json: LeadOut |
| `GET /api/v1/leads/trial-slots` | Trial Slots | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[TrialSlotOut] |
| `GET /api/v1/leads/{lead_id}/history` | Lead History | path `lead_id`!: string<br>query `page`?: integer<br>query `page_size`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: LeadHistoryOut |
| `GET /api/v1/leads/{lead_id}/followups` | List Lead Followups | path `lead_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[LeadFollowUpOut] |
| `PATCH /api/v1/leads/{lead_id}/followups/{followup_id}` | Update Lead Followup | path `lead_id`!: string<br>path `followup_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LeadFollowUpUpdate | 200 application/json: LeadFollowUpOut |
| `GET /api/v1/leads` | List Leads | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[LeadOut] |
| `POST /api/v1/leads` | Create Lead | header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LeadCreate | 201 application/json: LeadOut |
| `GET /api/v1/leads/speed-report` | Speed Report | query `days`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: LeadSpeedReportOut |
| `GET /api/v1/leads/followup-templates` | Get Followup Templates | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `PUT /api/v1/leads/followup-templates` | Update Followup Templates | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LeadFollowupTemplatesIn | 200 application/json: — |
| `GET /api/v1/leads/{lead_id}` | Get Lead | path `lead_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: LeadOut |
| `PATCH /api/v1/leads/{lead_id}` | Update Lead | path `lead_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LeadUpdate | 200 application/json: LeadOut |
| `GET /api/v1/leads/{lead_id}/bookings` | List Lead Bookings | path `lead_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[LeadBookingOut] |
| `POST /api/v1/leads/{lead_id}/bookings` | Create Lead Booking | path `lead_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LeadBookingCreate | 201 application/json: LeadBookingOut |
| `PATCH /api/v1/leads/{lead_id}/bookings/{booking_id}` | Update Lead Booking | path `lead_id`!: string<br>path `booking_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: LeadBookingStatusUpdate | 200 application/json: LeadBookingOut |

### members

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/members/{member_id}/credits` | Member Credit Summary | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/members/change-requests` | Membership Change Queue | query `status`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MembershipChangeQueueOut] |
| `POST /api/v1/members/change-requests/{request_id}/decision` | Decide Membership Change | path `request_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MembershipChangeDecision | 200 application/json: MembershipChangeOut |
| `GET /api/v1/members` | List Directory | query `status`?: MemberStatus / null<br>query `role`?: Role / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MemberDirectoryItem] |
| `GET /api/v1/members/assigned-to-me` | Assigned To Me | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ClientAssignment] |
| `GET /api/v1/members/approval-queue` | Approval Queue | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MemberDirectoryItem] |
| `GET /api/v1/members/freeze-requests` | Freeze Request Queue | query `status`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[FreezeRequestQueueOut] |
| `POST /api/v1/members/freeze-requests/{request_id}/decision` | Decide Freeze Request | path `request_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: FreezeRequestDecision | 200 application/json: FreezeRequestOut |
| `GET /api/v1/members/{member_id}` | Member Detail | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberDetailOut |
| `DELETE /api/v1/members/{member_id}` | Delete Member | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `GET /api/v1/members/{member_id}/activity` | Member Activity | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `PUT /api/v1/members/{member_id}/tags` | Update Member Tags | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MemberTagsUpdate | 200 application/json: MemberTagsUpdate |
| `POST /api/v1/members/{member_id}/family` | Add Family Member | path `member_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: FamilyLinkRequest | 200 application/json: Message |
| `DELETE /api/v1/members/{member_id}/family/{dependent_id}` | Remove Family Member | path `member_id`!: string<br>path `dependent_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `PATCH /api/v1/members/{member_id}/profile` | Update Profile | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MemberProfileUpdate | 200 application/json: MemberProfileOut |
| `POST /api/v1/members/{member_id}/approval` | Decide Approval | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ApprovalDecision | 200 application/json: MemberDirectoryItem |
| `POST /api/v1/members/{member_id}/status` | Change Status | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MemberStatusChange | 200 application/json: MemberDirectoryItem |
| `PATCH /api/v1/members/{member_id}/role` | Change Role | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: RoleChange | 200 application/json: MemberDirectoryItem |
| `PATCH /api/v1/members/{member_id}/email` | Change Email | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: EmailUpdate | 200 application/json: MemberDirectoryItem |
| `GET /api/v1/members/{member_id}/trainers` | List Member Trainers | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[TrainerAssignment] |
| `POST /api/v1/members/{member_id}/trainers` | Assign Trainer | path `member_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TrainerAssign | 201 application/json: TrainerAssignment |
| `DELETE /api/v1/members/{member_id}/trainers/{trainer_member_id}` | Unassign Trainer | path `member_id`!: string<br>path `trainer_member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `POST /api/v1/members/invite` | Invite Member | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MemberInvite | 201 application/json: MemberInviteOut |
| `POST /api/v1/members/{member_id}/resend-invite` | Resend Invite | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberInviteOut |
| `POST /api/v1/members/import/preview` | Preview Import | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (multipart/form-data)!: Body_preview_import_api_v1_members_import_preview_post | 200 application/json: — |
| `POST /api/v1/members/import` | Bulk Import | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (multipart/form-data)!: Body_bulk_import_api_v1_members_import_post | 201 application/json: BulkImportResult |

### memberships

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/memberships/me/vault` | My Membership Vault | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/memberships/me/payment-config` | My Membership Payment Config | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/memberships/me/cancel` | Cancel My Membership | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MembershipCancelIn | 200 application/json: — |
| `POST /api/v1/memberships/me/resume` | Resume My Membership | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MembershipResumeIn | 200 application/json: — |
| `GET /api/v1/memberships/me/change-requests` | My Membership Change Requests | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MembershipChangeOut] |
| `POST /api/v1/memberships/me/change-requests` | Request Membership Change | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MembershipChangeCreate | 201 application/json: MembershipChangeOut |
| `GET /api/v1/memberships/me/change-options` | Membership Change Options | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/memberships/me/change-requests/{request_id}/offer-response` | Respond To Membership Save Offer | path `request_id`!: string<br>query `accept`!: boolean<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MembershipChangeOut |
| `POST /api/v1/memberships/me/change-requests/{request_id}/payment-intent` | Start Membership Change Payment | path `request_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MembershipChangePaymentOut |
| `POST /api/v1/memberships/me/change-requests/{request_id}/confirm-payment` | Confirm Membership Change Payment | path `request_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MembershipChangePaymentConfirm | 200 application/json: MembershipChangeOut |
| `GET /api/v1/memberships/me/freeze-requests` | My Freeze Requests | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[FreezeRequestOut] |
| `POST /api/v1/memberships/me/freeze-requests` | Request Membership Pause | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: FreezeRequestCreate | 201 application/json: FreezeRequestOut |
| `DELETE /api/v1/memberships/me/freeze-requests/{request_id}` | Withdraw Membership Pause | path `request_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: FreezeRequestOut |
| `POST /api/v1/memberships/signup/start` | Signup Start | body (application/json)!: SignupStart | 200 application/json: SignupStartOut |
| `POST /api/v1/memberships/signup/request-email` | Signup Request Email | body (application/json)!: SignupEmail | 200 application/json: Message |
| `POST /api/v1/memberships/signup/verify-email` | Signup Verify Email | body (application/json)!: SignupVerify | 200 application/json: Message |
| `POST /api/v1/memberships/signup/set-password` | Signup Set Password | body (application/json)!: SignupSetPassword | 200 application/json: SignupSetPasswordOut |
| `POST /api/v1/memberships/invite/redeem` | Redeem Invite | body (application/json)!: RedeemInvite | 200 application/json: SignupSetPasswordOut |
| `GET /api/v1/memberships/signup/plans` | Signup Plans | query `org_code`!: string | 200 application/json: list[PublicPlanOut] |
| `POST /api/v1/memberships/signup/quote` | Signup Quote | body (application/json)!: SignupQuote | 200 application/json: PriceQuoteOut |
| `POST /api/v1/memberships/signup/pay` | Signup Pay | header `Idempotency-Key`?: string<br>body (application/json)!: SignupPay | 200 application/json: LoginResponse |
| `POST /api/v1/memberships/me/signup/payment-intent` | Start Web Signup Payment | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: WebSignupPaymentIntent | 200 application/json: — |
| `POST /api/v1/memberships/me/signup/confirm-payment` | Confirm Web Signup Payment | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: WebSignupPaymentConfirm | 200 application/json: — |
| `GET /api/v1/memberships/me/recurring-billing` | Recurring Billing Status | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/memberships/me/recurring-billing/setup-intent` | Start Recurring Method Setup | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: RecurringSetupConsent | 200 application/json: — |
| `POST /api/v1/memberships/me/recurring-billing/confirm` | Confirm Recurring Method Setup | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: RecurringSetupConfirm | 200 application/json: — |
| `POST /api/v1/memberships/me/profile` | Complete Profile | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ProfileComplete | 200 application/json: MemberOut |

### notifications

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/notifications` | List Notifications | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[NotificationOut] |
| `GET /api/v1/notifications/unread-count` | Unread Count | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: UnreadCountOut |
| `POST /api/v1/notifications/read-all` | Read All | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: UnreadCountOut |
| `POST /api/v1/notifications/{notification_id}/read` | Read One | path `notification_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: NotificationOut |

### nps

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/nps/me` | My Surveys | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: NpsMemberPayloadOut |
| `POST /api/v1/nps/me/{survey_id}/respond` | Respond | path `survey_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: NpsRespondIn | 200 application/json: NpsMemberPayloadOut |
| `GET /api/v1/nps/summary` | Summary | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: NpsSummaryOut |
| `GET /api/v1/nps/responses` | Responses | query `milestone`?: NpsMilestone / null<br>query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[NpsResponseAdminOut] |
| `GET /api/v1/nps/clusters` | Clusters | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[NpsClusterOut] |
| `GET /api/v1/nps/members/{member_id}` | Member Surveys | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: NpsMemberPayloadOut |

### onboarding

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/onboarding/me` | My Journey | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: JourneyOut |
| `POST /api/v1/onboarding/me/milestones/complete` | Complete My Milestone | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CompleteMilestoneIn | 200 application/json: JourneyOut |
| `GET /api/v1/onboarding/summary` | Summary | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: JourneySummaryOut |
| `GET /api/v1/onboarding/members` | List Journeys | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[JourneyOut] |
| `GET /api/v1/onboarding/members/{member_id}` | Member Journey | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: JourneyOut |
| `POST /api/v1/onboarding/members/{member_id}/milestones/complete` | Complete Member Milestone | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CompleteMilestoneIn | 200 application/json: JourneyOut |
| `POST /api/v1/onboarding/members/{member_id}/status` | Set Status | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: SetJourneyStatusIn | 200 application/json: JourneyOut |

### organizations

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `POST /api/v1/organizations/onboarding/checkout` | Onboarding Checkout | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: OwnerOnboardingRequest | 200 application/json: CheckoutSessionOut |
| `POST /api/v1/organizations/onboarding/confirm` | Onboarding Confirm | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CheckoutConfirmIn | 200 application/json: OrganizationOut |
| `POST /api/v1/organizations/register` | Register Gym | body (application/json)!: RegisterGymRequest | 200 application/json: RegisterGymResponse |
| `POST /api/v1/organizations/create` | Create Organization | header `authorization`?: string / null<br>body (application/json)!: CreateOrganizationRequest | 200 application/json: RegisterGymResponse |
| `GET /api/v1/organizations/me` | Get My Org | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: OrganizationOut |
| `GET /api/v1/organizations/me/industry` | Get My Org Industry | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/organizations/me/checklist` | Get Checklist | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: SetupChecklist |
| `POST /api/v1/organizations/me/connect` | Connect Stripe | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ConnectOnboardingOut |
| `POST /api/v1/organizations/me/connect/complete` | Connect Complete | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `PATCH /api/v1/organizations/me/enrollment` | Set Enrollment | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: EnrollmentModeUpdate | 200 application/json: Message |
| `PATCH /api/v1/organizations/me/name` | Set Org Name | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: OrgNameUpdate | 200 application/json: Message |
| `PATCH /api/v1/organizations/me/gym-status` | Set Gym Status | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: GymStatusUpdate | 200 application/json: Message |
| `POST /api/v1/organizations/me/rotate-code` | Rotate Org Code | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: OrgCodeRotateOut |
| `GET /api/v1/organizations/me/invoice-settings` | Get Invoice Settings | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: InvoiceSettings |
| `PUT /api/v1/organizations/me/invoice-settings` | Set Invoice Settings | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: InvoiceSettings | 200 application/json: InvoiceSettings |

### payments

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/payments/my` | My Payments | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[PaymentOut] |
| `GET /api/v1/payments` | List Payments | query `member_id`?: string / null<br>query `since`?: string (date-time) / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[PaymentOut] |
| `POST /api/v1/payments/refund` | Refund Payment | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: RefundRequest | 200 application/json: RefundOut |
| `POST /api/v1/payments/{payment_id}/verify` | Verify Card Payment | path `payment_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |

### payroll

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/payroll/me` | My Pay Statements | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MyPayStatementOut] |
| `POST /api/v1/payroll/runs` | Create Run | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: PayrollRunCreate | 201 application/json: PayrollRunOut |
| `GET /api/v1/payroll/runs` | List Runs | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[PayrollRunOut] |
| `PATCH /api/v1/payroll/runs/{run_id}/entries/{entry_id}` | Adjust Entry | path `run_id`!: string<br>path `entry_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: EntryAdjust | 200 application/json: PayrollEntryOut |
| `POST /api/v1/payroll/runs/{run_id}/lock` | Lock Run | path `run_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PayrollRunOut |
| `POST /api/v1/payroll/runs/{run_id}/finalize` | Finalize Run | path `run_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PayrollRunOut |
| `POST /api/v1/payroll/runs/{run_id}/pay` | Pay Run | path `run_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PayrollRunOut |
| `POST /api/v1/payroll/runs/{run_id}/entries/{entry_id}/reconcile` | Reconcile Payout | path `run_id`!: string<br>path `entry_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: PayoutReconcile | 200 application/json: PayrollRunOut |
| `POST /api/v1/payroll/advances` | Request Advance | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: AdvanceRequest | 201 application/json: AdvanceOut |
| `GET /api/v1/payroll/advances` | List Advances | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[AdvanceOut] |
| `POST /api/v1/payroll/advances/{advance_id}/decide` | Decide Advance | path `advance_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: AdvanceDecision | 200 application/json: AdvanceOut |

### plans

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/plans` | List Plans | query `offer_kind`?: OfferKind / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[PlanOut] |
| `POST /api/v1/plans` | Create Plan | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: PlanCreate | 201 application/json: PlanOut |
| `PATCH /api/v1/plans/{plan_id}` | Update Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: PlanUpdate | 200 application/json: PlanOut |
| `DELETE /api/v1/plans/{plan_id}` | Delete Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 204: no declared body |
| `POST /api/v1/plans/{plan_id}/summary` | Plan Summary | path `plan_id`!: string<br>query `refresh`?: boolean<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PlanOut |
| `POST /api/v1/plans/{plan_id}/publish` | Publish Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PlanOut |
| `POST /api/v1/plans/{plan_id}/pause` | Pause Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PlanOut |
| `POST /api/v1/plans/{plan_id}/resume` | Resume Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PlanOut |
| `POST /api/v1/plans/{plan_id}/duplicate` | Duplicate Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 201 application/json: PlanOut |
| `POST /api/v1/plans/{plan_id}/archive` | Archive Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)?: ArchiveRequest / null | 200 application/json: PlanOut |
| `POST /api/v1/plans/{plan_id}/unarchive` | Unarchive Plan | path `plan_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: PlanOut |

### privacy

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/privacy/data-requests` | List Data Requests | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[DataSubjectRequestOut] |
| `POST /api/v1/privacy/data-requests` | Create Data Request | header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: DataSubjectRequestCreate | 201 application/json: DataSubjectRequestOut |
| `PUT /api/v1/privacy/data-requests/{request_id}/review` | Record Privacy Review | path `request_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: PrivacyReviewUpdate | 200 application/json: DataSubjectRequestOut |
| `POST /api/v1/privacy/data-requests/{request_id}/decision` | Decide Data Request | path `request_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: DataSubjectRequestDecision | 200 application/json: DataSubjectRequestOut |
| `GET /api/v1/privacy/members/{member_id}/consent` | Get Member Marketing Consent | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberMarketingConsentOut |
| `PUT /api/v1/privacy/members/{member_id}/consent` | Update Member Marketing Consent | path `member_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: MemberMarketingConsentUpdate | 200 application/json: MemberMarketingConsentOut |
| `GET /api/v1/privacy/members/{member_id}/export` | Export Member Data | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |

### promotions

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/promotions` | List Promotions | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[PromotionOut] |
| `POST /api/v1/promotions` | Create Promotion | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: PromotionCreate | 201 application/json: PromotionOut |
| `PATCH /api/v1/promotions/{promotion_id}` | Update Promotion Status | path `promotion_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: PromotionStatusUpdate | 200 application/json: PromotionOut |
| `DELETE /api/v1/promotions/{promotion_id}` | Delete Promotion | path `promotion_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 204: no declared body |

### receipts

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `POST /api/v1/receipts/upload` | Upload Receipt | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (multipart/form-data)!: Body_upload_receipt_api_v1_receipts_upload_post | 201 application/json: ReceiptOut |
| `GET /api/v1/receipts/review-queue` | Review Queue | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ReceiptReviewItem] |
| `GET /api/v1/receipts/{receipt_id}/image` | Receipt Image | path `receipt_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/receipts/{receipt_id}/review` | Review Receipt | path `receipt_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ReceiptReviewAction | 200 application/json: ReceiptOut |
| `POST /api/v1/receipts/{receipt_id}/reverse` | Reverse Receipt | path `receipt_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ReceiptReviewAction | 200 application/json: ReceiptOut |
| `POST /api/v1/receipts/spot-audit/run` | Run Spot Audit | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: map |

### referrals

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/referrals/program` | Get Program | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ReferralProgramOut |
| `PUT /api/v1/referrals/program` | Update Program | header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ReferralProgramUpdate | 200 application/json: ReferralProgramOut |
| `GET /api/v1/referrals` | Admin Overview | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ReferralAdminOverview |
| `GET /api/v1/referrals/me` | Member Overview | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberReferralOverview |
| `POST /api/v1/referrals/rewards/{reward_id}/fulfill` | Fulfill Reward | path `reward_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ReferralRewardOut |

### retail

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/retail/products` | Products | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ProductOut] |
| `POST /api/v1/retail/products` | Create Product | header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ProductCreate | 201 application/json: ProductOut |
| `POST /api/v1/retail/products/{product_id}/adjust` | Stock Adjustment | path `product_id`!: string<br>header `Idempotency-Key`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: StockAdjustment | 200 application/json: ProductOut |

### retention

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/retention/cases` | Retention Cases | query `include_closed`?: boolean<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `PUT /api/v1/retention/cases/{member_id}` | Save Retention Case | path `member_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: RetentionCaseUpdate | 200 application/json: — |
| `GET /api/v1/retention/cases/{member_id}` | Open Retention Case | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/retention/summary` | Summary | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: RetentionSummaryOut |
| `GET /api/v1/retention/wins` | Wins | query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[RetentionWinOut] |
| `GET /api/v1/retention/at-risk` | At Risk | query `min_score`?: integer<br>query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MemberRiskOut] |
| `GET /api/v1/retention/drops` | Drops | query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[MemberRiskOut] |
| `GET /api/v1/retention/members/{member_id}` | Member Risk | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: MemberRiskOut |

### saas-billing

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `POST /api/v1/saas-billing/portal` | Billing Portal | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: BillingPortalOut |
| `GET /api/v1/saas-billing/status` | Saas Status | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: SaasStatusOut |
| `POST /api/v1/saas-billing/upgrade` | Upgrade | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TierChangeRequest | 200 application/json: — |
| `POST /api/v1/saas-billing/downgrade` | Downgrade | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TierChangeRequest | 200 application/json: — |
| `POST /api/v1/saas-billing/cancel` | Cancel | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CancelSubscriptionRequest | 200 application/json: — |
| `POST /api/v1/saas-billing/resume` | Resume | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/saas-billing/schedule/cancel` | Cancel Scheduled Change | header `Idempotency-Key`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/saas-billing/vault` | Vault | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/saas-billing/subscription` | Subscription | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `POST /api/v1/saas-billing/confirm` | Confirm Checkout | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: SubscriptionCheckoutConfirm | 200 application/json: — |
| `GET /api/v1/saas-billing/invoices` | Invoices | query `starting_after`?: string / null<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: InvoicePageOut |
| `GET /api/v1/saas-billing/invoices/{invoice_id}/pdf` | Invoice Pdf | path `invoice_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |

### space

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/space/available` | Available Slots | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[SpaceSlotOut] |
| `GET /api/v1/space` | List Slots | query `include_past`?: boolean<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[SpaceSlotOut] |
| `POST /api/v1/space` | Create Slot | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: SpaceSlotCreate | 201 application/json: SpaceSlotOut |
| `POST /api/v1/space/{slot_id}/cancel` | Cancel Slot | path `slot_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: SpaceSlotOut |
| `POST /api/v1/space/book` | Book Slot | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: SpaceBookingCreate | 200 application/json: SpaceBookingOut |
| `GET /api/v1/space/my-bookings` | My Bookings | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[SpaceBookingOut] |
| `GET /api/v1/space/{slot_id}/bookings` | Slot Bookings | path `slot_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[BookingWithMember] |
| `DELETE /api/v1/space/bookings/{booking_id}` | Cancel Booking | path `booking_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |

### staff

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/staff/performance` | Staff Performance | query `days`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: — |
| `GET /api/v1/staff/trainer-matches` | Trainer Matches | query `member_id`!: string<br>query `start_time`!: string (time)<br>query `end_time`!: string (time)<br>query `weekday`!: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[TrainerMatchOut] |
| `GET /api/v1/staff/directory` | Inbox Staff Directory | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[StaffDirectoryOut] |
| `GET /api/v1/staff/availability` | List Trainer Availability | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[TrainerAvailabilityOut] |
| `POST /api/v1/staff/availability` | Create Trainer Availability | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TrainerAvailabilityCreate | 201 application/json: TrainerAvailabilityOut |
| `DELETE /api/v1/staff/availability/{availability_id}` | Delete Trainer Availability | path `availability_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `GET /api/v1/staff/trainer-sessions` | List Trainer Sessions | query `client_member_id`?: string / null<br>query `limit`?: integer<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[TrainerSessionOut] |
| `POST /api/v1/staff/trainer-sessions` | Create Trainer Session | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TrainerSessionCreate | 201 application/json: TrainerSessionOut |
| `GET /api/v1/staff/trainer-packages` | List Trainer Packages | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[TrainerPackageOut] |
| `POST /api/v1/staff/trainer-packages` | Grant Trainer Package | header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TrainerPackageCreate | 201 application/json: TrainerPackageOut |
| `POST /api/v1/staff/trainer-packages/{package_id}/cancel` | Cancel Trainer Package | path `package_id`!: string<br>header `Idempotency-Key`?: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `GET /api/v1/staff/schedule` | List Shift Schedule | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ShiftScheduleOut] |
| `POST /api/v1/staff/schedule` | Create Shift Schedule | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: ShiftScheduleCreate | 201 application/json: ShiftScheduleOut |
| `GET /api/v1/staff/schedule/mine` | List My Shift Schedule | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[ShiftScheduleOut] |
| `DELETE /api/v1/staff/schedule/{schedule_id}` | Delete Shift Schedule | path `schedule_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `POST /api/v1/staff/invites` | Create Invite | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: StaffInviteCreate | 201 application/json: StaffInviteOut |
| `GET /api/v1/staff/invites` | List Invites | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[StaffInviteOut] |
| `PATCH /api/v1/staff/invites/{invite_id}/email` | Update Invite Email | path `invite_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: InviteEmailUpdate | 200 application/json: StaffInviteOut |
| `PATCH /api/v1/staff/invites/{invite_id}/role` | Update Invite Role | path `invite_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: InviteRoleUpdate | 200 application/json: StaffInviteOut |
| `DELETE /api/v1/staff/invites/{invite_id}` | Revoke Invite | path `invite_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |
| `POST /api/v1/staff/invites/redeem` | Redeem Invite | body (application/json)!: StaffInviteRedeem | 200 application/json: LoginResponse |
| `PATCH /api/v1/staff/{staff_member_id}/compensation` | Set Compensation | path `staff_member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CompensationUpdate | 200 application/json: Message |
| `GET /api/v1/staff/shifts/current` | Shift Current | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ShiftOut / null |
| `POST /api/v1/staff/shifts/check-in` | Shift Check In | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 201 application/json: ShiftOut |
| `POST /api/v1/staff/shifts/check-out` | Shift Check Out | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: ShiftOut |
| `POST /api/v1/staff/tasks` | Create Task | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TaskCreateIn | 201 application/json: TaskOut |
| `GET /api/v1/staff/tasks` | List Tasks | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[TaskOut] |
| `POST /api/v1/staff/tasks/{task_id}/complete` | Complete Task | path `task_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: TaskOut |
| `PATCH /api/v1/staff/tasks/{task_id}` | Update Task | path `task_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: TaskUpdateIn | 200 application/json: TaskOut |
| `DELETE /api/v1/staff/tasks/{task_id}` | Delete Task | path `task_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: Message |

### webhooks

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `POST /api/v1/webhooks/stripe` | Stripe Platform Webhook | header `Stripe-Signature`?: string / null | 200 application/json: — |
| `POST /api/v1/webhooks/stripe-connect` | Stripe Connect Webhook | header `Stripe-Signature`?: string / null | 200 application/json: — |

### win-back

| Method and path | Purpose | Inputs | Success output |
|---|---|---|---|
| `GET /api/v1/win-back/lapsed` | Lapsed | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: list[LapsedMemberOut] |
| `GET /api/v1/win-back/summary` | Summary | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: WinBackSummaryOut |
| `POST /api/v1/win-back/campaign` | Campaign | header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null<br>body (application/json)!: CampaignIn | 200 application/json: CampaignResult |
| `POST /api/v1/win-back/members/{member_id}/recovered` | Mark Recovered | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: map |
| `POST /api/v1/win-back/members/{member_id}/lost` | Mark Lost | path `member_id`!: string<br>header `authorization`?: string / null<br>header `X-Organization-Id`?: string / null | 200 application/json: map |

## Field dictionary

These are the fields declared in the API schema. `!` is required and `?` is optional. Nullable fields are shown with `/ null`. Defaults are shown only when the schema publishes them. Domain validation can add conditions beyond these scalar constraints.

### AdminSessionInfo

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `user_id` ! | string | — |
| `user_email` ! | string | — |
| `user_name` ? | string / null | — |
| `device_type` ? | string / null | — |
| `os` ? | string / null | — |
| `ip_address` ? | string / null | — |
| `user_agent` ? | string / null | — |
| `last_activity_at` ? | string / null | — |
| `revoked` ? | boolean | default: False |
| `current` ? | boolean | default: False |

### AdvanceDecision

| Field | Type or values | Details |
|---|---|---|
| `approve` ! | boolean | — |
| `repayment_per_period` ? | number / string / null | — |

### AdvanceOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `staff_member_id` ! | string | — |
| `amount` ! | number | — |
| `status` ! | string | — |
| `repayment_per_period` ! | number | — |
| `repaid_amount` ! | number | — |

### AdvanceRequest

| Field | Type or values | Details |
|---|---|---|
| `amount` ! | number / string | — |
| `repayment_per_period` ! | number / string | — |

### ApprovalDecision

| Field | Type or values | Details |
|---|---|---|
| `approve` ! | boolean | — |
| `reason` ? | string / null | — |

### ArchiveRequest

| Field | Type or values | Details |
|---|---|---|
| `replacement_plan_id` ? | string / null | — |

### AssignCreate

| Field | Type or values | Details |
|---|---|---|
| `user_id` ? | string / null | — |

### AttendanceCardAssign

| Field | Type or values | Details |
|---|---|---|
| `card_uid` ! | string | min length: 3; max length: 128 |

### AttendanceCardCheckIn

| Field | Type or values | Details |
|---|---|---|
| `card_uid` ! | string | min length: 3; max length: 128 |

### AttendanceMember

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `member_name` ! | string / null | — |
| `member_email` ! | string | — |
| `member_status` ! | string | — |
| `phone` ? | string / null | — |
| `has_attendance_card` ? | boolean | default: False |
| `payment_due` ? | boolean | default: False |
| `amount_due` ? | number / null | — |
| `currency` ? | string / null | — |
| `birthday_today` ? | boolean | default: False |
| `at_risk` ? | boolean | default: False |
| `days_since_last_visit` ? | integer / null | — |
| `hint` ? | string / null | — |

### AttendanceOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ! | string / null | — |
| `checked_in_at` ! | string (date-time) | — |
| `method` ! | string | — |
| `source` ! | string | — |
| `class_session_id` ? | string / null | — |
| `note` ? | string / null | — |
| `membership_status` ? | string / null | — |
| `payment_due` ? | boolean | default: False |
| `amount_due` ? | number / null | — |
| `currency` ? | string / null | — |
| `birthday_today` ? | boolean | default: False |
| `at_risk` ? | boolean | default: False |
| `days_since_last_visit` ? | integer / null | — |
| `hint` ? | string / null | — |
| `credit_consumed` ? | boolean | default: False |

### AttendanceSummary

| Field | Type or values | Details |
|---|---|---|
| `today_count` ! | integer | — |
| `unique_today` ! | integer | — |
| `avg_last_7_days` ! | number | — |
| `dormant_members` ! | integer | Active members with no visit in the last 14 days. |

### AttendanceTrendOut

| Field | Type or values | Details |
|---|---|---|
| `eligible` ! | boolean | — |
| `baseline_weekly` ! | number | — |
| `recent_weekly` ! | number | — |
| `drop_ratio` ? | number / null | — |
| `is_drop` ! | boolean | — |
| `severity` ? | string / null | — |
| `recent_visits` ! | integer | — |
| `baseline_visits` ! | integer | — |
| `days_since_last_visit` ? | integer / null | — |

### AuditActionGroup

| Field | Type or values | Details |
|---|---|---|
| `domain` ! | string | — |
| `actions` ! | list[string] | — |

### AuditLogOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `action` ! | string | — |
| `actor_user_id` ? | string / null | — |
| `actor_email` ? | string / null | — |
| `actor_name` ? | string / null | — |
| `entity_type` ? | string / null | — |
| `entity_id` ? | string / null | — |
| `old_values` ? | map / null | — |
| `new_values` ? | map / null | — |
| `metadata` ? | map / null | — |
| `ip_address` ? | string / null | — |
| `created_at` ! | string (date-time) | — |

### AuditLogPage

| Field | Type or values | Details |
|---|---|---|
| `items` ! | list[AuditLogOut] | — |
| `total` ! | integer | — |
| `page` ! | integer | — |
| `page_size` ! | integer | — |
| `total_pages` ! | integer | — |

### BillingPortalOut

| Field | Type or values | Details |
|---|---|---|
| `url` ! | string | — |

### Body_attach_receipt_api_v1_expenses__expense_id__receipt_post

| Field | Type or values | Details |
|---|---|---|
| `file` ! | string | — |

### Body_bulk_import_api_v1_members_import_post

| Field | Type or values | Details |
|---|---|---|
| `file` ! | string | — |
| `column_mapping` ? | string | default: 'null'; max length: 5000 |
| `fill_missing` ? | boolean | default: False |

### Body_preview_import_api_v1_members_import_preview_post

| Field | Type or values | Details |
|---|---|---|
| `file` ! | string | — |
| `column_mapping` ? | string | default: 'null'; max length: 5000 |

### Body_record_acceptance_api_v1_gym_forms_members__member_id__acceptances_post

| Field | Type or values | Details |
|---|---|---|
| `form_id` ! | string | — |
| `signed_by_name` ! | string | min length: 2; max length: 160 |
| `file` ! | string | — |

### Body_upload_dispute_evidence_file_api_v1_finance_disputes__dispute_id__evidence_file_post

| Field | Type or values | Details |
|---|---|---|
| `file` ! | string | — |

### Body_upload_receipt_api_v1_receipts_upload_post

| Field | Type or values | Details |
|---|---|---|
| `file` ! | string | — |
| `plan_id` ? | string / null | — |

### BookingCreate

| Field | Type or values | Details |
|---|---|---|
| `class_session_id` ! | string | — |

### BookingOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `class_session_id` ! | string | — |
| `member_id` ! | string | — |
| `status` ! | string | — |

### BookingWithMember

| Field | Type or values | Details |
|---|---|---|
| `booking_id` ! | string | — |
| `class_session_id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ! | string / null | — |
| `member_email` ! | string | — |
| `status` ! | string | — |
| `reminder_created_at` ? | string (date-time) / null | — |
| `reminder_email_accepted` ? | boolean | default: False |

### BriefingOut

| Field | Type or values | Details |
|---|---|---|
| `briefing` ! | string | — |

### BulkImportResult

| Field | Type or values | Details |
|---|---|---|
| `created` ! | integer | — |
| `updated` ? | integer | default: 0 |
| `skipped` ! | integer | — |
| `errors` ! | list[map] | — |

### CampaignChannel

Allowed values: `in_app`, `email`, `both`, `sms`, `whatsapp`.

### CampaignCreateIn

| Field | Type or values | Details |
|---|---|---|
| `title` ! | string | min length: 1; max length: 120 |
| `subject` ! | string | min length: 1; max length: 200 |
| `body` ! | string | min length: 1; max length: 2000 |
| `channel` ? | CampaignChannel | default: 'in_app' |
| `member_status` ? | string / null | — |
| `plan_id` ? | string / null | — |
| `min_days_since_last_visit` ? | integer / null | — |
| `scheduled_at` ? | string (date-time) / null | — |
| `send_limit` ? | integer | default: 200; min: 1.0; max: 5000.0 |
| `whatsapp_template_sid` ? | string / null | — |
| `whatsapp_variables` ? | map[string, string] | — |
| `member_tag` ? | string / null | — |
| `estimated_unit_cost` ? | number / string / null | — |
| `cost_currency` ? | string | default: 'USD'; pattern: ^[A-Z]{3}$ |

### CampaignDeliveryOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `member_name` ! | string | — |
| `status` ! | string | — |
| `channel` ! | string | — |
| `delivered_at` ? | string (date-time) / null | — |
| `delivery_status` ? | string / null | — |
| `error` ? | string / null | — |

### CampaignDetailOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `subject` ! | string | — |
| `body` ! | string | — |
| `channel` ! | string | — |
| `status` ! | string | — |
| `member_status` ? | string / null | — |
| `plan_id` ? | string / null | — |
| `min_days_since_last_visit` ? | integer / null | — |
| `scheduled_at` ? | string (date-time) / null | — |
| `sent_at` ? | string (date-time) / null | — |
| `send_limit` ! | integer | — |
| `sent_count` ! | integer | — |
| `whatsapp_template_sid` ? | string / null | — |
| `whatsapp_variables` ? | map[string, string] | — |
| `member_tag` ? | string / null | — |
| `estimated_unit_cost` ? | string / null | — |
| `cost_currency` ? | string | default: 'USD' |
| `deliveries` ! | list[CampaignDeliveryOut] | — |

### CampaignIn

| Field | Type or values | Details |
|---|---|---|
| `offer_text` ? | string / null | — |
| `cooldown_days` ? | integer | default: 30; min: 0.0; max: 365.0 |
| `limit` ? | integer | default: 200; min: 1.0; max: 500.0 |

### CampaignListOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `subject` ! | string | — |
| `body` ! | string | — |
| `channel` ! | string | — |
| `status` ! | string | — |
| `member_status` ? | string / null | — |
| `plan_id` ? | string / null | — |
| `min_days_since_last_visit` ? | integer / null | — |
| `scheduled_at` ? | string (date-time) / null | — |
| `sent_at` ? | string (date-time) / null | — |
| `send_limit` ! | integer | — |
| `sent_count` ! | integer | — |
| `whatsapp_template_sid` ? | string / null | — |
| `whatsapp_variables` ? | map[string, string] | — |
| `member_tag` ? | string / null | — |
| `estimated_unit_cost` ? | string / null | — |
| `cost_currency` ? | string | default: 'USD' |
| `deliveries` ! | integer | — |

### CampaignOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `subject` ! | string | — |
| `body` ! | string | — |
| `channel` ! | string | — |
| `status` ! | string | — |
| `member_status` ? | string / null | — |
| `plan_id` ? | string / null | — |
| `min_days_since_last_visit` ? | integer / null | — |
| `scheduled_at` ? | string (date-time) / null | — |
| `sent_at` ? | string (date-time) / null | — |
| `send_limit` ! | integer | — |
| `sent_count` ! | integer | — |
| `whatsapp_template_sid` ? | string / null | — |
| `whatsapp_variables` ? | map[string, string] | — |
| `member_tag` ? | string / null | — |
| `estimated_unit_cost` ? | string / null | — |
| `cost_currency` ? | string | default: 'USD' |

### CampaignPaymentIn

| Field | Type or values | Details |
|---|---|---|
| `payment_id` ! | string | min length: 1; max length: 128 |

### CampaignPreviewMember

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `name` ! | string | — |
| `email` ? | string / null | — |
| `phone` ? | string / null | — |
| `status` ! | string | — |

### CampaignPreviewOut

| Field | Type or values | Details |
|---|---|---|
| `count` ! | integer | — |
| `sample` ! | list[CampaignPreviewMember] | — |

### CampaignResult

| Field | Type or values | Details |
|---|---|---|
| `targeted` ! | integer | — |
| `sent` ! | integer | — |

### CampaignRunOut

| Field | Type or values | Details |
|---|---|---|
| `targeted` ! | integer | — |
| `sent` ! | integer | — |
| `suppressed` ! | integer | — |
| `failed` ! | integer | — |

### CampaignScheduleIn

| Field | Type or values | Details |
|---|---|---|
| `scheduled_at` ! | string (date-time) | — |

### CancelSubscriptionRequest

| Field | Type or values | Details |
|---|---|---|
| `timing` ? | now / period_end | default: 'period_end' |

### CashHistoryOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_name` ! | string / null | — |
| `plan_name` ! | string / null | — |
| `amount` ! | number | — |
| `currency` ! | string | — |
| `method` ! | string | — |
| `status` ! | string | — |
| `paid_at` ! | string (date-time) / null | — |
| `payer_shares` ? | list[CashPayerShare-Output] | default: [] |

### CashMemberOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `full_name` ? | string / null | — |
| `email` ! | string | — |
| `member_status` ! | string | — |
| `role` ! | string | — |

### CashPayerShare-Input

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | min length: 1; max length: 128 |
| `amount` ! | number / string | — |

### CashPayerShare-Output

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | min length: 1; max length: 128 |
| `amount` ! | string | pattern: ^(?!^[-+.]*$)[+-]?0*(?:\d{0,12}\|(?=[\d.]{1,15}0*$)\d{0,12}\.\d{0,2}0*$) |

### CashPaymentLog

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `plan_id` ! | string | — |
| `amount` ! | number | min: 0.0 |
| `method` ? | PaymentMethod | default: 'cash' |
| `note` ? | string / null | — |
| `promo_code` ? | string / null | — |
| `payer_shares` ? | list[CashPayerShare-Input] | max items: 20 |

### CashPaymentOut

| Field | Type or values | Details |
|---|---|---|
| `payment_id` ! | string | — |
| `member_id` ! | string | — |
| `amount` ! | number | — |
| `method` ! | string | — |
| `member_status` ! | string | — |
| `receipt_pdf_url` ? | string / null | — |

### CashQuoteRequest

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `plan_id` ! | string | — |
| `promo_code` ? | string / null | — |

### CelebrationOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `name` ? | string / null | — |
| `kind` ! | string | — |
| `key` ! | string | — |
| `title` ! | string | — |
| `sent_at` ! | string (date-time) | — |

### ChallengeCountOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `description` ? | string / null | — |
| `goal_type` ! | string | — |
| `goal_target` ! | integer | — |
| `reward` ? | string / null | — |
| `status` ! | string | — |
| `is_public` ! | boolean | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) | — |
| `published_at` ? | string (date-time) / null | — |
| `participants` ! | integer | — |

### ChallengeCreateIn

| Field | Type or values | Details |
|---|---|---|
| `title` ! | string | min length: 1; max length: 120 |
| `description` ? | string / null | — |
| `goal_type` ? | ChallengeGoalType | default: 'visits' |
| `goal_target` ! | integer | min: 1.0; max: 999.0 |
| `reward` ? | string / null | — |
| `is_public` ? | boolean | default: True |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) | — |

### ChallengeDetailOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `description` ? | string / null | — |
| `goal_type` ! | string | — |
| `goal_target` ! | integer | — |
| `reward` ? | string / null | — |
| `status` ! | string | — |
| `is_public` ! | boolean | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) | — |
| `published_at` ? | string (date-time) / null | — |
| `participants` ! | list[ChallengeParticipantOut] | — |

### ChallengeGoalType

Allowed values: `visits`, `classes`, `streak`.

### ChallengeOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `description` ? | string / null | — |
| `goal_type` ! | string | — |
| `goal_target` ! | integer | — |
| `reward` ? | string / null | — |
| `status` ! | string | — |
| `is_public` ! | boolean | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) | — |
| `published_at` ? | string (date-time) / null | — |

### ChallengeParticipantOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `member_name` ! | string | — |
| `progress` ! | integer | — |
| `status` ! | string | — |
| `completed_at` ? | string (date-time) / null | — |

### ChallengeStatus

Allowed values: `draft`, `published`, `paused`, `completed`, `archived`.

### ChallengeStatusIn

| Field | Type or values | Details |
|---|---|---|
| `status` ! | ChallengeStatus | — |

### CheckInCreate

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `method` ? | string | default: 'manual' |
| `note` ? | string / null | — |

### CheckInOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ! | string / null | — |
| `checked_in_at` ! | string (date-time) | — |
| `method` ! | string | — |
| `source` ! | string | — |
| `class_session_id` ? | string / null | — |
| `note` ? | string / null | — |
| `membership_status` ! | string | — |
| `payment_due` ! | boolean | — |
| `amount_due` ? | number / null | — |
| `currency` ? | string / null | — |
| `birthday_today` ! | boolean | — |
| `days_since_last_visit` ! | integer / null | — |
| `at_risk` ! | boolean | — |
| `visits_today` ! | integer | — |
| `hint` ? | string / null | — |
| `credit_consumed` ? | boolean | default: False |
| `access_warning` ? | string / null | — |

### CheckoutConfirmIn

| Field | Type or values | Details |
|---|---|---|
| `session_id` ! | string | min length: 8; max length: 255 |

### CheckoutSessionOut

| Field | Type or values | Details |
|---|---|---|
| `checkout_url` ! | string | — |
| `session_id` ! | string | — |

### ClassSessionCreate

| Field | Type or values | Details |
|---|---|---|
| `title` ! | string | — |
| `trainer_member_id` ? | string / null | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ? | string (date-time) / null | — |
| `capacity` ? | integer | default: 20 |

### ClassSessionOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `trainer_member_id` ! | string / null | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) / null | — |
| `capacity` ! | integer | — |
| `booked_count` ! | integer | — |
| `trainer_checked_in` ! | boolean | — |
| `cancelled` ! | boolean | — |

### ClientAssignment

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `member_name` ! | string / null | — |
| `member_email` ! | string | — |
| `member_status` ! | string | — |
| `assigned_at` ! | string (date-time) | — |

### CompanyCreate

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | — |
| `contact_name` ? | string / null | — |
| `contact_email` ? | string / null | — |
| `contact_phone` ? | string / null | — |
| `billing_email` ? | string / null | — |
| `tax_id` ? | string / null | — |
| `address` ? | string / null | — |
| `notes` ? | string / null | — |

### CompanyDetailOut

| Field | Type or values | Details |
|---|---|---|
| `company` ! | CompanyOut | — |
| `contracts` ! | list[ContractOut] | — |
| `seat_holders` ! | list[SeatHolderOut] | — |

### CompanyListItem

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `name` ! | string | — |
| `status` ! | string | — |
| `contact_name` ! | string / null | — |
| `contact_email` ! | string / null | — |
| `contact_phone` ! | string / null | — |
| `billing_email` ! | string / null | — |
| `tax_id` ! | string / null | — |
| `address` ! | string / null | — |
| `notes` ! | string / null | — |
| `created_at` ! | string (date-time) | — |
| `seat_capacity` ? | integer | default: 0 |
| `occupied_seats` ? | integer | default: 0 |
| `outstanding_total` ? | number | default: 0.0 |

### CompanyOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `name` ! | string | — |
| `status` ! | string | — |
| `contact_name` ! | string / null | — |
| `contact_email` ! | string / null | — |
| `contact_phone` ! | string / null | — |
| `billing_email` ! | string / null | — |
| `tax_id` ! | string / null | — |
| `address` ! | string / null | — |
| `notes` ! | string / null | — |
| `created_at` ! | string (date-time) | — |

### CompanyUpdate

| Field | Type or values | Details |
|---|---|---|
| `name` ? | string / null | — |
| `contact_name` ? | string / null | — |
| `contact_email` ? | string / null | — |
| `contact_phone` ? | string / null | — |
| `billing_email` ? | string / null | — |
| `tax_id` ? | string / null | — |
| `address` ? | string / null | — |
| `notes` ? | string / null | — |

### CompensationUpdate

| Field | Type or values | Details |
|---|---|---|
| `fixed_monthly_salary` ? | number / string / null | — |
| `hourly_rate` ? | number / string / null | — |
| `per_class_rate` ? | number / string / null | — |
| `commission_rate` ? | number / string / null | — |

### CompleteMilestoneIn

| Field | Type or values | Details |
|---|---|---|
| `code` ! | string | — |
| `notes` ? | string / null | — |

### ConnectOnboardingOut

| Field | Type or values | Details |
|---|---|---|
| `account_id` ! | string | — |
| `onboarding_url` ! | string | — |

### ContractCreate

| Field | Type or values | Details |
|---|---|---|
| `plan_id` ! | string | — |
| `seats` ! | integer | — |
| `start_date` ? | string (date) / null | — |
| `notes` ? | string / null | — |

### ContractOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `company_id` ! | string | — |
| `plan_id` ! | string | — |
| `plan_name` ! | string | — |
| `seats` ! | integer | — |
| `price_per_seat` ! | number | — |
| `currency` ! | string | — |
| `term` ! | string | — |
| `room_credits_remaining` ! | integer | — |
| `start_date` ! | string (date) | — |
| `end_date` ! | string (date) / null | — |
| `next_billing_at` ! | string (date) | — |
| `status` ! | string | — |
| `notes` ! | string / null | — |

### ConversationCreate

| Field | Type or values | Details |
|---|---|---|
| `content` ! | string | min length: 1; max length: 8000 |

### ConversationDetail

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `channel` ! | string | — |
| `contact_handle` ! | string | — |
| `contact_name` ? | string / null | — |
| `member_id` ? | string / null | — |
| `member_name` ? | string / null | — |
| `subject` ? | string / null | — |
| `status` ! | string | — |
| `assigned_to` ? | string / null | — |
| `assigned_name` ? | string / null | — |
| `last_message_at` ! | string (date-time) | — |
| `unread_count` ! | integer | — |
| `preview` ? | string / null | — |
| `preview_direction` ? | string / null | — |
| `messages` ? | list[app__schemas__inbox__MessageOut] | — |

### ConversationDetailOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `last_message_at` ! | string (date-time) | — |
| `created_at` ! | string (date-time) | — |
| `messages` ! | list[app__schemas__assistant__MessageOut] | — |

### ConversationOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `last_message_at` ! | string (date-time) | — |
| `created_at` ! | string (date-time) | — |

### ConversationSummary

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `channel` ! | string | — |
| `contact_handle` ! | string | — |
| `contact_name` ? | string / null | — |
| `member_id` ? | string / null | — |
| `member_name` ? | string / null | — |
| `subject` ? | string / null | — |
| `status` ! | string | — |
| `assigned_to` ? | string / null | — |
| `assigned_name` ? | string / null | — |
| `last_message_at` ! | string (date-time) | — |
| `unread_count` ! | integer | — |
| `preview` ? | string / null | — |
| `preview_direction` ? | string / null | — |

### CreateOrganizationRequest

| Field | Type or values | Details |
|---|---|---|
| `details` ! | GymDetails | — |
| `tier` ! | SaasTier | — |
| `payment_token` ? | string | default: 'tok_stub' |

### CurrencyRevenue

| Field | Type or values | Details |
|---|---|---|
| `total_revenue` ! | string | — |
| `revenue_by_method` ! | map[string, string] | — |

### DashboardHideIn

| Field | Type or values | Details |
|---|---|---|
| `key` ! | string | min length: 1; max length: 300; pattern: ^\S.*$ |

### DataSubjectRequestCreate

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `request_type` ! | access / export / correction / erasure | — |
| `note` ? | string / null | — |

### DataSubjectRequestDecision

| Field | Type or values | Details |
|---|---|---|
| `status` ! | in_review / completed / rejected | — |
| `resolution_note` ? | string / null | — |

### DataSubjectRequestOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ! | string | — |
| `member_email` ! | string | — |
| `request_type` ! | string | — |
| `status` ! | string | — |
| `note` ! | string / null | — |
| `resolution_note` ! | string / null | — |
| `erasure_redacted_at` ! | string (date-time) / null | — |
| `review_checks` ? | map | — |
| `created_at` ! | string (date-time) | — |
| `resolved_at` ! | string (date-time) / null | — |

### DisputeEvidenceRequest

| Field | Type or values | Details |
|---|---|---|
| `customer_name` ? | string / null | — |
| `customer_email_address` ? | string / null | — |
| `customer_communication` ? | string / null | — |
| `product_description` ? | string / null | — |
| `service_date` ? | string / null | — |
| `access_activity_log` ? | string / null | — |
| `refund_policy` ? | string / null | — |
| `refund_policy_disclosure` ? | string / null | — |
| `cancellation_policy` ? | string / null | — |
| `cancellation_policy_disclosure` ? | string / null | — |
| `uncategorized_text` ? | string / null | — |
| `uncategorized_file` ? | string / null | — |
| `submit` ? | boolean | default: False |

### DraftOut

| Field | Type or values | Details |
|---|---|---|
| `body` ! | string | — |

### EmailUpdate

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |

### EmailVerifyRequest

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |
| `code` ! | string | min length: 6; max length: 6; pattern: ^\d{6}$ |

### EnrollmentMode

Allowed values: `open`, `approved`, `invite_only`.

### EnrollmentModeUpdate

| Field | Type or values | Details |
|---|---|---|
| `enrollment_mode` ! | EnrollmentMode | — |

### EntryAdjust

| Field | Type or values | Details |
|---|---|---|
| `bonus` ? | number / string / null | — |
| `deductions` ? | number / string / null | — |
| `payout_method` ? | PayoutMethod / null | — |
| `note` ! | string | — |

### ExpenseCreate

| Field | Type or values | Details |
|---|---|---|
| `category` ! | rent / payroll / utilities / equipment / marketing / maintenance / supplies / other | — |
| `description` ! | string | min length: 1; max length: 300 |
| `vendor` ? | string / null | — |
| `amount` ! | number / string | — |
| `currency` ? | string / null | — |
| `incurred_on` ! | string (date) | — |

### ExpenseListOut

| Field | Type or values | Details |
|---|---|---|
| `items` ! | list[ExpenseOut] | — |
| `totals_by_currency` ! | map[string, string] | — |

### ExpenseOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `category` ! | string | — |
| `description` ! | string | — |
| `vendor` ! | string / null | — |
| `amount` ! | string | — |
| `currency` ! | string | — |
| `incurred_on` ! | string (date) | — |
| `created_by` ! | string | — |
| `created_at` ! | string (date-time) | — |
| `voided_at` ! | string (date-time) / null | — |
| `void_reason` ! | string / null | — |
| `has_receipt` ? | boolean | default: False |

### ExpenseVoid

| Field | Type or values | Details |
|---|---|---|
| `reason` ! | string | min length: 3; max length: 300 |

### FamilyLinkRequest

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `billing_mode` ? | shared_plan / independent | default: 'shared_plan' |

### FamilyMemberOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `name` ! | string | — |
| `billing_mode` ? | string | default: 'shared_plan' |

### FeedbackRequest

| Field | Type or values | Details |
|---|---|---|
| `feedback` ? | up / down / null | — |

### FreezeRequestCreate

| Field | Type or values | Details |
|---|---|---|
| `reason` ! | string | min length: 3; max length: 500 |
| `requested_until` ? | string (date-time) / null | — |

### FreezeRequestDecision

| Field | Type or values | Details |
|---|---|---|
| `approve` ! | boolean | — |
| `note` ? | string / null | — |

### FreezeRequestOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `reason` ! | string | — |
| `requested_until` ! | string (date-time) / null | — |
| `source` ! | string | — |
| `status` ! | string | — |
| `created_at` ! | string (date-time) | — |
| `reviewed_at` ! | string (date-time) / null | — |
| `decision_note` ! | string / null | — |

### FreezeRequestQueueOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `reason` ! | string | — |
| `requested_until` ! | string (date-time) / null | — |
| `source` ! | string | — |
| `status` ! | string | — |
| `created_at` ! | string (date-time) | — |
| `reviewed_at` ! | string (date-time) / null | — |
| `decision_note` ! | string / null | — |
| `member_name` ! | string | — |
| `member_email` ! | string | — |

### Gender

Allowed values: `male`, `female`, `other`.

### GymDetails

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | — |
| `country` ? | string | default: 'US' |
| `timezone` ? | string | default: 'UTC' |
| `default_currency` ? | string | default: 'USD' |
| `address` ? | string / null | — |
| `logo_url` ? | string / null | — |
| `accent_color` ? | string / null | — |
| `working_hours` ? | string / null | — |
| `industry` ? | string | default: 'gym' |

### GymFormAcceptanceOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ? | string / null | — |
| `form_title` ! | string | — |
| `form_type` ! | string | — |
| `form_version` ! | integer | — |
| `signed_by_name` ! | string | — |
| `recorded_at` ! | string (date-time) | — |
| `collected_by` ! | string | — |
| `evidence_filename` ! | string | — |
| `evidence_media_type` ! | string | — |
| `evidence_sha256` ! | string | — |

### GymFormCreate

| Field | Type or values | Details |
|---|---|---|
| `title` ! | string | min length: 2; max length: 160 |
| `form_type` ! | waiver / health | — |
| `body` ! | string | min length: 20; max length: 20000 |

### GymFormOption

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `form_type` ! | string | — |
| `version` ! | integer | — |

### GymFormOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `form_key` ! | string | — |
| `title` ! | string | — |
| `form_type` ! | string | — |
| `version` ! | integer | — |
| `body` ! | string | — |
| `active` ! | boolean | — |
| `created_at` ! | string (date-time) | — |

### GymInvoiceCreate

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `description` ! | string | min length: 1; max length: 240 |
| `subtotal` ! | number / string | — |
| `tax_amount` ? | number / string | default: '0.00' |
| `currency` ? | string / null | — |
| `due_date` ! | string (date) | — |
| `notes` ? | string / null | — |

### GymInvoiceOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `invoice_number` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ? | string / null | — |
| `member_email` ? | string / null | — |
| `description` ! | string | — |
| `issue_date` ! | string (date) | — |
| `due_date` ! | string (date) | — |
| `status` ! | string | — |
| `subtotal` ! | string | pattern: ^(?!^[-+.]*$)[+-]?0*\d*\.?\d*$ |
| `tax_amount` ! | string | pattern: ^(?!^[-+.]*$)[+-]?0*\d*\.?\d*$ |
| `total` ! | string | pattern: ^(?!^[-+.]*$)[+-]?0*\d*\.?\d*$ |
| `paid_amount` ! | string | pattern: ^(?!^[-+.]*$)[+-]?0*\d*\.?\d*$ |
| `balance_due` ! | string | pattern: ^(?!^[-+.]*$)[+-]?0*\d*\.?\d*$ |
| `currency` ! | string | — |
| `notes` ! | string / null | — |
| `email_accepted` ! | boolean | — |

### GymInvoicePaymentCreate

| Field | Type or values | Details |
|---|---|---|
| `amount` ? | number / string / null | — |
| `method` ! | string | pattern: ^(cash\|bank_transfer\|mobile_wallet)$ |
| `note` ? | string / null | — |
| `paid_on` ? | string (date) / null | — |

### GymInvoiceVoid

| Field | Type or values | Details |
|---|---|---|
| `reason` ! | string | min length: 1; max length: 1000 |

### GymStatus

Allowed values: `open`, `closed`, `half_day`.

### GymStatusUpdate

| Field | Type or values | Details |
|---|---|---|
| `gym_status` ! | GymStatus | — |

### HTTPValidationError

| Field | Type or values | Details |
|---|---|---|
| `detail` ? | list[ValidationError] | — |

### HeadlineMetrics

| Field | Type or values | Details |
|---|---|---|
| `today_check_ins` ? | integer / null | — |
| `members_slipping` ? | integer / null | — |
| `today_revenue` ? | number / null | — |
| `pending_receipts` ? | integer / null | — |
| `pending_approvals` ? | integer / null | — |
| `active_members` ? | integer / null | — |
| `occupied_seats` ? | integer / null | — |
| `occupancy_pct` ? | number / null | — |
| `space_mrr` ? | number / null | — |
| `outstanding_invoices` ? | number / null | — |

### InboundCreate

| Field | Type or values | Details |
|---|---|---|
| `channel` ? | string | default: 'other' |
| `handle` ! | string | — |
| `body` ! | string | — |
| `contact_name` ? | string / null | — |
| `member_id` ? | string / null | — |
| `external_id` ? | string / null | — |

### InboxChannelConnectIn

| Field | Type or values | Details |
|---|---|---|
| `credentials` ! | map | — |

### InboxStats

| Field | Type or values | Details |
|---|---|---|
| `open` ! | integer | — |
| `unassigned` ! | integer | — |
| `mine` ! | integer | — |
| `resolved` ! | integer | — |
| `unread` ! | integer | — |

### InviteEmailUpdate

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string | — |

### InviteRoleUpdate

| Field | Type or values | Details |
|---|---|---|
| `role` ! | string | — |

### InvoiceIssue

| Field | Type or values | Details |
|---|---|---|
| `contract_id` ! | string | — |

### InvoicePageOut

| Field | Type or values | Details |
|---|---|---|
| `items` ! | list[app__schemas__saas_billing__InvoiceOut] | — |
| `has_more` ? | boolean | default: False |

### InvoicePaymentOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `invoice_id` ! | string | — |
| `method` ! | string | — |
| `amount` ! | number | — |
| `currency` ! | string | — |
| `note` ! | string / null | — |
| `paid_at` ! | string (date-time) | — |

### InvoiceRecordPayment

| Field | Type or values | Details |
|---|---|---|
| `method` ! | string | — |
| `amount` ? | number / null | — |
| `note` ? | string / null | — |
| `paid_on` ? | string (date) / null | — |

### InvoiceSettings

| Field | Type or values | Details |
|---|---|---|
| `legal_name` ? | string / null | — |
| `address` ? | string / null | — |
| `tax_id` ? | string / null | — |
| `payment_terms_days` ? | integer / null | — |

### JourneyOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ? | string / null | — |
| `status` ! | string | — |
| `started_at` ! | string (date-time) | — |
| `completed_at` ? | string (date-time) / null | — |
| `current_day` ! | integer | — |
| `total_days` ! | integer | — |
| `assigned_trainer_id` ? | string / null | — |
| `visits_total` ? | integer | default: 0 |
| `visits_last_7d` ? | integer | default: 0 |
| `classes_attended` ? | integer | default: 0 |
| `at_risk` ? | boolean | default: False |
| `note` ? | string / null | — |
| `milestones` ? | list[MilestoneOut] | — |

### JourneySummaryOut

| Field | Type or values | Details |
|---|---|---|
| `total` ! | integer | — |
| `active` ! | integer | — |
| `completed` ! | integer | — |
| `paused` ! | integer | — |
| `at_risk` ! | integer | — |

### LadderRungOut

| Field | Type or values | Details |
|---|---|---|
| `day` ! | integer | — |
| `code` ! | string | — |
| `name` ! | string | — |
| `member_action` ? | string / null | — |
| `staff_action` ? | string / null | — |
| `email_subject` ? | string / null | — |
| `email_body` ? | string / null | — |
| `is_active` ? | boolean | default: True |

### LadderRungUpdateIn

| Field | Type or values | Details |
|---|---|---|
| `member_action` ? | string / null | — |
| `staff_action` ? | string / null | — |
| `email_subject` ? | string / null | — |
| `email_body` ? | string / null | — |
| `is_active` ? | boolean / null | — |

### LapsedMemberOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `name` ? | string / null | — |
| `email` ! | string | — |
| `status` ! | string | — |
| `last_visit_at` ? | string (date-time) / null | — |
| `days_since_last_visit` ? | integer / null | — |
| `win_back_status` ? | string / null | — |
| `contacted_at` ? | string (date-time) / null | — |
| `can_contact` ? | boolean | default: True |
| `email_opt_in` ? | boolean | default: False |
| `in_app_opt_in` ? | boolean | default: False |

### LeadBookingCreate

| Field | Type or values | Details |
|---|---|---|
| `booking_type` ! | trial / tour | — |
| `class_session_id` ? | string / null | — |
| `trainer_member_id` ? | string / null | — |
| `starts_at` ? | string (date-time) / null | — |
| `ends_at` ? | string (date-time) / null | — |
| `notes` ? | string / null | — |

### LeadBookingOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `lead_id` ! | string | — |
| `booking_type` ! | string | — |
| `class_session_id` ! | string / null | — |
| `class_title` ! | string / null | — |
| `trainer_member_id` ! | string / null | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) / null | — |
| `status` ! | string | — |
| `notes` ! | string / null | — |
| `attended_at` ! | string (date-time) / null | — |
| `cancelled_at` ! | string (date-time) / null | — |
| `created_at` ! | string (date-time) | — |
| `updated_at` ! | string (date-time) | — |

### LeadBookingStatusUpdate

| Field | Type or values | Details |
|---|---|---|
| `status` ! | attended / no_show / cancelled | — |

### LeadCreate

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | min length: 1; max length: 160 |
| `email` ? | string / null | — |
| `phone` ? | string / null | — |
| `contact_handle` ? | string / null | — |
| `goal` ? | string / null | — |
| `budget` ? | string / null | — |
| `preferred_times` ? | string / null | — |
| `preferences` ? | string / null | — |
| `email_followup_consent` ? | boolean | default: False |
| `sms_followup_consent` ? | boolean | default: False |
| `source` ? | LeadSource | default: 'staff_entered' |

### LeadFirstContactIn

| Field | Type or values | Details |
|---|---|---|
| `method` ! | call / sms / email / in_person / other | — |

### LeadFollowUpOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `day` ! | 0 / 1 / 3 / 7 | — |
| `due_at` ! | string (date-time) | — |
| `status` ! | scheduled / due / completed / skipped | — |
| `completed_at` ! | string (date-time) / null | — |
| `note` ! | string / null | — |
| `email_status` ! | pending / sent / failed / skipped | — |
| `email_sent_at` ! | string (date-time) / null | — |
| `sms_status` ! | pending / sent / failed / skipped | — |
| `sms_sent_at` ! | string (date-time) / null | — |

### LeadFollowUpUpdate

| Field | Type or values | Details |
|---|---|---|
| `status` ! | completed / skipped | — |
| `note` ? | string / null | — |

### LeadFollowupTemplate

| Field | Type or values | Details |
|---|---|---|
| `subject` ! | string | min length: 1; max length: 120 |
| `body` ! | string | min length: 1; max length: 2000 |
| `sms_body` ! | string | min length: 1; max length: 250 |

### LeadFollowupTemplatesIn

| Field | Type or values | Details |
|---|---|---|
| `templates` ! | map[string, LeadFollowupTemplate] | — |

### LeadHistoryItem

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `previous_stage` ! | string / null | — |
| `stage` ! | string | — |
| `actor_name` ! | string / null | — |
| `actor_user_id` ! | string / null | — |
| `created_at` ! | string (date-time) | — |
| `origin` ! | string | — |
| `created` ! | boolean | — |

### LeadHistoryOut

| Field | Type or values | Details |
|---|---|---|
| `items` ! | list[LeadHistoryItem] | — |
| `total` ! | integer | — |
| `page` ! | integer | — |
| `page_size` ! | integer | — |

### LeadMissedCallOut

| Field | Type or values | Details |
|---|---|---|
| `task_id` ! | string | — |
| `conversation_id` ! | string / null | — |
| `sms_status` ! | sent / failed / skipped_no_consent / skipped_no_phone | — |

### LeadOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `name` ! | string | — |
| `email` ! | string / null | — |
| `phone` ! | string / null | — |
| `contact_handle` ! | string / null | — |
| `goal` ! | string / null | — |
| `budget` ! | string / null | — |
| `preferred_times` ! | string / null | — |
| `preferences` ! | string / null | — |
| `source` ! | string | — |
| `stage` ! | string | — |
| `profile_sources` ! | map[string, string] | — |
| `email_followup_consent` ! | boolean | — |
| `email_followup_consent_at` ! | string (date-time) / null | — |
| `sms_followup_consent` ! | boolean | — |
| `sms_followup_consent_at` ! | string (date-time) / null | — |
| `lost_reason` ! | string / null | — |
| `first_contacted_at` ? | string (date-time) / null | — |
| `first_contact_logged` ? | boolean | default: False |
| `first_contact_delivery_status` ? | string | default: 'unknown' |
| `created_at` ! | string (date-time) | — |
| `updated_at` ! | string (date-time) | — |
| `lead_score` ! | integer | — |
| `lead_score_factors` ! | list[string] | — |

### LeadSource

Allowed values: `staff_entered`, `web_form`, `phone`, `walk_in`, `referral`, `whatsapp`, `sms`, `instagram`, `facebook`, `google`, `tiktok`, `line`, `wechat`, `other`.

### LeadSpeedReportOut

| Field | Type or values | Details |
|---|---|---|
| `days` ! | integer | — |
| `leads` ! | integer | — |
| `contacted` ! | integer | — |
| `uncontacted` ! | integer | — |
| `response_rate` ! | number | — |
| `median_minutes` ! | number / null | — |
| `delivery_confirmed` ! | integer | — |
| `delivery_failed` ! | integer | — |
| `delivery_unconfirmed` ! | integer | — |
| `by_source` ! | list[LeadSpeedSourceOut] | — |
| `by_staff` ! | list[LeadSpeedStaffOut] | — |

### LeadSpeedSourceOut

| Field | Type or values | Details |
|---|---|---|
| `source` ! | string | — |
| `leads` ! | integer | — |
| `contacted` ! | integer | — |
| `response_rate` ! | number | — |
| `median_minutes` ! | number / null | — |
| `conversions` ! | integer | — |
| `conversion_rate` ! | number | — |

### LeadSpeedStaffOut

| Field | Type or values | Details |
|---|---|---|
| `staff_name` ! | string | — |
| `contacted` ! | integer | — |
| `median_minutes` ! | number | — |
| `conversions` ! | integer | — |
| `conversion_rate` ! | number | — |

### LeadUpdate

| Field | Type or values | Details |
|---|---|---|
| `name` ? | string / null | — |
| `email` ? | string / null | — |
| `phone` ? | string / null | — |
| `contact_handle` ? | string / null | — |
| `goal` ? | string / null | — |
| `budget` ? | string / null | — |
| `preferred_times` ? | string / null | — |
| `preferences` ? | string / null | — |
| `email_followup_consent` ? | boolean / null | — |
| `sms_followup_consent` ? | boolean / null | — |
| `source` ? | LeadSource / null | — |
| `stage` ? | string / null | — |
| `lost_reason` ? | price / schedule / timing / location / joined_elsewhere / no_response / not_interested / other / null | — |

### LeaderboardEntryOut

| Field | Type or values | Details |
|---|---|---|
| `rank` ! | integer | — |
| `member_id` ! | string | — |
| `member_name` ! | string | — |
| `check_ins` ! | integer | — |

### LockerAssignIn

| Field | Type or values | Details |
|---|---|---|
| `holder_label` ! | string | — |
| `note` ? | string / null | — |

### LockerIn

| Field | Type or values | Details |
|---|---|---|
| `number` ! | string | — |
| `note` ? | string / null | — |

### LockerOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `number` ! | string | — |
| `status` ! | string | — |
| `holder_label` ? | string / null | — |
| `assigned_at` ? | string (date-time) / null | — |
| `note` ? | string / null | — |

### LoginRequest

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |
| `password` ! | string | — |
| `org_code` ? | string / null | — |
| `organization_id` ? | string / null | — |
| `remember` ? | boolean | default: False |
| `mfa_code` ? | string / null | — |

### LoginResponse

| Field | Type or values | Details |
|---|---|---|
| `access_token` ! | string | — |
| `refresh_token` ! | string | — |
| `token_type` ? | string | default: 'bearer' |
| `organization_id` ? | string / null | — |
| `role` ? | string / null | — |
| `member_status` ? | string / null | — |
| `requires_mfa` ? | boolean | default: False |
| `organizations` ? | list[map] / null | — |
| `user` ? | LoginUserOut / null | — |

### LoginUserOut

| Field | Type or values | Details |
|---|---|---|
| `user_id` ! | string | — |
| `email` ! | string | — |
| `role` ! | string | — |
| `org_id` ! | string | — |
| `member_id` ? | string / null | — |
| `member_status` ? | string / null | — |

### MagicLinkRequest

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |

### MagicLinkVerify

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `token` ! | string | — |
| `remember` ? | boolean | default: False |
| `mfa_code` ? | string / null | — |

### MemberChallengeOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `description` ? | string / null | — |
| `goal_type` ! | string | — |
| `goal_target` ! | integer | — |
| `reward` ? | string / null | — |
| `status` ! | string | — |
| `is_public` ! | boolean | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) | — |
| `published_at` ? | string (date-time) / null | — |
| `active` ! | boolean | — |
| `progress` ! | integer | — |
| `challenge_status` ! | string | — |
| `completed` ! | boolean | — |
| `completed_at` ? | string (date-time) / null | — |

### MemberDetailOut

| Field | Type or values | Details |
|---|---|---|
| `member` ! | MemberDirectoryItem | — |
| `profile` ! | MemberProfileOut | — |
| `subscription` ? | MemberSubscriptionOut / null | — |
| `payments` ? | list[PaymentOut] | default: [] |
| `pending_payments` ? | list[PendingPaymentItem] | default: [] |
| `trainer_assignments` ? | list[TrainerAssignment] | default: [] |
| `family_owner` ? | FamilyMemberOut / null | — |
| `family_members` ? | list[FamilyMemberOut] | default: [] |

### MemberDirectoryItem

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `user_id` ! | string | — |
| `email` ! | string | — |
| `full_name` ! | string / null | — |
| `display_name` ? | string / null | — |
| `photo_url` ? | string / null | — |
| `role` ! | string | — |
| `member_status` ! | string | — |
| `phone` ! | string / null | — |
| `profile_complete` ! | boolean | — |
| `created_at` ! | string (date-time) | — |
| `fixed_monthly_salary` ? | number / null | — |
| `hourly_rate` ? | number / null | — |
| `per_class_rate` ? | number / null | — |
| `commission_rate` ? | number / null | — |
| `assigned_trainers` ? | list[string] | default: [] |
| `tags` ? | list[string] | default: [] |

### MemberGamificationOut

| Field | Type or values | Details |
|---|---|---|
| `streak` ! | map | — |
| `challenges` ! | list[MemberChallengeOut] | — |

### MemberInvite

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |

### MemberInviteOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `email` ! | string | — |
| `invite_code` ! | string | — |
| `member_status` ! | string | — |
| `email_delivered` ? | boolean | default: False |

### MemberLadderOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `name` ? | string / null | — |
| `status` ! | string | — |
| `days_inactive` ? | integer / null | — |
| `rungs` ! | list[MemberLadderRungOut] | — |

### MemberLadderRungOut

| Field | Type or values | Details |
|---|---|---|
| `day` ! | integer | — |
| `code` ! | string | — |
| `name` ! | string | — |
| `member_action` ? | string / null | — |
| `staff_action` ? | string / null | — |
| `is_active` ? | boolean | default: True |
| `due` ? | boolean | default: False |
| `fired_at` ? | string (date-time) / null | — |
| `status` ? | string / null | — |
| `channel` ? | string / null | — |

### MemberLoginRequest

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `password` ! | string | — |
| `remember` ? | boolean | default: False |
| `mfa_code` ? | string / null | — |

### MemberMarketingConsentOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `email` ! | boolean | — |
| `email_updated_at` ! | string (date-time) / null | — |
| `sms` ! | boolean | — |
| `sms_updated_at` ! | string (date-time) / null | — |
| `in_app` ! | boolean | — |
| `in_app_updated_at` ! | string (date-time) / null | — |
| `whatsapp` ? | boolean | default: False |
| `whatsapp_updated_at` ? | string (date-time) / null | — |

### MemberMarketingConsentUpdate

| Field | Type or values | Details |
|---|---|---|
| `email` ! | boolean | — |
| `sms` ! | boolean | — |
| `in_app` ! | boolean | — |
| `whatsapp` ? | boolean / null | — |

### MemberOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `user_id` ! | string | — |
| `email` ! | string | — |
| `full_name` ! | string / null | — |
| `role` ! | string | — |
| `member_status` ! | string | — |
| `profile_complete` ! | boolean | — |

### MemberProfileOut

| Field | Type or values | Details |
|---|---|---|
| `display_name` ? | string / null | — |
| `phone` ? | string / null | — |
| `photo_url` ? | string / null | — |
| `emergency_contact` ? | string / null | — |
| `goals` ? | string / null | — |
| `health_notes` ? | string / null | — |
| `id_document_type` ? | string / null | — |
| `id_document_last4` ? | string / null | — |
| `summary` ! | string | — |

### MemberProfileUpdate

| Field | Type or values | Details |
|---|---|---|
| `display_name` ? | string / null | — |
| `phone` ? | string / null | — |
| `photo_url` ? | string / null | — |
| `emergency_contact` ? | string / null | — |
| `goals` ? | string / null | — |
| `health_notes` ? | string / null | — |
| `id_document_type` ? | string / null | — |
| `id_document_last4` ? | string / null | — |

### MemberReferralItem

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `referred_name` ! | string / null | — |
| `status` ! | string | — |
| `reward_description` ! | string | — |
| `created_at` ! | string (date-time) | — |

### MemberReferralOverview

| Field | Type or values | Details |
|---|---|---|
| `enabled` ! | boolean | — |
| `code` ! | string / null | — |
| `organization_code` ! | string | — |
| `reward_description` ! | string | — |
| `referrals` ! | list[MemberReferralItem] | — |
| `earned_rewards` ! | list[map] | — |

### MemberRiskOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `name` ? | string / null | — |
| `phone` ? | string / null | — |
| `status` ! | string | — |
| `score` ! | integer | — |
| `band` ! | string | — |
| `trend` ! | AttendanceTrendOut | — |
| `reasons` ! | list[RiskReasonOut] | — |
| `days_since_last_visit` ? | integer / null | — |
| `recent_weekly` ? | number | default: 0.0 |
| `baseline_weekly` ? | number | default: 0.0 |

### MemberStatus

Allowed values: `pending_payment`, `pending_approval`, `pending_activation`, `active`, `grace`, `expired`, `frozen`, `cancelled`, `banned`.

### MemberStatusChange

| Field | Type or values | Details |
|---|---|---|
| `action` ! | string | — |
| `reason` ? | string / null | — |

### MemberSubscriptionOut

| Field | Type or values | Details |
|---|---|---|
| `subscription_id` ! | string | — |
| `plan_id` ! | string | — |
| `plan_name` ! | string | — |
| `plan_price` ! | number | — |
| `price_snapshot` ! | number | — |
| `currency` ! | string | — |
| `billing_type` ! | string | — |
| `status` ! | string | — |
| `started_at` ! | string (date-time) | — |
| `current_period_end` ! | string (date-time) / null | — |
| `grace_until` ! | string (date-time) / null | — |
| `frozen_until` ! | string (date-time) / null | — |
| `cancelled_at` ! | string (date-time) / null | — |
| `classes_remaining` ! | integer / null | — |
| `credits_allowance` ? | integer / null | — |
| `audience` ? | string | default: 'standard' |
| `family_capacity` ? | integer / null | — |

### MemberTagsUpdate

| Field | Type or values | Details |
|---|---|---|
| `tags` ! | list[string] | max items: 20 |

### MembershipCancelIn

| Field | Type or values | Details |
|---|---|---|
| `timing` ? | now / period_end | default: 'period_end' |

### MembershipChangeCreate

| Field | Type or values | Details |
|---|---|---|
| `request_type` ! | string | — |
| `target_plan_id` ? | string / null | — |
| `reason` ! | string | min length: 3; max length: 500 |

### MembershipChangeDecision

| Field | Type or values | Details |
|---|---|---|
| `approve` ? | boolean | default: False |
| `offer_pause` ? | boolean | default: False |
| `offer_type` ? | string / null | — |
| `offer_plan_id` ? | string / null | — |
| `offer_discount_percent` ? | number / null | — |
| `offer_discount_months` ? | integer / null | — |
| `effective_timing` ? | string | default: 'now' |
| `note` ? | string / null | — |

### MembershipChangeOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `subscription_id` ! | string | — |
| `request_type` ! | string | — |
| `target_plan_id` ! | string / null | — |
| `reason` ! | string | — |
| `status` ! | string | — |
| `save_offer` ! | string / null | — |
| `offer_type` ? | string / null | — |
| `offer_plan_id` ? | string / null | — |
| `offer_discount_percent` ? | number / null | — |
| `amount_due` ? | number | default: 0.0 |
| `effective_at` ? | string (date-time) / null | — |
| `created_at` ! | string (date-time) | — |
| `reviewed_at` ! | string (date-time) / null | — |
| `decision_note` ! | string / null | — |

### MembershipChangePaymentConfirm

| Field | Type or values | Details |
|---|---|---|
| `payment_intent_id` ! | string | — |

### MembershipChangePaymentOut

| Field | Type or values | Details |
|---|---|---|
| `payment_required` ! | boolean | — |
| `payment_id` ? | string / null | — |
| `payment_intent_id` ? | string / null | — |
| `client_secret` ? | string / null | — |
| `amount` ? | number | default: 0.0 |
| `currency` ? | string | default: 'USD' |

### MembershipChangeQueueOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `subscription_id` ! | string | — |
| `request_type` ! | string | — |
| `target_plan_id` ! | string / null | — |
| `reason` ! | string | — |
| `status` ! | string | — |
| `save_offer` ! | string / null | — |
| `offer_type` ? | string / null | — |
| `offer_plan_id` ? | string / null | — |
| `offer_discount_percent` ? | number / null | — |
| `amount_due` ? | number | default: 0.0 |
| `effective_at` ? | string (date-time) / null | — |
| `created_at` ! | string (date-time) | — |
| `reviewed_at` ! | string (date-time) / null | — |
| `decision_note` ! | string / null | — |
| `member_name` ! | string | — |
| `member_email` ! | string | — |
| `current_plan_name` ! | string | — |
| `target_plan_name` ! | string / null | — |

### MembershipResumeIn

| Field | Type or values | Details |
|---|---|---|
| `plan_id` ! | string | — |

### Message

| Field | Type or values | Details |
|---|---|---|
| `message` ! | string | — |

### MfaConfirm

| Field | Type or values | Details |
|---|---|---|
| `code` ! | string | min length: 6; max length: 6 |

### MfaDisable

| Field | Type or values | Details |
|---|---|---|
| `password` ! | string | — |

### MfaEnrollResponse

| Field | Type or values | Details |
|---|---|---|
| `secret` ! | string | — |
| `otpauth_uri` ! | string | — |

### MfaStatus

| Field | Type or values | Details |
|---|---|---|
| `mfa_enabled` ! | boolean | — |

### MilestoneOut

| Field | Type or values | Details |
|---|---|---|
| `day` ! | integer | — |
| `code` ! | string | — |
| `title` ! | string | — |
| `member_action` ? | string / null | — |
| `staff_action` ? | string / null | — |
| `status` ! | string | — |
| `completed_at` ? | string (date-time) / null | — |
| `notes` ? | string / null | — |

### MyBookingOut

| Field | Type or values | Details |
|---|---|---|
| `booking_id` ! | string | — |
| `status` ! | string | — |
| `class_session` ! | ClassSessionOut | — |

### MyPayStatementOut

| Field | Type or values | Details |
|---|---|---|
| `payroll_run_id` ! | string | — |
| `period_start` ! | string (date) | — |
| `period_end` ! | string (date) | — |
| `run_status` ! | string | — |
| `paid_at` ! | string (date-time) / null | — |
| `fixed` ! | number / null | — |
| `hourly_amount` ! | number / null | — |
| `hours_worked` ! | number | — |
| `class_amount` ! | number / null | — |
| `classes_taught` ! | integer | — |
| `commission_amount` ! | number / null | — |
| `bonus` ! | number / null | — |
| `deductions` ! | number / null | — |
| `advance_repayment` ! | number / null | — |
| `net` ! | number / null | — |
| `payout_method` ! | string | — |
| `entry_paid_at` ? | string (date-time) / null | — |
| `payout_reference` ? | string / null | — |
| `paid_amount` ? | number / null | — |

### NotificationOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `category` ! | string | — |
| `title` ! | string | — |
| `body` ! | string | — |
| `data` ? | map / null | — |
| `read` ! | boolean | — |
| `created_at` ! | string (date-time) | — |

### NpsClusterOut

| Field | Type or values | Details |
|---|---|---|
| `theme` ! | string | — |
| `total` ! | integer | — |
| `detractors` ! | integer | — |
| `passives` ! | integer | — |
| `promoters` ! | integer | — |
| `examples` ? | list[string] | — |

### NpsMemberPayloadOut

| Field | Type or values | Details |
|---|---|---|
| `eligible` ? | boolean | default: True |
| `member_name` ? | string / null | — |
| `member_email` ? | string / null | — |
| `surveys` ? | list[NpsSurveyOut] | — |
| `next_milestone` ? | string / null | — |
| `days_until_next` ? | integer / null | — |

### NpsMilestone

Allowed values: `day_7`, `day_30`, `day_90`.

### NpsMilestoneStatsOut

| Field | Type or values | Details |
|---|---|---|
| `milestone` ! | string | — |
| `sent` ! | integer | — |
| `responded` ! | integer | — |
| `response_rate` ? | number / null | — |
| `nps_score` ? | number / null | — |

### NpsRespondIn

| Field | Type or values | Details |
|---|---|---|
| `score` ! | integer | min: 0.0; max: 10.0 |
| `comment` ? | string / null | — |

### NpsResponseAdminOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ? | string / null | — |
| `member_email` ? | string / null | — |
| `milestone` ! | string | — |
| `score` ! | integer | — |
| `comment` ? | string / null | — |
| `cluster_tag` ? | string / null | — |
| `sent_at` ! | string (date-time) | — |
| `responded_at` ? | string (date-time) / null | — |

### NpsSummaryOut

| Field | Type or values | Details |
|---|---|---|
| `responded` ? | integer | default: 0 |
| `response_rate` ? | number / null | — |
| `nps_score` ? | number / null | — |
| `promoters` ? | integer | default: 0 |
| `passives` ? | integer | default: 0 |
| `detractors` ? | integer | default: 0 |
| `by_milestone` ? | list[NpsMilestoneStatsOut] | — |

### NpsSurveyOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `milestone` ! | string | — |
| `status` ! | string | — |
| `open` ? | boolean | default: False |
| `sent_at` ! | string (date-time) | — |
| `responded_at` ? | string (date-time) / null | — |
| `score` ? | integer / null | — |
| `comment` ? | string / null | — |
| `cluster_tag` ? | string / null | — |

### OfferKind

Allowed values: `membership`, `space`, `course`.

### OrgCodeRotateOut

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |

### OrgNameUpdate

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | min length: 1; max length: 80 |

### OrganizationOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `name` ! | string | — |
| `org_code` ! | string | — |
| `saas_tier` ! | string | — |
| `saas_status` ! | string | — |
| `enrollment_mode` ! | string | — |
| `gym_status` ! | string | — |
| `member_cap` ! | integer / null | — |
| `stripe_connect_status` ! | string | — |
| `accent_color` ? | string / null | — |
| `logo_url` ? | string / null | — |
| `mfa_required` ? | boolean | default: False |
| `industry` ? | string | default: 'gym' |
| `default_currency` ? | string | default: 'USD' |
| `country` ? | string | default: 'US' |
| `timezone` ? | string | default: 'UTC' |
| `created_at` ! | string (date-time) | — |
| `onboarding_complete` ? | boolean | default: True |

### OwnerOnboardingRequest

| Field | Type or values | Details |
|---|---|---|
| `full_name` ! | string | min length: 2; max length: 100 |
| `phone` ? | string / null | — |
| `cnic` ? | string / null | — |
| `occupation` ? | string / null | — |
| `education` ? | string / null | — |
| `address` ? | string / null | — |
| `city` ? | string / null | — |
| `date_of_birth` ? | string (date) / null | — |
| `gender` ? | Gender / null | — |
| `emergency_contact` ? | string / null | — |
| `details` ! | GymDetails | — |
| `tier` ! | SaasTier | — |

### OwnerRegisterStart

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |
| `password` ! | string | — |
| `confirm_password` ! | string | — |

### PasswordResetConfirm

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |
| `token` ! | string | — |
| `new_password` ! | string | — |

### PasswordResetRequest

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |

### PaymentMethod

Allowed values: `card`, `cash`, `bank_transfer`, `mobile_wallet`, `invoice`.

### PaymentOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string / null | — |
| `plan_id` ! | string / null | — |
| `kind` ! | string | — |
| `method` ! | string | — |
| `stripe_payment_method_type` ? | string / null | — |
| `status` ! | string | — |
| `amount` ! | number | — |
| `tax_amount` ! | number | — |
| `tax_included` ? | boolean | default: False |
| `plan_price_amount` ? | number / null | — |
| `joining_fee_amount` ? | number | default: 0.0 |
| `discount_amount` ? | number | default: 0.0 |
| `promo_code` ? | string / null | — |
| `currency` ! | string | — |
| `refunded_amount` ! | number | — |
| `paid_at` ! | string (date-time) / null | — |
| `created_at` ! | string (date-time) | — |

### PayoutMethod

Allowed values: `bank_transfer`, `cash`, `mobile_wallet`.

### PayoutReconcile

| Field | Type or values | Details |
|---|---|---|
| `payout_reference` ! | string | min length: 2; max length: 120 |
| `paid_amount` ! | number / string | — |

### PayrollEntryOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `staff_member_id` ! | string | — |
| `fixed` ! | number / null | — |
| `hourly_amount` ! | number / null | — |
| `hours_worked` ! | number | — |
| `class_amount` ! | number / null | — |
| `classes_taught` ! | integer | — |
| `commission_amount` ! | number / null | — |
| `bonus` ! | number / null | — |
| `deductions` ! | number / null | — |
| `advance_repayment` ! | number / null | — |
| `net` ! | number / null | — |
| `payout_method` ! | string | — |
| `paid_at` ? | string (date-time) / null | — |
| `payout_reference` ? | string / null | — |
| `paid_amount` ? | number / null | — |
| `pay_stub_url` ! | string / null | — |
| `notes` ! | string / null | — |

### PayrollRunCreate

| Field | Type or values | Details |
|---|---|---|
| `period_start` ! | string (date) | — |
| `period_end` ! | string (date) | — |

### PayrollRunOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `period_start` ! | string (date) | — |
| `period_end` ! | string (date) | — |
| `status` ! | string | — |
| `total_gross` ! | number | — |
| `total_deductions` ! | number | — |
| `total_net` ! | number | — |
| `entries` ? | list[PayrollEntryOut] | default: [] |

### PendingPaymentItem

| Field | Type or values | Details |
|---|---|---|
| `kind` ! | string | — |
| `label` ! | string | — |
| `amount` ? | number / null | — |
| `currency` ? | string / null | — |
| `due_at` ? | string (date-time) / null | — |
| `payment_id` ? | string / null | — |

### PlanBillingType

Allowed values: `recurring`, `one_time_pack`, `drop_in`.

### PlanCreate

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | — |
| `public_description` ? | string / null | — |
| `internal_notes` ? | string / null | — |
| `price` ? | number | default: 0.0; min: 0.0 |
| `joining_fee` ? | number | default: 0.0; min: 0.0 |
| `currency` ? | string / null | — |
| `tax_mode` ? | TaxMode | default: 'inclusive' |
| `tax_rate` ? | number | default: 0.0; min: 0.0; max: 1.0 |
| `billing_type` ? | PlanBillingType | default: 'recurring' |
| `cycle_length` ? | integer / null | default: 1 |
| `cycle_unit` ? | string / null | default: 'month' |
| `auto_renew` ? | boolean | default: True |
| `trial_days` ? | integer | default: 0 |
| `pack_size` ? | integer / null | — |
| `validity_days` ? | integer / null | — |
| `audience` ? | string | default: 'standard' |
| `family_capacity` ? | integer / null | — |
| `off_peak_start` ? | string / null | — |
| `off_peak_end` ? | string / null | — |
| `included_credits` ? | integer / null | — |
| `inclusions_json` ? | string / null | — |
| `rules_json` ? | string / null | — |
| `visibility` ? | PlanVisibility | default: 'public' |
| `featured` ? | boolean | default: False |
| `offer_kind` ? | OfferKind / null | — |
| `spec` ? | map / null | — |

### PlanOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `name` ! | string | — |
| `public_description` ! | string / null | — |
| `price` ! | number | — |
| `joining_fee` ! | number | — |
| `currency` ! | string | — |
| `tax_mode` ! | string | — |
| `tax_rate` ! | number | — |
| `billing_type` ! | string | — |
| `visibility` ! | string | — |
| `status` ! | string | — |
| `featured` ! | boolean | — |
| `cycle_length` ? | integer / null | — |
| `cycle_unit` ? | string / null | — |
| `pack_size` ? | integer / null | — |
| `validity_days` ? | integer / null | — |
| `audience` ? | string | default: 'standard' |
| `family_capacity` ? | integer / null | — |
| `off_peak_start` ? | string / null | — |
| `off_peak_end` ? | string / null | — |
| `included_credits` ? | integer / null | — |
| `offer_kind` ? | string | default: 'membership' |
| `spec` ? | map / null | — |
| `summary` ? | string / null | — |

### PlanUpdate

| Field | Type or values | Details |
|---|---|---|
| `name` ? | string / null | — |
| `public_description` ? | string / null | — |
| `internal_notes` ? | string / null | — |
| `price` ? | number / null | — |
| `joining_fee` ? | number / null | — |
| `tax_mode` ? | TaxMode / null | — |
| `tax_rate` ? | number / null | — |
| `billing_type` ? | PlanBillingType / null | — |
| `cycle_length` ? | integer / null | — |
| `cycle_unit` ? | string / null | — |
| `auto_renew` ? | boolean / null | — |
| `trial_days` ? | integer / null | — |
| `pack_size` ? | integer / null | — |
| `validity_days` ? | integer / null | — |
| `audience` ? | string / null | — |
| `family_capacity` ? | integer / null | — |
| `off_peak_start` ? | string / null | — |
| `off_peak_end` ? | string / null | — |
| `included_credits` ? | integer / null | — |
| `inclusions_json` ? | string / null | — |
| `rules_json` ? | string / null | — |
| `visibility` ? | PlanVisibility / null | — |
| `featured` ? | boolean / null | — |
| `offer_kind` ? | OfferKind / null | — |
| `spec` ? | map / null | — |

### PlanVisibility

Allowed values: `public`, `members_only`, `invite_only`.

### PriceQuoteOut

| Field | Type or values | Details |
|---|---|---|
| `tax_included` ? | boolean | default: False |
| `plan_price` ! | number | — |
| `joining_fee` ! | number | — |
| `discount_amount` ! | number | — |
| `tax_amount` ! | number | — |
| `total` ! | number | — |
| `currency` ! | string | — |
| `promo_code` ! | string / null | — |
| `first_purchase` ! | boolean | — |

### PrivacyReviewUpdate

| Field | Type or values | Details |
|---|---|---|
| `item` ! | identity / linked_records / processors / retention_backups | — |
| `outcome` ! | verified / not_applicable | — |
| `note` ! | string | min length: 10; max length: 1000 |

### ProductCreate

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | min length: 1; max length: 160 |
| `sku` ! | string | min length: 1; max length: 80 |
| `currency` ! | string | min length: 3; max length: 3; pattern: ^[A-Z]{3}$ |
| `price_minor` ! | integer | min: 0.0; max: 100000000.0 |
| `low_stock_threshold` ? | integer | default: 0; min: 0.0; max: 1000000.0 |

### ProductOut

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | min length: 1; max length: 160 |
| `sku` ! | string | min length: 1; max length: 80 |
| `currency` ! | string | min length: 3; max length: 3; pattern: ^[A-Z]{3}$ |
| `price_minor` ! | integer | min: 0.0; max: 100000000.0 |
| `low_stock_threshold` ? | integer | default: 0; min: 0.0; max: 1000000.0 |
| `id` ! | string | — |
| `stock_quantity` ! | integer | — |
| `active` ! | boolean | — |

### ProfileComplete

| Field | Type or values | Details |
|---|---|---|
| `full_name` ! | string | — |
| `photo_url` ? | string / null | — |
| `phone` ? | string / null | — |
| `emergency_contact` ? | string / null | — |

### ProfileOut

| Field | Type or values | Details |
|---|---|---|
| `full_name` ? | string / null | — |
| `email` ! | string | — |
| `phone` ? | string / null | — |
| `address` ? | string / null | — |
| `city` ? | string / null | — |
| `occupation` ? | string / null | — |
| `education` ? | string / null | — |
| `emergency_contact` ? | string / null | — |
| `date_of_birth` ? | string / null | — |
| `gender` ? | string / null | — |
| `photo_url` ? | string / null | — |
| `goals` ? | string / null | — |
| `health_notes` ? | string / null | — |
| `id_document_type` ? | string / null | — |
| `id_document_last4` ? | string / null | — |
| `summary` ? | string / null | — |
| `daily_brief_email` ? | boolean | default: False |

### ProfileUpdate

| Field | Type or values | Details |
|---|---|---|
| `display_name` ? | string / null | — |
| `phone` ? | string / null | — |
| `photo_url` ? | string / null | — |
| `emergency_contact` ? | string / null | — |
| `goals` ? | string / null | — |
| `health_notes` ? | string / null | — |
| `id_document_type` ? | string / null | — |
| `id_document_last4` ? | string / null | — |
| `full_name` ? | string / null | — |
| `address` ? | string / null | — |
| `city` ? | string / null | — |
| `occupation` ? | string / null | — |
| `education` ? | string / null | — |
| `daily_brief_email` ? | boolean / null | — |

### PromotionCreate

| Field | Type or values | Details |
|---|---|---|
| `code` ! | string | min length: 3; max length: 32; pattern: ^[A-Za-z0-9_-]+$ |
| `plan_id` ? | string / null | — |
| `discount_type` ! | string | pattern: ^(percent\|fixed)$ |
| `discount_value` ! | number | greater than: 0.0 |
| `starts_at` ? | string (date-time) / null | — |
| `ends_at` ? | string (date-time) / null | — |

### PromotionOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `code` ! | string | — |
| `plan_id` ! | string / null | — |
| `discount_type` ! | string | — |
| `discount_value` ! | number | — |
| `active` ! | boolean | — |
| `starts_at` ! | string (date-time) / null | — |
| `ends_at` ! | string (date-time) / null | — |

### PromotionStatusUpdate

| Field | Type or values | Details |
|---|---|---|
| `active` ! | boolean | — |

### PublicChatMessage

| Field | Type or values | Details |
|---|---|---|
| `message` ! | string | min length: 1; max length: 4000 |

### PublicChatStart

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | min length: 1; max length: 120 |
| `email` ! | string | min length: 3; max length: 254 |
| `message` ! | string | min length: 1; max length: 4000 |

### PublicLeadInquiry

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | min length: 1; max length: 160 |
| `email` ? | string / null | — |
| `phone` ? | string / null | — |
| `goal` ? | string / null | — |
| `website` ? | string | default: ''; max length: 200 |

### PublicPlanOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `name` ! | string | — |
| `public_description` ! | string / null | — |
| `price` ! | number | — |
| `renewal_total` ! | number | — |
| `joining_fee` ? | number | default: 0.0 |
| `currency` ! | string | — |
| `billing_type` ! | string | — |
| `featured` ! | boolean | — |
| `audience` ? | string | default: 'standard' |
| `family_capacity` ? | integer / null | — |
| `cycle_length` ? | integer / null | — |
| `cycle_unit` ? | string / null | — |
| `auto_renew` ? | boolean | default: True |
| `pack_size` ? | integer / null | — |
| `validity_days` ? | integer / null | — |
| `included_credits` ? | integer / null | — |
| `off_peak_start` ? | string / null | — |
| `off_peak_end` ? | string / null | — |

### ReceiptOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `plan_id` ! | string / null | — |
| `status` ! | string | — |
| `confidence_score` ! | number / null | — |
| `auto_approved` ! | boolean | — |
| `is_duplicate` ! | boolean | — |
| `extracted_amount` ! | number / null | — |
| `extracted_date` ! | string / null | — |
| `extracted_payee` ! | string / null | — |
| `flags` ? | list[string] | default: [] |
| `member_message` ! | string | — |

### ReceiptReviewAction

| Field | Type or values | Details |
|---|---|---|
| `action` ! | string | — |
| `reason` ? | string / null | — |
| `settlement_confirmed` ? | boolean | default: False |
| `verified_amount` ? | number / null | — |

### ReceiptReviewItem

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ? | string / null | — |
| `plan_id` ! | string / null | — |
| `status` ! | string | — |
| `confidence_score` ! | number / null | — |
| `extracted_amount` ! | number / null | — |
| `extracted_date` ! | string / null | — |
| `extracted_payer` ! | string / null | — |
| `extracted_payee` ! | string / null | — |
| `extracted_txn_id` ! | string / null | — |
| `extracted_method` ! | string / null | — |
| `is_duplicate` ! | boolean | — |
| `flags` ? | list[string] | default: [] |
| `original_image_url` ! | string / null | — |

### ReconciliationOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `business_date` ! | string (date) | — |
| `currency` ! | string | — |
| `opening_float` ! | number | — |
| `system_total` ! | number | — |
| `counted_total` ! | number | — |
| `discrepancy` ! | number | — |
| `performed_by` ! | string | — |
| `alert_triggered` ? | boolean | default: False |

### ReconciliationRequest

| Field | Type or values | Details |
|---|---|---|
| `business_date` ! | string (date) | — |
| `currency` ? | string / null | — |
| `opening_float` ? | number | default: 0; min: 0.0; max: 999999999999.99 |
| `counted_total` ! | number | min: 0.0; max: 999999999999.99 |
| `notes` ? | string / null | — |

### RecoverCodesRequest

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |

### RecurringSetupConfirm

| Field | Type or values | Details |
|---|---|---|
| `setup_intent_id` ! | string | min length: 8; max length: 128 |

### RecurringSetupConsent

| Field | Type or values | Details |
|---|---|---|
| `consent` ! | boolean | — |

### RedeemInvite

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `code` ! | string | min length: 1; max length: 256 |
| `password` ! | string | — |

### ReferralAdminItem

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `referrer_name` ! | string | — |
| `referrer_email` ! | string | — |
| `referred_name` ! | string | — |
| `referred_email` ! | string | — |
| `status` ! | string | — |
| `reward_description` ! | string | — |
| `qualified_at` ! | string (date-time) / null | — |
| `rewards` ! | list[map] | — |

### ReferralAdminOverview

| Field | Type or values | Details |
|---|---|---|
| `program` ! | ReferralProgramOut | — |
| `referrals` ! | list[ReferralAdminItem] | — |
| `pending_rewards` ! | integer | — |
| `qualified_count` ! | integer | — |

### ReferralProgramOut

| Field | Type or values | Details |
|---|---|---|
| `enabled` ! | boolean | — |
| `reward_description` ! | string | — |
| `reward_amount` ? | string | default: '0.00'; pattern: ^(?!^[-+.]*$)[+-]?0*\d*\.?\d*$ |
| `reward_currency` ? | string | default: 'USD' |

### ReferralProgramUpdate

| Field | Type or values | Details |
|---|---|---|
| `enabled` ! | boolean | — |
| `reward_description` ! | string | min length: 3; max length: 200 |
| `reward_amount` ? | number / string | default: '0.00' |

### ReferralRewardOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `description` ! | string | — |
| `status` ! | string | — |
| `earned_at` ! | string (date-time) | — |
| `fulfilled_at` ! | string (date-time) / null | — |
| `amount_minor` ? | integer | default: 0 |
| `currency` ? | string | default: 'USD' |

### RefreshRequest

| Field | Type or values | Details |
|---|---|---|
| `refresh_token` ! | string | — |
| `organization_id` ? | string / null | — |

### RefundOut

| Field | Type or values | Details |
|---|---|---|
| `payment_id` ! | string | — |
| `status` ! | string | — |
| `refunded_amount` ! | number | — |

### RefundRequest

| Field | Type or values | Details |
|---|---|---|
| `payment_id` ! | string | — |
| `amount` ? | number / null | — |
| `reason` ? | string / null | — |

### RegisterGymRequest

| Field | Type or values | Details |
|---|---|---|
| `owner_email` ! | string (email) | — |
| `details` ! | GymDetails | — |
| `tier` ! | SaasTier | — |
| `payment_token` ? | string | default: 'tok_stub' |

### RegisterGymResponse

| Field | Type or values | Details |
|---|---|---|
| `organization` ! | OrganizationOut | — |
| `access_token` ! | string | — |
| `refresh_token` ! | string | — |
| `token_type` ? | string | default: 'bearer' |

### ReplyCreate

| Field | Type or values | Details |
|---|---|---|
| `body` ! | string | — |

### ResendCodeRequest

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string (email) | — |

### ResumeRequest

| Field | Type or values | Details |
|---|---|---|
| `resume` ! | map | — |

### RetentionCaseUpdate

| Field | Type or values | Details |
|---|---|---|
| `case_id` ? | string / null | — |
| `next_action` ! | string | min length: 1; max length: 1000 |
| `assignee_member_id` ? | string / null | — |
| `due_at` ? | string (date-time) / null | — |
| `outcome` ? | payment_received / returned / plan_changed / paused / declined / unreachable / completed / cancelled / null | — |

### RetentionSummaryOut

| Field | Type or values | Details |
|---|---|---|
| `scored` ! | integer | — |
| `high` ! | integer | — |
| `medium` ! | integer | — |
| `low` ! | integer | — |
| `attendance_drops` ! | integer | — |
| `silent` ! | integer | — |
| `revenue_at_risk` ! | number | — |
| `revenue_at_risk_by_currency` ? | map[string, number] | — |

### RetentionWinOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `kind` ! | string | — |
| `payment_id` ? | string / null | — |
| `lead_id` ? | string / null | — |
| `member_id` ! | string / null | — |
| `member_name` ! | string | — |
| `amount` ? | number / null | — |
| `currency` ? | string / null | — |
| `recovered_at` ! | string (date-time) | — |
| `lead_source` ? | string / null | — |

### RevenueAnalytics

| Field | Type or values | Details |
|---|---|---|
| `total_revenue` ! | number | — |
| `revenue_by_method` ! | map[string, number] | — |
| `member_count_by_status` ! | map[string, integer] | — |
| `active_members` ! | integer | — |
| `churn_count` ! | integer | — |
| `currency` ! | string | — |
| `revenue_by_currency` ? | map[string, CurrencyRevenue] | — |
| `operating_expenses_by_currency` ? | map[string, string] | — |

### RiskReasonOut

| Field | Type or values | Details |
|---|---|---|
| `code` ! | string | — |
| `label` ! | string | — |
| `weight` ! | integer | — |

### Role

Allowed values: `owner`, `manager`, `trainer`, `front_desk`, `member`.

### RoleChange

| Field | Type or values | Details |
|---|---|---|
| `role` ! | string | — |

### SaasStatusOut

| Field | Type or values | Details |
|---|---|---|
| `saas_tier` ! | string | — |
| `saas_status` ! | string | — |
| `member_cap` ! | integer / null | — |
| `current_member_count` ! | integer | — |
| `current_period_end` ! | string (date-time) / null | — |
| `grace_until` ! | string (date-time) / null | — |
| `read_only` ! | boolean | — |
| `retry_count` ? | integer | default: 0 |
| `state_changed_at` ? | string (date-time) / null | — |

### SaasTier

Allowed values: `starter`, `pro`, `enterprise`.

### SeatHolderInvite

| Field | Type or values | Details |
|---|---|---|
| `email` ! | string | — |

### SeatHolderInviteOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `email` ! | string | — |
| `member_status` ! | string | — |
| `email_delivered` ! | boolean | — |
| `invite_code` ? | string | default: '' |

### SeatHolderOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `user_id` ! | string | — |
| `email` ! | string | — |
| `full_name` ! | string / null | — |
| `display_name` ! | string / null | — |
| `member_status` ! | string | — |
| `company_id` ! | string / null | — |
| `profile_complete` ! | boolean | — |
| `joined_at` ! | string (date-time) / null | — |

### SessionInfo

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `device_type` ? | string / null | — |
| `os` ? | string / null | — |
| `ip_address` ? | string / null | — |
| `last_activity_at` ? | string / null | — |
| `revoked` ? | boolean | default: False |
| `current` ? | boolean | default: False |

### SetJourneyStatusIn

| Field | Type or values | Details |
|---|---|---|
| `pause` ! | boolean | — |

### SetupChecklist

| Field | Type or values | Details |
|---|---|---|
| `gym_registered` ? | boolean | default: True |
| `saas_active` ! | boolean | — |
| `stripe_connected` ! | boolean | — |
| `plan_published` ! | boolean | — |
| `enrollment_configured` ! | boolean | — |
| `staff_invited` ! | boolean | — |
| `office_configured` ! | boolean | — |
| `member_signup_unblocked` ! | boolean | — |
| `steps` ? | list[map] | default: [] |

### ShiftOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `staff_member_id` ! | string | — |
| `checked_in_at` ! | string (date-time) | — |
| `checked_out_at` ! | string (date-time) / null | — |
| `status` ! | string | — |
| `hours` ! | number | — |

### ShiftScheduleCreate

| Field | Type or values | Details |
|---|---|---|
| `staff_member_id` ! | string | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) | — |
| `note` ? | string / null | — |

### ShiftScheduleOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `staff_member_id` ! | string | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) | — |
| `note` ! | string / null | — |

### SignupEmail

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `captcha_token` ? | string / null | — |

### SignupPay

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `plan_id` ! | string | — |
| `payment_token` ? | string | default: 'tok_stub' |
| `promo_code` ? | string / null | — |

### SignupQuote

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `plan_id` ! | string | — |
| `promo_code` ? | string / null | — |

### SignupSetPassword

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `password` ! | string | — |
| `referral_code` ? | string / null | — |

### SignupSetPasswordOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `organization_id` ! | string | — |
| `member_status` ! | string | — |

### SignupStart

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `captcha_token` ? | string / null | — |
| `referral_code` ? | string / null | — |

### SignupStartOut

| Field | Type or values | Details |
|---|---|---|
| `organization_id` ! | string | — |
| `organization_name` ! | string | — |
| `enrollment_mode` ! | string | — |
| `accepting_signups` ! | boolean | — |

### SignupVerify

| Field | Type or values | Details |
|---|---|---|
| `org_code` ! | string | — |
| `email` ! | string (email) | — |
| `code` ! | string | — |

### SpaceBookingCreate

| Field | Type or values | Details |
|---|---|---|
| `slot_id` ! | string | — |

### SpaceBookingOut

| Field | Type or values | Details |
|---|---|---|
| `booking_id` ! | string | — |
| `status` ! | string | — |
| `slot` ! | SpaceSlotOut | — |

### SpaceSlotCreate

| Field | Type or values | Details |
|---|---|---|
| `title` ! | string | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ? | string (date-time) / null | — |
| `capacity` ? | integer | default: 1 |

### SpaceSlotOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `category` ! | string | — |
| `title` ! | string | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) / null | — |
| `capacity` ! | integer | — |
| `booked_count` ! | integer | — |
| `cancelled` ! | boolean | — |

### StaffDirectoryOut

| Field | Type or values | Details |
|---|---|---|
| `user_id` ! | string | — |
| `member_id` ! | string | — |
| `name` ! | string | — |
| `role` ! | Role | — |

### StaffInviteCreate

| Field | Type or values | Details |
|---|---|---|
| `role` ? | Role | default: 'trainer' |
| `email` ? | string / null | — |

### StaffInviteOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `code` ! | string | — |
| `role` ! | string | — |
| `email` ! | string / null | — |
| `used` ! | boolean | — |

### StaffInviteRedeem

| Field | Type or values | Details |
|---|---|---|
| `code` ! | string | min length: 1; max length: 256 |
| `full_name` ! | string | — |
| `password` ! | string | — |

### StatusCreate

| Field | Type or values | Details |
|---|---|---|
| `status` ! | string | — |

### StockAdjustment

| Field | Type or values | Details |
|---|---|---|
| `delta` ! | integer | min: -1000000.0; max: 1000000.0 |
| `reason` ! | string | min length: 1; max length: 240 |

### StreamRequest

| Field | Type or values | Details |
|---|---|---|
| `content` ? | string / null | — |

### SubscriptionCheckoutConfirm

| Field | Type or values | Details |
|---|---|---|
| `session_id` ! | string | — |

### SwitchOrgRequest

| Field | Type or values | Details |
|---|---|---|
| `organization_id` ! | string | — |

### SyncCheckIn

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `method` ? | string | default: 'manual' |
| `checked_in_at` ? | string (date-time) / null | — |
| `idempotency_key` ! | string | — |

### SyncIn

| Field | Type or values | Details |
|---|---|---|
| `items` ! | list[SyncCheckIn] | — |

### SyncOut

| Field | Type or values | Details |
|---|---|---|
| `results` ! | list[SyncResult] | — |

### SyncResult

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `status` ! | string | — |
| `attendance_id` ? | string / null | — |
| `detail` ? | string / null | — |

### TaskCreateIn

| Field | Type or values | Details |
|---|---|---|
| `title` ! | string | — |
| `description` ? | string / null | — |
| `assignee_member_id` ? | string / null | — |
| `deadline` ? | string (date-time) / null | — |

### TaskOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `description` ! | string / null | — |
| `assignee_member_id` ! | string / null | — |
| `deadline` ! | string (date-time) / null | — |
| `done` ! | boolean | — |

### TaskUpdateIn

| Field | Type or values | Details |
|---|---|---|
| `title` ? | string / null | — |
| `description` ? | string / null | — |
| `assignee_member_id` ? | string / null | — |
| `deadline` ? | string (date-time) / null | — |

### TaxMode

Allowed values: `inclusive`, `added`.

### TierChangeRequest

| Field | Type or values | Details |
|---|---|---|
| `tier` ! | SaasTier | — |

### TikTokCredentials

| Field | Type or values | Details |
|---|---|---|
| `client_key` ! | string | min length: 1; max length: 200 |
| `client_secret` ! | string | min length: 1; max length: 500 |

### TrainerAssign

| Field | Type or values | Details |
|---|---|---|
| `trainer_member_id` ! | string | — |

### TrainerAssignment

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `trainer_member_id` ! | string | — |
| `trainer_name` ! | string | — |
| `assigned_at` ! | string (date-time) | — |
| `active` ! | boolean | — |

### TrainerAvailabilityCreate

| Field | Type or values | Details |
|---|---|---|
| `trainer_member_id` ! | string | — |
| `weekday` ! | integer | min: 0.0; max: 6.0 |
| `start_time` ! | string (time) | — |
| `end_time` ! | string (time) | — |

### TrainerAvailabilityOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `trainer_member_id` ! | string | — |
| `weekday` ! | integer | — |
| `start_time` ! | string (time) | — |
| `end_time` ! | string (time) | — |

### TrainerMatchOut

| Field | Type or values | Details |
|---|---|---|
| `trainer_member_id` ! | string | — |
| `name` ! | string | — |
| `assigned_clients` ! | integer | — |
| `already_assigned` ! | boolean | — |

### TrainerPackageCreate

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | min length: 1; max length: 128 |
| `trainer_member_id` ! | string | min length: 1; max length: 128 |
| `name` ! | string | min length: 2; max length: 100 |
| `total_sessions` ! | integer | min: 1.0; max: 100.0 |
| `expires_at` ? | string (date-time) / null | — |

### TrainerPackageOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `member_id` ! | string | — |
| `member_name` ! | string | — |
| `trainer_member_id` ! | string | — |
| `trainer_name` ! | string | — |
| `name` ! | string | — |
| `total_sessions` ! | integer | — |
| `used_sessions` ! | integer | — |
| `remaining_sessions` ! | integer | — |
| `expires_at` ! | string (date-time) / null | — |
| `status` ! | string | — |

### TrainerSessionCreate

| Field | Type or values | Details |
|---|---|---|
| `client_member_id` ! | string | — |
| `package_id` ? | string / null | — |
| `performed_at` ! | string (date-time) | — |
| `duration_minutes` ! | integer | min: 1.0; max: 300.0 |
| `focus` ! | string | min length: 2; max length: 160 |
| `notes` ? | string | default: ''; max length: 4000 |

### TrainerSessionOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `client_member_id` ! | string | — |
| `client_name` ! | string | — |
| `performed_at` ! | string (date-time) | — |
| `duration_minutes` ! | integer | — |
| `focus` ! | string | — |
| `notes` ! | string | — |
| `package_id` ? | string / null | — |

### TrialSlotOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `title` ! | string | — |
| `trainer_member_id` ! | string / null | — |
| `starts_at` ! | string (date-time) | — |
| `ends_at` ! | string (date-time) / null | — |
| `capacity` ! | integer | — |
| `booked_count` ! | integer | — |
| `remaining_capacity` ! | integer | — |

### UnreadCountOut

| Field | Type or values | Details |
|---|---|---|
| `count` ! | integer | — |

### UpcomingCelebrationOut

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |
| `name` ? | string / null | — |
| `kind` ! | string | — |
| `on` ! | string (date) | — |
| `days_away` ! | integer | — |
| `detail` ? | string / null | — |

### ValidationError

| Field | Type or values | Details |
|---|---|---|
| `loc` ! | list[string / integer] | — |
| `msg` ! | string | — |
| `type` ! | string | — |
| `input` ? | object | — |
| `ctx` ? | object | — |

### VisitorLogIn

| Field | Type or values | Details |
|---|---|---|
| `name` ! | string | — |
| `phone` ? | string / null | — |
| `email` ? | string / null | — |
| `kind` ? | string | default: 'walk_in' |
| `host_member_id` ? | string / null | — |
| `amount` ? | number | default: 0.0 |
| `method` ? | string / null | — |
| `note` ? | string / null | — |
| `locker_number` ? | string / null | — |

### VisitorOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `name` ! | string | — |
| `phone` ? | string / null | — |
| `email` ? | string / null | — |
| `kind` ! | string | — |
| `host_member_id` ? | string / null | — |
| `host_name` ? | string / null | — |
| `amount` ! | number | — |
| `method` ? | string / null | — |
| `paid` ! | boolean | — |
| `locker_number` ? | string / null | — |
| `note` ? | string / null | — |
| `checked_in_at` ! | string (date-time) | — |
| `checked_out_at` ? | string (date-time) / null | — |

### WaitlistCreate

| Field | Type or values | Details |
|---|---|---|
| `member_id` ! | string | — |

### WebSignupPaymentConfirm

| Field | Type or values | Details |
|---|---|---|
| `payment_intent_id` ! | string | min length: 8; max length: 128 |

### WebSignupPaymentIntent

| Field | Type or values | Details |
|---|---|---|
| `plan_id` ! | string | — |
| `promo_code` ? | string / null | — |
| `auto_renew` ? | boolean | default: False |

### WinBackSummaryOut

| Field | Type or values | Details |
|---|---|---|
| `lapsed` ! | integer | — |
| `contacted` ! | integer | — |
| `recovered` ! | integer | — |
| `recovery_rate` ! | number | — |
| `recovered_revenue` ! | number | — |

### app__schemas__assistant__MessageOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `role` ! | string | — |
| `content` ! | string | — |
| `model` ? | string / null | — |
| `error` ? | string / null | — |
| `created_at` ! | string (date-time) | — |
| `steps` ? | list[map] / null | — |
| `feedback` ? | string / null | — |

### app__schemas__inbox__MessageOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `direction` ! | string | — |
| `sender_kind` ! | string | — |
| `sender_user_id` ? | string / null | — |
| `body` ! | string | — |
| `channel` ! | string | — |
| `delivery_status` ? | string / null | — |
| `delivery_error` ? | string / null | — |
| `created_at` ! | string (date-time) | — |

### app__schemas__invoices__InvoiceOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `invoice_number` ! | string | — |
| `company_id` ! | string | — |
| `company_name` ? | string / null | — |
| `contract_id` ! | string / null | — |
| `issue_date` ! | string (date) | — |
| `due_date` ! | string (date) | — |
| `status` ! | string | — |
| `subtotal` ! | number | — |
| `tax_amount` ! | number | — |
| `total` ! | number | — |
| `currency` ! | string | — |
| `line_items` ? | list[map] | default: [] |
| `notes` ! | string / null | — |
| `paid_amount` ? | number | default: 0.0 |
| `paid_at` ! | string (date-time) / null | — |

### app__schemas__saas_billing__InvoiceOut

| Field | Type or values | Details |
|---|---|---|
| `id` ! | string | — |
| `amount` ! | number | — |
| `currency` ! | string | — |
| `status` ! | string | — |
| `created_at` ! | string (date-time) | — |
| `source` ? | stripe / local | default: 'local' |
| `invoice_pdf_url` ? | string / null | — |

