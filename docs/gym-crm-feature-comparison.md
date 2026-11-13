# Gym CRM and Management Software Feature Comparison

**Research date:** 29 October 2026  
**Product reviewed:** Acron  
**Competitors reviewed:** Mindbody, ABC Glofox, PushPress Core + Grow, Wodify, and Zen Planner

## Executive summary

Acron is **not feature-complete compared with the leading gym and fitness management suites**. It already covers a large share of day-to-day gym operations: member records, memberships, billing, classes, waitlists, a lead pipeline, follow-up, communications, retention workflows, staff operations, attendance, and a member/staff mobile app.

The clearest gaps are:

1. Retail point of sale, product catalog, inventory, and low-stock alerts.
2. Physical door/turnstile integrations and a dedicated member self-check-in kiosk flow.
3. Workout programming and member exercise/performance tracking.
4. Multi-location groups with central administration and consolidated reporting.
5. A flexible marketing automation builder and more complete lead-to-revenue attribution.
6. Website/SEO builder, booking marketplace, and broader third-party integration ecosystem.
7. Class and personal-training appointment automations such as reminders, no-show handling, and trainer substitutions.

These gaps vary in importance by customer. A single-location general gym may not need franchise controls or martial-arts rank tracking; those capabilities matter for chains and specialist studios.

## Scope and method

This report compares publicly described capabilities on official vendor product pages and help documentation with Acron’s repository, reachable application surfaces, and current product notes. It focuses on full gym-management suites rather than only sales CRM features.

Competitors are representative products in the gym/studio market, not an objective ranking. Vendor pages are marketing materials; feature availability can vary by plan, add-on, country, payment provider, and account configuration. Some vendor details require a sales demo and could not be independently verified here.

Acron’s `BLUEPRINT_AUDIT.md` identifies its code snapshot as **14 October 2026**. Its totals and some feature statuses are now stale. For example, the current code includes class waitlists, SMS/WhatsApp campaigns, trainer-session credit packages, and retention screens. This report uses current repository evidence for those items and treats unsupported or deployment-dependent claims cautiously.

This is a static code/documentation comparison. It does not verify production deployment, third-party credentials, webhook configuration, payment processing, or real-world outcomes.

## Competitor feature inventory

### Mindbody

Mindbody’s fitness product describes operations for payments, marketing, staff, booking, scheduling, reporting, and a business app. Its public features also include:

- Online class and appointment booking through web tools, booking widgets, and the Mindbody consumer app.
- Integrated payments, point of sale, automated billing, and business reporting.
- Automated email and text marketing, including behavior-based outreach.
- Branded mobile apps and member self-check-in.
- Staff and payroll tools, inventory reporting, and room/resource scheduling.
- A consumer discovery marketplace and a large third-party integration catalog.
- AI front-desk assistance for missed calls, questions, bookings, and rescheduling.

Sources: [Mindbody Fitness](https://www.mindbodyonline.com/business/fitness), [Mindbody pricing and package features](https://www.mindbodyonline.com/business/pricing?industry=fitness), [Mindbody reporting and analytics](https://www.mindbodyonline.com/business/reporting).

### ABC Glofox

Glofox presents an integrated platform for gyms and class-led studios, including:

- Membership profiles, recurring memberships, credit packs, and renewals.
- Class, course, appointment, and facility booking, with capacity controls, waitlists, and reminders.
- Billing and payments, failed-payment recovery, receipts, payment links, and point-of-sale features.
- CRM, lead capture, segmentation, and automated member journeys across email, SMS, and push.
- A branded member app with booking, purchases, notifications, and community content.
- Self-check-in, kiosks, and access-control integrations tied to membership status.
- Staff tools and a staff app for schedules, tasks, and performance visibility.
- Multi-location and franchise administration, roaming memberships, royalty billing, and roll-up reporting.
- Integrations with payment, access-control, marketing, and training products.

Sources: [Glofox feature overview](https://www.glofox.com/features/), [Glofox scheduling and booking](https://www.glofox.com/features/scheduling/).

### PushPress Core + Grow

PushPress divides gym operations and CRM/marketing between Core and Grow. Its published capabilities include:

- Member management, digital waivers, billing, class schedules, attendance, QR check-in, and member-facing booking.
- Class capacity, waitlists, coach substitutions, no-show/late-cancel handling, and kiosk mode.
- Payment collection for memberships, drop-ins, packages, and retail.
- Lead capture forms, gym websites, SEO-oriented templates, lead pipelines, and automated email/SMS follow-up.
- Appointment and trial workflows, segmentation, tasks, member engagement, and review generation.
- Member and staff mobile experiences, with workout tracking available through connected products or plans.
- Workflow triggers based on member activity and multiple specialized pipelines.

Some CRM and workout functionality is sold separately or as an add-on. Sources: [PushPress Grow CRM](https://www.pushpress.com/products/grow), [PushPress plans and Core features](https://www.pushpress.com/pricing), [PushPress Grow help overview](https://help.pushpress.com/en/articles/4901422-what-is-pushpress-grow).

### Wodify

Wodify describes a connected gym platform with operational, sales, and member-experience features:

- Billing, recurring payments, membership and client management, scheduling, classes, and appointments.
- Digital waivers/contracts, family/group accounts, and a client/staff mobile app.
- Lead-management pipelines with customizable stages, segmentation, tasks, online sales pages, and trial booking.
- Promotions and automated workflows for lead follow-up, membership changes, and client engagement.
- A unified inbox for email, SMS, and in-app communication.
- Workout/performance tracking, streaks, milestones, and retention signals.
- Mobile retail purchasing, media libraries, reporting, and developer integration options.
- AI-assisted account operations through Ask Wodify, with availability and credits depending on plan.

Sources: [Wodify products](https://www.wodify.com/products), [Wodify plans](https://www.wodify.com/pricing?tab=events), [Wodify product updates](https://help.wodify.com/hc/en-us/articles/43643543563415-What's-New-September-18th-2026).

### Zen Planner

Zen Planner focuses in particular on martial arts schools and boutique studios. Its published capabilities include:

- Student/member management, family accounts, payments, billing, and membership plans.
- Class scheduling, attendance, and member-app sign-in.
- Lead capture, CRM, and marketing automation.
- Belt/rank and skill progression, milestone communications, and student progress visibility.
- Shared curriculum and instructional videos.
- Retention, revenue, and attendance reports.
- Member and instructor mobile applications.

Sources: [Zen Planner martial arts solution](https://www.zenplanner.com/solutions/martial-arts), [Zen Planner martial arts software](https://zenplanner.com/martial-arts-studio-software/), [Zen Planner feature checklist](https://www.zenplanner.com/blog/blogs/features-to-look-for-in-martial-arts-school-management-software).

## Feature-by-feature comparison

| Feature area | Common competitor capability | Acron status | Comparison and gap |
|---|---|---|---|
| Member directory and profiles | Profiles, plans, attendance, payment history, preferences, and family/group records | **Present; family support is partial** | Acron has organization-scoped member profiles, membership history, payments, attendance, and family-plan links. It does not present the same complete household/shared-account experience as some competitors. |
| Memberships and enrollment | Online signup, recurring plans, packs/credits, freezes, upgrades, renewals, cancellation | **Strong core present** | Acron supports plans, signup, recurring billing, credit packages, pause/change/cancel requests, invoices, and member self-service. Payment availability depends on Stripe and the organization’s country/account. |
| Payments and finance | Recurring card/ACH, payment retry, POS, receipts, refunds, financial reports | **Core billing present; broader finance partial** | Acron supports Stripe Connect, recurring collection, cash/manual payments, invoices, refunds, member credits, payment evidence, and expense reporting. It lacks a retail checkout/inventory suite, broad local payment rails, full accounting/P&L, and live bank reconciliation. |
| Class and appointment scheduling | Class calendars, bookings, capacity, waitlists, cancellation rules, reminders, appointments | **Classes and waitlists present; automation partial** | Acron supports class creation, member booking, capacity, waitlists, and waitlist promotion. Automated no-show prevention/reminders and a complete personal-training appointment calendar were not confirmed. Trainer session logs and session-credit packages do exist. |
| Lead capture and sales CRM | Forms, ads, sales pipeline, custom stages, tasks, booking, conversion reporting | **Strong core present; advanced sales automation partial** | Acron supports public inquiry forms, provider lead intake, a fixed lead pipeline, bookings, follow-up sequences, and speed-to-lead metrics. A visual workflow builder, configurable pipeline stages, and automatic end-to-end funnel attribution are missing or incomplete. |
| Marketing and member communications | Segmentation, automated email/SMS/push, promotions, reviews, lifecycle messaging | **Present with channel and automation limits** | Acron has a shared inbox and consent-aware campaigns for in-app, email, SMS, and WhatsApp, plus fixed lead follow-up sequences. It lacks a flexible visual campaign/automation builder and automated public-review requests. Some channel delivery depends on configured providers. |
| Retention and member progress | Attendance signals, churn prediction, automated outreach, workout tracking, streaks, milestones | **Retention core present; performance tracking partial** | Acron has attendance-drop and rule-based risk signals, retention cases, win-back workflows, feedback, challenges, and onboarding. It does not provide a gym workout/programming library or member exercise/PR tracking. Risk scoring is rule-based, not a predictive model. |
| Member-facing app | Booking, payments, account management, notifications, branded app, community | **Member app present; branded/community features limited** | Acron’s Expo app supports member profile, payments, booking, membership changes, pause requests, and onboarding. A white-label branded app, workout tracking, and a full member community feed were not confirmed. |
| Check-in and physical access | QR/app/key-fob check-in, kiosk, door control, access rules | **Staff check-in present; access-control gap** | Acron supports manual, QR, and RFID/card check-in, plus front-desk visitors, day passes, and lockers. A connected door/turnstile system and dedicated member self-check-in kiosk were not found in the reviewed app surfaces. |
| Staff operations | Staff roles, shifts, trainer assignments, payroll, tasks, performance dashboards | **Core present; analytics partial** | Acron supports role permissions, tasks, shifts, payroll, trainer assignments, session logs, and credits. Staff response-time, sales conversion, collection KPIs, trainer substitution, and richer availability scheduling remain gaps. |
| Retail and inventory | POS, products, supplements/merchandise, stock tracking, low-stock alerts, vouchers | **Mostly missing** | Acron can record day-pass and cash payments, but a product catalog, retail POS, inventory/stock alerts, and gift-card/voucher commerce were not found. |
| Analytics and reporting | Revenue, retention, class/instructor performance, custom reports, location rollups | **Core analytics present; advanced reporting partial** | Acron reports on revenue, memberships, expenses, retention, and campaign-attributed payments. Campaign ROI reflects explicit staff-linked payment attribution rather than proof of causal impact. Custom report builders and multi-location consolidated dashboards are missing. |
| Multi-location and franchise operations | Parent/branch structure, shared memberships, central controls, royalty billing, consolidated reports | **Missing as a group-management feature** | Organizations are tenant-scoped, but a parent company/branch hierarchy with cross-location membership rules and centralized roll-up administration was not identified. |
| Websites, booking discovery, and integrations | Website builder, embedded booking, consumer marketplace, third-party integrations/API | **Partial** | Acron has public inquiry/signup surfaces and inbound provider integrations. A full website/SEO builder, consumer marketplace listing, broad integration catalog, and complete public developer platform were not found. |
| Specialist studio features | Martial-arts ranks/curriculum, workout programs, facility resources, specialist integrations | **Some resource and trainer workflows present** | Acron has space/resource booking, trainer logs/credits, and hard-coded gym/office/academy vertical support. Martial-arts belt/rank tracking, shared curriculum, and installable industry packs are absent. |

## Acron capabilities confirmed in the current repository

The following current surfaces were used to avoid relying solely on the older audit:

- [V1 Gym Admin Plan](V1_GYM_ADMIN_PLAN.md): completion notes for payments, invoices, refunds, audit/privacy, import, inbox, lead capture, retention, analytics, and signed forms. Provider credentials and live delivery are still noted as unverified.
- [Lead workspace](../frontend/app/app/leads/page.tsx), [lead routes](../backend/app/api/v1/routes/leads.py), and [lead services](../backend/app/services/leads_service.py): lead profiles, sources, pipeline, follow-ups, and speed-to-lead reporting.
- [Campaign service](../backend/app/services/campaign_service.py) and [campaign performance service](../backend/app/services/campaign_performance_service.py): consent-aware segmented campaigns, email/in-app/SMS/WhatsApp channels, explicit payment attribution, and estimated campaign cost/ROI.
- [Class service](../backend/app/services/classes_service.py) and [class page](../frontend/app/app/classes/page.tsx): class booking, waitlists, and waitlist promotion.
- [Trainer operations page](../frontend/app/app/training/page.tsx) and [trainer routes](../backend/app/api/v1/routes/staff.py): trainer assignments, session logging, and session-credit packages.
- [Retention page](../frontend/app/app/retention/page.tsx): attendance trends, risk, cases, inactivity ladder, win-back/celebrations, feedback, and challenges.
- [Member app routes](../mobileapp/src/app): member account, plans, classes, payments, pause requests, and onboarding.

## Highest-impact gaps to consider

These are feature gaps against the selected competitors, not an approved roadmap. Priorities depend on Acron’s target customer and geography.

### Priority 1: Complete the core gym growth loop

- Automate the full journey from lead capture through trial booking, attendance, membership purchase, and renewal.
- Add configurable pipeline stages and workflow triggers with clear consent, delivery, and retry controls.
- Provide campaign/source reporting across leads, trials, joins, and attributed revenue; keep staff-attributed payment metrics clearly labeled as manual attribution.

### Priority 2: Improve class and member self-service

- Add automatic class reminders, late-cancel/no-show handling, and appointment booking for personal training.
- Evaluate a member QR pass/self-check-in flow and a low-friction kiosk mode.
- Add trainer availability and substitute assignment workflows.

### Priority 3: Add member performance tools if target gyms need them

- Workout templates/programs and exercise libraries.
- Member logging for workouts, progress, and personal records.
- If serving martial-arts schools, rank/belt progression, promotion milestones, and shared curriculum.

### Priority 4: Add in-gym commerce

- Retail products and a fast front-desk point of sale.
- Stock counts, adjustments, and low-stock alerts.
- Gift cards or vouchers if the target market needs them.

### Priority 5: Support chains and integrations

- Parent/branch organization model, cross-location memberships, central policies, and consolidated reporting.
- Accounting integrations and configurable exports.
- Wider access-control, payments, marketing, and booking integrations.

### Priority 6: Differentiate the member experience

- Branded app options, community content, member achievements, and optional public class discovery.
- A website/landing-page builder with embedded booking and conversion tracking.
- Automated review requests after positive member experiences.

## Important limitations and corrections to older statuses

- The feature totals in `BLUEPRINT_AUDIT.md` describe an **October 14, 2026** snapshot and should not be treated as the current count of missing features.
- The old audit marks class waitlists, campaign channels, trainer packages, and some retention views as absent or partial; current code has meaningful implementations in these areas.
- “Present in code” does not prove that a live provider is configured or that a production workflow is working. The V1 plan specifically identifies live Stripe, messaging, and advertising-provider behavior as unverified.
- An advertised AI feature is not equivalent across vendors. Acron has a gym-aware assistant and rule-based retention signals; that does not make it equivalent to a vendor’s AI front desk, predictive churn model, or workflow AI.
- This comparison addresses gym and fitness businesses. Golf/country/yacht clubs and their tee times, tournaments, dining, banquets, and club accounting are outside this comparison.

## Sources

### Competitor product documentation

- [Mindbody Fitness](https://www.mindbodyonline.com/business/fitness)
- [Mindbody pricing and plan comparison](https://www.mindbodyonline.com/business/pricing?industry=fitness)
- [Mindbody Reporting & Analytics](https://www.mindbodyonline.com/business/reporting)
- [ABC Glofox Features](https://www.glofox.com/features/)
- [ABC Glofox Scheduling & Booking](https://www.glofox.com/features/scheduling/)
- [PushPress Grow](https://www.pushpress.com/products/grow)
- [PushPress Pricing and Core features](https://www.pushpress.com/pricing)
- [PushPress Grow Help Center](https://help.pushpress.com/en/articles/4901422-what-is-pushpress-grow)
- [Wodify Products](https://www.wodify.com/products)
- [Wodify Pricing](https://www.wodify.com/pricing?tab=events)
- [Wodify September 2026 feature update](https://help.wodify.com/hc/en-us/articles/43643543563415-What's-New-September-18th-2026)
- [Zen Planner Martial Arts](https://www.zenplanner.com/solutions/martial-arts)
- [Zen Planner Martial Arts Software](https://zenplanner.com/martial-arts-studio-software/)
- [Zen Planner feature checklist](https://www.zenplanner.com/blog/blogs/features-to-look-for-in-martial-arts-school-management-software)

### Acron repository references

- [Acron Feature Audit](../BLUEPRINT_AUDIT.md) — historical snapshot dated 14 October 2026; useful for traceability, not current counts.
- [V1 Gym Admin Plan](V1_GYM_ADMIN_PLAN.md) — more recent completion evidence and live-provider limitations.
- [Backend API routes](../backend/app/api/v1/routes)
- [Backend services](../backend/app/services)
- [Frontend app surfaces](../frontend/app/app)
- [Mobile app surfaces](../mobileapp/src/app)
