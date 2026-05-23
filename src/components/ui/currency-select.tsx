"use client";

import { useCurrency } from "@/lib/currency";
import { DollarSign } from "lucide-react";

export function CurrencySelect() {
  const { currency, setCurrency, availableCurrencies } = useCurrency();

  return (
    <div className="flex items-center gap-2 px-4 py-3 border-t border-sidebar-border">
      <DollarSign size={14} className="text-muted-foreground shrink-0" />
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value)}
        className="flex-1 h-7 text-xs bg-sidebar text-sidebar-foreground border border-sidebar-border rounded px-1 focus:outline-none focus:ring-1 focus:ring-ring"
      >
        {availableCurrencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code} — {c.label}
          </option>
        ))}
      </select>
    </div>
  );
}
