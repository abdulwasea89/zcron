import type { ChartSpec } from "@/components/blog/Chart";
import { MORE_POSTS } from "@/lib/blog-more";
import { PILLAR_POSTS } from "@/lib/blog-pillars";
import { HANDBOOK_POSTS } from "@/lib/blog-handbook";
import { BRAND } from "@/lib/site";

export type Section = {
  id: string;
  heading: string;
  body: string[];
  list?: string[];
  table?: { head: string[]; rows: string[][] };
  charts?: ChartSpec[];
  callout?: string;
};

export type Post = {
  slug: string;
  kind: "guide" | "case-study";
  category: string;
  title: string;
  /** Under 155 characters: used as the meta description and the card summary. */
  description: string;
  date: string;
  readMinutes: number;
  /** The answer in two sentences. Shown first, and quoted by search and AI answers. */
  answer: string;
  sections: Section[];
  faq: { q: string; a: string }[];
  related: string[];
};

export const AUTHOR = `The ${BRAND} team`;

const EXAMPLE_NOTE = "This is a worked example, not a customer story. The gym is invented and the figures are chosen to show the arithmetic. Swap in your own numbers.";

const BASE_POSTS: Post[] = [
  {
    slug: "reduce-gym-member-churn",
    kind: "guide",
    category: "Retention",
    title: "How to Reduce Gym Member Churn: A 90-Day Plan",
    description: "Churn is mostly decided in a member's first 90 days. Here is a week-by-week plan to keep new members, with the math on what each saved member is worth.",
    date: "2026-11-24",
    readMinutes: 7,
    answer: "Most gym members who leave decide in their first 90 days, and the cause is usually that they stopped coming weeks before they cancelled. Track attendance, reach out after the first missed week, and make the first month about building a habit rather than selling more.",
    sections: [
      {
        id: "what-churn-costs",
        heading: "What does one lost member actually cost?",
        body: [
          "A lost member costs you their remaining months of fees, plus the effort of finding a replacement. The simplest way to see it is a recurring-revenue model.",
          "Take a gym with 80 members paying $60 a month. At 5% monthly churn it loses 4 members a month, or $240 of monthly revenue, and has to sign 4 new members every month just to stand still. At 3% it loses 2.4. The 1.6 members a month you keep add up to $96 more monthly revenue after one month, and the gap compounds.",
        ],
        table: {
          head: ["Monthly churn", "Members lost per month", "Monthly revenue lost"],
          rows: [["5%", "4.0", "$240"], ["4%", "3.2", "$192"], ["3%", "2.4", "$144"]],
        },
        callout: "Figures assume 80 members at $60 a month. They are arithmetic, not a benchmark.",
      },
      {
        id: "first-90-days",
        heading: "Why are the first 90 days the ones that matter?",
        body: [
          "New members have not built a routine yet, so each missed week makes the next one easier to skip. A member who has come three times in the first two weeks is in a different position from one who has come once.",
          "That is why the plan below is built around the first visit, the first missed week and the first month, not around cancellation itself. By the time someone asks to cancel, the decision was made weeks earlier.",
        ],
      },
      {
        id: "week-by-week",
        heading: "What should you do in each week?",
        body: ["Keep the plan small enough that a front desk can run it on a busy day."],
        list: [
          "Day 0: confirm the plan, show them around and book their next visit before they leave.",
          "Day 3: a short message asking how the first session went. Reply to every answer.",
          "End of week 1: if they have not come back, a personal note with a specific class suggestion.",
          "Week 2 to 3: invite them to a class with a waitlist or a coach they have met. Belonging beats discounts.",
          "Day 30: a check-in on goals, and a look at what they have attended against what they planned.",
          "Day 60 to 90: if attendance has dropped, offer a pause or a plan change before they ask to cancel.",
        ],
      },
      {
        id: "offer-a-way-out",
        heading: "Should you let members pause instead of cancel?",
        body: [
          "Yes. A pause costs you a few months of fees. A cancellation costs you the member. Members who travel, get injured or hit a busy season will often return if the door is open, and will not if they had to cancel to get out.",
          `In ${BRAND}, members can pause or change their plan from the app, and every change is recorded. That keeps the decision with the member and the history with you.`,
        ],
      },
      {
        id: "measure",
        heading: "How do you know it is working?",
        body: [
          "Track three numbers monthly: members who joined, members who left, and the share of new members still active after 90 days. The third is the one this plan moves. If it rises, the earlier steps are working, even before total churn changes.",
        ],
      },
    ],
    faq: [
      { q: "What is a good monthly churn rate for a gym?", a: "It varies by gym type and market, so compare yourself with your own past months first. A steady downward trend in the share of new members who are still active after 90 days is a better target than any outside number." },
      { q: "When should I contact a member who has stopped coming?", a: "After the first missed week. Waiting for a cancellation request is too late, because the habit has usually already broken." },
      { q: "Is it better to offer a discount or a pause?", a: "A pause, in most cases. Discounts teach members to ask for them. A pause keeps the relationship and the member's history." },
    ],
    related: ["class-waitlists-that-fill-every-spot", "case-study-first-member-in-a-day"],
  },
  {
    slug: "gym-cash-and-card-payments",
    kind: "guide",
    category: "Payments",
    title: "Cash and Card Payments at a Gym, Without Losing Track",
    description: "How to take cards and cash at the same gym, keep member money out of your software vendor's hands, and close the till with confidence each night.",
    date: "2026-11-19",
    readMinutes: 6,
    answer: "Take card payments through your own Stripe account so the money goes straight to your bank, and log cash at the desk against the member. Count the drawer each night and compare it with what was recorded.",
    sections: [
      {
        id: "where-the-money-goes",
        heading: "Where should card payments land?",
        body: [
          `In your own account. ${BRAND} connects to your Stripe account, so member card payments go to you directly and ${BRAND} never holds your members' money. Your ${BRAND} subscription is a separate flat monthly fee based on how many members you have.`,
          "Keeping the flows apart matters when you reconcile. Member payments, your software subscription and staff pay are three different streams, and mixing them is how books stop matching.",
        ],
      },
      {
        id: "taking-cash",
        heading: "How do you record cash so it can be checked?",
        body: [
          "Log every cash, transfer or wallet payment against a named member at the moment it happens, and record who took it. A payment with no member and no staff name cannot be checked later.",
          `At the front desk, ${BRAND} keeps logging payments even when the connection drops, so a busy hour with bad Wi-Fi does not become a gap in the records.`,
        ],
      },
      {
        id: "cash-proof",
        heading: "What about members who pay cash and send a photo?",
        body: [
          "Some members pay at another branch, by transfer or through an agent and send proof afterwards. Treat the photo as a claim to verify, not a payment.",
        ],
        list: [
          "Read the amount from the receipt.",
          "Check it against earlier uploads so the same receipt cannot be used twice.",
          "Match it to a plan.",
          "Have a person approve it before the membership is extended.",
        ],
      },
      {
        id: "closing-the-till",
        heading: "How do you close the till?",
        body: [
          "At the end of the day, count the drawer and compare the total with what was recorded. A difference of zero is the goal. A difference with a staff member's name beside it is a conversation, and a recorded one is far easier to have than a guess.",
        ],
        table: {
          head: ["Line", "Example"],
          rows: [["Recorded today", "$73.00"], ["Counted", "$73.00"], ["Difference", "None"]],
        },
        callout: "Example figures.",
      },
      {
        id: "double-taps",
        heading: "What if a member taps Pay twice?",
        body: [
          "Every payment carries a unique key, so a second tap on a weak connection is recognised as the same payment and is not charged again.",
        ],
      },
    ],
    faq: [
      { q: "Does Zcron hold my members' money?", a: "No. Card payments land in your own Stripe account. Zcron's fee is a separate flat monthly subscription." },
      { q: "Can I take cash and card at the same gym?", a: "Yes. Card payments go through Stripe, and the front desk logs cash, transfers and wallet payments against the member." },
      { q: "How often should I count the till?", a: "At the end of every trading day, so a difference is traced to one shift rather than a whole month." },
    ],
    related: ["pay-gym-trainers-salary-hours-commission", "case-study-closing-the-cash-gap"],
  },
  {
    slug: "pay-gym-trainers-salary-hours-commission",
    kind: "guide",
    category: "Payroll",
    title: "How to Pay Gym Trainers: Salary, Hours and Commission",
    description: "A clear way to combine salary, hourly work, per-class pay and commission into one monthly payroll run, with a worked example you can copy.",
    date: "2026-11-12",
    readMinutes: 6,
    answer: "Pay each trainer from the same four building blocks: fixed salary, hours worked, classes taught and commission. Combine them into one monthly run that you review, adjust with a written note, and lock.",
    sections: [
      {
        id: "four-parts",
        heading: "What are the building blocks of trainer pay?",
        body: [
          "Most arrangements are a mix of four things. A fixed salary covers the base. Hours cover time on the floor or at the desk. A per-class rate pays for sessions taught. Commission rewards sales or sessions booked.",
          "Writing each trainer's pay as a short list of these parts removes most disputes, because both sides can see how the total was built.",
        ],
      },
      {
        id: "worked-example",
        heading: "What does one month look like?",
        body: ["Here is a single trainer's month, built from the four parts."],
        table: {
          head: ["Part", "Working", "Amount"],
          rows: [["Fixed salary", "Monthly base", "$1,500.00"], ["Hours", "40 × $25", "$1,000.00"], ["Classes", "12 × $30", "$360.00"], ["Total before commission", "", "$2,860.00"]],
        },
        callout: "Example figures. Add commission as its own line when it applies.",
      },
      {
        id: "review-and-lock",
        heading: "Why review and lock each run?",
        body: [
          "A payroll run should have a clear end. Review it, adjust any line with a written note, then lock it. After that, changes are recorded as changes, not silent edits.",
          `${BRAND} combines salary, hours, classes and commission into a run you review, adjust with a note and lock, and every change is written to the audit log.`,
        ],
      },
      {
        id: "give-staff-visibility",
        heading: "Should trainers see their own pay?",
        body: [
          "Yes. Trainers who can clock in and out, see their tasks and read their own pay statements ask fewer questions at month end, and errors surface in days instead of quarters.",
        ],
      },
    ],
    faq: [
      { q: "Can I pay one trainer by salary and another by the hour?", a: "Yes. Each person's pay is built from whichever parts apply to them: salary, hours, classes and commission." },
      { q: "What happens if I find a mistake after locking a run?", a: "Make the correction as a recorded adjustment with a note, so the original and the change are both visible." },
      { q: "Do trainers need access to the full dashboard?", a: "No. Trainers see what their job needs: clocking in and out, tasks, sessions and their own pay statements." },
    ],
    related: ["gym-cash-and-card-payments", "reduce-gym-member-churn"],
  },
  {
    slug: "class-waitlists-that-fill-every-spot",
    kind: "guide",
    category: "Classes",
    title: "Class Waitlists That Fill Every Spot at Your Gym",
    description: "Capacity limits, waitlists and late cancellations decide whether your busiest class is full or half empty. How to set them up so no spot goes to waste.",
    date: "2026-11-05",
    readMinutes: 5,
    answer: "Set a hard capacity on every class, open a waitlist the moment it fills, and promote the next person automatically when a spot opens. A waitlist turns a cancellation into a booking instead of an empty mat.",
    sections: [
      {
        id: "capacity",
        heading: "Why set a capacity on every class?",
        body: [
          "A class with no limit feels full to members long before it is full on paper, and a class that is truly overbooked loses its reputation fast. A clear capacity, shown to members, sets the expectation and protects quality.",
        ],
      },
      {
        id: "waitlist",
        heading: "How should a waitlist work?",
        body: [
          "When a class reaches capacity, members should be able to join the waitlist in one tap. When someone cancels, the next person waiting gets the spot. Nobody at the desk has to make a phone call.",
          `In ${BRAND}, sessions have a capacity and a waitlist. Members book from the app, and a freed spot goes to the next person waiting.`,
        ],
        table: {
          head: ["Class", "Booked", "Waitlist"],
          rows: [["Boxing · 6:00 PM", "20 of 20", "3 waiting"]],
        },
        callout: "Example figures.",
      },
      {
        id: "late-cancellations",
        heading: "What about last-minute cancellations?",
        body: [
          "Late cancellations are where waitlists earn their keep. Decide a cut-off, tell members what it is, and let the waitlist absorb the rest. The class stays full, and the member who cancelled late is the only one affected.",
        ],
      },
      {
        id: "read-the-waitlist",
        heading: "What does a long waitlist tell you?",
        body: [
          "A waitlist that is always three or four people long is demand you are not serving. It is the clearest signal you have for adding a session or moving a time. A class that never fills is the opposite signal.",
        ],
      },
    ],
    faq: [
      { q: "Do members get notified when a spot opens?", a: "A freed spot goes to the next person on the waitlist. Members book and manage classes from the app." },
      { q: "Should I allow booking past capacity?", a: "No. Keep a hard limit and use the waitlist for demand beyond it." },
      { q: "How early should I set the cancellation cut-off?", a: "Early enough for the waitlist to refill the spot. For evening classes, a few hours is a common starting point. Test and adjust against your own attendance." },
    ],
    related: ["reduce-gym-member-churn", "case-study-first-member-in-a-day"],
  },
  {
    slug: "move-gym-members-from-spreadsheets",
    kind: "guide",
    category: "Getting started",
    title: "Moving Your Gym From Spreadsheets to One System",
    description: "A practical checklist for moving members, plans and payments out of spreadsheets without losing history or confusing the members you already have.",
    date: "2026-10-29",
    readMinutes: 6,
    answer: "Clean the spreadsheet first, publish your plans, then import members in one batch and invite them to confirm. Run both systems side by side for one billing cycle before you retire the spreadsheet.",
    sections: [
      {
        id: "clean-first",
        heading: "What should you fix before importing?",
        body: ["Import is only as good as the sheet. Fifteen minutes of cleanup saves hours of fixing."],
        list: [
          "One row per member, with a working email address.",
          "One plan name per member, spelled the same way every time.",
          "Remove people who left and keep their notes in a separate sheet.",
          "Mark anyone currently paused or in a trial.",
        ],
      },
      {
        id: "plans-first",
        heading: "Why publish plans before members?",
        body: [
          "Members join onto a plan, so the plan has to exist first. Set prices, billing type and visibility, and keep them hidden until you are ready. Member signup opens once a plan is live.",
        ],
      },
      {
        id: "import-and-invite",
        heading: "How do you bring members in?",
        body: [
          `You can import your member list from a spreadsheet in the ${BRAND} web portal, or invite people individually. Share your gym code so new members can find you themselves.`,
          "Send a short message before the invite explaining what is changing and why, so the first email they see from the new system is expected.",
        ],
      },
      {
        id: "parallel-run",
        heading: "How long should you run both systems?",
        body: [
          "One full billing cycle. Compare what the new system shows with what the sheet says at the end of it, fix differences, and only then archive the sheet. Keep it read-only for a few months in case a question comes up.",
        ],
      },
    ],
    faq: [
      { q: "Can I bring my existing members?", a: "Yes. Import your member list from a spreadsheet in the web portal, or invite members individually." },
      { q: "Do members need to re-enter their card details?", a: "Card details are entered on Stripe and never reach Zcron's servers, so members add a card through the Stripe-hosted step when they set up payments." },
      { q: "How long does setup take?", a: "The setup checklist walks you through registering, connecting Stripe, publishing plans and bringing people in. Your first plan can be live the same day." },
    ],
    related: ["reduce-gym-member-churn", "case-study-first-member-in-a-day"],
  },
  {
    slug: "case-study-closing-the-cash-gap",
    kind: "case-study",
    category: "Worked example · Payments",
    title: "Case Study: A Boxing Gym Closes Its Cash Gap",
    description: "A worked example of a 60-member boxing gym that finds where cash goes missing, with the arithmetic, the daily routine and what to track.",
    date: "2026-11-28",
    readMinutes: 5,
    answer: "A small gym that takes cash can find where it leaks by recording every payment against a member and counting the drawer nightly. A recorded difference with a name beside it is solved in a day, where an unexplained monthly gap rarely is.",
    sections: [
      {
        id: "the-gym",
        heading: "The situation",
        body: [
          "Picture a boxing gym with 60 members, two front-desk staff on alternating shifts and a mix of card and cash payments. At month end, the cash in the bank is a little under what the notebook says it should be, and nobody can say which day it went.",
          EXAMPLE_NOTE,
        ],
      },
      {
        id: "the-problem",
        heading: "What was going wrong",
        body: [
          "Three habits combined. Cash was written in a notebook, sometimes hours after it was taken. The drawer was counted weekly, not daily. And the notebook did not say who took each payment.",
          "A weekly count means a shortfall belongs to seven days and two people. Nobody can investigate that, so nobody does.",
        ],
      },
      {
        id: "the-change",
        heading: "What the gym changed",
        body: ["Three small changes, none of which needed a new habit beyond the desk."],
        list: [
          "Every cash payment is logged against a named member at the counter, by the person who took it.",
          "The drawer is counted every night and compared with what was recorded.",
          "Any difference is flagged with the staff member's name and reviewed the next morning.",
        ],
      },
      {
        id: "the-arithmetic",
        heading: "What the numbers look like",
        body: ["Suppose 18 of the 60 members pay cash at $60 a month."],
        table: {
          head: ["Line", "Working", "Amount"],
          rows: [["Cash expected per month", "18 × $60", "$1,080"], ["Shortfall before", "Unexplained, found at month end", "$85"], ["Shortfall after", "Flagged daily, traced to one shift", "$0 after a recount"]],
        },
        callout: "Illustrative figures chosen to show the method, not a result any gym should expect.",
      },
      {
        id: "takeaways",
        heading: "What to take from it",
        body: [
          "The fix was not stricter policing. It was shortening the time between a payment and its check from a month to a night. A gap you can see on the day is a gap you can fix.",
        ],
      },
    ],
    faq: [
      { q: "Is this a real customer?", a: "No. It is a worked example with invented figures, published so you can follow the method with your own numbers." },
      { q: "How do I start with my own gym?", a: "Log every cash payment against a member, count the drawer each night and compare. Do it for two weeks and look at where differences cluster." },
    ],
    related: ["gym-cash-and-card-payments", "pay-gym-trainers-salary-hours-commission"],
  },
  {
    slug: "case-study-two-locations-one-workspace",
    kind: "case-study",
    category: "Worked example · Multi-gym",
    title: "Case Study: Two Locations, One Workspace",
    description: "A worked example of an owner running two studios from one login, with separate records, role-based access and one view of what needs attention.",
    date: "2026-11-21",
    readMinutes: 5,
    answer: "An owner with two locations can switch between them from one login while each location keeps its own members, payments and staff. Permissions follow the role assigned at each location, so a manager at one site sees nothing at the other.",
    sections: [
      {
        id: "the-gym",
        heading: "The situation",
        body: [
          "Imagine an owner with two small studios across town. Each has its own members, its own front desk and its own plans. Until now the owner kept two logins, two spreadsheets and a lot of messages to ask how yesterday went.",
          EXAMPLE_NOTE,
        ],
      },
      {
        id: "the-need",
        heading: "What the owner needed",
        body: [],
        list: [
          "To see both studios without mixing them up.",
          "To let each manager run their site without seeing the other's money.",
          "To approve requests from anywhere, including a phone.",
        ],
      },
      {
        id: "the-setup",
        heading: "How it works in practice",
        body: [
          `Each gym is its own space in ${BRAND}. The owner switches between them from the workspace menu. Each keeps its own records, and a person's permissions follow the role assigned to them there.`,
          "A manager at the first studio can manage memberships, plans, classes, approvals and refunds there. Front-desk staff check members in, log cash and close the till. Neither sees the second studio unless they have been given a role in it.",
        ],
        table: {
          head: ["Role", "Day-to-day"],
          rows: [["Owner", "Everything, from the web portal and phone"], ["Manager", "Memberships, plans, classes, approvals, refunds"], ["Front desk", "Check-ins, cash, payment proof, closing the till"], ["Trainer", "Clock in and out, tasks, sessions, pay statements"]],
        },
      },
      {
        id: "the-routine",
        heading: "The owner's weekly routine",
        body: [
          "Open each studio in turn, check approvals and today's numbers, and clear anything waiting. Review each month's payroll run once per site, then lock it. The audit log records every financial change, so questions are answered by looking, not asking.",
        ],
      },
    ],
    faq: [
      { q: "Is this a real customer?", a: "No. It is a worked example describing how two locations are set up, using invented details." },
      { q: "Can one person belong to more than one gym?", a: "Yes. Switch gyms from the workspace menu. Each gym keeps its own records, and permissions follow the role assigned there." },
    ],
    related: ["pay-gym-trainers-salary-hours-commission", "gym-cash-and-card-payments"],
  },
  {
    slug: "case-study-first-member-in-a-day",
    kind: "case-study",
    category: "Worked example · Setup",
    title: "Case Study: From Spreadsheet to First Member in a Day",
    description: "A worked example of a new independent gym going from a spreadsheet to a live plan and a first paying member in a single day, step by step.",
    date: "2026-11-14",
    readMinutes: 4,
    answer: "A new gym can go live in a day by registering, connecting Stripe, publishing one plan and sharing its gym code. Everything else can wait until the first members are in.",
    sections: [
      {
        id: "the-gym",
        heading: "The situation",
        body: [
          "Picture a coach opening a small gym next month. They have a spreadsheet of 25 people who have said they will join, a Stripe account for the business and no system at all.",
          EXAMPLE_NOTE,
        ],
      },
      {
        id: "the-day",
        heading: "The day, in order",
        body: [],
        list: [
          "Morning: register the owner account, verify the email, add the gym and pay the first month.",
          "Late morning: connect the gym's own Stripe account so member payments land directly in the bank.",
          "Midday: publish a plan with its price, billing type and visibility. Member signup opens once a plan is live.",
          "Afternoon: share the gym code and invite the first group of people from the spreadsheet.",
          "Evening: the first member joins and pays. The owner sees the payment in their own Stripe account.",
        ],
      },
      {
        id: "what-waits",
        heading: "What can wait",
        body: [
          "Classes, payroll, extra plans and imports can all be set up in the following weeks. The only things that block the first member are a plan and a way to be paid.",
        ],
        table: {
          head: ["Step", "Needed for first member?"],
          rows: [["Register and add gym", "Yes"], ["Connect Stripe", "Yes"], ["Publish a plan", "Yes"], ["Invite members", "Yes"], ["Classes and payroll", "Later"]],
        },
      },
      {
        id: "pricing",
        heading: "What it costs to run",
        body: ["Plans are priced by member count. The Starter plan covers up to 25 members, and Pro covers up to 100, so a gym starting with 25 people sits at the smallest tier."],
      },
    ],
    faq: [
      { q: "Is this a real customer?", a: "No. It is a worked example with an invented gym, showing the order of steps." },
      { q: "What do I need before I start?", a: "An email address, a Stripe account and an idea of your first plan's price." },
    ],
    related: ["move-gym-members-from-spreadsheets", "class-waitlists-that-fill-every-spot"],
  },
];

/** One line per topic, shown on the blog index. */
export const TOPICS: { name: string; note: string }[] = [
  { name: "Retention", note: "Keep new members past the first 90 days and know what each one is worth." },
  { name: "Payments", note: "Cards to your own Stripe account, cash logged at the desk, a till that balances." },
  { name: "Payroll", note: "Salary, hours, classes and commission in one run you can review and lock." },
  { name: "Classes", note: "Capacity limits, waitlists and late cancellations that never waste a spot." },
  { name: "Finance", note: "Pricing, break-even and the numbers worth watching every month." },
  { name: "Growth", note: "Turn enquiries into trials and trials into paying members." },
  { name: "Getting started", note: "Move off spreadsheets and get a first plan live in a day." },
  { name: "Security", note: "Where card data lives, who sees what, and what gets logged." },
];


/** Words a reader actually reads in a post, so the "min read" label is measured, not guessed. */
const wordCount = (p: Post) => {
  const text = [
    p.answer,
    ...p.sections.flatMap((s) => [s.heading, ...s.body, ...(s.list ?? []), ...(s.table ? [...s.table.head, ...s.table.rows.flat()] : []), s.callout ?? ""]),
    ...p.faq.flatMap((f) => [f.q, f.a]),
  ].join(" ");
  return text.split(/\s+/).filter(Boolean).length;
};
const withReadTime = (p: Post): Post => ({ ...p, readMinutes: Math.max(1, Math.round(wordCount(p) / 230)) });

export const POSTS: Post[] = [...BASE_POSTS, ...MORE_POSTS, ...PILLAR_POSTS, ...HANDBOOK_POSTS]
  .map(withReadTime)
  .sort((a, b) => b.date.localeCompare(a.date));

export const guides = POSTS.filter((p) => p.kind === "guide");
export const caseStudies = POSTS.filter((p) => p.kind === "case-study");
export const postPath = (p: Pick<Post, "slug" | "kind">) => (p.kind === "case-study" ? `/case-studies/${p.slug}` : `/blog/${p.slug}`);
export const findPost = (slug: string, kind: Post["kind"]) => POSTS.find((p) => p.slug === slug && p.kind === kind);
export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
