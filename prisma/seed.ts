import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SALES_REPS = [
  { name: "John Mwangi", email: "john.mwangi@mitsumi.co.ke", revenueTarget: 500000, callsTarget: 200, meetingsTarget: 40 },
  { name: "Mary Achieng", email: "mary.achieng@mitsumi.co.ke", revenueTarget: 500000, callsTarget: 200, meetingsTarget: 40 },
  { name: "Peter Kamau", email: "peter.kamau@mitsumi.co.ke", revenueTarget: 400000, callsTarget: 180, meetingsTarget: 35 },
];

// Partners per East African country (realistic companies)
const PARTNERS_BY_COUNTRY = {
  KENYA: [
    { name: "Safaricom PLC", notes: "Telecoms — largest mobile operator in Kenya" },
    { name: "Kenya Commercial Bank", notes: "Banking & financial services" },
    { name: "Equity Bank Kenya", notes: "Retail banking" },
    { name: "Naivas Supermarket", notes: "FMCG retail chain" },
    { name: "East African Breweries Ltd", notes: "Beverages & spirits manufacturing" },
    { name: "Kenya Power & Lighting", notes: "Utility & energy" },
  ],
  UGANDA: [
    { name: "MTN Uganda", notes: "Mobile telecoms" },
    { name: "Stanbic Bank Uganda", notes: "Corporate & retail banking" },
    { name: "Airtel Uganda", notes: "Telecoms" },
    { name: "Uganda Breweries Ltd", notes: "Beverages" },
  ],
  TANZANIA: [
    { name: "Vodacom Tanzania", notes: "Mobile telecoms" },
    { name: "CRDB Bank Tanzania", notes: "Banking" },
    { name: "Tanzania Breweries Ltd", notes: "Beverages" },
    { name: "Azam Media Group", notes: "Media & broadcasting" },
  ],
  RWANDA: [
    { name: "MTN Rwanda", notes: "Mobile telecoms" },
    { name: "Bank of Kigali", notes: "Banking" },
    { name: "Rwanda Energy Group", notes: "Utility & energy" },
  ],
  ETHIOPIA: [
    { name: "Ethio Telecom", notes: "State telecoms operator" },
    { name: "Commercial Bank of Ethiopia", notes: "Banking" },
  ],
  BURUNDI: [
    { name: "Econet Leo Burundi", notes: "Mobile telecoms" },
    { name: "Interbank Burundi", notes: "Banking" },
  ],
  SOUTH_SUDAN: [
    { name: "MTN South Sudan", notes: "Mobile telecoms" },
    { name: "Nile Commercial Bank", notes: "Banking" },
  ],
  DR_CONGO: [
    { name: "Vodacom Congo", notes: "Mobile telecoms" },
    { name: "Rawbank DRC", notes: "Corporate banking" },
  ],
} as const;

// Exchange rates: local currency units per 1 USD (May 2026 approx. mid-market)
const EXCHANGE_RATES = [
  { country: "KENYA", rateToUsd: 129.5 },
  { country: "UGANDA", rateToUsd: 3700 },
  { country: "TANZANIA", rateToUsd: 2620 },
  { country: "RWANDA", rateToUsd: 1390 },
  { country: "ETHIOPIA", rateToUsd: 144 },
  { country: "BURUNDI", rateToUsd: 2940 },
  { country: "SOUTH_SUDAN", rateToUsd: 1300 },
  { country: "DR_CONGO", rateToUsd: 2800 },
] as const;

const ACCOUNTS = [
  "Safaricom PLC", "KCB Bank Group", "Equity Bank", "Co-operative Bank",
  "Kenya Power", "EABL", "Airtel Kenya", "Telkom Kenya",
  "Nation Media Group", "Standard Media Group", "Britam Holdings",
  "Jubilee Insurance", "Sanlam Kenya", "CIC Insurance",
  "Naivas Supermarket", "Tuskys", "Carrefour Kenya",
  "Java House", "KFC Kenya",
];

const CONTACTS = [
  "James Ochieng", "Grace Wanjiku", "David Kiprop", "Faith Njeri",
  "Samuel Mutua", "Esther Akinyi", "Patrick Mwangi", "Diana Chebet",
  "George Maina", "Phyllis Wambui", "Brian Kiprono", "Catherine Ndung'u",
];

const STAGES: string[] = ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"];
const STAGE_PROB: Record<string, number> = { LEAD: 10, QUALIFIED: 25, PROPOSAL_SENT: 50, NEGOTIATION: 75, CLOSED_WON: 100, CLOSED_LOST: 0 };

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomPick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function maybeNull<T>(value: T, nullChance = 0.4): T | null {
  return Math.random() < nullChance ? null : value;
}

function getWeekEnding(date: Date): Date {
  const d = new Date(date);
  const day = d.getUTCDay();
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  d.setUTCDate(d.getUTCDate() + daysUntilSunday);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.error("ADMIN_EMAIL env var is required");
    process.exit(1);
  }

  const password = "Admin@123";
  const passwordHash = await bcrypt.hash(password, 10);

  // Clear existing data
  console.log("Clearing existing data...");
  await prisma.weeklySummary.deleteMany();
  await prisma.dailyLog.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.partner.deleteMany();
  await prisma.exchangeRate.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.user.deleteMany();

  // Create admin
  console.log("Creating admin...");
  const admin = await prisma.user.create({
    data: {
      email: adminEmail,
      name: "Admin",
      passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
      mustChangePassword: false,
    },
  });
  console.log(`  Admin: ${admin.email}`);

  // Create sales reps
  const repPasswordHash = await bcrypt.hash("password123", 10);
  const reps: { id: string; name: string }[] = [];

  for (const rep of SALES_REPS) {
    const user = await prisma.user.create({
      data: {
        email: rep.email,
        name: rep.name,
        passwordHash: repPasswordHash,
        role: "SALES_REP",
        mustChangePassword: false,
        isActive: true,
        monthlyRevenueTarget: rep.revenueTarget,
        monthlyCallsTarget: rep.callsTarget,
        monthlyMeetingsTarget: rep.meetingsTarget,
      },
    });
    reps.push({ id: user.id, name: user.name });
    console.log(`  Rep: ${user.name} (${user.email}) — password123`);
  }

  // Seed exchange rates
  console.log("\nSeeding exchange rates...");
  for (const rate of EXCHANGE_RATES) {
    await prisma.exchangeRate.create({
      data: {
        country: rate.country,
        rateToUsd: rate.rateToUsd,
        updatedById: admin.id,
      },
    });
  }
  console.log(`  ${EXCHANGE_RATES.length} exchange rates seeded`);

  // Seed partners
  console.log("\nSeeding partners...");
  const allPartners: { id: string; country: string }[] = [];
  for (const [country, partners] of Object.entries(PARTNERS_BY_COUNTRY)) {
    for (const p of partners) {
      const partner = await prisma.partner.create({
        data: {
          name: p.name,
          country: country as keyof typeof PARTNERS_BY_COUNTRY,
          notes: p.notes,
          createdById: admin.id,
        },
      });
      allPartners.push({ id: partner.id, country });
    }
  }
  console.log(`  ${allPartners.length} partners seeded across ${Object.keys(PARTNERS_BY_COUNTRY).length} countries`);

  // Create 60 days of daily logs for each rep
  console.log("\nCreating daily logs...");
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  let logCount = 0;

  const blockerTexts = [
    "Client delayed decision due to budget approval",
    "Competitor undercut pricing by 15%",
    "System integration issues with client IT team",
    "Key decision maker on leave this week",
    "Delayed delivery from our side affecting deal",
  ];

  const priorityTexts = [
    "1. Follow up with Safaricom on proposal\n2. Prepare demo for KCB\n3. Send quotes to pending leads",
    "1. Close negotiation with Equity Bank\n2. Meet with new lead at Britam\n3. Update pipeline stages",
    "1. Call back 5 warm leads\n2. Schedule demos for 2 prospects\n3. Review weekly targets",
    "1. Finalize Co-op Bank deal\n2. Send proposals to 3 new leads\n3. Team sync on pipeline",
    "1. Follow up on outstanding quotes\n2. Prospect 3 new accounts\n3. Update CRM with notes",
  ];

  for (const rep of reps) {
    for (let daysAgo = 60; daysAgo >= 0; daysAgo--) {
      const date = new Date(today);
      date.setUTCDate(date.getUTCDate() - daysAgo);
      const dayOfWeek = date.getUTCDay();

      if (dayOfWeek === 0 || dayOfWeek === 6) continue;
      if (Math.random() > 0.85) continue;

      const weekEnding = getWeekEnding(date);
      const callsMade = randomInt(3, 15);
      const meetingsHeld = randomInt(0, 4);
      const newLeads = randomInt(0, 5);
      const proposalsSent = randomInt(0, 3);
      const dealsClosedCount = randomInt(0, 2);
      const revenueClosed = dealsClosedCount * randomInt(10000, 150000);

      // 60% chance log is linked to a partner
      const partner = Math.random() > 0.4 ? randomPick(allPartners) : null;

      await prisma.dailyLog.create({
        data: {
          userId: rep.id,
          date,
          callsMade,
          meetingsHeld,
          newLeads,
          proposalsSent,
          dealsClosedCount,
          revenueClosed,
          weekEnding,
          blockers: maybeNull(randomPick(blockerTexts), 0.8),
          prioritiesTomorrow: randomPick(priorityTexts),
          partnerId: partner?.id ?? null,
        },
      });
      logCount++;
    }
    console.log(`  ${rep.name}: ${logCount} logs`);
    logCount = 0;
  }

  // Create deals for each rep, linked to partners
  console.log("\nCreating pipeline deals...");
  let dealCount = 0;

  const nextSteps = [
    "Send proposal", "Schedule demo", "Follow up call",
    "Negotiate terms", "Send contract", "Internal review",
    "Client evaluation", "Budget approval pending",
  ];

  const notesOptions = [
    "Client interested in enterprise plan",
    "Competitive situation, need pricing flexibility",
    "Decision expected within 2 weeks",
    "Warm lead from industry conference",
    "Existing client expanding scope",
  ];

  for (const rep of reps) {
    const numDeals = randomInt(12, 18);
    for (let i = 0; i < numDeals; i++) {
      const stage = randomPick(STAGES);
      const dealValue = randomInt(1, 20) * 50000;

      const closeDate = new Date(today);
      closeDate.setUTCDate(closeDate.getUTCDate() + randomInt(-60, 90));

      // 70% of deals linked to a partner
      const partner = Math.random() > 0.3 ? randomPick(allPartners) : null;

      await prisma.deal.create({
        data: {
          ownerId: rep.id,
          account: randomPick(ACCOUNTS),
          contactPerson: randomPick(CONTACTS),
          dealValue,
          stage: stage as "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST",
          probability: STAGE_PROB[stage],
          expectedCloseDate: closeDate,
          nextStep: randomPick(nextSteps),
          notes: randomPick(notesOptions),
          closedAt: stage === "CLOSED_WON" || stage === "CLOSED_LOST" ? closeDate : null,
          partnerId: partner?.id ?? null,
        },
      });
      dealCount++;
    }
    console.log(`  ${rep.name}: ${dealCount} deals`);
    dealCount = 0;
  }

  // Create weekly summaries for each rep
  console.log("\nCreating weekly summaries...");
  let summaryCount = 0;

  const winsOptions = [
    "Closed KCB deal worth KES 350K. Client was impressed with our support SLA.",
    "Signed Equity Bank for pilot program. Expected to scale to full rollout.",
    "Renewed Safaricom contract with 20% expansion. Strong relationship.",
    "Won competitive bid against two rivals for Co-op Bank.",
    "Closed 2 deals this week — solid execution on pipeline.",
  ];

  const lossesOptions = [
    "Lost to competitor on pricing for Nairobi Hospital deal.",
    "Proposal rejected by Airtel — budget cuts this quarter.",
    "Delayed indefinitely by Kenya Power procurement freeze.",
    "Client chose cheaper alternative. Need better value proposition.",
  ];

  const supportOptions = [
    "Need pricing approval for Safaricom enterprise deal",
    "Requesting technical support for product demo next week",
    "Need help navigating KCB procurement process",
    "Would like to shadow senior rep on large deal",
    "No support needed this week",
  ];

  for (const rep of reps) {
    for (let weeksAgo = 0; weeksAgo < 8; weeksAgo++) {
      const weekEnding = new Date(today);
      weekEnding.setUTCDate(weekEnding.getUTCDate() - (weeksAgo * 7) + (6 - weekEnding.getUTCDay()));
      weekEnding.setUTCHours(0, 0, 0, 0);

      await prisma.weeklySummary.create({
        data: {
          userId: rep.id,
          weekEnding,
          wins: randomPick(winsOptions),
          losses: randomPick(lossesOptions),
          forecastNextWeek: randomInt(200000, 800000),
          forecastContext: "Pipeline review and committed deals",
          supportNeeded: randomPick(supportOptions),
          submittedAt: weekEnding < today ? weekEnding : null,
        },
      });
      summaryCount++;
    }
    console.log(`  ${rep.name}: ${summaryCount} weekly summaries`);
    summaryCount = 0;
  }

  console.log("\n=== Seed Complete ===");
  console.log(`Admin:      ${adminEmail} / Admin@123`);
  console.log(`Sales reps: password123`);
  console.log(`Partners:   ${allPartners.length} across 8 East African countries`);
  console.log(`FX Rates:   All 8 countries seeded`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
