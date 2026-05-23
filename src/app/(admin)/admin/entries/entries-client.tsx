"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Pagination } from "@/components/ui/pagination";
import { useCurrency } from "@/lib/currency";

interface Rep {
  id: string;
  name: string;
  email: string;
}

interface LogEntry {
  id: string;
  userId: string;
  date: Date;
  callsMade: number;
  meetingsHeld: number;
  newLeads: number;
  proposalsSent: number;
  dealsClosedCount: number;
  revenueClosed: number;
  blockers: string | null;
  prioritiesTomorrow: string | null;
}

interface EntriesClientProps {
  reps: Rep[];
  logs: LogEntry[];
}

const PAGE_SIZE = 10;

export function EntriesClient({ reps, logs }: EntriesClientProps) {
  const [repFilter, setRepFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const { format } = useCurrency();

  const repMap = new Map(reps.map((r) => [r.id, r]));

  const filtered = logs
    .filter((e) => repFilter === "all" || e.userId === repFilter)
    .filter((e) => !from || e.date.toISOString().slice(0, 10) >= from)
    .filter((e) => !to || e.date.toISOString().slice(0, 10) <= to);

  const totalFiltered = filtered.length;
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset to page 1 when filters change
  const setRepFilterWrapped = (v: string) => { setRepFilter(v); setPage(1); };
  const setFromWrapped = (v: string) => { setFrom(v); setPage(1); };
  const setToWrapped = (v: string) => { setTo(v); setPage(1); };

  return (
    <div className="border border-border bg-card">
      <div className="px-6 py-4 border-b border-border bg-muted/30">
        <div className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase">Filter by Rep</label>
            <select
              value={repFilter}
              onChange={(e) => setRepFilterWrapped(e.target.value)}
              className="w-full h-10 px-3 py-2 bg-background text-foreground border border-border text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
            >
              <option value="all">All Reps</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase">From Date</label>
            <Input type="date" value={from} onChange={(e) => setFromWrapped(e.target.value)} />
          </div>
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-muted-foreground uppercase">To Date</label>
            <Input type="date" value={to} onChange={(e) => setToWrapped(e.target.value)} />
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted border-b border-border">
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Date</th>
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Rep</th>
              <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Calls</th>
              <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Mtgs</th>
              <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Leads</th>
              <th className="hidden md:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Props</th>
              <th className="hidden md:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Closed</th>
              <th className="text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-muted-foreground">
                  No entries found matching your filters.
                </td>
              </tr>
            ) : (
              paged.map((e) => {
                const rep = repMap.get(e.userId);
                return (
                  <tr key={e.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-2.5 text-foreground tabular-nums">
                      {e.date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
                    </td>
                    <td className="px-4 py-2.5 text-foreground font-medium">{rep?.name || "Unknown"}</td>
                    <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">{e.callsMade}</td>
                    <td className="hidden sm:table-cell px-4 py-2.5 text-right text-muted-foreground tabular-nums">{e.meetingsHeld}</td>
                    <td className="hidden sm:table-cell px-4 py-2.5 text-right text-muted-foreground tabular-nums">{e.newLeads}</td>
                    <td className="hidden md:table-cell px-4 py-2.5 text-right text-muted-foreground tabular-nums">{e.proposalsSent}</td>
                    <td className="hidden md:table-cell px-4 py-2.5 text-right text-muted-foreground tabular-nums">{e.dealsClosedCount}</td>
                    <td className="px-4 py-2.5 text-right font-medium text-foreground tabular-nums">
                      {format(e.revenueClosed)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <Pagination current={page} total={totalFiltered} pageSize={PAGE_SIZE} onChange={setPage} />
    </div>
  );
}
