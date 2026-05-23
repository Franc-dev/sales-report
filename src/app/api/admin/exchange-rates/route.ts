import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { exchangeRateSchema } from "@/lib/zod/exchange-rates";
import { DEFAULT_USD_RATES, EAST_AFRICAN_COUNTRIES } from "@/lib/countries";

export async function GET() {
  await requireAdmin();

  const stored = await prisma.exchangeRate.findMany();
  const storedMap: Record<string, number> = {};
  const storedUpdated: Record<string, Date | null> = {};
  for (const r of stored) {
    storedMap[r.country] = r.rateToUsd;
    storedUpdated[r.country] = r.updatedAt;
  }

  const rates = EAST_AFRICAN_COUNTRIES.map((country) => ({
    country,
    rateToUsd: storedMap[country] ?? DEFAULT_USD_RATES[country],
    updatedAt: storedUpdated[country] ?? null,
    isDefault: !(country in storedMap),
  }));

  return NextResponse.json(rates);
}

export async function PUT(req: NextRequest) {
  const user = await requireAdmin();
  const body = await req.json();

  const parsed = exchangeRateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const rate = await prisma.exchangeRate.upsert({
    where: { country: parsed.data.country },
    create: { country: parsed.data.country, rateToUsd: parsed.data.rateToUsd, updatedById: user.id },
    update: { rateToUsd: parsed.data.rateToUsd, updatedById: user.id },
  });

  return NextResponse.json(rate);
}
