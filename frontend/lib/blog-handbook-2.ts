import type { Section } from "@/lib/blog";
import { BRAND, TIERS } from "@/lib/site";

const MODEL = "Illustrative model. The figures come from the assumptions stated in the text, not from customer data.";

export const HANDBOOK_PART_TWO: Section[] = [
  { id: "schedule", heading: "How do you design a schedule that fills?",
    body: [
      "Your schedule is the product members actually use, so design it around when they can come, not when you would like to teach. Look at the times your members are free: early morning, lunch, after work and weekends. Then put your strongest classes in the slots with the most demand.",
      "Give every class a capacity, shown to members. A class with no limit feels full long before it is, and one that is truly overbooked damages your reputation. When a class reaches capacity, open a waitlist in one tap. When someone cancels, the next person gets the spot automatically.",
      "Review fill rate by time slot every month: bookings divided by capacity, averaged over several weeks. A slot above 90% with a waitlist needs a second session at or near the same time. A slot below 50% for a month needs moving, a different coach or retiring. One busy Tuesday proves nothing, but four weeks of them does.",
      "Treat a long waitlist as the clearest demand signal you have. If six people are always waiting for the 6:30 PM class, another session will fill, and you are turning away members until you add one.",
      `In ${BRAND}, sessions have a capacity and a waitlist, members book from the app and a freed spot goes to the next person waiting.`,
    ],
    charts: [{ kind: "bars", title: "Average fill rate by time slot", unit: "%", rows: [{ label: "6:00 AM", value: 85 }, { label: "9:00 AM", value: 55 }, { label: "12:00 PM", value: 40 }, { label: "5:30 PM", value: 95 }, { label: "6:30 PM", value: 100 }, { label: "7:30 PM", value: 70 }], caption: `${MODEL} Example gym.` }],
    list: ["Above 90% with a waitlist: add a session.", "50% to 90%: leave alone and watch.", "Below 50% for a month: move, change or retire."] },

  { id: "front-desk", heading: "How do you run a front desk that never loses track?",
    body: [
      "The front desk is where the gym's records are made. Every check-in, day pass and cash payment is a record, and every gap in them becomes a question later. The goal is to make the right thing the fast thing.",
      "At opening, check that the till float is correct and that the day's classes and cover are as expected. During the day, check members in by scanning a pass, sell day passes and walk-ins on the spot and log every cash, transfer or wallet payment against a named member at the moment it happens, recording who took it.",
      "When a member pays cash or by transfer elsewhere and sends a photo of the receipt, treat the photo as a claim to verify. Read the amount, check it against earlier uploads so the same receipt cannot be used twice, match it to a plan and have a person approve it before the membership is extended.",
      `${BRAND} supports that flow: a receipt photo is read, checked against earlier uploads and matched to a plan before staff approve it. The front desk also keeps logging payments when the connection drops.`,
      "At close, count the drawer and compare it with what was recorded. The goal is a difference of zero. A difference with a staff member's name beside it is a conversation, and a recorded one is far easier to have than a guess.",
    ],
    table: { head: ["Moment", "Do this", "Check"], rows: [["Open", "Count the float, scan the day's classes", "Float matches yesterday's closing"], ["During the day", "Log every payment against a member", "Each entry has a member and a staff name"], ["Proof received", "Read, check for duplicates, match to a plan, approve", "A person approved it"], ["Close", "Count the drawer against recorded cash", "Difference is zero or explained"]] } },

  { id: "payments", heading: "How should you handle payments and cash flow?",
    body: [
      "Know where every payment lands. Card payments should arrive in your own payment account, so you see the money without waiting on a third party. In " + BRAND + ", card payments land in your own Stripe account and " + BRAND + " never holds your members' money. Your software subscription is a separate flat monthly fee, and staff pay is a third stream. Keeping the three apart makes reconciling quick.",
      "Plan for failed payments. Cards expire and fail. Decide how many retries you allow, when the member is told and what happens to access, and write it in your terms. Every payment should carry a unique key so a second tap on a weak connection is recognised as the same payment and is not charged twice.",
      "Reconcile weekly. Compare card payments recorded in your system with those in your payment account, and cash recorded with cash counted. Small differences caught weekly are easy. The same differences found at year end are not.",
      "Watch cash flow, not just profit. Strong months fund weak ones. Joins cluster in January and after the summer for many gyms, and dip in between. Hold back part of the strong months so fixed costs are covered through your slowest stretch.",
      "Refunds deserve rules. Decide who can approve them, what the policy is and how it is recorded. A refund that is approved by one person and recorded with a reason is a business decision. One that is not is a hole.",
    ],
    charts: [{ kind: "line", title: "New joins by month, indexed (average month = 100)", unit: "n", x: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], series: [{ name: "Index", values: [190, 135, 100, 90, 85, 80, 75, 80, 110, 95, 80, 80] }], caption: `${MODEL} An invented pattern shaped like many gyms'. Measure your own.` }] },

  { id: "people", heading: "How do you hire, pay and keep a team?",
    body: [
      "Hire for how someone coaches and shows up, not only for certificates. A paid trial class tells you more than an interview: do they greet people by name, notice who is struggling, run a safe and well-paced session and handle mistakes well?",
      "Write pay as a list of parts: fixed salary, hours worked, classes taught and commission. A single trainer's month might be $1,500 salary, 40 hours at $25 ($1,000) and 12 classes at $30 ($360), which is $2,860 before commission. When both sides can see how the total was built, most disputes never start.",
      "Run payroll as a review. Check the run, adjust any line with a written note and lock it. After that, changes are recorded as changes, not silent edits. Give staff access to their own pay statements. Questions then arrive in days, not quarters.",
      "Onboard for twelve weeks. Early on, new trainers shadow and learn your standards. In the middle, they co-teach. By the end, they lead alone and get feedback. Review the first month's pay together so it is never a surprise.",
      "Watch staff cost as a share of revenue. Add every part of pay for the month and divide by revenue. If $6,000 of pay sits against $15,000 of revenue, the ratio is 40%. When it drifts, find the part that moved: base pay, hours that crept up or a class that runs half empty.",
      "Keep people by paying fairly and on time, giving regular feedback and sharing what the numbers say. A trainer whose classes fill should see that recognised. A trainer who leaves often takes members with them.",
    ],
    charts: [{ kind: "stacked", title: "Staff cost by type in one month", unit: "$", series: ["Salary", "Hours", "Classes", "Commission"], rows: [{ label: "Staff cost", values: [3000, 1800, 900, 300] }], caption: `${MODEL} Revenue $15,000, staff cost $6,000, or 40%.` }] },

  { id: "metrics", heading: "Which numbers should you watch, and how often?",
    body: [
      "You need fewer numbers than you think. Five cover most of a gym's health: active members, new members, cancellations and pauses, revenue per member and the share of new joiners still active at 90 days.",
      "Look at movements, not just totals. In a month where 9 members join, 2 return from a pause, 3 pause and 5 cancel, the gym nets +3. That looks like growth, but cancellations took more than half of what joins added. It is a retention story, not a sales story.",
      "Review weekly for what you can still change (cancellations, missed weeks, waitlists) and monthly for trends (revenue mix, fill rates, staff cost ratio, break-even position). Keep the review short and the follow-up specific: one thing to fix before the next review.",
    ],
    charts: [{ kind: "diverging", title: "Change in active members in one month", unit: "n", rows: [{ label: "New members", value: 9 }, { label: "Returned from pause", value: 2 }, { label: "Paused", value: -3 }, { label: "Cancelled", value: -5 }], caption: `${MODEL} Example gym that starts the month with 100 members.` }],
    table: { head: ["Cadence", "What you look at", "Decision it feeds"], rows: [["Daily", "Till difference, check-ins, bookings", "Fix a desk or cash problem the same day"], ["Weekly", "Cancellations, missed weeks, waitlists, cash reconciliation", "Who to contact, where to add a class"], ["Monthly", "Five numbers, fill rates, staff ratio, break-even gap", "Price, schedule, hiring, marketing"], ["Quarterly", "90-day retention, channel payback, plan mix", "Strategy and budget"]] } },

  { id: "systems", heading: "What should your systems do, and how do you choose them?",
    body: [
      "Your systems should make the habits in this handbook easy. That means recording payments against members at the moment they happen, showing today's numbers without an export, running classes with capacity and waitlists, producing payroll you can review and lock and keeping a trail of every financial change.",
      "Choose by scoring. Decide your weights before you see a demo, then score each option on payments, front desk speed, staff and payroll, the member app, reporting, security and price. Trial two or three finalists for a real week, with real members, a real class, a real cash payment and a real pay run.",
      "Price at the size you will be in two years. " + BRAND + " is priced by member count with a flat monthly fee: Starter is $" + TIERS[0].price + " a month for up to " + TIERS[0].memberCap + " members and Pro is $" + TIERS[1].price + " a month for up to " + TIERS[1].memberCap + ", with every plan including every feature.",
      "Protect the data. Card details should be entered with the payment processor and never reach the vendor's servers. Each gym's data should be kept separate from every other customer's. Passwords should be checked against known breaches, two-factor sign-in should be available and used by anyone who can see money or member records, and you should be able to see and end active sessions. Members should be able to ask for an export of their data, and you should know who handles those requests.",
      "Give each person the least access that lets them do their job. Owners see everything. Managers handle memberships, plans, classes, approvals and refunds. Front desk checks members in, logs cash, reviews payment proof and closes the till. Trainers clock in and out, see tasks, record sessions and view their own pay.",
    ],
    table: { head: ["Role", "Day-to-day access"], rows: [["Owner", "Everything, from the web portal and phone"], ["Manager", "Memberships, plans, classes, approvals, refunds"], ["Front desk", "Check-ins, cash, payment proof, closing the till"], ["Trainer", "Clock in and out, tasks, sessions, own pay"], ["Member", "Own plan, bookings and payments"]] } },

  { id: "stages", heading: "What changes as your gym grows?",
    body: [
      "Each stage has a different main job. Under 50 members, your job is to prove the gym can exist: win founding members, nail the first visit and keep cash positive. Between 50 and 150, it is to build habits that do not depend on you: a fixed weekly rhythm, a reliable front desk and a trained team. Above 150, it is to make the gym able to run without you in the room and to decide whether to add a second location.",
      "Systems should keep up. The record-keeping that works at 40 members, a notebook and a spreadsheet, breaks at 100. If you plan a second location, make sure each location keeps its own records while you switch between them from one login, and that people's permissions follow the role assigned at each site.",
      "Hold the rhythm. Growth tempts owners to drop the weekly review because there is too much to do. That is when it matters most.",
    ],
    table: { head: ["Stage", "Main job", "What to build"], rows: [["Under 50 members", "Prove the gym", "Founding members, first-visit routine, daily till count"], ["50 to 150", "Build habits", "Weekly rhythm, trained desk, payroll as a reviewed run"], ["Over 150", "Run without you", "Managers with clear roles, second-location plan, quarterly review"]] } },

  { id: "plan", heading: "What does a 12-month plan look like?",
    body: [
      "Plans fail when they try to do everything at once. Spread the work across the year and finish each piece before starting the next.",
      "Quarter one is foundations: set prices and plans, connect payments, clean and import member data, set up the schedule and capacities and start the daily till count and weekly review. Quarter two is retention: build the first-90-days routine, start tracking the 90-day active share and set a pause policy.",
      "Quarter three is growth: fix the funnel's narrowest step, review fill rates and add or move sessions and prepare for the autumn wave of joins. Quarter four is resilience: build the cash reserve for the next slow stretch, review payroll and staff cost, hold the annual price review and plan next year.",
      "End every quarter the same way: look at the five numbers, ask what moved and why, pick the one thing to change next quarter and write it down.",
    ],
    table: { head: ["Quarter", "Focus", "Done when"], rows: [["Q1", "Foundations", "Plans live, payments connected, members imported, daily count running"], ["Q2", "Retention", "First-90-days routine in use, pause policy written, 90-day share tracked"], ["Q3", "Growth", "Funnel's weakest step improved, schedule adjusted from fill rates"], ["Q4", "Resilience", "Cash reserve built, payroll reviewed, next year's plan written"]] } },

  { id: "checklist", heading: "What is the one-page checklist?",
    body: ["If you do nothing else from this handbook, do these. They are the habits that turn most gym problems into small, same-day ones."],
    list: [
      "Record every payment against a named member when it happens.",
      "Count the drawer every night and compare it with what was recorded.",
      "Reconcile card payments with your payment account every week.",
      "Book every new member's second visit before their first ends.",
      "Message members after their first missed week.",
      "Offer a pause or plan change before a member cancels.",
      "Review fill rates monthly and add or move sessions accordingly.",
      "Run payroll as a reviewed, locked run with a note on every adjustment.",
      "Track the share of each month's new members still active at 90 days.",
      "Hold a short weekly review with one thing to fix before the next.",
    ] },
];
