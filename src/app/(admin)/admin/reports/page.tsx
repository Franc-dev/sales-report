"use client";

import { useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { FileDown, Calendar } from "lucide-react";

function getDefaultRange() {
  const now = new Date();
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return {
    from: first.toISOString().slice(0, 10),
    to: now.toISOString().slice(0, 10),
  };
}

export default function ReportsPage() {
  const def = getDefaultRange();
  const [from, setFrom] = useState(def.from);
  const [to, setTo] = useState(def.to);
  const [exporting, setExporting] = useState(false);

  function handleExport() {
    setExporting(true);
    const url = `/api/admin/export?from=${from}&to=${to}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = `Sales_Report_${from}_${to}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => setExporting(false), 2000);
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Export Reports</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Download an Excel workbook with all sections matching the Sales Reporting Template.
        </p>
      </div>

      <div className="border border-border bg-card">
        <div className="px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-muted-foreground" />
            <span className="text-xs font-medium uppercase text-muted-foreground">Date Range</span>
          </div>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase">From Date</label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-10 w-full px-3 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground uppercase">To Date</label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-10 w-full px-3 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
              />
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground mb-3">
              The workbook will contain sheets: Settings, Daily Log, Weekly Summary, Pipeline Tracker, and Dashboard.
            </p>
            <button
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center gap-2 h-10 px-5 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {exporting ? <Spinner size="sm" /> : <FileDown size={16} />}
              {exporting ? "Generating..." : "Export Excel"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
