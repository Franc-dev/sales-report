"use client";

import { useState } from "react";
import { Save, Info } from "lucide-react";
import { COUNTRY_LABEL, COUNTRY_CURRENCY } from "@/lib/countries";

interface RateRow {
  country: string;
  rateToUsd: number;
  updatedAt: string | null;
  isDefault: boolean;
}

export function ExchangeRatesClient({ initialRates }: { initialRates: RateRow[] }) {
  const [rates, setRates] = useState<RateRow[]>(initialRates);
  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  function updateRate(country: string, value: string) {
    setRates((prev) =>
      prev.map((r) => (r.country === country ? { ...r, rateToUsd: parseFloat(value) || 0 } : r))
    );
    setSaved((prev) => ({ ...prev, [country]: false }));
    setErrors((prev) => { const n = { ...prev }; delete n[country]; return n; });
  }

  async function saveRate(country: string) {
    const row = rates.find((r) => r.country === country);
    if (!row || row.rateToUsd <= 0) {
      setErrors((prev) => ({ ...prev, [country]: "Rate must be a positive number" }));
      return;
    }
    setSaving((prev) => ({ ...prev, [country]: true }));

    const res = await fetch("/api/admin/exchange-rates", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ country, rateToUsd: row.rateToUsd }),
    });

    setSaving((prev) => ({ ...prev, [country]: false }));

    if (res.ok) {
      const updated = await res.json();
      setRates((prev) =>
        prev.map((r) => (r.country === country ? { ...r, rateToUsd: updated.rateToUsd, updatedAt: updated.updatedAt, isDefault: false } : r))
      );
      setSaved((prev) => ({ ...prev, [country]: true }));
      setTimeout(() => setSaved((prev) => ({ ...prev, [country]: false })), 2000);
    } else {
      const j = await res.json().catch(() => ({}));
      setErrors((prev) => ({ ...prev, [country]: j.error ?? "Failed to save" }));
    }
  }

  return (
    <>
    <div className="overflow-x-auto border border-border bg-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted border-b border-border">
            <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Country</th>
            <th className="hidden sm:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Currency</th>
            <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Rate to 1 USD (local units per $1)</th>
            <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Last Updated</th>
            <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground"></th>
          </tr>
        </thead>
        <tbody>
          {rates.map((row) => (
            <tr key={row.country} className="border-b border-border">
              <td className="px-4 py-3 font-medium text-foreground">
                {COUNTRY_LABEL[row.country as keyof typeof COUNTRY_LABEL] ?? row.country}
              </td>
              <td className="hidden sm:table-cell px-4 py-3 font-mono text-xs text-muted-foreground">
                {COUNTRY_CURRENCY[row.country as keyof typeof COUNTRY_CURRENCY]}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">$1 =</span>
                  <input
                    type="number"
                    step="any"
                    min="0.000001"
                    value={row.rateToUsd === 0 ? "" : row.rateToUsd}
                    onChange={(e) => updateRate(row.country, e.target.value)}
                    className="w-32 h-8 px-2 text-sm font-mono bg-background border border-border focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                  {row.isDefault && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Info size={12} />
                      default
                    </span>
                  )}
                  {errors[row.country] && (
                    <span className="text-xs text-destructive">{errors[row.country]}</span>
                  )}
                </div>
              </td>
              <td className="hidden md:table-cell px-4 py-3 text-xs text-muted-foreground">
                {row.updatedAt
                  ? new Date(row.updatedAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
                  : "—"}
              </td>
              <td className="px-4 py-3">
                <button
                  onClick={() => saveRate(row.country)}
                  disabled={saving[row.country]}
                  className={`inline-flex items-center gap-1 h-7 px-3 text-xs font-medium transition-colors ${
                    saved[row.country]
                      ? "bg-secondary text-secondary-foreground"
                      : "bg-primary text-primary-foreground hover:bg-primary/90"
                  }`}
                >
                  <Save size={12} />
                  {saving[row.country] ? "Saving…" : saved[row.country] ? "Saved" : "Save"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
