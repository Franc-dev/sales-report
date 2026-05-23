import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { DEFAULT_USD_RATES, EAST_AFRICAN_COUNTRIES, COUNTRY_CURRENCY } from "@/lib/countries";

export async function GET() {
  const stored = await prisma.exchangeRate.findMany();
  const storedMap: Record<string, number> = {};
  for (const r of stored) {
    storedMap[r.country] = r.rateToUsd;
  }

  const rates = EAST_AFRICAN_COUNTRIES.map((country) => ({
    country,
    currency: COUNTRY_CURRENCY[country],
    rateToUsd: storedMap[country] ?? DEFAULT_USD_RATES[country],
  }));

  return NextResponse.json(rates);
}
