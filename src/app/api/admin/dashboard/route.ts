import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWeekEnding } from "@/lib/derived";

function parseDate(str: string | null): Date {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    return getWeekEnding(today);
  }
  const d = new Date(str + "T00:00:00.000Z");
  return isNaN(d.getTime()) ? getWeekEnding(new Date()) : d;
}

export async function GET(req: NextRequest) {
  await requireAdmin();
  const { searchParams } = new URL(req.url);
  const weekEnding = parseDate(searchParams.get("weekEnding"));

  // Month-to-date window for target progress
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const [reps, allLogs, weekLogs, deals, blockerLogs] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SALES_REP", isActive: true },
      orderBy: { name: "asc" },
    }),
    // Month-to-date logs for target progress
    prisma.dailyLog.findMany({
      where: { date: { gte: monthStart } },
    }),
    // Week logs for performance table
    prisma.dailyLog.findMany({
      where: { weekEnding },
    }),
    // All open deals for pipeline summary
    prisma.deal.findMany({
      where: { stage: { in: ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"] } },
    }),
    // Blocker logs for the selected week
    prisma.dailyLog.findMany({
      where: { weekEnding, blockers: { not: "" } },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { date: "desc" },
    }),
  ]);

  // Per-rep weekly activity
  const repRows = reps.map((rep) => {
    const week = weekLogs.filter((l) => l.userId === rep.id);
    const month = allLogs.filter((l) => l.userId === rep.id);
    const weekTotals = week.reduce(
      (a, l) => ({
        callsMade: a.callsMade + l.callsMade,
        meetingsHeld: a.meetingsHeld + l.meetingsHeld,
        newLeads: a.newLeads + l.newLeads,
        proposalsSent: a.proposalsSent + l.proposalsSent,
        dealsClosedCount: a.dealsClosedCount + l.dealsClosedCount,
        revenueClosed: a.revenueClosed + l.revenueClosed,
      }),
      { callsMade: 0, meetingsHeld: 0, newLeads: 0, proposalsSent: 0, dealsClosedCount: 0, revenueClosed: 0 }
    );
    const monthTotals = month.reduce(
      (a, l) => ({
        callsMade: a.callsMade + l.callsMade,
        meetingsHeld: a.meetingsHeld + l.meetingsHeld,
        revenueClosed: a.revenueClosed + l.revenueClosed,
      }),
      { callsMade: 0, meetingsHeld: 0, revenueClosed: 0 }
    );
    return {
      id: rep.id,
      name: rep.name,
      weekTotals,
      monthTotals,
      targets: {
        calls: rep.monthlyCallsTarget,
        meetings: rep.monthlyMeetingsTarget,
        revenue: rep.monthlyRevenueTarget,
      },
    };
  });

  // Pipeline summary by stage
  const stageOrder = ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"];
  const pipelineByStage = stageOrder.map((stage) => {
    const stageDeals = deals.filter((d) => d.stage === stage);
    const totalValue = stageDeals.reduce((a, d) => a + d.dealValue, 0);
    const weightedValue = stageDeals.reduce((a, d) => a + Math.round((d.dealValue * d.probability) / 100), 0);
    return { stage, count: stageDeals.length, totalValue, weightedValue };
  }).filter((s) => s.count > 0);

  const blockers = blockerLogs
    .filter((l) => l.blockers && l.blockers.trim().length > 0)
    .map((l) => ({
      repId: l.user.id,
      repName: l.user.name,
      date: l.date.toISOString().slice(0, 10),
      blockers: l.blockers,
    }));

  return NextResponse.json({
    weekEnding: weekEnding.toISOString().slice(0, 10),
    repRows,
    pipelineByStage,
    blockers,
  });
}
