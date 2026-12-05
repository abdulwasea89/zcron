import type { Post } from "@/lib/blog";
import { BRAND, TIERS } from "@/lib/site";

const MODEL = "Illustrative model. The figures come from the assumptions stated in the text, not from customer data.";
const round1 = (n: number) => Math.round(n * 10) / 10;

// Seasonality: relative joins by month, converted to an index where the average month is 100.
const RAW = [190, 135, 100, 90, 85, 80, 75, 80, 110, 95, 80, 80];
const MEAN = RAW.reduce((a, b) => a + b, 0) / RAW.length;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const seasonIndex = RAW.map((v) => round1((v / MEAN) * 100));

export const PILLAR_POSTS: Post[] = [
  {
    slug: "best-gym-management-software-2027",
    kind: "guide", category: "Getting started",
    title: "Best Gym Management Software in 2027: A Buyer's Guide",
    description: "How to choose gym management software in 2027: the criteria that matter, a scoring method, the questions to ask vendors and where Zcron fits.",
    date: "2026-12-05", readMinutes: 14,
    answer: `The best gym management software is the one that handles your payments, front desk, classes and staff pay without workarounds, and that your team will actually use. Score every vendor against the same weighted checklist, test it with a real week of your gym, and read the pricing line by line. ${BRAND} is our product, so read this as a vendor's checklist and then test everyone, including us.`,
    sections: [
      { id: "disclosure", heading: "Who wrote this, and how should you read it?",
        body: [
          `This guide is published by the team that makes ${BRAND}. We have an interest in the outcome, so we have tried to write something you can use whichever product you pick: a method, a checklist and questions that make any vendor show their work.`,
          `We do not rank vendors here, and we do not claim ${BRAND} is the best for everyone. We describe what ${BRAND} does so you can compare it fairly. If a vendor will not let you test the things below, that tells you something too.`,
        ] },
      { id: "what-it-should-do", heading: "What should gym management software actually do?",
        body: [
          "Strip away the feature lists and an independent gym needs software to do five jobs: take money, know who is allowed in, run the schedule, pay the team and tell the owner what is going on. Everything else is a bonus.",
          "The trap is buying for the longest feature list. A long list means a long setup and a front desk that avoids half of it. A short list that covers your five jobs well beats a long one that covers them badly.",
        ],
        list: [
          "Take money: recurring cards, one-off payments, cash and transfers, refunds, and clean records of all of it.",
          "Know who is allowed in: current plan, status, pauses and expiries visible at the desk in seconds.",
          "Run the schedule: classes with capacity, bookings, waitlists and cancellations.",
          "Pay the team: salary, hours, per-class pay and commission, with records you can defend.",
          "Tell the owner what is going on: today's numbers, who needs attention, what changed.",
        ] },
      { id: "criteria", heading: "Which criteria should you score, and how much should each weigh?",
        body: [
          "Pick your weights before you see a demo. After a demo, everything looks important. The weights below are a starting point for a typical independent gym. Move them to match how your gym earns and what hurts when it goes wrong.",
        ],
        charts: [{ kind: "bars", title: "Starting weights for a scorecard (points out of 100)", unit: "n", rows: [{ label: "Payments", value: 25 }, { label: "Front desk use", value: 20 }, { label: "Staff and payroll", value: 15 }, { label: "Member app", value: 15 }, { label: "Reporting", value: 10 }, { label: "Security", value: 10 }, { label: "Support and price", value: 5 }], caption: `${MODEL} A template, not a ranking of any product.` }],
        table: { head: ["Criterion", "What to test"], rows: [["Payments", "Where the money lands, how refunds work, what happens on a failed card"], ["Front desk use", "Time to check a member in, sell a day pass and log cash"], ["Staff and payroll", "Can you build every pay arrangement you use, and lock a run?"], ["Member app", "Can members book, pay and change a plan without calling you?"], ["Reporting", "Can you see today's numbers without exporting a spreadsheet?"], ["Security", "Roles, audit trail, sign-in protection, data separation"], ["Support and price", "Response time, contract terms, what the price includes"]] } },
      { id: "payments", heading: "What should you ask about payments?",
        body: [
          "Payments are where software mistakes cost real money, so spend the most time here. The first question is the simplest: whose account does the member's money land in?",
          "Some systems pool member payments and pay you out later. Others connect to your own payment account so the money goes straight to your bank. Neither is wrong, but the difference shapes your cash flow, your fees and what happens if you leave.",
          `In ${BRAND}, member card payments land in your own Stripe account, and ${BRAND} never holds your members' money. Our fee is a separate flat monthly subscription based on member count. Whatever you choose, get the answer to these in writing.`,
        ],
        list: [
          "Whose account receives the card payment, and when do you see the money?",
          "What does a refund do, and who can approve one?",
          "What happens when a card fails: retries, notices, and what the member sees?",
          "How are cash, transfers and wallet payments recorded?",
          "If a member taps Pay twice on a bad connection, are they charged twice?",
          "Can you take your payment records with you if you leave?",
        ] },
      { id: "front-desk", heading: "How do you test the front desk?",
        body: [
          "Ask the vendor to let the person who actually works your front desk use the product for a real shift. Time three things: checking in a member, selling a day pass and logging a cash payment. If any of those takes more than a few taps, queues will form at 6 p.m.",
          `Also ask what happens when the connection drops. A gym's Wi-Fi is not a data centre. In ${BRAND}, the front desk keeps logging cash, transfers and wallet payments against the member even when the connection drops.`,
          "Finally, look at closing the till. A good system asks the person to count the drawer and compares it with what was recorded, flagging any difference with a name. If it cannot do that, your cash problem will stay a notebook problem.",
        ] },
      { id: "classes-and-members", heading: "What matters for classes and the member experience?",
        body: [
          "If you run classes, test the busiest one. Set a capacity, fill it, try to book one more, join the waitlist, cancel someone and see who gets the spot. A waitlist that needs a human to refill it is not a waitlist.",
          "On the member side, the question is how many things a member can do without contacting you. Booking, paying, pausing or changing a plan, and belonging to more than one gym are the things that otherwise turn into messages.",
          `${BRAND} has a member app for iOS and Android. Members can book classes, pause or change a plan, and belong to more than one gym. Sessions have a capacity and a waitlist, and a freed spot goes to the next person waiting.`,
        ] },
      { id: "payroll", heading: "How do you judge payroll features?",
        body: [
          "Write down every way you pay someone today: salary, hourly, per class, commission, or a mix. Then ask the vendor to build each of them. The mixed cases are where tools break.",
          "Look for a review step. A payroll run should be something you check, adjust with a note and lock, so changes afterwards are recorded as changes. Ask whether staff can see their own pay statements, because that removes a month-end argument.",
          `${BRAND} combines salary, hours, classes and commission into a run you review, adjust with a note and lock, and writes every change to an audit log.`,
        ] },
      { id: "security", heading: "What security questions are worth asking?",
        body: [
          "You do not need to become a security expert. You need a few clear answers.",
        ],
        list: [
          "Is each gym's data kept separate from every other customer's?",
          "Do card details ever touch the vendor's servers, or only the payment processor's?",
          "Are passwords checked against known breaches, and is two-factor sign-in available?",
          "Is there an audit log of financial changes and sensitive record views?",
          "Can you see and end active sessions, and can members request an export of their data?",
        ] },
      { id: "price", heading: "How should you read the price?",
        body: [
          `Look past the headline number to what grows. Is it priced per member, per location, per staff seat, per feature or by payment volume? Then price it at the size you will be in two years, not today.`,
          `${BRAND} is priced by member count with a flat monthly fee: Starter is $${TIERS[0].price} a month for up to ${TIERS[0].memberCap} members and Pro is $${TIERS[1].price} a month for up to ${TIERS[1].memberCap}, with every plan including every feature. Larger gyms talk to us about a custom plan.`,
        ],
        charts: [{ kind: "bars", title: `${BRAND} subscription cost over a year, by plan`, unit: "$", rows: TIERS.slice(0, 2).map((t) => ({ label: `${t.name} (up to ${t.memberCap})`, value: t.price * 12 })), caption: "Monthly price × 12, from the current price list. Payment processor fees are separate." }] },
      { id: "run-a-trial", heading: "How do you run a fair trial?",
        body: [
          "Pick two or three finalists and run the same week through each. Use real members, a real class, a real cash payment and a real pay run. Score with your weights, and have two people score separately before comparing.",
          "End the trial by asking how you would leave. Can you export members, payments and history in a usable form? A vendor who answers that easily is one you can trust with your data.",
        ] },
      { id: "where-zcron-fits", heading: `Where does ${BRAND} fit?`,
        body: [
          `${BRAND} is built for independent gyms that want memberships, card and cash payments, classes, staff and payroll in one workspace, on the web and from phones. It is a good fit if you want member money to land in your own Stripe account, a front desk that works through a bad connection and payroll you can review and lock.`,
          "It may not be the right fit if you need something we do not list here. Check the specific thing you need against what is documented, and ask us. We would rather tell you early.",
        ] },
    ],
    faq: [
      { q: "What is the best gym management software for a small gym?", a: "The one that covers payments, the front desk, classes and staff pay for your gym without workarounds. Score two or three options against the same weighted checklist and trial each for a real week." },
      { q: "Is Zcron the best gym software?", a: "It is the product we make, so we cannot rank ourselves. This guide gives you the criteria and questions to test Zcron and any alternative on equal terms." },
      { q: "How much does gym management software cost?", a: `It varies widely by model. Zcron is priced by member count: $${TIERS[0].price} a month for up to ${TIERS[0].memberCap} members and $${TIERS[1].price} a month for up to ${TIERS[1].memberCap}, with every feature included.` },
      { q: "How long does it take to switch?", a: "A small gym can have a first plan live in a day. Plan on a full billing cycle running both systems side by side before retiring the old one." },
    ],
    related: ["move-gym-members-from-spreadsheets", "gym-software-implementation-plan"],
  },
  {
    slug: "independent-gym-owners-guide-2027",
    kind: "guide", category: "Finance",
    title: "The Independent Gym Owner's Guide to 2027",
    description: "A long, practical guide to running an independent gym in 2027: money, members, staff, schedule, systems and the weekly rhythm that holds it together.",
    date: "2026-12-04", readMinutes: 16,
    answer: "An independent gym runs well when the owner works to a weekly rhythm: check money, members, schedule and staff on fixed days, fix the narrowest problem first and keep records good enough that questions are answered by looking. This guide lays out that rhythm and the numbers behind each part.",
    sections: [
      { id: "what-an-owner-does", heading: "What does a gym owner actually do all week?",
        body: [
          "Owners often describe the job as everything. That is the problem. When everything is the job, urgent things beat important ones and the gym drifts toward whatever shouts loudest.",
          "A better description is four loops that repeat: money in and out, members joining and staying, the schedule that members use, and the team that delivers it. Each loop has a few numbers and a few decisions. The rest of this guide goes through them.",
        ],
        charts: [{ kind: "stacked", title: "A sample 45-hour week for an owner who also coaches", unit: "n", series: ["Coaching", "Members and sales", "Money and admin", "Team and schedule"], rows: [{ label: "Hours", values: [15, 12, 8, 10] }], caption: `${MODEL} A way to plan a week, not a benchmark.` }] },
      { id: "money", heading: "How do you keep control of the money?",
        body: [
          "Start with three habits. Record every payment against a member the moment it happens. Count the drawer every night. Reconcile card payments against your payment account weekly. Those three turn most money surprises into small, same-day problems.",
          "Separate your streams. Member payments, your software subscription and staff pay are three different flows. When they are tracked apart, reconciling takes minutes. When they are mixed, it takes an evening.",
          "Know your break-even. Divide fixed monthly costs by what each member contributes after variable costs. If rent, base pay and insurance come to $6,500 and each member contributes $49, you need 133 members before the gym earns anything. Check where you stand every month.",
        ] },
      { id: "members", heading: "How do you keep members coming?",
        body: [
          "Retention is the cheapest growth there is. A member kept costs nothing to win again, and a gym with lower churn needs fewer new sign-ups to grow.",
          "Most leaving is decided in the first 90 days, and it shows up as missed visits weeks before any cancellation. Build the first three months around the first visit, the first missed week and the first month check-in.",
          "Give members a way to step back without leaving. A pause costs a few months of fees. A cancellation costs the member.",
        ],
        list: [
          "Book the second visit before the first one ends.",
          "Message after the first missed week, not after the cancellation.",
          "Offer a pause or plan change before they ask to leave.",
          "Track what share of each month's joiners are still active at 90 days.",
        ] },
      { id: "schedule", heading: "How do you run the schedule?",
        body: [
          "Look at fill rate by time slot every month. Slots above 90% with a waitlist need a second session. Slots under 50% for a month need moving or dropping.",
          "Use waitlists as a demand signal. A waitlist that is always three or four people long is demand you are not serving, and it is the clearest signal you have for adding a session.",
        ] },
      { id: "team", heading: "How do you build and pay the team?",
        body: [
          "Write each person's pay as a list of parts: salary, hours, classes and commission. When both sides can see how the total was built, most disputes never start.",
          "Review payroll as a run: check it, adjust any line with a note, lock it. Give staff access to their own pay statements. Questions then arrive in days, not quarters.",
          "Watch staff cost as a share of revenue. If it drifts, find which part moved: base pay, hours that crept up, or a class that runs half empty.",
        ] },
      { id: "systems", heading: "What should your systems do for you?",
        body: [
          "Your systems should make the weekly rhythm easy to run. That means a dashboard that shows today's numbers, a front desk that works when the connection drops and records that answer questions without anyone's memory.",
          `If you are choosing or changing software, see our guide to the best gym management software in 2027 for a scoring method you can use with any vendor.`,
        ] },
      { id: "weekly-rhythm", heading: "What does a weekly rhythm look like?",
        body: ["Fix the days. A rhythm only works if it is boringly regular."],
        table: { head: ["Day", "Loop", "What you check"], rows: [["Monday", "Money", "Last week's cash differences, card reconciliation, payments due"], ["Tuesday", "Members", "New joiners' first visits, members who missed a week"], ["Wednesday", "Schedule", "Fill rates, waitlists, next week's cover"], ["Thursday", "Team", "Hours, tasks, any pay questions"], ["Friday", "Review", "Five numbers, one thing to fix next week"]] } },
      { id: "year-ahead", heading: "How do you plan the year?",
        body: [
          "Plan around the calendar. Joins cluster at the start of the year and after the summer, and dip in the middle. Keep cash from the strong months to carry the quiet ones, and run your retention work hardest just after each wave of new members.",
          "See our guide to seasonality and cash flow for the month-by-month picture.",
        ] },
    ],
    faq: [
      { q: "How many hours a week should an owner spend on admin?", a: "Aim to make it a fixed block, not a leak. In the sample week above, money and admin take about eight hours. Your number will differ. The point is to schedule it." },
      { q: "What is the single most useful number for an owner?", a: "The share of each month's new members still active after 90 days. It moves with the work you do in the first three months." },
      { q: "Do I need software to run this rhythm?", a: "You can start with a spreadsheet, but records that answer questions without anyone's memory are worth the move once you pass a few dozen members." },
    ],
    related: ["gym-metrics-that-matter", "gym-seasonality-and-cash-flow"],
  },
  {
    slug: "how-to-open-an-independent-gym",
    kind: "guide", category: "Getting started",
    title: "How to Open an Independent Gym: A Startup Checklist",
    description: "A step-by-step checklist for opening an independent gym: costs, legal basics, equipment, pricing, systems and a launch timeline with a sample budget.",
    date: "2026-12-02", readMinutes: 15,
    answer: "Opening a gym comes down to six steps: validate demand, set the budget with a cash reserve, sort legal and insurance, fit out and equip the space, set plans and systems, then launch with a first group of members. Plan the reserve first, because most new gyms run short of cash before they run short of members.",
    sections: [
      { id: "demand", heading: "How do you check there is demand before you commit?",
        body: [
          "Before you sign a lease, talk to 30 people who would be your members. Ask what they do now, what they pay and what would make them switch. A list of 25 people who say they will join, like the one in our setup case study, is a good start, but treat it as a floor, not a forecast: not everyone who says yes will pay.",
          "Walk the area at the hours you plan to open and look at what is already there. Your gym does not need to be the only one. It needs a reason to exist for a specific group.",
        ] },
      { id: "budget", heading: "What does it cost, and where does the money go?",
        body: [
          "Costs vary enormously by place and size, so build your own budget. The structure below is the one to copy: one-off costs to open, plus a reserve that covers months before income catches up.",
        ],
        charts: [{ kind: "stacked", title: "Sample opening budget by category", unit: "$", series: ["Fit-out", "Equipment", "Deposits and fees", "Insurance and licences", "Marketing and software", "Cash reserve"], rows: [{ label: "Budget", values: [40000, 30000, 12000, 6000, 7000, 15000] }], caption: `${MODEL} Total $110,000. A sample structure, not a quote for any location.` }] },
      { id: "legal", heading: "What legal and insurance basics do you need?",
        body: [
          "Requirements depend on where you operate, so check with a local adviser. Typical items include registering the business, a lease that suits your plans, business and liability insurance, any local licences, music licensing where it applies, and written terms that members agree to.",
        ],
        list: [
          "Business registration and tax set-up.",
          "Lease reviewed by someone who has read gym leases before.",
          "Liability and property insurance, and cover for your staff.",
          "Member terms, a refund policy and a waiver, reviewed locally.",
          "A privacy notice that explains what you collect and why.",
        ] },
      { id: "space", heading: "How do you plan the space and equipment?",
        body: [
          "Design around your first 50 members, not your fantasy 500. A small, well-run room with the right equipment for your focus beats a big one that looks empty.",
          "Buy what your programming needs, and lease or buy used where you can. Keep the reserve intact. Equipment can be added once you know which classes fill.",
        ] },
      { id: "plans", heading: "How do you set plans and prices?",
        body: [
          "Start with three plans and a clear step between them. See our pricing guide for a worked example of how a basic, standard and premium tier splits revenue.",
          "Work out your break-even member count before you set the price, so you know how many members the gym needs. If the number looks out of reach, change the price or the costs, not the hope.",
        ] },
      { id: "systems", heading: "Which systems do you need before day one?",
        body: [
          "You need a way to be paid, a way to know who is a member and a way to book classes. Everything else can wait. In the setup case study, only four things block the first member: registering and adding the gym, connecting Stripe, publishing a plan and inviting members.",
          `With ${BRAND}, the setup checklist walks you through registering, connecting your own Stripe account, publishing plans and bringing people in. Member signup opens once a plan is live.`,
        ] },
      { id: "launch", heading: "What does a launch timeline look like?",
        body: ["Work backwards from opening day. These durations are a plan to adjust, not a promise."],
        table: { head: ["When", "What happens"], rows: [["12 weeks out", "Demand checks, budget, lease"], ["10 weeks out", "Legal, insurance, fit-out begins"], ["6 weeks out", "Equipment ordered, plans and prices set, systems configured"], ["4 weeks out", "Founding-member offer opens, invite your list"], ["2 weeks out", "Staff trained, test run of check-in, cash and booking"], ["Opening week", "Soft launch with founding members, fix what breaks"]] } },
      { id: "first-90-days", heading: "What should you do in the first 90 days?",
        body: [
          "Watch cash weekly, record every payment and count the drawer nightly from day one. Book every new member's second visit before their first ends, and message anyone who misses a week.",
          "At day 90, compare your member count with your break-even number and decide what to change: price, hours, class mix or costs.",
        ] },
    ],
    faq: [
      { q: "How much does it cost to open a gym?", a: "It depends heavily on location, size and equipment. Build a budget with fit-out, equipment, deposits, insurance, marketing and a cash reserve, and get local quotes for each." },
      { q: "How many members do I need at launch?", a: "Aim for a founding group large enough to cover a meaningful share of your break-even number, and plan the reserve for the months before you reach it." },
      { q: "What software do I need to start?", a: "A way to take payments, track members and book classes. Your first plan can be live the same day you set up." },
    ],
    related: ["gym-break-even-members", "case-study-first-member-in-a-day"],
  },
  {
    slug: "gym-seasonality-and-cash-flow",
    kind: "guide", category: "Finance",
    title: "Gym Seasonality and Cash Flow: Plan the Year Ahead",
    description: "Gym joins rise and fall through the year. How to read the seasonal pattern, build a cash reserve and time promotions and hiring around it.",
    date: "2026-11-29", readMinutes: 12,
    answer: "Gym joins are not flat across the year: they peak around January and after the summer, then dip. Plan for it by setting aside cash in strong months, timing promotions to the waves and putting retention work right after each wave of new members.",
    sections: [
      { id: "pattern", heading: "What is the seasonal pattern?",
        body: [
          "Most gyms see a surge of joins in January, a smaller one in September and quieter months in between. Your pattern depends on your market, your type of gym and the weather, so the first job is to measure your own.",
          "Pull joins by month for the last two years if you have them. Divide each month by the average month and multiply by 100 to get an index. A value of 190 means that month brought almost twice the average.",
        ],
        charts: [{ kind: "line", title: "New joins by month, indexed (average month = 100)", unit: "n", x: MONTHS, series: [{ name: "Index", values: seasonIndex }], caption: `${MODEL} An invented pattern shaped like many gyms'. Measure your own.` }] },
      { id: "cash", heading: "How do you plan cash around it?",
        body: [
          "Strong months fund weak ones. If you treat a January surge as normal income, you will feel short by June. Decide up front what share of a strong month's extra income goes into a reserve.",
          "A simple rule is to hold enough cash to cover your fixed costs through your slowest stretch, then check it every month. Our break-even guide shows how to size the fixed-cost number.",
        ] },
      { id: "promotions", heading: "When should you run promotions?",
        body: [
          "Promote just before a wave, not during it. By January, people have already decided. Late November and December is when a founding-member offer or a pre-sale does the most work.",
          "In quiet months, use offers to fill specific slots: an off-peak plan, a trial week for a weak class or a referral reward. Targeted offers beat blanket discounts.",
        ] },
      { id: "retention", heading: "Where does retention fit?",
        body: [
          "The members you win in a surge are the ones most at risk, because many joined on motivation rather than habit. Put your first-90-days plan at full strength in the six weeks after each wave.",
          "Track what share of January's joiners are still active at 90 days, and compare year to year. That one number tells you whether your onboarding is working.",
        ] },
      { id: "staffing", heading: "How should staffing follow the pattern?",
        body: [
          "Add classes and cover before the wave, not after the queue forms. In quiet months, use the room for training days, trials and maintenance.",
          "Because pay can be built from salary, hours, classes and commission, you can let variable parts follow the season while the fixed base stays stable.",
        ] },
    ],
    faq: [
      { q: "Is January always the biggest month?", a: "For many gyms, but not all. Measure your own joins by month before you plan around any pattern." },
      { q: "How big should my cash reserve be?", a: "Enough to cover fixed costs through your slowest stretch. Calculate your fixed costs and count the number of weak months you expect." },
    ],
    related: ["independent-gym-owners-guide-2027", "gym-break-even-members"],
  },
  {
    slug: "hiring-and-training-gym-trainers",
    kind: "guide", category: "Payroll",
    title: "Hiring and Training Gym Trainers: A Practical Guide",
    description: "How to hire trainers who fit your gym, set clear pay, onboard them in 12 weeks and keep them. A long, practical guide for independent gym owners.",
    date: "2026-11-25", readMinutes: 13,
    answer: "Hire for how someone coaches and shows up, not only for certificates. Write pay as a list of parts, give every new trainer a 12-week onboarding plan and review their first run of pay together so nothing is a surprise.",
    sections: [
      { id: "what-you-need", heading: "What kind of trainer does your gym need?",
        body: [
          "Start from the members, not the CV. What do your members come for, and which hours need cover? A boxing gym, a yoga studio and a strength gym want different people, even if the certificates look similar.",
          "Write a one-page role description with the classes, the hours, the pay and what good looks like in the first three months.",
        ] },
      { id: "finding", heading: "Where do good trainers come from?",
        body: [
          "The best source is usually your own members and local referrals. Trainers who already know your culture settle faster. After that, local colleges, other gyms' classes and community groups.",
          "Offer a paid trial class. Watching someone coach a real group tells you more than an interview.",
        ] },
      { id: "interview", heading: "What should you look for in a trial?",
        body: [],
        list: [
          "Do they greet people by name and notice who is struggling?",
          "Is the session safe, clear and well paced?",
          "How do they handle a mistake or a hard question?",
          "Would you want to be coached by them?",
        ] },
      { id: "pay", heading: "How should you set pay?",
        body: [
          "Pay can be built from four parts: a fixed salary, hours on the floor or at the desk, a rate per class and commission. Choose the mix that matches the job. Coaches paid mostly per class are paid for what they teach. Floor staff are paid for hours.",
          "Write the arrangement on one page with an example month so there is no argument later. A typical month might be $1,500 salary, 40 hours at $25, and 12 classes at $30, which comes to $2,860 before any commission.",
        ],
        table: { head: ["Part", "Working", "Amount"], rows: [["Fixed salary", "Monthly base", "$1,500.00"], ["Hours", "40 × $25", "$1,000.00"], ["Classes", "12 × $30", "$360.00"], ["Total before commission", "", "$2,860.00"]] } },
      { id: "onboarding", heading: "What does a good 12-week onboarding look like?",
        body: [
          "Plan the first quarter in three blocks. Early on, trainers shadow and learn your standards. In the middle, they co-teach. By the end, they lead classes alone and get feedback.",
        ],
        charts: [{ kind: "stacked", title: "Share of a new trainer's time by stage, first 12 weeks", unit: "%", series: ["Shadowing", "Co-teaching", "Leading alone"], rows: [{ label: "Weeks 1–4", values: [60, 30, 10] }, { label: "Weeks 5–8", values: [20, 50, 30] }, { label: "Weeks 9–12", values: [5, 25, 70] }], caption: `${MODEL} A plan to adapt.` }] },
      { id: "systems", heading: "How do you track hours, tasks and pay?",
        body: [
          `Give trainers a place to clock in and out, see their tasks, record sessions and view their pay statements. In ${BRAND}, trainers do exactly that, and payroll combines salary, hours, classes and commission into a run you review, adjust with a note and lock.`,
          "Review the first month's pay together with each new trainer so the numbers are never a surprise.",
        ] },
      { id: "keeping", heading: "How do you keep good trainers?",
        body: [
          "Pay fairly and on time, give regular feedback and share what the numbers say. Trainers whose classes fill should see that recognised, and people who want to grow should have a path.",
          "A trainer who leaves takes members with them. Treat retention of staff the way you treat retention of members: notice early, ask honestly and fix what you can.",
        ] },
    ],
    faq: [
      { q: "Should trainers be employees or contractors?", a: "It depends on local law and on how much control you have over their work. Get local advice before you decide." },
      { q: "How should I pay a trainer who teaches only a few classes?", a: "A per-class rate is the simplest way, with commission added if you want to reward sales." },
      { q: "How long should a trial class be?", a: "A full class they would normally lead, so you can judge pacing, safety and presence." },
    ],
    related: ["pay-gym-trainers-salary-hours-commission", "gym-staff-cost-ratio"],
  },
  {
    slug: "gym-software-implementation-plan",
    kind: "guide", category: "Getting started",
    title: "Switching Gym Software: A 30-Day Implementation Plan",
    description: "A day-by-day plan for moving your gym onto new software in 30 days: prepare, set up, import, pilot and cut over without disrupting members.",
    date: "2026-11-22", readMinutes: 11,
    answer: "Split the move into five phases over 30 days: prepare your data, set up plans and payments, import members, pilot with a small group and cut over once a full cycle matches. Keep the old system running until the numbers agree.",
    sections: [
      { id: "overview", heading: "What does the 30 days look like?",
        body: [
          "A calm migration beats a fast one. The plan below gives each phase a clear job and a clear exit test. Adjust the lengths to your size, but keep the order.",
        ],
        charts: [{ kind: "bars", title: "Days spent in each phase", unit: "n", rows: [{ label: "Prepare data", value: 5 }, { label: "Plans and payments", value: 3 }, { label: "Import members", value: 4 }, { label: "Pilot", value: 10 }, { label: "Cut over", value: 8 }], caption: `${MODEL} A starting plan, 30 days in total.` }] },
      { id: "prepare", heading: "Phase 1: how do you prepare your data? (days 1–5)",
        body: [],
        list: [
          "One row per member, with a working email address.",
          "One plan name per member, spelled the same way every time.",
          "Remove people who left and keep their notes elsewhere.",
          "Mark anyone currently paused or on a trial.",
          "Export your payment history and keep a copy.",
        ] },
      { id: "plans", heading: "Phase 2: how do you set up plans and payments? (days 6–8)",
        body: [
          `Members join onto a plan, so the plan has to exist first. Set prices, billing type and visibility. In ${BRAND}, you also connect your own Stripe account so member payments land directly in your bank. Member signup opens once a plan is live.`,
          "Do a test payment with your own card and refund it so you know what every screen looks like before a member sees it.",
        ] },
      { id: "import", heading: "Phase 3: how do you import members? (days 9–12)",
        body: [
          `Import your member list from a spreadsheet in the ${BRAND} web portal, or invite people individually. Share your gym code so members can find you themselves.`,
          "Send a short message before the invite explaining what is changing and why, so the first email they see from the new system is expected.",
        ] },
      { id: "pilot", heading: "Phase 4: how do you pilot it? (days 13–22)",
        body: [
          "Run a real part of the gym on the new system: one class, one shift or one group of members. Use it for check-ins, cash, bookings and a trial pay run.",
          "Keep a list of every question staff ask. That list is your training plan for the rest of the team.",
        ] },
      { id: "cutover", heading: "Phase 5: how do you cut over? (days 23–30)",
        body: [
          "Move the rest of the gym, announce the date and run both systems side by side for one full billing cycle. Compare the totals at the end and fix any differences before you retire the old one.",
          "Keep the old system read-only for a few months in case a question comes up.",
        ],
        table: { head: ["Check before retiring the old system", "Pass when"], rows: [["Member count", "Matches within a known, explained difference"], ["Money taken", "Card and cash totals agree with your records"], ["Class bookings", "Next two weeks match"], ["Payroll", "One run matches by hand"]] } },
      { id: "pitfalls", heading: "What goes wrong most often?",
        body: [],
        list: [
          "Importing a messy spreadsheet and spending weeks fixing it afterwards.",
          "Skipping the pilot and learning on live members.",
          "Switching off the old system before one full cycle has matched.",
          "Not telling members what is changing and why.",
        ] },
    ],
    faq: [
      { q: "Can I switch faster than 30 days?", a: "A small gym can have a first plan live in a day. The slow part is the side-by-side cycle that proves the numbers match." },
      { q: "Do I need to tell members?", a: "Yes. A short message before invites go out prevents most confusion." },
      { q: "What if my data is messy?", a: "Clean it first. Fifteen minutes of cleanup saves hours of fixing after import." },
    ],
    related: ["move-gym-members-from-spreadsheets", "best-gym-management-software-2027"],
  },
];
