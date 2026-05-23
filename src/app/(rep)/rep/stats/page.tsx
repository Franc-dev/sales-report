import { requireRep, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWeekEnding } from "@/lib/derived";
import { WeeklySummaryClient } from "./weekly-summary-client";
import { redirect } from "next/navigation";

export default async function WeeklySummaryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const weekEnding = getWeekEnding(today);

  const [logs, deals] = await Promise.all([
    prisma.dailyLog.findMany({
      where: { userId: user.id, weekEnding },
      orderBy: { date: "asc" },
    }),
    prisma.deal.findMany({
      where: { ownerId: user.id },
      orderBy: { dealValue: "desc" },
    }),
  ]);

  const totals = logs.reduce(
    (acc, log) => ({
      calls: acc.calls + log.callsMade,
      meetings: acc.meetings + log.meetingsHeld,
      leads: acc.leads + log.newLeads,
      proposals: acc.proposals + log.proposalsSent,
      dealsClosed: acc.dealsClosed + log.dealsClosedCount,
      revenue: acc.revenue + log.revenueClosed,
    }),
    { calls: 0, meetings: 0, leads: 0, proposals: 0, dealsClosed: 0, revenue: 0 }
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Weekly Summary</h1>
        <p className="text-sm text-muted-foreground mt-1">Review your activity, wins, and losses for the week.</p>
      </div>
      <WeeklySummaryClient totals={totals} deals={deals} />
    </div>
  );
}
