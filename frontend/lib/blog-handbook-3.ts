import type { Section } from "@/lib/blog";
import { BRAND } from "@/lib/site";

const MODEL = "Illustrative model. The figures come from the assumptions stated in the text, not from customer data.";

/** Chapters inserted before the closing plan and checklist. */
export const HANDBOOK_PART_THREE: Section[] = [
  { id: "marketing", heading: "How do you market a local gym without wasting money?",
    body: [
      "A gym draws its members from a few kilometres around, so marketing is local first. Before you spend anything, make sure the basics are in place: a clear page that says who the gym is for, what it offers, the plans and prices, the schedule and how to book a trial. If a stranger cannot work out what you do and what it costs in under a minute, ads will not fix that.",
      "Start with the free channels. Claim and complete your listing on the main local map and search services, with accurate name, address and phone number, the same everywhere. Add real photos, your hours and a way to book. Ask happy members for reviews at the moment they are happiest, such as after a milestone, and reply to every review, good or bad, in a calm and specific way.",
      "Referrals are usually your cheapest source of members, because people trust a friend. Make referring easy and rewarding: a free month, a guest pass or credit for both people. Tell members about it at the front desk and in the app, and record who referred whom so you can thank them and measure it.",
      "Partnerships work well for a small gym. Local businesses, schools, clubs and employers have people who want somewhere to train. Offer a short, specific deal such as a team trial class, and bring the same offer to each partner so it is easy to explain.",
      "Paid ads can help once the funnel works. Before you spend, know your numbers: how many enquiries become trials, how many trials become members and what a member is worth. If a $150 spend brings one member who contributes about $980 over their stay, it pays. If you do not know those numbers, you are guessing.",
      "Measure every channel with the same four columns: spend, enquiries, joins and months to pay back. Ask every enquiry how they heard about you and record it in one word. After a quarter, stop the channels that do not pay and put the money into the ones that do.",
    ],
    table: { head: ["Channel", "Cost", "What to watch"], rows: [["Local listing and reviews", "Time", "Review count and rating, calls and direction requests"], ["Member referrals", "A free month or credit per referral", "Referrals per 100 members, share who join"], ["Local partnerships", "Time and a trial class", "Trials from each partner, joins"], ["Paid ads", "Ad spend", "Cost per join and months to pay back"], ["Your own page", "Time", "Visits, enquiries and trial bookings"]] } },

  { id: "community", heading: "How do you build a community members do not want to leave?",
    body: [
      "People do not stay for equipment. They stay for coaches who know them, a class where someone would notice if they were missing and a feeling of belonging. That is hard for a big chain to copy and is the independent gym's real advantage.",
      "Make belonging deliberate. Introduce new members to a coach and to two regulars in their first week. Remember names. Celebrate small wins, such as a first month, a first pull-up or a hundredth visit, in person and in your member channel.",
      "Run a small number of recurring events, not a large number of one-offs. A monthly challenge, a quarterly social or a weekend workshop gives members a reason to return and something to invite a friend to. Put the dates in the schedule a month ahead.",
      "Close the loop on feedback. Ask members one simple question regularly: what would make the gym better for you? Reply to what people say, make one visible change each quarter and tell people you did it. Members who see their feedback used trust the gym more.",
      "Watch for the quiet leavers. Members who stop attending without complaining are the largest group. A short, friendly message after a missed week that suggests a specific class does more than a discount offered later.",
    ] },

  { id: "operations", heading: "What does safe, tidy day-to-day operation look like?",
    body: [
      "Good operations are boring and written down. Write opening, closing and cleaning checklists, and keep them somewhere staff can tick them off. When the same steps happen every day, small problems get caught early and new staff learn the standard from the page.",
      "For equipment, set a maintenance schedule and keep a log. Check cables, bolts, benches and floors on a fixed day. Take anything faulty out of use at once with a clear sign, and record the fault and the fix. A short log shows you what breaks often and helps with insurance questions.",
      "Prepare for emergencies before you need to. Make sure at least one trained person is on site during every opening hour, and check what first-aid and defibrillator requirements apply where you operate. Keep a first-aid kit stocked, make exits clear and have a written procedure for injuries and for closing the gym in an emergency.",
      "Record incidents the same day: what happened, who was involved, what was done and what changes as a result. Treat the record as a way to improve the gym, not as blame. If something serious happens, follow local requirements for reporting and speak to your insurer.",
      "Keep the member areas pleasant. Clean to a schedule, restock supplies before they run out and walk the floor at the busiest hour with fresh eyes. Many reasons people drift away are small and fixable.",
    ],
    list: ["Opening: lights, equipment check, till float, day's classes and cover.", "Hourly in busy periods: wipe down, restock, check the floor.", "Closing: count the drawer, lock up, log incidents and faults, set tomorrow's tasks.", "Weekly: maintenance check, deep clean of one area, review the incident log.", "Monthly: review equipment log, supplies, first-aid kit and emergency procedure."] },

  { id: "policies", heading: "Which policies and documents does a gym need?",
    body: [
      "Write down how your gym works so members and staff are not guessing. Requirements differ by place, so have a local adviser review your documents, but the topics are common.",
      "Member terms set out what a membership includes, how billing works, how to pause or cancel and what happens on a failed payment. A refund policy states when refunds are given and who approves them. A privacy notice explains what personal data you collect, why and how long you keep it. A waiver or health declaration may be needed before people use the equipment. An acceptable-use policy covers behaviour in the gym and in any member app or chat.",
      "Make documents easy to read. Plain language, short sections and a date at the top help members trust them and help you enforce them. Link them from the signup flow so members see them when they join.",
      "Keep staff in step. Make sure the front desk knows the refund, pause and failed-payment rules well enough to explain them in a sentence. Most disputes start when the desk and the document say different things.",
      "Review the set once a year. Prices change, features change and laws change. Put a review in the calendar in the same week as your annual price review.",
    ],
    table: { head: ["Document", "What it settles"], rows: [["Member terms", "What is included, billing, pauses, cancellation, failed payments"], ["Refund policy", "When refunds are given and who approves them"], ["Privacy notice", "What data you collect, why and for how long"], ["Waiver or health declaration", "Risks and responsibilities before using equipment, where required"], ["Acceptable use", "Behaviour in the gym and in member channels"]] } },

  { id: "member-app", heading: "How should you use a member app and member messages?",
    body: [
      "A member app earns its place by removing messages to your front desk. When members can book a class, pay, pause or change a plan and see their bookings themselves, the desk is free for the people standing in front of it.",
      `${BRAND} has a member app for iOS and Android. Members can book classes, pause or change their plan and belong to more than one gym. Present the app at the first visit, help the new member install it and book their next class in it before they leave.`,
      "Set rules for messages. Decide what you send and when: a booking confirmation, a reminder the evening before a trial, a note after a missed week and a small number of announcements. Every extra message costs attention, so send fewer and make each one useful.",
      "Write like a person. A message that names the member and the class and offers one simple next step gets answered. A generic broadcast gets muted.",
    ] },

  { id: "second-location", heading: "When and how should you open a second location?",
    body: [
      "Open a second location when the first runs well without you, not when it is struggling. Signs you are ready: the first gym is comfortably above break-even, the weekly rhythm runs without you in the room, you have a manager you trust and you have a cash reserve that survives the new site's slow start.",
      "Treat the second site as a new gym with a head start, not a copy. It has its own neighbourhood, its own members and its own slow months. Build its budget and break-even number from scratch, and expect the first months to cost more than you hope.",
      "Keep the books separate. Each location needs its own records of members, payments and staff, with a single place where you can see both. Each manager should see only their own site's money, and permissions should follow the role assigned at each location.",
      `In ${BRAND}, each gym is its own space, and an owner switches between them from the workspace menu. Each keeps its own records, and a person's permissions follow the role assigned to them there.`,
      "Hold the standards. Write down what makes your gym yours: how members are greeted, how classes run, how cash is counted. A second site that follows the same checklists will feel like the same gym.",
    ] },


  { id: "templates", heading: "What should you actually say to members? Message templates",
    body: [
      "Most gyms know they should follow up and then do not, because writing the message is the hard part. Keep a short set of templates and personalise the first line. A message that names the member and offers one specific next step gets answered. A broadcast gets muted. Change the wording to sound like you.",
      "Each template below has one job, one ask and no more than a few sentences. Send them from a person's name, not from the gym, and reply to every answer.",
    ],
    table: { head: ["Moment", "Template"], rows: [
      ["Enquiry reply (same day)", "Hi [name], thanks for getting in touch. I can show you around this week. Would [day, time] or [day, time] suit you for a free trial class?"],
      ["Trial reminder (evening before)", "Hi [name], looking forward to seeing you tomorrow at [time]. Come five minutes early and ask for [coach]."],
      ["After the trial (next day)", "Hi [name], great to have you yesterday. Our [plan] is [price] a month and you can join here: [link]. Happy to answer any questions."],
      ["After the first visit (day 3)", "Hi [name], how did your first session feel? If you tell me what you liked, I will suggest your next class."],
      ["First missed week", "Hi [name], we have not seen you this week. [Class] on [day] is a good one to ease back in. Want me to save you a spot?"],
      ["Pause offer", "Hi [name], if life is busy right now, you can pause your plan for up to [length] and pick it up again when you are ready. Just reply and I will set it up."],
      ["Win-back (a few months later)", "Hi [name], we have added [new class or time] since you were last here. Your first week back is on us if you would like to try it."],
      ["Referral ask (after a milestone)", "Congratulations on your first month, [name]. If a friend would like to try the gym, send them our way and you both get [reward]."],
      ["Failed payment (first notice)", "Hi [name], your latest payment did not go through. You can update your card here: [link]. Let me know if you need help."],
    ] } },

  { id: "calendar", heading: "What should you do each month of the year?",
    body: [
      "A calendar turns good intentions into habits. Use the one below as a starting frame and move things to match your own seasons. The point is that every month has a short list of jobs, so nothing important waits for a quiet moment that never comes.",
      "Notice the pattern. Preparation comes before each wave of new joiners, retention work comes right after it and housekeeping such as policies, prices and payroll reviews goes in the quieter months.",
    ],
    table: { head: ["Month", "Main jobs"], rows: [
      ["January", "Run onboarding at full strength for the wave of new members, add class capacity, track the 90-day active share for this cohort"],
      ["February", "Follow up every new member's first missed week, review fill rates, fix the funnel's weakest step"],
      ["March", "Review January's cohort at 60 days, offer pauses before cancellations, review quarter one's five numbers"],
      ["April", "Annual review of policies and documents, check insurance and licences, refresh your local listing"],
      ["May", "Plan summer: schedule changes, holiday cover, pause policy reminder, build or top up the cash reserve"],
      ["June", "Review payroll and staff cost ratio, hold a team feedback round, plan hiring for the autumn"],
      ["July", "Quiet-month projects: refresh the space, retrain staff, test a new class, run a referral push"],
      ["August", "Prepare for the autumn wave: founding offers, partnerships, trial days, update photos and schedule"],
      ["September", "Run onboarding for the second wave, add capacity, brief new trainers"],
      ["October", "Review quarter three, check the 90-day share for September's cohort, annual price review notices if needed"],
      ["November", "Plan the January push: offers, capacity, hiring and cash; confirm year-end paperwork"],
      ["December", "Close the year: reconcile accounts, review every number, write next year's plan and thank members and staff"],
    ] } },

  { id: "mistakes", heading: "What mistakes do independent gym owners make most?",
    body: ["Most of these are easy to avoid once you know them."],
    list: [
      "Chasing new leads while the enquiries you already have go unanswered.",
      "Treating the first visit as a formality instead of the most important visit.",
      "Waiting for cancellation requests instead of reaching out after a missed week.",
      "Discounting to keep members instead of offering a pause or a plan change.",
      "Mixing member payments, software fees and staff pay in one set of books.",
      "Counting the till weekly or monthly instead of nightly.",
      "Setting prices once and never reviewing them, or changing them without notice.",
      "Paying staff from memory instead of a reviewed, locked run.",
      "Adding classes by feel instead of looking at fill rates and waitlists.",
      "Using a long feature list as the reason to buy software instead of a weighted checklist.",
      "Skipping the side-by-side period when switching systems.",
      "Giving everyone full access instead of the least access their job needs.",
      "Dropping the weekly review when the gym gets busy.",
      "Opening a second location before the first runs without you.",
      "Treating this year's seasonal surge as normal income and running short in the quiet months.",
    ] },

  { id: "glossary", heading: "What do the terms in this handbook mean?",
    body: ["Short definitions, so everyone on your team uses the same words."],
    table: { head: ["Term", "Meaning"], rows: [["Active member", "Someone currently paying or on a live plan"], ["Churn", "The share of members who leave in a month"], ["Contribution", "Price minus the cost that grows with each member"], ["Break-even", "The member count where revenue first covers all costs"], ["Fill rate", "Bookings divided by capacity for a class"], ["Waitlist", "People waiting for a spot in a full class"], ["Reconciliation", "Checking that two sets of records for the same money agree"], ["Payroll run", "One period's pay, reviewed, adjusted with notes and locked"], ["Audit log", "A record of changes and sensitive views, with who and when"], ["Cohort", "A group of members who joined in the same period"]] },
    charts: [{ kind: "stacked", title: "A balanced week for a gym owner (hours)", unit: "n", series: ["Members and sales", "Money and admin", "Team and schedule", "Improving the gym"], rows: [{ label: "Hours", values: [10, 6, 8, 4] }], caption: `${MODEL} A starting point for planning your own week.` }] },
];
