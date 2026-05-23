import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const summarySchema = z.object({
  wins: z.string().optional().default(""),
  losses: z.string().optional().default(""),
  forecastNextWeek: z.coerce.number().min(0).default(0),
  forecastContext: z.string().optional().default(""),
  supportNeeded: z.string().optional().default(""),
});

function parseWeekEnding(str: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const d = new Date(str + "T00:00:00.000Z");
  if (isNaN(d.getTime())) return null;
  return d;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ weekEnding: string }> }) {
  const user = await requireRep();
  const { weekEnding: weekEndingStr } = await params;
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") ?? user.id;

  if (userId !== user.id && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const weekEnding = parseWeekEnding(weekEndingStr);
  if (!weekEnding) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

  // Get or return null for the narrative summary
  const summary = await prisma.weeklySummary.findUnique({
    where: { userId_weekEnding: { userId, weekEnding } },
  });

  // Aggregate daily log totals for this week
  const logs = await prisma.dailyLog.findMany({
    where: { userId, weekEnding },
  });

  const totals = logs.reduce(
    (acc, log) => ({
      callsMade: acc.callsMade + log.callsMade,
      meetingsHeld: acc.meetingsHeld + log.meetingsHeld,
      newLeads: acc.newLeads + log.newLeads,
      proposalsSent: acc.proposalsSent + log.proposalsSent,
      dealsClosedCount: acc.dealsClosedCount + log.dealsClosedCount,
      revenueClosed: acc.revenueClosed + log.revenueClosed,
    }),
    { callsMade: 0, meetingsHeld: 0, newLeads: 0, proposalsSent: 0, dealsClosedCount: 0, revenueClosed: 0 }
  );

  const conversion = totals.proposalsSent > 0
    ? Math.round((totals.dealsClosedCount / totals.proposalsSent) * 100)
    : null;
  const avgDealSize = totals.dealsClosedCount > 0
    ? Math.round(totals.revenueClosed / totals.dealsClosedCount)
    : null;

  // Top 5 open deals
  const topDeals = await prisma.deal.findMany({
    where: {
      ownerId: userId,
      stage: { in: ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION"] },
    },
    orderBy: { expectedCloseDate: "asc" },
    take: 5,
  });

  return NextResponse.json({
    summary,
    totals: { ...totals, conversion, avgDealSize },
    topDeals: topDeals.map((d) => ({
      ...d,
      weightedValue: Math.round((d.dealValue * d.probability) / 100),
    })),
  });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ weekEnding: string }> }) {
  const user = await requireRep();
  const { weekEnding: weekEndingStr } = await params;

  const weekEnding = parseWeekEnding(weekEndingStr);
  if (!weekEnding) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

  const body = await req.json();
  const parsed = summarySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const summary = await prisma.weeklySummary.upsert({
    where: { userId_weekEnding: { userId: user.id, weekEnding } },
    create: { userId: user.id, weekEnding, ...parsed.data },
    update: parsed.data,
  });

  return NextResponse.json(summary);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ weekEnding: string }> }) {
  // Submit the summary (set submittedAt)
  const user = await requireRep();
  const { weekEnding: weekEndingStr } = await params;

  const weekEnding = parseWeekEnding(weekEndingStr);
  if (!weekEnding) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

  const body = await req.json();
  // action=submit
  if (body.action === "submit") {
    const summary = await prisma.weeklySummary.upsert({
      where: { userId_weekEnding: { userId: user.id, weekEnding } },
      create: { userId: user.id, weekEnding, submittedAt: new Date() },
      update: { submittedAt: new Date() },
    });
    return NextResponse.json(summary);
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
