"use client";

import { useCurrency } from "@/lib/currency";

export function CurrencyValue({ value }: { value: number }) {
  const { format } = useCurrency();
  return <>{format(value)}</>;
}
