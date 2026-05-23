"use client";

import { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { ChevronLeft } from "lucide-react";
import { COUNTRY_LABEL, COUNTRY_COLORS, COUNTRY_CURRENCY, type EastAfricanCountry } from "@/lib/countries";
import { useCurrency } from "@/lib/currency";

type CountryStat = {
  country: EastAfricanCountry;
  label: string;
  currency: string;
  leads: number;
  meetings: number;
  revenue: number;
  revenueUsd: number;
  partnerDealTotal: number;
  partnerDealTotalUsd: number;
  partnerCount: number;
};

type RepStat = {
  repId: string;
  repName: string;
  leads: number;
  meetings: number;
  revenue: number;
  revenueUsd: number;
};

type PartnerStat = {
  id: string;
  name: string;
  dealTotal: number;
  dealTotalUsd: number;
};

type DrillData = {
  country: EastAfricanCountry;
  label: string;
  currency: string;
  rateToUsd: number;
  reps: RepStat[];
  partners: PartnerStat[];
};

type ViewMode = "revenue" | "partner";

export function CountryChart() {
  const [data, setData] = useState<CountryStat[]>([]);
  const [drillData, setDrillData] = useState<DrillData | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<EastAfricanCountry | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("revenue");
  const [loading, setLoading] = useState(true);
  const [drillLoading, setDrillLoading] = useState(false);
  const { format } = useCurrency();

  useEffect(() => {
    fetch("/api/admin/dashboard/country-stats")
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleCountryClick(country: EastAfricanCountry) {
    setSelectedCountry(country);
    setDrillLoading(true);
    try {
      const res = await fetch(`/api/admin/dashboard/country-stats?country=${country}`);
      setDrillData(await res.json());
    } catch {
      // ignore
    } finally {
      setDrillLoading(false);
    }
  }

  function handleBack() {
    setSelectedCountry(null);
    setDrillData(null);
  }

  const barDataKey = viewMode === "revenue" ? "revenue" : "partnerDealTotal";
  const barLabel = viewMode === "revenue" ? "Revenue" : "Partner Deal Total";

  return (
    <div className="border border-border bg-card p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {selectedCountry && (
            <button
              onClick={handleBack}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft size={16} />
              All Countries
            </button>
          )}
          <h2 className="text-base font-semibold text-foreground">
            {selectedCountry
              ? `${COUNTRY_LABEL[selectedCountry]} — Salespeople`
              : "Activity by Country"}
          </h2>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => setViewMode("revenue")}
            className={`px-3 py-1 text-xs font-medium border transition-colors ${
              viewMode === "revenue"
                ? "bg-foreground text-background border-foreground"
                : "bg-background text-foreground border-border hover:bg-muted"
            }`}
          >
            Revenue View
          </button>
          <button
            onClick={() => setViewMode("partner")}
            className={`px-3 py-1 text-xs font-medium border transition-colors ${
              viewMode === "partner"
                ? "bg-foreground text-background border-foreground"
                : "bg-background text-foreground border-border hover:bg-muted"
            }`}
          >
            Partner View
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
          Loading country data…
        </div>
      ) : !selectedCountry ? (
        data.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
            No partner activity yet. Add partners and link them to deals to see data here.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickFormatter={(v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}
              />
              <Tooltip
                formatter={(value, _name, entry) => {
                  const c = entry?.payload as CountryStat | undefined;
                  return [format(Number(value ?? 0)), barLabel];
                }}
              />
              <Bar
                dataKey={barDataKey}
                cursor="pointer"
                onClick={(entry) => {
                  const c = entry as unknown as CountryStat;
                  if (c?.country) handleCountryClick(c.country);
                }}
                radius={[2, 2, 0, 0]}
              >
                {data.map((entry) => (
                  <Cell key={entry.country} fill={COUNTRY_COLORS[entry.country] ?? "#94a3b8"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )
      ) : drillLoading ? (
        <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">
          Loading…
        </div>
      ) : !drillData ? null : viewMode === "revenue" ? (
        // Rep-level revenue breakdown
        drillData.reps.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">
            No daily log activity linked to {drillData.label} partners yet.
          </div>
        ) : (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={drillData.reps} layout="vertical" margin={{ top: 4, right: 40, left: 80, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  tickFormatter={(v) => v >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}
                />
                <YAxis type="category" dataKey="repName" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} width={80} />
                <Tooltip
                  formatter={(value) => [
                    format(Number(value ?? 0)),
                    "Revenue",
                  ]}
                />
                <Bar dataKey="revenue" fill={COUNTRY_COLORS[drillData.country] ?? "#10b981"} radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-border">
                <thead>
                  <tr className="bg-muted border-b border-border">
                    {["Rep", "Leads", "Meetings", `Revenue (${drillData.currency})`, "Revenue (USD)"].map((h) => (
                      <th key={h} className="text-left px-3 py-2 font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {drillData.reps.map((r) => (
                    <tr key={r.repId} className="border-b border-border hover:bg-muted/30">
                      <td className="px-3 py-2 font-medium">{r.repName}</td>
                      <td className="px-3 py-2 font-mono">{r.leads}</td>
                      <td className="px-3 py-2 font-mono">{r.meetings}</td>
                      <td className="px-3 py-2 font-mono">{format(r.revenue)}</td>
                      <td className="px-3 py-2 font-mono">{format(r.revenueUsd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        // Partner-wise deal breakdown
        drillData.partners.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">
            No pipeline deals linked to {drillData.label} partners yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border border-border">
              <thead>
                <tr className="bg-muted border-b border-border">
                  {["Partner", `Deal Total (${drillData.currency})`, "Deal Total (USD)"].map((h) => (
                    <th key={h} className="text-left px-3 py-2 font-medium text-muted-foreground">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {drillData.partners.map((p) => (
                  <tr key={p.id} className="border-b border-border hover:bg-muted/30">
                    <td className="px-3 py-2 font-medium">{p.name}</td>
                    <td className="px-3 py-2 font-mono">{format(p.dealTotal)}</td>
                    <td className="px-3 py-2 font-mono">{format(p.dealTotalUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
}
