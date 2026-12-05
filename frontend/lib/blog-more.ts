import type { Post } from "@/lib/blog";
import { BRAND } from "@/lib/site";

const MODEL = "Illustrative model. The figures come from the assumptions stated above the chart, not from customer data.";
const round1 = (n: number) => Math.round(n * 10) / 10;

// Retention curve: share of a starting cohort still active after m months at a fixed monthly churn.
const months = Array.from({ length: 13 }, (_, m) => m);
const curve = (churn: number) => months.map((m) => round1((1 - churn) ** m * 100));

// Break-even: price $55, variable cost $6 a member, fixed costs $6,500 a month.
const members = [0, 25, 50, 75, 100, 125, 150, 175, 200];
const PRICE = 55, VAR = 6, FIXED = 6500;
const breakEven = Math.ceil(FIXED / (PRICE - VAR));

// Pause vs cancel: 100 members who would otherwise leave, $60 a month, 60% return after a 2 month pause.
const pauseCum = [1, 2, 3, 4, 5, 6].map((m) => (m <= 2 ? 0 : 60 * 60 * (m - 2)));

export const MORE_POSTS: Post[] = [
  {
    slug: "how-to-price-gym-memberships",
    kind: "guide", category: "Finance",
    title: "How to Price Gym Memberships With Three Plans",
    description: "Three plans beat one. How a basic, standard and premium tier changes what members choose and how revenue splits, with a worked example.",
    date: "2026-12-03", readMinutes: 6,
    answer: "Offer three plans with a clear step between them. Most members pick the middle one, and a small premium tier can earn a share of revenue far larger than its share of members.",
    sections: [
      { id: "why-three", heading: "Why offer three plans instead of one?", body: ["One price forces every member to accept the same deal, so you either overcharge the casual member or undercharge the committed one. Three plans let people sort themselves.", "The middle plan does most of the work. Make it the one you want most people to choose, and set the other two so that it looks sensible next to them."] },
      { id: "worked-example", heading: "What does a three-plan gym look like?", body: ["Take 100 members split across three plans: 45 on Basic at $40, 40 on Standard at $60 and 15 on Premium at $90. Monthly revenue is $5,550, or $55.50 a member."],
        charts: [{ kind: "stacked", title: "Share of members and share of revenue, by plan", unit: "%", series: ["Basic", "Standard", "Premium"], rows: [{ label: "Members", values: [45, 40, 15] }, { label: "Revenue", values: [round1(1800 / 5550 * 100), round1(2400 / 5550 * 100), round1(1350 / 5550 * 100)] }], caption: `${MODEL} 100 members: 45 at $40, 40 at $60, 15 at $90.` }],
        table: { head: ["Plan", "Members", "Price", "Monthly revenue"], rows: [["Basic", "45", "$40", "$1,800"], ["Standard", "40", "$60", "$2,400"], ["Premium", "15", "$90", "$1,350"]] } },
      { id: "what-to-include", heading: "What should separate the tiers?", body: ["Differences should be things members can feel: access hours, class allowances, guest passes. Avoid differences that need explaining."],
        list: ["Basic: off-peak hours or a capped number of visits.", "Standard: full access and every class.", "Premium: priority booking, guest passes, extras that cost you little."] },
      { id: "change-prices", heading: "How do you change prices without upsetting members?", body: ["Change prices for new members first and give existing members notice. In " + BRAND + ", you set prices, billing type and visibility for each plan, so a new plan can stay hidden until you publish it."] },
    ],
    faq: [
      { q: "How many plans should a small gym have?", a: "Three is a good starting point. More than four makes the choice harder without adding revenue." },
      { q: "Should I discount annual plans?", a: "A modest discount for paying a year up front improves cash flow and retention, but only offer it if you can carry the refund risk." },
      { q: "Can I keep a plan hidden?", a: "Yes. Plans have a visibility setting, and member signup opens once a plan is live." },
    ],
    related: ["gym-break-even-members", "gym-revenue-mix"],
  },
  {
    slug: "gym-break-even-members",
    kind: "guide", category: "Finance",
    title: "How Many Members Does Your Gym Need to Break Even?",
    description: "A simple break-even model for a gym: fixed costs, the contribution from each member, and the member count where revenue first beats cost.",
    date: "2026-12-01", readMinutes: 5,
    answer: `Divide your fixed monthly costs by what each member contributes after variable costs. With $6,500 of fixed costs and $49 of contribution per member, the gym needs ${breakEven} members to break even.`,
    sections: [
      { id: "formula", heading: "What is the break-even formula?", body: ["Break-even members equal fixed costs divided by contribution per member. Contribution is the price minus the cost that grows with each member, such as payment fees.", `With a $55 average price, $6 of variable cost and $6,500 of fixed costs, each member contributes $${PRICE - VAR}. Break-even is $${FIXED.toLocaleString("en-US")} ÷ $${PRICE - VAR} = ${(FIXED / (PRICE - VAR)).toFixed(1)}, rounded up to ${breakEven} members.`],
        charts: [{ kind: "line", title: "Monthly revenue and total cost by member count", unit: "$", x: members.map(String), series: [{ name: "Revenue", values: members.map((m) => m * PRICE) }, { name: "Total cost", values: members.map((m) => FIXED + m * VAR) }], caption: `${MODEL} Price $55, variable cost $6 a member, fixed costs $6,500 a month. The lines cross at ${breakEven} members.` }] },
      { id: "levers", heading: "Which lever moves it most?", body: ["Raising the average price by $5 lowers break-even from 133 to 121 members. Cutting fixed costs by $500 lowers it to 123. Both are worth more than a small marketing push."],
        table: { head: ["Change", "Break-even members"], rows: [["As modelled", String(breakEven)], ["Price up $5", String(Math.ceil(FIXED / (PRICE + 5 - VAR)))], ["Fixed costs down $500", String(Math.ceil((FIXED - 500) / (PRICE - VAR)))]] } },
      { id: "use-it", heading: "How should you use the number?", body: ["Treat it as a floor, not a target. Add a cushion for slow months and seasonal drops, then track the gap between your member count and the break-even line every month."] },
    ],
    faq: [
      { q: "What counts as a fixed cost?", a: "Costs that do not change with member count: rent, base salaries, insurance, software." },
      { q: "Does payroll count as fixed or variable?", a: "Salaries are fixed. Pay that rises with classes taught or hours worked behaves partly variable. Split it the way it actually moves." },
    ],
    related: ["how-to-price-gym-memberships", "gym-staff-cost-ratio"],
  },
  {
    slug: "gym-retention-curve-explained",
    kind: "guide", category: "Retention",
    title: "The Gym Retention Curve: Why Small Churn Gaps Add Up",
    description: "A cohort retention curve shows how a few points of monthly churn become a large gap in a year. See the compounding at 3%, 5% and 8%.",
    date: "2026-11-30", readMinutes: 5,
    answer: "Churn compounds. Out of 100 new members, 3% monthly churn leaves about 69 after a year, 5% leaves about 54, and 8% leaves about 37.",
    sections: [
      { id: "the-curve", heading: "What does a retention curve show?", body: ["A retention curve follows one group of members over time and shows what share is still active each month. It turns a single churn percentage into a picture of how long members stay.", "The gap between curves widens every month, because each month's loss is taken from a smaller group."],
        charts: [{ kind: "line", title: "Members still active after each month (starting cohort = 100%)", unit: "%", x: months.map(String), series: [{ name: "3% churn", values: curve(0.03) }, { name: "5% churn", values: curve(0.05) }, { name: "8% churn", values: curve(0.08) }], caption: `${MODEL} Share remaining = (1 − monthly churn)^months.` }] },
      { id: "average-stay", heading: "What does that mean for average stay?", body: ["Average membership length is roughly one divided by monthly churn. At 3% that is about 33 months. At 5% it is 20. At 8% it is about 12.5."],
        table: { head: ["Monthly churn", "Average stay", "Still active at 12 months"], rows: [["3%", "≈ 33 months", `${curve(0.03)[12]}%`], ["5%", "20 months", `${curve(0.05)[12]}%`], ["8%", "≈ 12.5 months", `${curve(0.08)[12]}%`]] } },
      { id: "where-to-act", heading: "Where should you act first?", body: ["Early months matter most, because the curve is steepest there. Work on the first 90 days before anything else."] },
    ],
    faq: [
      { q: "Is this a benchmark for gyms?", a: "No. It shows how the arithmetic works. Use your own churn to draw your own curve." },
      { q: "How do I measure my own retention curve?", a: "Take everyone who joined in one month and count how many are still active after each following month." },
    ],
    related: ["reduce-gym-member-churn", "gym-pause-and-freeze-policy"],
  },
  {
    slug: "gym-class-schedule-utilization",
    kind: "guide", category: "Classes",
    title: "Reading Your Class Schedule: Which Slots Fill and Which Don't",
    description: "Look at fill rate by time slot to see where to add classes, where to move them and where a waitlist is telling you something.",
    date: "2026-11-27", readMinutes: 5,
    answer: "Calculate the fill rate for every slot: bookings divided by capacity. Slots that are always full need a second session, and slots that stay under half full need moving or dropping.",
    sections: [
      { id: "fill-rate", heading: "How do you calculate fill rate?", body: ["For each class, divide the number of members booked by its capacity, then average over several weeks. One busy Tuesday proves nothing, but a month of them does."],
        charts: [{ kind: "bars", title: "Average fill rate by time slot", unit: "%", rows: [{ label: "6:00 AM", value: 85 }, { label: "9:00 AM", value: 55 }, { label: "12:00 PM", value: 40 }, { label: "5:30 PM", value: 95 }, { label: "6:30 PM", value: 100 }, { label: "7:30 PM", value: 70 }], caption: `${MODEL} Example gym.` }] },
      { id: "act", heading: "What should you do with it?", body: ["Fill rates sort into three groups."], list: ["Above 90% with a waitlist: add a second session at the same time or one nearby.", "Between 50% and 90%: leave alone and watch.", "Below 50% for a month: move it, change the coach or retire it."] },
      { id: "waitlists", heading: "Why do waitlists matter here?", body: ["A waitlist is demand you can see. In " + BRAND + ", sessions have a capacity and a waitlist, and a freed spot goes to the next person waiting, so waitlist length tells you exactly where another class would fill."] },
    ],
    faq: [
      { q: "How long should I watch a slot before changing it?", a: "At least four weeks, so one-off events do not drive the decision." },
      { q: "Is a class at 100% always good?", a: "Only if people can still get in. A full class with a long waitlist means you are turning away members." },
    ],
    related: ["class-waitlists-that-fill-every-spot", "gym-metrics-that-matter"],
  },
  {
    slug: "gym-metrics-that-matter",
    kind: "guide", category: "Finance",
    title: "Five Gym Metrics That Matter, and How to Read Them",
    description: "Active members, joins, cancellations, pauses and revenue per member. What each metric tells you and how monthly movements add up.",
    date: "2026-11-26", readMinutes: 6,
    answer: "Track five numbers monthly: active members, new joins, cancellations, pauses and revenue per member. The monthly movement between them tells you whether the gym is growing, and why.",
    sections: [
      { id: "the-five", heading: "Which five numbers should you watch?", body: [], list: ["Active members: everyone currently paying or on a live plan.", "New members: joins in the month.", "Cancellations and pauses: who left and who stepped back.", "Revenue per member: total revenue divided by active members."] },
      { id: "movement", heading: "How do monthly movements add up?", body: ["Members move in and out every month. Plotting the movements side by side shows where growth is coming from and where it leaks."],
        charts: [{ kind: "diverging", title: "Change in active members in one month", unit: "n", rows: [{ label: "New members", value: 9 }, { label: "Returned from pause", value: 2 }, { label: "Paused", value: -3 }, { label: "Cancelled", value: -5 }], caption: `${MODEL} Example gym that starts the month with 100 members.` }] },
      { id: "read", heading: "What does this month tell you?", body: ["Eleven came in, eight went out, net plus three. The gym grew, but cancellations took more than half of what joins added. That is a retention story, not a sales story."] },
    ],
    faq: [
      { q: "How often should I review these?", a: "Monthly for trends, weekly for cancellations so you can act early." },
      { q: "Where do I find them in Zcron?", a: "Your dashboard shows today's numbers, and the analytics pages show trends over time." },
    ],
    related: ["gym-retention-curve-explained", "trial-to-member-funnel"],
  },
  {
    slug: "trial-to-member-funnel",
    kind: "guide", category: "Growth",
    title: "The Trial-to-Member Funnel: Where Leads Drop Off",
    description: "Map your path from enquiry to paying member, see where people drop off, and fix the narrowest step first.",
    date: "2026-11-23", readMinutes: 5,
    answer: "Count how many people reach each step from enquiry to paying member. The step with the biggest drop is where effort pays back most.",
    sections: [
      { id: "steps", heading: "What are the steps in the funnel?", body: ["Most gyms have four: enquiry, a reply from you, a trial visit and a joined member. Write down how many people reach each, for one month."],
        charts: [{ kind: "bars", title: "People reaching each step in one month", unit: "n", rows: [{ label: "Enquiries", value: 200 }, { label: "Replied to", value: 120 }, { label: "Trial visit", value: 60 }, { label: "Joined", value: 24 }], caption: `${MODEL} Reply rate 60%, trial rate 50%, join rate 40%. End to end, 12%.` }] },
      { id: "biggest-drop", heading: "Which drop should you fix first?", body: ["In this example 80 of 200 enquiries never got a reply. Answering them is cheaper than finding new leads. Raising the reply rate by 10 points would mean 20 more replied enquiries, and at the later rates (50% trial, 40% join) around 4 more members a month."] },
      { id: "habits", heading: "What habits help at each step?", body: [], list: ["Reply the same day, even if only to book a time.", "Book the trial at the moment of replying.", "Follow up the day after the trial, with a plan and a price."] },
    ],
    faq: [
      { q: "What is a good enquiry to member rate?", a: "It varies by market. Track your own and aim to improve it month on month." },
      { q: "Should trials be free?", a: "Often yes. A free trial lowers the barrier. A paid one filters for intent. Test both." },
    ],
    related: ["gym-metrics-that-matter", "move-gym-members-from-spreadsheets"],
  },
  {
    slug: "gym-pause-and-freeze-policy",
    kind: "guide", category: "Retention",
    title: "Pause or Cancel? Writing a Gym Freeze Policy That Works",
    description: "A clear pause policy keeps members you would otherwise lose. How to write one, and what it is worth in revenue over six months.",
    date: "2026-11-20", readMinutes: 5,
    answer: "Let members pause for a set period, such as one to three months, for a small fee or none. Members who pause come back far more often than members who cancel.",
    sections: [
      { id: "policy", heading: "What should a pause policy say?", body: [], list: ["How long a pause can last, and how many per year.", "What it costs, if anything.", "What happens to bookings and billing during the pause.", "How the member returns, and what happens if they do not."] },
      { id: "what-its-worth", heading: "What is a pause worth?", body: ["Imagine 100 members who would have cancelled because life got busy. Suppose that if you offer a two-month pause, 60 of them return. At $60 a month, that adds $3,600 a month from month three."],
        charts: [{ kind: "line", title: "Cumulative revenue from 100 members who would have cancelled", unit: "$", x: ["1", "2", "3", "4", "5", "6"], series: [{ name: "Cancel", values: [0, 0, 0, 0, 0, 0] }, { name: "Pause", values: pauseCum }], caption: `${MODEL} 60% return after a 2 month pause, $60 a month.` }] },
      { id: "tooling", heading: "How do you run it without extra work?", body: ["Members should be able to pause or change a plan themselves. In " + BRAND + ", members can pause or change their plan from the app, and each change is recorded."] },
    ],
    faq: [
      { q: "Should a pause be free?", a: "A small fee filters out members who just want to skip a month, but a free pause is simpler. Choose the one you can explain in one sentence." },
      { q: "What if the member never returns?", a: "Set an end date. When it passes, the plan ends or resumes billing, and the member is told in advance." },
    ],
    related: ["gym-retention-curve-explained", "reduce-gym-member-churn"],
  },
  {
    slug: "gym-staff-cost-ratio",
    kind: "guide", category: "Payroll",
    title: "Staff Cost as a Share of Revenue: A Simple Gym Check",
    description: "Add up salary, hours, classes and commission, then divide by revenue. A simple ratio that shows whether staffing fits your income.",
    date: "2026-11-17", readMinutes: 5,
    answer: "Divide total staff cost by revenue for the same month. Review the ratio every month, and when it drifts, find out which part of pay moved.",
    sections: [
      { id: "ratio", heading: "How do you calculate the ratio?", body: ["Add every part of staff pay for the month: salaries, hourly pay, per-class pay and commission. Divide by total revenue. Example: $6,000 of pay on $15,000 of revenue is 40%."],
        charts: [{ kind: "stacked", title: "Staff cost by type in one month", unit: "$", series: ["Salary", "Hours", "Classes", "Commission"], rows: [{ label: "Staff cost", values: [3000, 1800, 900, 300] }], caption: `${MODEL} Revenue for the month: $15,000. Staff cost: $6,000, or 40%.` }] },
      { id: "which-part", heading: "Which part should you watch?", body: ["Fixed salary does not move with demand, while hours and classes can. If the ratio climbs, check whether hours crept up or a class runs half empty."] },
      { id: "keep-honest", heading: "How do you keep it honest?", body: ["Review payroll as a run, with each line visible. In " + BRAND + ", salary, hours, classes and commission combine into a run you review, adjust with a note and lock."] },
    ],
    faq: [
      { q: "What ratio should I aim for?", a: "It depends on your model. Pick a target that leaves room for rent and profit, and watch the direction." },
      { q: "Does the owner's pay count?", a: "Count it separately, so the ratio shows what the gym spends on its team." },
    ],
    related: ["pay-gym-trainers-salary-hours-commission", "gym-break-even-members"],
  },
  {
    slug: "gym-revenue-mix",
    kind: "guide", category: "Finance",
    title: "Your Gym's Revenue Mix: Memberships, Packs and Day Passes",
    description: "Memberships rarely tell the whole story. See how class packs, day passes and personal training add up month to month.",
    date: "2026-11-13", readMinutes: 5,
    answer: "Split revenue by source each month. Memberships give you a stable base, and packs, day passes and personal training show where extra demand is.",
    sections: [
      { id: "sources", heading: "Which revenue sources should you track?", body: ["Group revenue the way members buy: memberships, class packs, day passes and personal training. Each behaves differently and is managed differently."],
        charts: [{ kind: "stacked", title: "Monthly revenue by source", unit: "$", series: ["Memberships", "Class packs", "Day passes", "Personal training"], rows: [{ label: "Month 1", values: [9000, 1500, 600, 2400] }, { label: "Month 2", values: [9200, 1400, 700, 2600] }, { label: "Month 3", values: [9400, 1600, 500, 2800] }], caption: `${MODEL} Example gym.` }] },
      { id: "read", heading: "What does this show?", body: ["Memberships grew slowly, from $9,000 to $9,400, while personal training grew faster, from $2,400 to $2,800. Day passes were flat. That points to coaching demand, which may deserve more trainer hours."] },
      { id: "act", heading: "How do you act on it?", body: ["Put extra effort where growth is already happening, and look at slow lines before cutting them. A day pass is often the first step to a membership."] },
    ],
    faq: [
      { q: "How often should I review revenue mix?", a: "Monthly, next to your member counts." },
      { q: "Should I count packs as memberships?", a: "Keep them apart. Packs are paid up front but used over time, so they behave differently." },
    ],
    related: ["how-to-price-gym-memberships", "gym-metrics-that-matter"],
  },
  {
    slug: "gym-data-security-for-owners",
    kind: "guide", category: "Security",
    title: "Gym Data Security for Owners: What to Ask and What to Do",
    description: "A plain checklist for owners: where card details go, how roles limit access, why audit logs matter and what members can ask you for.",
    date: "2026-11-10", readMinutes: 6,
    answer: "Keep card details with your payment processor, give each person only the access their job needs, use two-factor sign-in, and keep an audit trail of every financial change.",
    sections: [
      { id: "cards", heading: "Where should card details live?", body: [`With the payment processor, not with you. In ${BRAND}, card details are entered on Stripe and never reach our servers, and member payments land in your own Stripe account.`] },
      { id: "roles", heading: "Who should see what?", body: ["Give people the least access that lets them do the job. Refunds, payroll and plan edits stay on the web portal."],
        table: { head: ["Role", "Day-to-day access"], rows: [["Owner", "Everything"], ["Manager", "Memberships, plans, classes, approvals, refunds"], ["Front desk", "Check-ins, cash, payment proof, closing the till"], ["Trainer", "Clock in and out, tasks, sessions, own pay"], ["Member", "Own plan, bookings and payments"]] } },
      { id: "accounts", heading: "How do you protect accounts?", body: ["Passwords are checked against known breaches, and two-factor sign-in is available. Owners and managers should turn it on. You can see and end any active session from your account settings."] },
      { id: "audit", heading: "Why keep an audit log?", body: ["Every financial change and sensitive record view is written to an audit log. When a question comes up, the answer is in the log, not in anyone's memory."] },
      { id: "members", heading: "What can members ask for?", body: ["Members can request an export of their data. Decide in advance who handles those requests and how fast."] },
    ],
    faq: [
      { q: "Is each gym's data kept separate?", a: "Yes. Each gym's data is kept separate from every other gym's." },
      { q: "Do I need two-factor sign-in?", a: "It is available and recommended for anyone who can see money or member records." },
    ],
    related: ["gym-cash-and-card-payments", "case-study-two-locations-one-workspace"],
  },
];
