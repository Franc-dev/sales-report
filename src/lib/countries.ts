export const EAST_AFRICAN_COUNTRIES = [
  "KENYA",
  "UGANDA",
  "TANZANIA",
  "RWANDA",
  "ETHIOPIA",
  "BURUNDI",
  "SOUTH_SUDAN",
  "DR_CONGO",
] as const;

export type EastAfricanCountry = (typeof EAST_AFRICAN_COUNTRIES)[number];

export const COUNTRY_CURRENCY: Record<EastAfricanCountry, string> = {
  KENYA: "KES",
  UGANDA: "UGX",
  TANZANIA: "TZS",
  RWANDA: "RWF",
  ETHIOPIA: "ETB",
  BURUNDI: "BIF",
  SOUTH_SUDAN: "SSP",
  DR_CONGO: "CDF",
};

export const COUNTRY_LABEL: Record<EastAfricanCountry, string> = {
  KENYA: "Kenya",
  UGANDA: "Uganda",
  TANZANIA: "Tanzania",
  RWANDA: "Rwanda",
  ETHIOPIA: "Ethiopia",
  BURUNDI: "Burundi",
  SOUTH_SUDAN: "South Sudan",
  DR_CONGO: "DR Congo",
};

// Fallback rates: local currency units per 1 USD (e.g. 129.5 KES = $1)
// Used when no DB record exists yet (approx. mid-market May 2026)
export const DEFAULT_USD_RATES: Record<EastAfricanCountry, number> = {
  KENYA: 129.5,
  UGANDA: 3700,
  TANZANIA: 2620,
  RWANDA: 1390,
  ETHIOPIA: 144,
  BURUNDI: 2940,
  SOUTH_SUDAN: 1300,
  DR_CONGO: 2800,
};

export const COUNTRY_COLORS: Record<EastAfricanCountry, string> = {
  KENYA: "#10b981",
  UGANDA: "#3b82f6",
  TANZANIA: "#f59e0b",
  RWANDA: "#8b5cf6",
  ETHIOPIA: "#ef4444",
  BURUNDI: "#06b6d4",
  SOUTH_SUDAN: "#84cc16",
  DR_CONGO: "#f97316",
};
