"use client";

import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Pagination } from "@/components/ui/pagination";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell } from "recharts";
import { X, FileDown } from "lucide-react";
import { CountryChart } from "./country-chart";
import { LocationMap, type RepLocation } from "@/components/features/location-map";
import { useCurrency } from "@/lib/currency";

type DealStage = "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";

interface RepRow {
  id: string;
  name: string;
  weekTotals: { callsMade: number; meetingsHeld: number; newLeads: number; proposalsSent: number; dealsClosedCount: number; revenueClosed: number };
  monthTotals: { callsMade: number; meetingsHeld: number; revenueClosed: number };
  targets: { calls: number; meetings: number; revenue: number };
}

interface PipelineStage {
  stage: DealStage;
  count: number;
  totalValue: number;
  weightedValue: number;
}

interface Blocker {
  repId: string;
  repName: string;
  date: string;
  blockers: string | null;
}

interface DashboardData {
  weekEnding: string;
  repRows: RepRow[];
  pipelineByStage: PipelineStage[];
  blockers: Blocker[];
}

const STAGE_LABELS: Record<DealStage, string> = {
  LEAD: "Lead", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal Sent",
  NEGOTIATION: "Negotiation", CLOSED_WON: "Closed Won", CLOSED_LOST: "Closed Lost",
};
const STAGE_BADGE: Record<DealStage, "muted" | "primary" | "accent" | "secondary" | "destructive"> = {
  LEAD: "muted", QUALIFIED: "primary", PROPOSAL_SENT: "primary",
  NEGOTIATION: "accent", CLOSED_WON: "secondary", CLOSED_LOST: "destructive",
};

function ProgressBar({ value, target }: { value: number; target: number }) {
  const { format } = useCurrency();
  if (!target) return null;
  const pct = Math.min(100, Math.round((value / target) * 100));
  const color = pct >= 100 ? "bg-secondary" : pct >= 50 ? "bg-primary" : pct >= 1 ? "bg-accent" : "bg-muted";
  return (
    <div className="mt-1">
      <div className="h-1 bg-muted w-full">
        <div className={`h-1 ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] text-muted-foreground">{pct}% of {format(target)}</span>
    </div>
  );
}

const PAGE_SIZE = 5;

interface DetailData {
  rep: { id: string; name: string } | null;
  dailyLogs: Array<{
    id: string; date: string; callsMade: number; meetingsHeld: number;
    newLeads: number; proposalsSent: number; dealsClosedCount: number;
    revenueClosed: number; blockers: string | null;
  }>;
  deals: Array<{ id: string; account: string; dealValue: number; stage: string; probability: number; createdAt: string }>;
  weeklySummary: { totalRevenue: number; totalCalls: number; totalMeetings: number; topDeals: string; notes: string } | null;
}

function DrilldownModal({ repId, repName, weekEnding, onClose }: { repId: string; repName: string; weekEnding: string; onClose: () => void }) {
  const [detail, setDetail] = useState<DetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"daily" | "deals" | "summary">("daily");
  const { format } = useCurrency();

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/dashboard/rep-detail?repId=${repId}&weekEnding=${weekEnding}`)
      .then((r) => r.json())
      .then((d) => { setDetail(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [repId, weekEnding]);

  const tabs: { key: typeof tab; label: string }[] = [
    { key: "daily", label: "Daily Logs" },
    { key: "deals", label: "Deals" },
    { key: "summary", label: "Weekly Summary" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card text-foreground border border-border w-full max-w-3xl max-h-[85vh] flex flex-col mx-4" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-bold">{repName}</h2>
            <p className="text-xs text-muted-foreground">Week of {new Date(weekEnding + "T00:00:00.000Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</p>
          </div>
          <button onClick={onClose} className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-foreground border border-border hover:bg-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border bg-muted/20">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                tab === t.key ? "bg-background text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <Spinner size="md" text="Loading details..." className="py-10" />
          ) : !detail ? (
            <p className="text-center text-muted-foreground py-10">Failed to load details.</p>
          ) : tab === "daily" ? (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="text-left px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Date</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Calls</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Mtgs</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Leads</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Props</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Closed</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {detail.dailyLogs.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">No daily logs this week.</td></tr>
                  ) : (
                    detail.dailyLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-muted/30">
                        <td className="px-3 py-2 tabular-nums">{new Date(l.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{l.callsMade}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{l.meetingsHeld}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{l.newLeads}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{l.proposalsSent}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{l.dealsClosedCount}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium">{format(l.revenueClosed)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {detail.dailyLogs.filter((l) => l.blockers).length > 0 && (
              <div className="mt-4 space-y-2">
                <h4 className="text-xs font-semibold uppercase text-muted-foreground">Blockers Reported</h4>
                {detail.dailyLogs.filter((l) => l.blockers).map((l) => (
                  <p key={l.id} className="text-sm border-l-2 border-accent pl-2">
                    <span className="font-medium">{new Date(l.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</span>: {l.blockers}
                  </p>
                ))}
              </div>
            )}
            </>
          ) : tab === "deals" ? (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="text-left px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Company</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Value</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground hidden md:table-cell">Prob.</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground">Stage</th>
                    <th className="text-right px-3 py-2 text-[10px] font-medium uppercase text-muted-foreground hidden md:table-cell">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {detail.deals.length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-8 text-muted-foreground">No deals.</td></tr>
                  ) : (
                    detail.deals.map((d) => (
                      <tr key={d.id} className="hover:bg-muted/30">
                        <td className="px-3 py-2 font-medium">{d.account}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{format(d.dealValue)}</td>
                        <td className="px-3 py-2 text-right tabular-nums hidden md:table-cell">{d.probability}%</td>
                        <td className="px-3 py-2 text-right"><Badge variant={STAGE_BADGE[d.stage as DealStage]}>{STAGE_LABELS[d.stage as DealStage]}</Badge></td>
                        <td className="px-3 py-2 text-right tabular-nums hidden md:table-cell">{new Date(d.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            </>
          ) : (
            <div className="space-y-4">
              {detail.weeklySummary ? (
                <>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="border border-border p-3 text-center">
                      <p className="text-2xl font-bold">{detail.weeklySummary.totalCalls}</p>
                      <p className="text-[10px] uppercase text-muted-foreground">Calls</p>
                    </div>
                    <div className="border border-border p-3 text-center">
                      <p className="text-2xl font-bold">{detail.weeklySummary.totalMeetings}</p>
                      <p className="text-[10px] uppercase text-muted-foreground">Meetings</p>
                    </div>
                    <div className="border border-border p-3 text-center">
                      <p className="text-2xl font-bold">{format(detail.weeklySummary.totalRevenue)}</p>
                      <p className="text-[10px] uppercase text-muted-foreground">Revenue (USD)</p>
                    </div>
                  </div>
                  {detail.weeklySummary.topDeals && (
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Top Deals</h4>
                      <p className="text-sm">{detail.weeklySummary.topDeals}</p>
                    </div>
                  )}
                  {detail.weeklySummary.notes && (
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Notes</h4>
                      <p className="text-sm">{detail.weeklySummary.notes}</p>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-center text-muted-foreground py-8">No weekly summary yet.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardClient({ defaultWeekEnding }: { defaultWeekEnding: string }) {
  const [weekEnding, setWeekEnding] = useState(defaultWeekEnding);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [perfPage, setPerfPage] = useState(1);
  const [detail, setDetail] = useState<{ open: boolean; repId: string; repName: string }>({ open: false, repId: "", repName: "" });
  const [locReps, setLocReps] = useState<RepLocation[]>([]);
  const { format } = useCurrency();

  const fetchData = useCallback(async (we: string) => {
    setLoading(true);
    const res = await fetch(`/api/admin/dashboard?weekEnding=${we}`);
    setData(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(weekEnding); }, [weekEnding, fetchData]);

  useEffect(() => {
    fetch("/api/admin/locations")
      .then((r) => r.json())
      .then(setLocReps)
      .catch(() => {});
    const interval = setInterval(() => {
      fetch("/api/admin/locations")
        .then((r) => r.json())
        .then(setLocReps)
        .catch(() => {});
    }, 30_000);
    return () => clearInterval(interval);
  }, []);

  const displayWeek = weekEnding
    ? new Date(weekEnding + "T00:00:00.000Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    : "";

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <h1 className="text-xl sm:text-2xl font-bold text-foreground">Team Dashboard</h1>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="weekEnding" className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">Week ending</label>
          <input
            id="weekEnding"
            type="date"
            value={weekEnding}
            onChange={(e) => setWeekEnding(e.target.value)}
            className="h-8 px-2 text-xs sm:text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
          />
          <a
            href="/admin/reports"
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <FileDown size={14} />
            Export
          </a>
        </div>
      </div>

      {loading ? (
        <Spinner size="lg" text="Loading dashboard..." className="py-20" />
      ) : !data ? null : (
        <>
          {/* Country Activity Drill-down Chart */}
          <CountryChart />

          {/* Live Rep Map */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-foreground">Live Rep Locations</h2>
              <a href="/admin/live-map" className="text-xs text-primary hover:underline">Full map →</a>
            </div>
            <LocationMap reps={locReps} className="h-64" />
            {locReps.length > 0 && (
              <p className="text-xs text-muted-foreground mt-1.5">
                {locReps.filter((r) => r.latitude != null).length} rep{locReps.filter((r) => r.latitude != null).length !== 1 ? "s" : ""} located
              </p>
            )}
          </div>

          {/* Performance table */}
          <div>
            <h2 className="text-base font-semibold text-foreground mb-3">Performance — Week of {displayWeek}</h2>
            <div className="border border-border bg-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Rep</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Calls</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Meetings</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono hidden sm:table-cell">Leads</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono hidden sm:table-cell">Proposals</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono hidden md:table-cell">Deals Closed</th>
                    <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.repRows.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-10 text-muted-foreground">No active reps.</td></tr>
                  ) : (
                    <>
                      {data.repRows.slice((perfPage - 1) * PAGE_SIZE, perfPage * PAGE_SIZE).map((rep) => (
                        <tr key={rep.id} className="border-b border-border hover:bg-muted/50 cursor-pointer" onClick={() => setDetail({ open: true, repId: rep.id, repName: rep.name })}>
                          <td className="px-4 py-3">
                            <span className="font-medium text-foreground">{rep.name}</span>
                            <div className="mt-1 space-y-0.5">
                              <ProgressBar value={rep.monthTotals.callsMade} target={rep.targets.calls} />
                              <ProgressBar value={rep.monthTotals.meetingsHeld} target={rep.targets.meetings} />
                              <ProgressBar value={rep.monthTotals.revenueClosed} target={rep.targets.revenue} />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono">{rep.weekTotals.callsMade}</td>
                          <td className="px-4 py-3 text-right font-mono">{rep.weekTotals.meetingsHeld}</td>
                          <td className="px-4 py-3 text-right font-mono hidden sm:table-cell">{rep.weekTotals.newLeads}</td>
                          <td className="px-4 py-3 text-right font-mono hidden sm:table-cell">{rep.weekTotals.proposalsSent}</td>
                          <td className="px-4 py-3 text-right font-mono hidden md:table-cell">{rep.weekTotals.dealsClosedCount}</td>
                          <td className="px-4 py-3 text-right font-mono">{format(rep.weekTotals.revenueClosed)}</td>
                        </tr>
                      ))}
                      {data.repRows.length > 0 && (() => {
                        const t = data.repRows.reduce(
                          (a, r) => ({
                            callsMade: a.callsMade + r.weekTotals.callsMade,
                            meetingsHeld: a.meetingsHeld + r.weekTotals.meetingsHeld,
                            newLeads: a.newLeads + r.weekTotals.newLeads,
                            proposalsSent: a.proposalsSent + r.weekTotals.proposalsSent,
                            dealsClosedCount: a.dealsClosedCount + r.weekTotals.dealsClosedCount,
                            revenueClosed: a.revenueClosed + r.weekTotals.revenueClosed,
                          }),
                          { callsMade: 0, meetingsHeld: 0, newLeads: 0, proposalsSent: 0, dealsClosedCount: 0, revenueClosed: 0 }
                        );
                        return (
                          <tr className="bg-muted border-t-2 border-border">
                            <td className="px-4 py-3 font-bold text-foreground">TEAM TOTAL</td>
                            <td className="px-4 py-3 text-right font-mono font-bold">{t.callsMade}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold">{t.meetingsHeld}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold hidden sm:table-cell">{t.newLeads}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold hidden sm:table-cell">{t.proposalsSent}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold hidden md:table-cell">{t.dealsClosedCount}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold">{format(t.revenueClosed)}</td>
                          </tr>
                        );
                      })()}
                    </>
                  )}
                </tbody>
              </table>
              <Pagination current={perfPage} total={data.repRows.length} pageSize={PAGE_SIZE} onChange={setPerfPage} />
            </div>
          </div>

          {/* Two-column layout: pipeline + blockers */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Pipeline summary */}
            <div className="lg:col-span-2">
              <h2 className="text-base font-semibold text-foreground mb-3">Pipeline Summary</h2>
              <div className="border border-border bg-card overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted border-b border-border">
                      <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Stage</th>
                      <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Deals</th>
                      <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Total Value</th>
                      <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono hidden sm:table-cell">Weighted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.pipelineByStage.length === 0 ? (
                      <tr><td colSpan={4} className="text-center py-10 text-muted-foreground">No deals yet.</td></tr>
                    ) : (
                      <>
                        {data.pipelineByStage.map((row) => (
                          <tr key={row.stage} className="border-b border-border hover:bg-muted/30">
                            <td className="px-4 py-3">
                              <Badge variant={STAGE_BADGE[row.stage as DealStage]}>{STAGE_LABELS[row.stage as DealStage]}</Badge>
                            </td>
                            <td className="px-4 py-3 text-right font-mono">{row.count}</td>
                            <td className="px-4 py-3 text-right font-mono">{format(row.totalValue)}</td>
                            <td className="px-4 py-3 text-right font-mono hidden sm:table-cell">{format(row.weightedValue)}</td>
                          </tr>
                        ))}
                        {/* Total row */}
                        <tr className="bg-muted border-t-2 border-border">
                          <td className="px-4 py-3 font-bold">TOTAL</td>
                          <td className="px-4 py-3 text-right font-mono font-bold">
                            {data.pipelineByStage.reduce((a, r) => a + r.count, 0)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold">
                            {format(data.pipelineByStage.reduce((a, r) => a + r.totalValue, 0))}
                          </td>
                            <td className="px-4 py-3 text-right font-mono font-bold hidden sm:table-cell">
                              {format(data.pipelineByStage.reduce((a, r) => a + r.weightedValue, 0))}
                            </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Blockers widget */}
            <div>
              <h2 className="text-base font-semibold text-foreground mb-3">Blockers This Week</h2>
              <div className="border border-border bg-card">
                {data.blockers.length === 0 ? (
                  <p className="px-4 py-6 text-sm text-muted-foreground">No blockers reported.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {data.blockers.map((b, i) => (
                      <li key={i} className="px-4 py-3">
                        <p className="text-xs font-medium text-foreground">{b.repName}</p>
                        <p className="text-xs text-muted-foreground mb-1">
                          {new Date(b.date + "T00:00:00.000Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
                        </p>
                        <p className="text-sm text-foreground border-l-2 border-accent pl-2">{b.blockers}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Charts */}
            <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div>
                <h2 className="text-base font-semibold text-foreground mb-3">Revenue by Rep (Month-to-Date)</h2>
                <div className="border border-border bg-card p-4 h-[300px]">
                  {data.repRows.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">No data available</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.repRows} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(value: any) => [format(value), 'USD']}
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e5e5e5' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                        <Bar dataKey="monthTotals.revenueClosed" name="Closed Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="targets.revenue" name="Target Revenue" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div>
                <h2 className="text-base font-semibold text-foreground mb-3">Pipeline Value by Stage</h2>
                <div className="border border-border bg-card p-4 h-[300px]">
                  {data.pipelineByStage.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-muted-foreground">No data available</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.pipelineByStage.map((d) => ({
                          ...d,
                          label: STAGE_LABELS[d.stage as DealStage] || d.stage,
                        }))}
                        layout="vertical"
                        margin={{ top: 10, right: 30, left: 10, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e5e5" />
                        <XAxis type="number" tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={110} />
                        <Tooltip
                          formatter={(value: any) => [format(value), 'USD']}
                          contentStyle={{ borderRadius: '8px', border: '1px solid #e5e5e5' }}
                        />
                        <Bar dataKey="totalValue" name="Total Value" radius={[0, 4, 4, 0]}>
                          {data.pipelineByStage.map((entry, index) => {
                            const colors: Record<string, string> = {
                              LEAD: "#94a3b8",
                              QUALIFIED: "#3b82f6",
                              PROPOSAL_SENT: "#2563eb",
                              NEGOTIATION: "#8b5cf6",
                              CLOSED_WON: "#10b981",
                              CLOSED_LOST: "#ef4444",
                            };
                            return <Cell key={`cell-${index}`} fill={colors[entry.stage] || "#94a3b8"} />;
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      {detail.open && (
        <DrilldownModal repId={detail.repId} repName={detail.repName} weekEnding={weekEnding} onClose={() => setDetail({ open: false, repId: "", repName: "" })} />
      )}
    </div>
  );
}
