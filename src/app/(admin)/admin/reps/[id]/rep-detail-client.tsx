"use client";

import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { InlineSpinner } from "@/components/ui/spinner";
import { useCurrency } from "@/lib/currency";

type DealStage = "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";

interface DailyLog {
  id: string;
  date: string;
  callsMade: number;
  meetingsHeld: number;
  newLeads: number;
  proposalsSent: number;
  dealsClosedCount: number;
  revenueClosed: number;
  blockers: string | null;
  prioritiesTomorrow: string | null;
}

interface Deal {
  id: string;
  account: string;
  contactPerson: string | null;
  dealValue: number;
  stage: DealStage;
  probability: number;
  expectedCloseDate: string | null;
  nextStep: string | null;
  notes: string | null;
}

interface WeeklySummary {
  wins: string | null;
  losses: string | null;
  forecastNextWeek: number;
  forecastContext: string | null;
  supportNeeded: string | null;
  submittedAt: string | null;
}

interface RepDetailData {
  rep: { id: string; name: string };
  dailyLogs: DailyLog[];
  deals: Deal[];
  weeklySummary: WeeklySummary | null;
}

const STAGE_LABELS: Record<DealStage, string> = {
  LEAD: "Lead", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal Sent",
  NEGOTIATION: "Negotiation", CLOSED_WON: "Closed Won", CLOSED_LOST: "Closed Lost",
};
const STAGE_BADGE: Record<DealStage, "muted" | "primary" | "accent" | "secondary" | "destructive"> = {
  LEAD: "muted", QUALIFIED: "primary", PROPOSAL_SENT: "primary",
  NEGOTIATION: "accent", CLOSED_WON: "secondary", CLOSED_LOST: "destructive",
};

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-base font-semibold text-foreground mb-3">{children}</h2>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border border-border bg-card p-4">
      <p className="text-2xl font-bold font-mono text-foreground">{value}</p>
      <p className="text-xs uppercase font-medium text-muted-foreground mt-1">{label}</p>
    </div>
  );
}

export function RepDetailClient({
  repId,
  defaultWeekEnding,
}: {
  repId: string;
  defaultWeekEnding: string;
}) {
  const [weekEnding, setWeekEnding] = useState(defaultWeekEnding);
  const [data, setData] = useState<RepDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const { format } = useCurrency();

  const fetch_ = useCallback(async (we: string) => {
    setLoading(true);
    const res = await fetch(`/api/admin/dashboard/rep-detail?repId=${repId}&weekEnding=${we}`);
    setData(await res.json());
    setLoading(false);
  }, [repId]);

  useEffect(() => { fetch_(weekEnding); }, [weekEnding, fetch_]);

  const displayWeek = new Date(weekEnding + "T00:00:00.000Z").toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  if (loading) return <InlineSpinner text="Loading rep data..." />;
  if (!data) return null;

  const { dailyLogs, deals, weeklySummary } = data;

  const weekTotals = dailyLogs.reduce(
    (acc, l) => ({
      calls: acc.calls + l.callsMade,
      meetings: acc.meetings + l.meetingsHeld,
      leads: acc.leads + l.newLeads,
      proposals: acc.proposals + l.proposalsSent,
      closed: acc.closed + l.dealsClosedCount,
      revenue: acc.revenue + l.revenueClosed,
    }),
    { calls: 0, meetings: 0, leads: 0, proposals: 0, closed: 0, revenue: 0 }
  );

  const openDeals = deals.filter((d) => !["CLOSED_WON", "CLOSED_LOST"].includes(d.stage));
  const closedDeals = deals.filter((d) => ["CLOSED_WON", "CLOSED_LOST"].includes(d.stage));

  return (
    <div className="space-y-8">
      {/* Week selector */}
      <div className="flex items-center gap-3">
        <label htmlFor="weekEnding" className="text-sm text-muted-foreground">Week ending</label>
        <input
          id="weekEnding"
          type="date"
          value={weekEnding}
          onChange={(e) => setWeekEnding(e.target.value)}
          className="h-8 px-2 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
        />
      </div>

      {/* Week activity totals */}
      <div>
        <SectionHeader>Week of {displayWeek}</SectionHeader>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-px bg-border border border-border">
          <StatBox label="Calls" value={weekTotals.calls} />
          <StatBox label="Meetings" value={weekTotals.meetings} />
          <StatBox label="Leads" value={weekTotals.leads} />
          <StatBox label="Proposals" value={weekTotals.proposals} />
          <StatBox label="Deals Closed" value={weekTotals.closed} />
          <StatBox label="Revenue (USD)" value={format(weekTotals.revenue)} />
        </div>
      </div>

      {/* Daily logs for this week */}
      <div>
        <SectionHeader>Daily Log — {displayWeek}</SectionHeader>
        {dailyLogs.length === 0 ? (
          <div className="border border-border bg-card">
            <p className="px-6 py-8 text-sm text-muted-foreground">No daily logs submitted for this week.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto border border-border bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Date</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Calls</th>
                    <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Mtgs</th>
                    <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Leads</th>
                    <th className="hidden md:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Props</th>
                    <th className="hidden md:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Closed</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Revenue (USD)</th>
                    <th className="hidden lg:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Blockers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {dailyLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-muted/30">
                      <td className="px-4 py-2.5 text-foreground font-medium">
                        {new Date(log.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">{log.callsMade}</td>
                      <td className="hidden sm:table-cell px-4 py-2.5 text-right font-mono">{log.meetingsHeld}</td>
                      <td className="hidden sm:table-cell px-4 py-2.5 text-right font-mono">{log.newLeads}</td>
                      <td className="hidden md:table-cell px-4 py-2.5 text-right font-mono">{log.proposalsSent}</td>
                      <td className="hidden md:table-cell px-4 py-2.5 text-right font-mono">{log.dealsClosedCount}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{format(log.revenueClosed)}</td>
                      <td className="hidden lg:table-cell px-4 py-2.5 text-sm text-muted-foreground max-w-[200px]">
                        {log.blockers ? (
                          <span className="border-l-2 border-accent pl-2 text-foreground">{log.blockers}</span>
                        ) : (
                          <span className="text-muted-foreground/50">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Weekly summary narrative */}
      <div>
        <SectionHeader>
          Weekly Summary
          {weeklySummary?.submittedAt && (
            <span className="ml-2 text-xs font-normal text-secondary">
              Submitted {new Date(weeklySummary.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
          )}
        </SectionHeader>
        {!weeklySummary ? (
          <div className="border border-border bg-card px-6 py-8 text-sm text-muted-foreground">
            Not submitted for this week.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: "Wins This Week", value: weeklySummary.wins },
              { label: "Losses This Week", value: weeklySummary.losses },
              { label: "Support Needed", value: weeklySummary.supportNeeded },
              { label: "Forecast Next Week (USD)", value: weeklySummary.forecastNextWeek
                  ? `${format(weeklySummary.forecastNextWeek)} — ${weeklySummary.forecastContext || ""}`
                  : null },
            ].map(({ label, value }) => (
              <div key={label} className="border border-border bg-card p-5">
                <p className="text-xs font-medium uppercase text-muted-foreground mb-2">{label}</p>
                <p className="text-sm text-foreground whitespace-pre-wrap">{value || <span className="text-muted-foreground">—</span>}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pipeline */}
      <div>
        <SectionHeader>Pipeline — {openDeals.length} open, {closedDeals.length} closed</SectionHeader>
        {deals.length === 0 ? (
          <div className="border border-border bg-card">
            <p className="px-6 py-8 text-sm text-muted-foreground">No deals in pipeline.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto border border-border bg-card">
              <table className="w-full text-sm min-w-[600px]">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Account</th>
                    <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Stage</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Value (USD)</th>
                    <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Weighted</th>
                    <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Expected Close</th>
                    <th className="hidden lg:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Next Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {deals.map((deal) => {
                    const weighted = Math.round((deal.dealValue * deal.probability) / 100);
                    return (
                      <tr key={deal.id} className="hover:bg-muted/30">
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-foreground">{deal.account}</p>
                          {deal.contactPerson && <p className="text-xs text-muted-foreground">{deal.contactPerson}</p>}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge variant={STAGE_BADGE[deal.stage]}>{STAGE_LABELS[deal.stage]}</Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono">{format(deal.dealValue)}</td>
                        <td className="hidden sm:table-cell px-4 py-2.5 text-right font-mono text-muted-foreground">{format(weighted)}</td>
                        <td className="hidden md:table-cell px-4 py-2.5 text-muted-foreground">
                          {deal.expectedCloseDate
                            ? new Date(deal.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
                            : "—"}
                        </td>
                        <td className="hidden lg:table-cell px-4 py-2.5 text-muted-foreground text-xs max-w-[180px] truncate">
                          {deal.nextStep || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
