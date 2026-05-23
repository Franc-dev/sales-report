"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { Spinner } from "@/components/ui/spinner";
import { STAGE_PROBABILITY, computeWeightedValue } from "@/lib/derived";
import { useCurrency } from "@/lib/currency";
import { X } from "lucide-react";

type DealStage = "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";

interface DealRow {
  id: string;
  ownerId: string;
  account: string;
  contactPerson: string | null;
  dealValue: number;
  stage: DealStage;
  probability: number;
  expectedCloseDate: Date | null;
  nextStep: string | null;
  notes: string | null;
}

interface Rep {
  id: string;
  name: string;
}

interface AdminPipelineClientProps {
  reps: Rep[];
  deals: DealRow[];
}

const STAGES: { key: DealStage; label: string }[] = [
  { key: "LEAD", label: "Lead" },
  { key: "QUALIFIED", label: "Qualified" },
  { key: "PROPOSAL_SENT", label: "Proposal Sent" },
  { key: "NEGOTIATION", label: "Negotiation" },
  { key: "CLOSED_WON", label: "Closed Won" },
  { key: "CLOSED_LOST", label: "Closed Lost" },
];

const STAGE_BADGE: Record<DealStage, "muted" | "primary" | "accent" | "secondary" | "destructive"> = {
  LEAD: "muted", QUALIFIED: "primary", PROPOSAL_SENT: "primary",
  NEGOTIATION: "accent", CLOSED_WON: "secondary", CLOSED_LOST: "destructive",
};

function DealDetailModal({ deal, repName, onClose }: { deal: DealRow; repName: string; onClose: () => void }) {
  const STAGE_LABELS: Record<DealStage, string> = {
    LEAD: "Lead", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal Sent",
    NEGOTIATION: "Negotiation", CLOSED_WON: "Closed Won", CLOSED_LOST: "Closed Lost",
  };
  const { format } = useCurrency();

  const rows: { label: string; value: string }[] = [
    { label: "Account", value: deal.account },
    { label: "Contact Person", value: deal.contactPerson || "—" },
    { label: "Owner", value: repName },
    { label: "Deal Value", value: format(deal.dealValue) },
    { label: "Stage", value: STAGE_LABELS[deal.stage] },
    { label: "Probability", value: `${deal.probability}%` },
    { label: "Weighted Value", value: format(computeWeightedValue(deal.dealValue, deal.probability)) },
    { label: "Expected Close", value: deal.expectedCloseDate
      ? new Date(deal.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
      : "—" },
    { label: "Next Step", value: deal.nextStep || "—" },
    { label: "Notes", value: deal.notes || "—" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card text-foreground border border-border w-full max-w-lg mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold">{deal.account}</h2>
          <button onClick={onClose} className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-foreground border border-border hover:bg-muted transition-colors">
            <X size={16} />
          </button>
        </div>
        <div className="p-6 space-y-3">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start gap-4">
              <span className="text-xs font-medium uppercase text-muted-foreground w-32 shrink-0 pt-0.5">{r.label}</span>
              <span className="text-sm text-foreground">{r.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminPipelineClient({ reps, deals }: AdminPipelineClientProps) {
  const [repFilter, setRepFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedDeal, setSelectedDeal] = useState<DealRow | null>(null);
  const { format } = useCurrency();
  const PAGE_SIZE = 10;

  const repMap = new Map(reps.map((r) => [r.id, r]));

  const filtered = deals
    .filter((d) => repFilter === "all" || d.ownerId === repFilter)
    .filter((d) => stageFilter === "all" || d.stage === stageFilter)
    .sort((a, b) => b.dealValue - a.dealValue);

  const totalFiltered = filtered.length;
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const setRepWrapped = (v: string) => { setRepFilter(v); setPage(1); };
  const setStageWrapped = (v: string) => { setStageFilter(v); setPage(1); };

  return (
    <div className="border border-border bg-card">
      <div className="px-6 py-4 border-b border-border bg-muted/30">
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase">Filter by Rep</label>
            <select
              value={repFilter}
              onChange={(e) => setRepWrapped(e.target.value)}
              className="w-full h-10 px-3 py-2 bg-background text-foreground border border-border text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
            >
              <option value="all">All Reps</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase">Filter by Stage</label>
            <select
              value={stageFilter}
              onChange={(e) => setStageWrapped(e.target.value)}
              className="w-full h-10 px-3 py-2 bg-background text-foreground border border-border text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
            >
              <option value="all">All Stages</option>
              {STAGES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted border-b border-border">
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Account / Contact</th>
              <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Owner</th>
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Stage</th>
              <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Value</th>
              <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Weighted</th>
              <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Expected</th>
              <th className="hidden lg:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Next Step</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-muted-foreground">
                  No deals found matching your filters.
                </td>
              </tr>
            ) : (
              paged.map((d) => {
                const rep = repMap.get(d.ownerId);
                const weighted = computeWeightedValue(d.dealValue, d.probability);
                return (
                  <tr key={d.id} className="hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => setSelectedDeal(d)}>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-foreground">{d.account}</div>
                      {d.contactPerson && <div className="text-xs text-muted-foreground">{d.contactPerson}</div>}
                    </td>
                    <td className="hidden md:table-cell px-4 py-2.5 text-foreground font-medium">{rep?.name || "Unknown"}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={STAGE_BADGE[d.stage]}>{d.stage.replace("_", " ")}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right text-foreground tabular-nums font-mono">
                      {format(d.dealValue)}
                    </td>
                    <td className="hidden sm:table-cell px-4 py-2.5 text-right text-muted-foreground tabular-nums font-mono">
                      {format(weighted)}
                    </td>
                    <td className="hidden md:table-cell px-4 py-2.5 text-muted-foreground tabular-nums">
                      {d.expectedCloseDate
                        ? new Date(d.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
                        : "—"}
                    </td>
                    <td className="hidden lg:table-cell px-4 py-2.5 text-muted-foreground text-xs max-w-[200px] truncate">
                      {d.nextStep || "—"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <Pagination current={page} total={totalFiltered} pageSize={PAGE_SIZE} onChange={setPage} />
      {selectedDeal && (
        <DealDetailModal deal={selectedDeal} repName={repMap.get(selectedDeal.ownerId)?.name || "Unknown"} onClose={() => setSelectedDeal(null)} />
      )}
    </div>
  );
}
