"use client";

import { useState, useEffect, useCallback } from "react";
import { Download, Building2, User, DollarSign, Layers, Percent, Target, Calendar, ArrowRightCircle, Paperclip } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { DealModal } from "./deal-modal";
import { useCurrency } from "@/lib/currency";

type DealStage = "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";

interface Deal {
  id: string;
  account: string;
  contactPerson: string | null;
  dealValue: number;
  stage: DealStage;
  probability: number;
  weightedValue: number;
  expectedCloseDate: string | null;
  nextStep: string | null;
  notes: string | null;
  partnerId: string | null;
  attachmentName: string | null;
}

const STAGE_BADGE: Record<DealStage, { label: string; variant: "muted" | "primary" | "accent" | "secondary" | "destructive" }> = {
  LEAD: { label: "Lead", variant: "muted" },
  QUALIFIED: { label: "Qualified", variant: "primary" },
  PROPOSAL_SENT: { label: "Proposal Sent", variant: "primary" },
  NEGOTIATION: { label: "Negotiation", variant: "accent" },
  CLOSED_WON: { label: "Closed Won", variant: "secondary" },
  CLOSED_LOST: { label: "Closed Lost", variant: "destructive" },
};

export function PipelineClient({ userId }: { userId: string }) {
  const { format } = useCurrency();
  const [filter, setFilter] = useState<"open" | "closed" | "all">("open");
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/deals?filter=${filter}`);
    const data = await res.json();
    setDeals(data);
    setLoading(false);
  }, [filter]);

  useEffect(() => { fetchDeals(); }, [fetchDeals]);

  function openNew() { setEditingDeal(null); setDrawerOpen(true); }
  function openEdit(deal: Deal) { setEditingDeal(deal); setDrawerOpen(true); }
  function closeDrawer() { setDrawerOpen(false); setEditingDeal(null); }
  async function onSaved() { closeDrawer(); await fetchDeals(); }

  // userId is passed in but deals are always fetched for the logged-in user
  void userId;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-foreground">Pipeline</h1>
          <div className="flex gap-1">
            {(["open", "closed", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 text-xs font-medium border transition-colors duration-150 ${
                  filter === f
                    ? "bg-primary text-primary-foreground border-border"
                    : "bg-background text-foreground border-border hover:bg-muted"
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <Button size="sm" onClick={openNew}>+ New Deal</Button>
      </div>

      <div className="border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted border-b border-border">
              <th className="text-left px-4 py-3 text-muted-foreground"><span title="Account"><Building2 size={14} /></span></th>
              <th className="text-left px-4 py-3 text-muted-foreground hidden md:table-cell"><span title="Contact"><User size={14} /></span></th>
              <th className="text-right px-4 py-3 text-muted-foreground"><span title="Value"><DollarSign size={14} /></span></th>
              <th className="text-left px-4 py-3 text-muted-foreground"><span title="Stage"><Layers size={14} /></span></th>
              <th className="text-right px-4 py-3 text-muted-foreground hidden sm:table-cell"><span title="Probability"><Percent size={14} /></span></th>
              <th className="text-right px-4 py-3 text-muted-foreground hidden lg:table-cell"><span title="Weighted"><Target size={14} /></span></th>
              <th className="text-left px-4 py-3 text-muted-foreground hidden lg:table-cell"><span title="Expected Close"><Calendar size={14} /></span></th>
              <th className="text-left px-4 py-3 text-muted-foreground hidden lg:table-cell"><span title="Next Step"><ArrowRightCircle size={14} /></span></th>
              <th className="text-left px-4 py-3 text-muted-foreground hidden md:table-cell"><span title="File"><Paperclip size={14} /></span></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="text-center py-12"><Spinner size="md" text="Loading deals..." /></td></tr>
            ) : deals.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 text-muted-foreground">
                  No deals yet.{" "}
                  <button onClick={openNew} className="text-primary underline">Add your first deal</button>
                </td>
              </tr>
            ) : (
              deals.map((deal) => {
                const badge = STAGE_BADGE[deal.stage];
                return (
                    <tr
                      key={deal.id}
                      onClick={() => openEdit(deal)}
                      className="border-b border-border hover:bg-muted/30 cursor-pointer"
                    >
                      <td className="px-4 py-2.5 font-medium">{deal.account}</td>
                      <td className="px-4 py-2.5 text-muted-foreground hidden md:table-cell">{deal.contactPerson || "—"}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{format(deal.dealValue)}</td>
                      <td className="px-4 py-2.5"><Badge variant={badge.variant}>{badge.label}</Badge></td>
                      <td className="px-4 py-2.5 text-right font-mono hidden sm:table-cell">{deal.probability}%</td>
                      <td className="px-4 py-2.5 text-right font-mono hidden lg:table-cell">{format(deal.weightedValue)}</td>
                      <td className="px-4 py-2.5 text-muted-foreground hidden lg:table-cell">
                        {deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground max-w-40 truncate hidden lg:table-cell">{deal.nextStep || "—"}</td>
                      <td className="px-4 py-2.5 hidden md:table-cell" onClick={(e) => e.stopPropagation()}>
                        {deal.attachmentName ? (
                          <a
                            href={`/api/deals/${deal.id}/attachment`}
                            className="inline-flex items-center gap-1 text-xs text-primary underline"
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Download size={12} />
                            {deal.attachmentName}
                          </a>
                        ) : "—"}
                      </td>
                    </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {drawerOpen && (
        <DealModal deal={editingDeal} onClose={closeDrawer} onSaved={onSaved} />
      )}
    </div>
  );
}
