"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useCurrency } from "@/lib/currency";

type DealStage = "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";

interface Deal {
  id: string;
  account: string;
  dealValue: number;
  stage: DealStage;
  expectedCloseDate: Date | null;
}

interface Totals {
  calls: number;
  meetings: number;
  leads: number;
  proposals: number;
  dealsClosed: number;
  revenue: number;
}

interface WeeklySummaryClientProps {
  totals: Totals;
  deals: Deal[];
}

const STAGE_LABELS: Record<DealStage, string> = {
  LEAD: "Lead", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal Sent",
  NEGOTIATION: "Negotiation", CLOSED_WON: "Closed Won", CLOSED_LOST: "Closed Lost",
};

const STAGE_BADGE: Record<DealStage, "muted" | "primary" | "accent" | "secondary" | "destructive"> = {
  LEAD: "muted", QUALIFIED: "primary", PROPOSAL_SENT: "primary",
  NEGOTIATION: "accent", CLOSED_WON: "secondary", CLOSED_LOST: "destructive",
};

export function WeeklySummaryClient({ totals, deals }: WeeklySummaryClientProps) {
  const { format } = useCurrency();
  const conversion = totals.proposals > 0 ? (totals.dealsClosed / totals.proposals) * 100 : 0;
  const avgDealSize = totals.dealsClosed > 0 ? totals.revenue / totals.dealsClosed : 0;

  const topOpenDeals = deals
    .filter((d) => d.stage !== "CLOSED_WON" && d.stage !== "CLOSED_LOST")
    .sort((a, b) => b.dealValue - a.dealValue)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="border border-border bg-card">
          <div className="px-6 py-3 border-b border-border bg-muted/50">
            <p className="text-xs font-medium uppercase text-muted-foreground">Activity totals for the week</p>
          </div>
          <div className="divide-y divide-border">
            {[
              { label: "Calls made", value: totals.calls },
              { label: "Meetings / visits", value: totals.meetings },
              { label: "New leads added", value: totals.leads },
              { label: "Proposals / quotes sent", value: totals.proposals },
              { label: "Deals closed (count)", value: totals.dealsClosed },
              { label: "Revenue closed", value: format(totals.revenue) },
              { label: "Conversion: proposals → closed", value: `${conversion.toFixed(1)}%` },
              { label: "Average deal size", value: format(avgDealSize) },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between px-6 py-2.5">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className="text-sm font-medium text-foreground font-mono tabular-nums">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="border border-border bg-card">
            <div className="px-6 py-3 border-b border-border bg-muted/50">
              <p className="text-xs font-medium uppercase text-muted-foreground">Wins this week</p>
            </div>
            <div className="p-0">
              <Textarea placeholder="Describe your wins..." className="border-0 rounded-none resize-none h-24 focus-visible:ring-0 focus-visible:ring-offset-0" />
            </div>
          </div>
          <div className="border border-border bg-card">
            <div className="px-6 py-3 border-b border-border bg-muted/50">
              <p className="text-xs font-medium uppercase text-muted-foreground">Losses this week</p>
            </div>
            <div className="p-0">
              <Textarea placeholder="Describe your losses..." className="border-0 rounded-none resize-none h-24 focus-visible:ring-0 focus-visible:ring-offset-0" />
            </div>
          </div>
        </div>
      </div>

      <div className="border border-border bg-card">
        <div className="px-6 py-3 border-b border-border bg-muted/50">
          <p className="text-xs font-medium uppercase text-muted-foreground">Top 5 open deals to close next 30 days</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted border-b border-border">
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground uppercase">Account</th>
                <th className="text-right px-4 py-2 text-xs font-medium text-muted-foreground uppercase font-mono">Deal Value</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground uppercase">Stage</th>
                <th className="text-left px-4 py-2 text-xs font-medium text-muted-foreground uppercase">Expected Close</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {topOpenDeals.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No open deals available.</td>
                </tr>
              ) : (
                topOpenDeals.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/30">
                    <td className="px-4 py-2 text-foreground">{d.account}</td>
                    <td className="px-4 py-2 text-right text-foreground font-mono tabular-nums">
                      {format(d.dealValue)}
                    </td>
                    <td className="px-4 py-2">
                      <Badge variant={STAGE_BADGE[d.stage]}>{STAGE_LABELS[d.stage]}</Badge>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground tabular-nums">
                      {d.expectedCloseDate
                        ? new Date(d.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
