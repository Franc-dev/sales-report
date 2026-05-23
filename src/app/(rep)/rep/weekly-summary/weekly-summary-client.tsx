"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { useCurrency } from "@/lib/currency";

type DealStage = "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";

interface Summary {
  id: string;
  wins: string | null;
  losses: string | null;
  forecastNextWeek: number;
  forecastContext: string | null;
  supportNeeded: string | null;
  submittedAt: string | null;
}

interface Totals {
  callsMade: number;
  meetingsHeld: number;
  newLeads: number;
  proposalsSent: number;
  dealsClosedCount: number;
  revenueClosed: number;
  conversion: number | null;
  avgDealSize: number | null;
}

interface Deal {
  id: string;
  account: string;
  dealValue: number;
  stage: DealStage;
  probability: number;
  weightedValue: number;
  expectedCloseDate: string | null;
  nextStep: string | null;
}

const STAGE_LABELS: Record<DealStage, string> = {
  LEAD: "Lead", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal Sent",
  NEGOTIATION: "Negotiation", CLOSED_WON: "Closed Won", CLOSED_LOST: "Closed Lost",
};
const STAGE_BADGE: Record<DealStage, "muted" | "primary" | "accent" | "secondary" | "destructive"> = {
  LEAD: "muted", QUALIFIED: "primary", PROPOSAL_SENT: "primary",
  NEGOTIATION: "accent", CLOSED_WON: "secondary", CLOSED_LOST: "destructive",
};

export function WeeklySummaryClient({ weekEnding }: { weekEnding: string }) {
  const { format } = useCurrency();
  const formRef = useRef<HTMLFormElement>(null);
  const [data, setData] = useState<{ summary: Summary | null; totals: Totals; topDeals: Deal[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/weekly-summaries/${weekEnding}`);
    const json = await res.json();
    setData(json);
    if (json.summary?.submittedAt) setSubmitted(true);
    setLoading(false);
  }, [weekEnding]);

  useEffect(() => { fetchData(); }, [fetchData]);

  async function handleSave(e: React.FormEvent<HTMLFormElement>, submit = false) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const form = e.currentTarget;
    const narrative = {
      wins: (form.elements.namedItem("wins") as HTMLTextAreaElement).value,
      losses: (form.elements.namedItem("losses") as HTMLTextAreaElement).value,
      forecastNextWeek: Number((form.elements.namedItem("forecastNextWeek") as HTMLInputElement).value),
      forecastContext: (form.elements.namedItem("forecastContext") as HTMLInputElement).value,
      supportNeeded: (form.elements.namedItem("supportNeeded") as HTMLTextAreaElement).value,
    };

    try {
      // Always save first
      const saveRes = await fetch(`/api/weekly-summaries/${weekEnding}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(narrative),
      });
      if (!saveRes.ok) { const j = await saveRes.json(); setError(j.error); return; }

      if (submit) {
        const submitRes = await fetch(`/api/weekly-summaries/${weekEnding}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "submit" }),
        });
        if (!submitRes.ok) { const j = await submitRes.json(); setError(j.error); return; }
        setSubmitted(true);
      }
      await fetchData();
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  const displayDate = new Date(weekEnding + "T00:00:00.000Z").toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
  const startDate = new Date(weekEnding + "T00:00:00.000Z");
  startDate.setUTCDate(startDate.getUTCDate() - 6);
  const startDisplay = startDate.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

  if (loading) {
    return <Spinner size="lg" text="Loading weekly summary..." className="py-20" />;
  }

  const { totals, topDeals, summary } = data!;

  const statBoxes = [
    { label: "Calls", value: totals.callsMade },
    { label: "Meetings", value: totals.meetingsHeld },
    { label: "Leads", value: totals.newLeads },
    { label: "Proposals", value: totals.proposalsSent },
    { label: "Deals Closed", value: totals.dealsClosedCount },
    { label: "Revenue (USD)", value: format(totals.revenueClosed) },
    { label: "Conversion", value: totals.conversion !== null ? `${totals.conversion}%` : "—" },
    { label: "Avg Deal Size", value: totals.avgDealSize !== null ? format(totals.avgDealSize) : "—" },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Week of {startDisplay}–{displayDate}</h1>
        {submitted && summary?.submittedAt && (
          <p className="text-sm text-secondary mt-1">
            Submitted on {new Date(summary.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </p>
        )}
      </div>

      {/* Auto-computed section */}
      <div className="border border-border bg-muted/30 mb-6">
        <div className="px-6 py-4 border-b border-border">
          <p className="text-xs font-medium uppercase text-muted-foreground">Week at a Glance (auto-computed)</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border">
          {statBoxes.map(({ label, value }) => (
            <div key={label} className="bg-card px-4 py-4">
              <p className="text-2xl font-bold font-mono text-foreground">{value}</p>
              <p className="text-xs uppercase font-medium text-muted-foreground mt-1">{label}</p>
            </div>
          ))}
        </div>

        {topDeals.length > 0 && (
          <div className="px-6 py-4">
            <p className="text-xs font-medium uppercase text-muted-foreground mb-3">Top Open Deals</p>
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left pb-2 text-xs font-medium text-muted-foreground">Account</th>
                  <th className="text-right pb-2 text-xs font-medium text-muted-foreground font-mono">Value</th>
                  <th className="text-left pb-2 text-xs font-medium text-muted-foreground">Stage</th>
                  <th className="text-left pb-2 text-xs font-medium text-muted-foreground">Expected Close</th>
                </tr>
              </thead>
              <tbody>
                {topDeals.map((deal) => (
                  <tr key={deal.id} className="border-b border-border last:border-0">
                    <td className="py-1.5 font-medium">{deal.account}</td>
                    <td className="py-1.5 text-right font-mono">{format(deal.dealValue)}</td>
                    <td className="py-1.5"><Badge variant={STAGE_BADGE[deal.stage]}>{STAGE_LABELS[deal.stage]}</Badge></td>
                    <td className="py-1.5 text-muted-foreground">
                      {deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </div>
        )}
      </div>

      {/* Narrative section */}
      <form ref={formRef} onSubmit={(e) => handleSave(e)} className="border border-border bg-card">
        <div className="px-6 py-4 border-b border-border">
          <p className="text-xs font-medium uppercase text-muted-foreground">Narrative</p>
        </div>
        <div className="px-6 py-6 space-y-4">
          {error && <p className="text-destructive text-sm">{error}</p>}
          {(["wins", "losses", "supportNeeded"] as const).map((field) => (
            <div key={field} className="flex flex-col gap-1">
              <label htmlFor={field} className="text-sm font-medium capitalize">
                {field === "wins" ? "Wins this week" : field === "losses" ? "Losses this week" : "Support needed"}
              </label>
              <textarea
                id={field}
                name={field}
                rows={3}
                disabled={submitted}
                defaultValue={(summary as Record<string, unknown> | null)?.[field] as string ?? ""}
                className="w-full px-3 py-2 text-sm bg-background text-foreground border border-border resize-none focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:bg-muted disabled:cursor-not-allowed"
              />
            </div>
          ))}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="forecastNextWeek" className="text-sm font-medium">Forecast Next Week (USD)</label>
              <input
                id="forecastNextWeek"
                name="forecastNextWeek"
                type="number"
                min="0"
                disabled={submitted}
                defaultValue={summary?.forecastNextWeek ?? 0}
                className="h-10 w-full px-3 text-sm bg-background text-foreground border border-border font-mono focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:bg-muted disabled:cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="forecastContext" className="text-sm font-medium">Forecast Context</label>
              <input
                id="forecastContext"
                name="forecastContext"
                type="text"
                disabled={submitted}
                defaultValue={summary?.forecastContext ?? ""}
                className="h-10 w-full px-3 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:bg-muted disabled:cursor-not-allowed"
                placeholder="Key deals driving this forecast"
              />
            </div>
          </div>
        </div>
        {!submitted && (
          <div className="px-6 py-4 border-t border-border flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Draft"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={async () => {
                if (!formRef.current) return;
                await handleSave(
                  { currentTarget: formRef.current, preventDefault: () => {} } as React.FormEvent<HTMLFormElement>,
                  true
                );
              }}
            >
              Submit Summary
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
