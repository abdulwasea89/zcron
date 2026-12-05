import type { Post } from "@/lib/blog";
import { BRAND } from "@/lib/site";
import { HANDBOOK_PART_TWO } from "@/lib/blog-handbook-2";
import { HANDBOOK_PART_THREE } from "@/lib/blog-handbook-3";

const MODEL = "Illustrative model. The figures come from the assumptions stated in the text, not from customer data.";

export const HANDBOOK_POSTS: Post[] = [
  {
    slug: "complete-gym-owners-handbook-2027",
    kind: "guide", category: "Finance",
    title: "The Complete Gym Owner's Handbook for 2027",
    description: "The full playbook for running an independent gym in 2027: business model, pricing, sales, onboarding, retention, schedule, front desk, money, people, metrics and a 12-month plan.",
    date: "2026-12-05", readMinutes: 30,
    answer: "An independent gym is a small recurring-revenue business with a physical front end. It runs well when you understand its unit economics, price in tiers, convert enquiries with a fast and simple process, protect the first 90 days of every member, keep the front desk honest and review a handful of numbers on a fixed weekly rhythm. This handbook walks through each part in order and ends with a 12-month plan.",
    sections: [
      { id: "how-to-use", heading: "How should you use this handbook?",
        body: [
          "Read it once end to end, then use it as a reference. Each chapter answers one question and ends with something you can do this week. If you are short on time, read chapters 2, 5 and 11 first: the business model, the first 90 days and the weekly rhythm decide more than anything else.",
          "Everything here is arithmetic and process, not a promise of results. Where we use numbers, they are worked examples with the assumptions stated, so you can replace them with yours. Where we describe software, we describe what " + BRAND + " does, and the same ideas apply to any system you choose.",
          "The handbook is organised around four loops that repeat all year: money in and out, members joining and staying, the schedule members use and the team that delivers it. Chapters 2 to 4 are about winning members, 5 to 7 about keeping and serving them, 8 and 9 about running the desk and the money, 10 about people, and 11 to 14 about measuring, systems and planning.",
        ],
        list: ["Money: price, collect, count, reconcile.", "Members: attract, convert, onboard, retain.", "Schedule: design, fill, adjust.", "Team: hire, train, pay, keep."] },

      { id: "business-model", heading: "How does an independent gym make money?",
        body: [
          "A gym is a subscription business with high fixed costs. Rent, base pay, insurance, equipment and software are due whether you have 40 members or 140. Each additional member adds revenue and only a little extra cost, mostly payment fees. That is why the member count above your break-even point is where profit comes from, and why the first stretch of a new gym feels like pushing a heavy door.",
          "Three numbers describe the whole model: average revenue per member, fixed monthly costs and monthly churn. Average revenue per member is total revenue divided by active members. Fixed costs are everything that does not change with the member count. Churn is the share of members who leave each month.",
          "Take a gym with 120 members at $55 on average, $6,500 of fixed costs and $6 of variable cost per member. Revenue is $6,600 a month. Variable costs are $720. Contribution after variable costs is $5,880, so profit before owner pay is $5,880 − $6,500, which is a loss of $620. At 150 members the same gym earns $8,250 in revenue, $900 in variable cost and $7,350 of contribution, leaving $850 profit. Thirty extra members move the result by $1,470.",
          "Two levers decide most outcomes: how many members you hold and how long they stay. Price matters, but only after those. The rest of this handbook is, in large part, about the first two.",
        ],
        charts: [{ kind: "diverging", title: "Monthly result before owner pay, by member count", unit: "$", rows: [{ label: "90 members", value: -2090 }, { label: "120 members", value: -620 }, { label: "133 members", value: 17 }, { label: "150 members", value: 850 }, { label: "180 members", value: 2320 }], caption: `${MODEL} Price $55, variable cost $6 a member, fixed costs $6,500. Break-even is 133 members.` }],
        table: { head: ["Members", "Revenue", "Variable cost", "Fixed costs", "Result"], rows: [["90", "$4,950", "$540", "$6,500", "−$2,090"], ["120", "$6,600", "$720", "$6,500", "−$620"], ["133", "$7,315", "$798", "$6,500", "$17"], ["150", "$8,250", "$900", "$6,500", "$850"], ["180", "$9,900", "$1,080", "$6,500", "$2,320"]] } },

      { id: "unit-economics", heading: "What is a member worth, and what can you spend to win one?",
        body: [
          "A member's lifetime value is roughly what they pay each month times how many months they stay, minus what it costs to serve them. If the average member pays $55 and stays 20 months, they bring in about $1,100 of revenue. After variable costs of $6 a month, about $980 of contribution.",
          "That number sets your ceiling for acquisition. If a new member costs you $150 in marketing, trial time and sales effort, you recover it in under three months of contribution and make the rest over time. If it costs $600, the payback is more than a year and any rise in churn can turn the whole thing negative.",
          "Churn feeds directly into this. At 5% monthly churn the average stay is 20 months. At 3% it is about 33. Cutting churn by two points raises lifetime value by roughly 65% without changing price or marketing. This is why retention work beats most growth work.",
          "Keep a simple record for every channel you use: spend, enquiries, trials, joins and a rough payback in months. After a quarter you will know which channels are worth more money and which should stop.",
        ],
        table: { head: ["Average stay", "Monthly churn", "Lifetime revenue at $55", "Contribution after $6 costs"], rows: [["12.5 months", "8%", "$688", "$613"], ["20 months", "5%", "$1,100", "$980"], ["33 months", "3%", "$1,833", "$1,633"]] } },

      { id: "pricing", heading: "How should you structure pricing?",
        body: [
          "Offer three plans with a clear step between them, and make the middle one the plan you most want people to choose. Members sort themselves by how often they come and what they value. A basic plan (off-peak or limited visits), a standard plan (full access) and a premium plan (priority booking, guest passes, extras that cost you little) cover most gyms.",
          "Annual prepay and intro offers are tools, not defaults. A modest discount for paying a year up front improves cash flow and retention, but it creates a refund obligation and a pressure to give refunds, so write the terms before you offer it. Intro offers such as a first month at a lower price bring in members who are price-driven, so pair them with a strong first-90-days plan.",
          "Change prices carefully. Apply new prices to new members first, give existing members written notice and avoid changing more than once a year. If you add a plan, keep it hidden until you are ready and publish it when you are.",
          `${BRAND} lets you set prices, billing type and visibility for each plan, and member signup opens once a plan is live. A plan you are testing can stay hidden until you decide.`,
        ],
        charts: [{ kind: "stacked", title: "Share of members and share of revenue, by plan", unit: "%", series: ["Basic", "Standard", "Premium"], rows: [{ label: "Members", values: [45, 40, 15] }, { label: "Revenue", values: [32.4, 43.2, 24.3] }], caption: `${MODEL} 100 members: 45 at $40, 40 at $60, 15 at $90. Revenue $5,550.` }] },

      { id: "sales", heading: "How do you turn enquiries into members?",
        body: [
          "Most gyms lose more people between enquiry and first visit than anywhere else. The fix is rarely more leads. It is speed and simplicity: reply quickly, offer one clear next step and make the trial easy to book.",
          "Map your funnel: enquiries, replies, trial visits and joined members. Count them for one month. In a typical example of 200 enquiries, 120 get a reply, 60 come for a trial and 24 join, which is 12% end to end. Notice that 80 enquiries never got a reply. That is the cheapest step to fix.",
          "Reply the same day, even if only to offer two times for a trial. Book the trial at the moment of replying, not in a later message. Send a reminder the evening before. After the trial, follow up the next day with a plan, a price and a way to join in one step.",
          "Make joining easy. Share your gym code and a direct link to your plans, so a new member can choose a plan and pay from their phone. Every extra step in joining loses people.",
        ],
        list: ["Reply within hours, not days.", "Offer two specific trial times, not 'whenever suits'.", "Confirm the trial the evening before.", "Follow up the day after with one clear offer.", "Record why people did not join, in one line, every time."],
        charts: [{ kind: "bars", title: "People reaching each step in one month", unit: "n", rows: [{ label: "Enquiries", value: 200 }, { label: "Replied to", value: 120 }, { label: "Trial visit", value: 60 }, { label: "Joined", value: 24 }], caption: `${MODEL} Reply 60%, trial 50%, join 40%.` }] },

      { id: "onboarding", heading: "What should the first 90 days of every member look like?",
        body: [
          "Most members who leave decide in the first 90 days. They have not built a routine yet, so each missed week makes the next one easier to skip. Your job in those weeks is to build the habit, not to sell more.",
          "Treat the first visit as the most important one. Greet the person by name, show them around, set one small goal and book their second visit before they leave. A second visit within a week matters more than any welcome gift.",
          "Then watch attendance. The earliest warning of a member leaving is a missed week, weeks before a cancellation. Reach out after the first missed week with a specific suggestion, such as a class and a time, not a generic message.",
          "At 30 days, check in on the goal. At 60 to 90 days, if attendance has dropped, offer a pause or a plan change before the member asks to cancel. This costs you a few months of fees at worst and keeps the relationship.",
        ],
        table: { head: ["When", "What you do", "Why"], rows: [["Day 0", "Welcome, tour, one goal, book visit two", "Anchor the habit"], ["Day 3", "Short message: how did the first session go?", "Catch problems early"], ["End of week 1", "If no second visit, personal note with a class", "First missed week is the key signal"], ["Weeks 2–3", "Invite to a class with a coach they have met", "Belonging beats discounts"], ["Day 30", "Goal check-in, review attendance", "Show progress"], ["Days 60–90", "If attendance dropped, offer pause or plan change", "Keep the member"]] } },

      { id: "retention", heading: "How do you keep members after the first 90 days?",
        body: [
          "After the first quarter, retention is about relevance and low friction. Members stay when the gym keeps fitting their life, and leave when it stops.",
          "Give people options. Let members pause or change plans from the app, and make the rules simple. A pause is cheaper than a cancellation, and members who pause come back far more often than members who cancel.",
          "Watch for drift. Members whose visits halve over a month are at risk. Reach out personally, ask what changed and offer something that fits: a different class time, a trial of another class or a pause.",
          "Win back leavers. Ask every cancelling member for a one-line reason. Keep a list and contact people a few months later with something relevant: a new class, a changed schedule or a returning-member offer. A small share will return, and the reasons you collect show you what to fix.",
          "Track one number above all: the share of each month's new members still active at 90 days. If it rises, your onboarding is working, even before total churn changes.",
        ],
        charts: [{ kind: "line", title: "Members still active after each month (starting cohort = 100%)", unit: "%", x: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"], series: [{ name: "3% churn", values: [100, 97, 94.1, 91.3, 88.5, 85.9, 83.3, 80.8, 78.3, 76, 73.7, 71.5, 69.4] }, { name: "5% churn", values: [100, 95, 90.3, 85.7, 81.5, 77.4, 73.5, 69.8, 66.3, 63, 59.9, 56.9, 54] }, { name: "8% churn", values: [100, 92, 84.6, 77.9, 71.6, 65.9, 60.6, 55.8, 51.3, 47.2, 43.4, 39.9, 36.8] }], caption: `${MODEL} Share remaining = (1 − monthly churn)^months.` }] },
    ],
    faq: [
      { q: "How long does it take to read this handbook?", a: "About half an hour front to back. Each chapter stands alone, so you can read the ones you need first." },
      { q: "Are the numbers in this handbook real benchmarks?", a: "No. They are worked examples with stated assumptions so you can replace them with your own figures." },
      { q: "Which chapters matter most?", a: "The business model, the first 90 days and the weekly rhythm. They shape the results of everything else." },
    ],
    related: ["independent-gym-owners-guide-2027", "best-gym-management-software-2027"],
    // Chapters 7 onward live in lib/blog-handbook-2.ts and are appended below.
  },
];

// Chapters 7 onward, with the extra chapters slotted in before the 12-month plan and the checklist.
const [schedule, frontDesk, payments, people, metrics, systems, stages, plan, checklist] = HANDBOOK_PART_TWO;
HANDBOOK_POSTS[0].sections.push(schedule, frontDesk, payments, people, metrics, systems, ...HANDBOOK_PART_THREE, stages, plan, checklist);
