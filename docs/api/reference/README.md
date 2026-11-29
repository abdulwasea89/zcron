# API reference

> Generated from the FastAPI application. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

**441 HTTP endpoints** across 45 modules and 1 WebSocket route. Read the [API overview](../overview.md) first: it explains the headers every request needs.

| Module | Endpoints | Source |
| --- | --- | --- |
| [Analytics](analytics.md) | 8 | `backend/app/api/v1/routes/analytics.py` |
| [Assistant](assistant.md) | 9 | `backend/app/api/v1/routes/assistant.py` |
| [Attendance](attendance.md) | 10 | `backend/app/api/v1/routes/attendance.py` |
| [Audit](audit.md) | 3 | `backend/app/api/v1/routes/audit.py` |
| [Auth](auth.md) | 25 | `backend/app/api/v1/routes/auth.py` |
| [Campaigns](campaigns.md) | 10 | `backend/app/api/v1/routes/campaigns.py` |
| [Cash](cash.md) | 8 | `backend/app/api/v1/routes/cash.py` |
| [Celebrations](celebrations.md) | 3 | `backend/app/api/v1/routes/celebrations.py` |
| [Challenges](challenges.md) | 6 | `backend/app/api/v1/routes/challenges.py` |
| [Classes](classes.md) | 12 | `backend/app/api/v1/routes/classes.py` |
| [Companies](companies.md) | 10 | `backend/app/api/v1/routes/companies.py` |
| [Data Subject Requests](data_subject_requests.md) | 7 | `backend/app/api/v1/routes/data_subject_requests.py` |
| [Expenses](expenses.md) | 6 | `backend/app/api/v1/routes/expenses.py` |
| [Finance](finance.md) | 7 | `backend/app/api/v1/routes/finance.py` |
| [Front Desk](front_desk.md) | 8 | `backend/app/api/v1/routes/front_desk.py` |
| [Gym Forms](gym_forms.md) | 8 | `backend/app/api/v1/routes/gym_forms.py` |
| [Gym Invoices](gym_invoices.md) | 5 | `backend/app/api/v1/routes/gym_invoices.py` |
| [Inbox](inbox.md) | 13 | `backend/app/api/v1/routes/inbox.py` |
| [Inbox Channels](inbox_channels.md) | 3 | `backend/app/api/v1/routes/inbox_channels.py` |
| [Inbox Webhooks](inbox_webhooks.md) | 12 | `backend/app/api/v1/routes/inbox_webhooks.py` |
| [Industries](industries.md) | 3 | `backend/app/api/v1/routes/industries.py` |
| [Invoices](invoices.md) | 9 | `backend/app/api/v1/routes/invoices.py` |
| [Ladder](ladder.md) | 5 | `backend/app/api/v1/routes/ladder.py` |
| [Leads](leads.md) | 25 | `backend/app/api/v1/routes/leads.py` |
| [Health](health.md) | 2 | `backend/app/main.py` |
| [Members](members.md) | 27 | `backend/app/api/v1/routes/members.py` |
| [Memberships](memberships.md) | 30 | `backend/app/api/v1/routes/memberships.py` |
| [Notifications](notifications.md) | 4 | `backend/app/api/v1/routes/notifications.py` |
| [Nps](nps.md) | 6 | `backend/app/api/v1/routes/nps.py` |
| [Onboarding](onboarding.md) | 7 | `backend/app/api/v1/routes/onboarding.py` |
| [Organizations](organizations.md) | 15 | `backend/app/api/v1/routes/organizations.py` |
| [Payments](payments.md) | 4 | `backend/app/api/v1/routes/payments.py` |
| [Payroll](payroll.md) | 18 | `backend/app/api/v1/routes/payroll.py` |
| [Plans](plans.md) | 14 | `backend/app/api/v1/routes/plans.py` |
| [Promotions](promotions.md) | 4 | `backend/app/api/v1/routes/promotions.py` |
| [Receipts](receipts.md) | 6 | `backend/app/api/v1/routes/receipts.py` |
| [Referrals](referrals.md) | 5 | `backend/app/api/v1/routes/referrals.py` |
| [Retail](retail.md) | 3 | `backend/app/api/v1/routes/retail.py` |
| [Retention](retention.md) | 8 | `backend/app/api/v1/routes/retention.py` |
| [Saas Billing](saas_billing.md) | 12 | `backend/app/api/v1/routes/saas_billing.py` |
| [Safepay](safepay.md) | 16 | `backend/app/api/v1/routes/safepay.py` |
| [Space](space.md) | 8 | `backend/app/api/v1/routes/space.py` |
| [Staff](staff.md) | 30 | `backend/app/api/v1/routes/staff.py` |
| [Webhooks](webhooks.md) | 2 | `backend/app/api/v1/routes/webhooks.py` |
| [Winback](winback.md) | 5 | `backend/app/api/v1/routes/winback.py` |

## Realtime

| Type | Path | Handler |
| --- | --- | --- |
| WebSocket | `/api/v1/ws` | `backend/app/api/v1/routes/ws.py:96` |
