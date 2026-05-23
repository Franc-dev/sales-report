import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWeekEnding } from "@/lib/derived";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { RepDashboardCharts } from "./rep-dashboard-charts";
import { CurrencyValue } from "@/components/ui/currency-value";

export default async function RepHomePage() {
  const user = await requireRep();
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);
  const weekEnding = getWeekEnding(today);

  const [todayLog, weekLogs, topDeals] = await Promise.all([
    prisma.dailyLog.findUnique({
      where: { userId_date: { userId: user.id, date: today } },
    }),
    prisma.dailyLog.findMany({
      where: { userId: user.id, weekEnding },
    }),
    prisma.deal.findMany({
      where: {
        ownerId: user.id,
        stage: { in: ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION"] },
      },
      orderBy: { expectedCloseDate: "asc" },
      take: 5,
    }),
  ]);

  const weekTotals = weekLogs.reduce(
    (acc, log) => ({
      callsMade: acc.callsMade + log.callsMade,
      meetingsHeld: acc.meetingsHeld + log.meetingsHeld,
      dealsClosedCount: acc.dealsClosedCount + log.dealsClosedCount,
      revenueClosed: acc.revenueClosed + log.revenueClosed,
    }),
    { callsMade: 0, meetingsHeld: 0, dealsClosedCount: 0, revenueClosed: 0 }
  );

  const isWeekend = today.getUTCDay() === 0 || today.getUTCDay() === 6;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-foreground mb-1">Welcome, {user.name}</h1>
        <p className="text-sm text-muted-foreground">
          {today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}
        </p>
      </div>

      {/* Today's log status */}
      <div className="border border-border bg-card p-6">
        <p className="text-xs font-medium uppercase text-muted-foreground mb-3">Today&apos;s Log</p>
        {isWeekend ? (
          <p className="text-sm text-muted-foreground">It&apos;s the weekend — no log required.</p>
        ) : todayLog ? (
          <div className="flex items-center gap-3">
            <Badge variant="secondary">Submitted</Badge>
            <span className="text-sm text-muted-foreground">
              {todayLog.updatedAt ? `Updated ${new Date(todayLog.updatedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}` : ""}
            </span>
            <Link href={`/rep/daily-log/${todayStr}`} className="text-xs text-primary hover:underline ml-2">Edit</Link>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Badge variant="accent">Missing</Badge>
            <Link
              href={`/rep/daily-log/${todayStr}`}
              className="inline-flex items-center h-8 px-3 bg-primary text-primary-foreground border border-border text-sm font-medium hover:opacity-90"
            >
              Log now
            </Link>
          </div>
        )}
      </div>

      {/* This week stats */}
      <div className="border border-border bg-card p-6">
        <p className="text-xs font-medium uppercase text-muted-foreground mb-4">This Week So Far</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Calls", value: weekTotals.callsMade, target: user.monthlyCallsTarget, rawValue: weekTotals.callsMade },
            { label: "Meetings", value: weekTotals.meetingsHeld, target: user.monthlyMeetingsTarget, rawValue: weekTotals.meetingsHeld },
            { label: "Deals Closed", value: weekTotals.dealsClosedCount, target: null, rawValue: weekTotals.dealsClosedCount },
            { label: "Revenue (USD)", value: <CurrencyValue value={weekTotals.revenueClosed} />, target: user.monthlyRevenueTarget, rawValue: weekTotals.revenueClosed },
          ].map(({ label, value, target, rawValue }) => (
            <div key={label}>
              <p className="text-2xl font-bold font-mono text-foreground">{value}</p>
              <p className="text-xs uppercase font-medium text-muted-foreground mt-1">{label}</p>
              {target ? (
                <div className="mt-2">
                  <div className="h-1 bg-muted">
                    <div
                      className="h-1 bg-primary transition-all"
                      style={{ width: `${Math.min(100, Math.round((rawValue / target) * 100))}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">target: <CurrencyValue value={target} /></p>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      {/* Charts */}
      <RepDashboardCharts 
        data={[
          { name: "Calls", actual: weekTotals.callsMade, target: user.monthlyCallsTarget },
          { name: "Meetings", actual: weekTotals.meetingsHeld, target: user.monthlyMeetingsTarget },
          { name: "Deals Closed", actual: weekTotals.dealsClosedCount, target: 0 },
        ]} 
      />

      {/* Top open deals */}
      {topDeals.length > 0 && (
        <div className="border border-border bg-card">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-foreground mb-3">Top Open Deals</h2>
            <Link href="/rep/pipeline" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted border-b border-border">
                  <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground uppercase">Account</th>
                  <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground uppercase font-mono">Value</th>
                  <th className="hidden md:table-cell text-left px-4 py-2 text-xs font-medium text-muted-foreground uppercase">Next Step</th>
                  <th className="hidden md:table-cell text-left px-4 py-2 text-xs font-medium text-muted-foreground uppercase">Expected Close</th>
                </tr>
              </thead>
              <tbody>
                {topDeals.map((deal) => (
                  <tr key={deal.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-2.5 font-medium">{deal.account}</td>
                    <td className="px-4 py-2.5 text-right font-mono"><CurrencyValue value={deal.dealValue} /></td>
                    <td className="hidden md:table-cell px-4 py-2.5 text-muted-foreground max-w-40 truncate">{deal.nextStep || "—"}</td>
                    <td className="hidden md:table-cell px-4 py-2.5 text-muted-foreground">
                      {deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
