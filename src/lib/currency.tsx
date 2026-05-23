"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { COUNTRY_CURRENCY, EAST_AFRICAN_COUNTRIES } from "./countries";

type EastAfricanCountry = (typeof EAST_AFRICAN_COUNTRIES)[number];

interface CurrencyContextValue {
  currency: string;
  setCurrency: (c: string) => void;
  format: (value: number) => string;
  convert: (value: number) => number;
  isUSD: boolean;
  availableCurrencies: { code: string; label: string }[];
}

const CURRENCY_LABELS: Record<string, string> = {
  USD: "US Dollar",
};

for (const country of EAST_AFRICAN_COUNTRIES) {
  const code = COUNTRY_CURRENCY[country as EastAfricanCountry];
  const label = country.charAt(0) + country.slice(1).toLowerCase().replace(/_/g, " ");
  CURRENCY_LABELS[code] = label;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState("USD");
  const [rates, setRates] = useState<Record<string, number>>({});

  useEffect(() => {
    const saved = localStorage.getItem("preferredCurrency");
    if (saved) setCurrencyState(saved);
  }, []);

  useEffect(() => {
    fetch("/api/exchange-rates")
      .then((r) => r.json())
      .then((data: { country: string; rateToUsd: number }[]) => {
        const map: Record<string, number> = {};
        for (const entry of data) {
          map[COUNTRY_CURRENCY[entry.country as EastAfricanCountry]] = entry.rateToUsd;
        }
        setRates(map);
      })
      .catch(() => {});
  }, []);

  const setCurrency = useCallback((c: string) => {
    setCurrencyState(c);
    localStorage.setItem("preferredCurrency", c);
  }, []);

  const getRate = useCallback(
    (cur: string): number => {
      if (cur === "USD") return 1;
      return rates[cur] ?? 1;
    },
    [rates]
  );

  const convert = useCallback(
    (value: number): number => {
      if (currency === "USD") return value;
      const rate = getRate(currency);
      return Math.round(value * rate);
    },
    [currency, getRate]
  );

  const format = useCallback(
    (value: number): string => {
      const converted = convert(value);
      return `${converted.toLocaleString()} ${currency}`;
    },
    [convert, currency]
  );

  const availableCurrencies = [
    { code: "USD", label: "US Dollar" },
    ...EAST_AFRICAN_COUNTRIES.map((c) => {
      const code = COUNTRY_CURRENCY[c as EastAfricanCountry];
      return {
        code,
        label: CURRENCY_LABELS[code] ?? code,
      };
    }),
  ];

  return (
    <CurrencyContext.Provider
      value={{ currency, setCurrency, format, convert, isUSD: currency === "USD", availableCurrencies }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used within CurrencyProvider");
  return ctx;
}
