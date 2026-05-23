import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEFAULT_USD_RATES, EAST_AFRICAN_COUNTRIES } from "@/lib/countries";
import { ExchangeRatesClient } from "./exchange-rates-client";

export default async function ExchangeRatesPage() {
  await requireAdmin();

  const stored = await prisma.exchangeRate.findMany();
  const storedMap: Record<string, { rateToUsd: number; updatedAt: Date }> = {};
  for (const r of stored) storedMap[r.country] = { rateToUsd: r.rateToUsd, updatedAt: r.updatedAt };

  const rates = EAST_AFRICAN_COUNTRIES.map((country) => ({
    country,
    rateToUsd: storedMap[country]?.rateToUsd ?? DEFAULT_USD_RATES[country],
    updatedAt: storedMap[country]?.updatedAt?.toISOString() ?? null,
    isDefault: !(country in storedMap),
  }));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">FX Exchange Rates</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Set how many local currency units equal 1 USD for each East African country. Used to show USD equivalents in country charts and reports.
        </p>
      </div>
      <ExchangeRatesClient initialRates={rates} />
    </div>
  );
}
