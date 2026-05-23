import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { LeadDetailButton } from "./lead-detail-button";
import { DealFilesButton } from "./deal-files-button";

function getDayList(): Date[] {
  const days: Date[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    days.push(d);
  }
  return days;
}

export default async function DailyLogListPage() {
  const user = await requireRep();

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setUTCHours(0, 0, 0, 0);
  thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 29);

  const logs = await prisma.dailyLog.findMany({
    where: { userId: user.id, date: { gte: thirtyDaysAgo } },
    orderBy: { date: "desc" },
  });

  const logMap = new Map(logs.map((l) => [l.date.toISOString().slice(0, 10), l]));

  const allClosedDealIds = logs
    .flatMap((l) => {
      if (!l.closedDealIds) return [];
      try { return JSON.parse(l.closedDealIds) as string[]; } catch { return []; }
    });

  const dealMap = new Map<string, { id: string; account: string; attachmentName: string | null }>();
  if (allClosedDealIds.length > 0) {
    const deals = await prisma.deal.findMany({
      where: { id: { in: allClosedDealIds } },
      select: { id: true, account: true, attachmentName: true },
    });
    for (const d of deals) dealMap.set(d.id, d);
  }

  const days = getDayList();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-foreground">Daily Log</h1>
        <Link
          href={`/rep/daily-log/${new Date().toISOString().slice(0, 10)}`}
          className="inline-flex items-center h-8 px-3 bg-primary text-primary-foreground border border-border text-sm font-medium hover:opacity-90 w-fit"
        >
          + New Entry
        </Link>
      </div>
      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted border-b border-border">
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground whitespace-nowrap">Date</th>
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Status</th>
              <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono whitespace-nowrap">Calls</th>
              <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono whitespace-nowrap">Meetings</th>
              <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono whitespace-nowrap">Proposals</th>
              <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground whitespace-nowrap">Lead</th>
              <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground whitespace-nowrap">File</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => {
              const dateStr = day.toISOString().slice(0, 10);
              const log = logMap.get(dateStr);
              const isWeekend = day.getUTCDay() === 0;
              const weekday = day.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
              const displayDate = day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

              let closedDeals: { id: string; account: string; attachmentName: string | null }[] = [];
              if (log?.closedDealIds) {
                try {
                  const ids = JSON.parse(log.closedDealIds) as string[];
                  closedDeals = ids.map((id) => dealMap.get(id)).filter((d): d is { id: string; account: string; attachmentName: string | null } => !!d);
                } catch {}
              }

              return (
                <tr
                  key={dateStr}
                  className={`border-b border-border ${isWeekend ? "bg-muted/40" : "hover:bg-muted/30"}`}
                >
                  <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                    <span className="text-muted-foreground text-xs mr-1">{weekday}</span>
                    {displayDate}
                  </td>
                  <td className="px-4 py-2.5">
                    {isWeekend ? (
                      <Badge variant="muted">Weekend</Badge>
                    ) : log ? (
                      <Badge variant="secondary">Submitted</Badge>
                    ) : (
                      <Badge variant="accent">Missing</Badge>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{log?.callsMade ?? "—"}</td>
                  <td className="hidden sm:table-cell px-4 py-2.5 text-right font-mono text-muted-foreground">{log?.meetingsHeld ?? "—"}</td>
                  <td className="hidden sm:table-cell px-4 py-2.5 text-right font-mono text-muted-foreground">{log?.proposalsSent ?? "—"}</td>
                  <td className="hidden md:table-cell px-4 py-2.5">
                    {log?.newLeadName ? (
                      <LeadDetailButton name={log.newLeadName} solutionName={log.newLeadSolutionName} date={dateStr} />
                    ) : "—"}
                  </td>
                  <td className="hidden md:table-cell px-4 py-2.5">
                    {closedDeals.length > 0 ? (
                      <DealFilesButton deals={closedDeals} />
                    ) : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {!isWeekend && (
                      <Link href={`/rep/daily-log/${dateStr}`} className="text-xs text-primary hover:underline">
                        {log ? "Edit" : "Log"}
                      </Link>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
