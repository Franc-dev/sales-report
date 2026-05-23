import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  COUNTRY_LABEL,
  COUNTRY_CURRENCY,
  DEFAULT_USD_RATES,
  EAST_AFRICAN_COUNTRIES,
  type EastAfricanCountry,
} from "@/lib/countries";

async function getUsdRates(): Promise<Record<string, number>> {
  const stored = await prisma.exchangeRate.findMany();
  const rates: Record<string, number> = { ...DEFAULT_USD_RATES };
  for (const r of stored) {
    rates[r.country] = r.rateToUsd;
  }
  return rates;
}

export async function GET(req: NextRequest) {
  await requireAdmin();
  const { searchParams } = new URL(req.url);
  const country = searchParams.get("country") as EastAfricanCountry | null;

  const usdRates = await getUsdRates();

  if (country && EAST_AFRICAN_COUNTRIES.includes(country)) {
    // Level 2: drill-down for a specific country
    const partners = await prisma.partner.findMany({
      where: { country },
      select: { id: true, name: true },
    });
    const partnerIds = partners.map((p) => p.id);

    const [logs, deals] = await Promise.all([
      prisma.dailyLog.findMany({
        where: { partnerId: { in: partnerIds } },
        select: {
          userId: true,
          newLeads: true,
          meetingsHeld: true,
          revenueClosed: true,
          user: { select: { name: true } },
        },
      }),
      prisma.deal.findMany({
        where: { partnerId: { in: partnerIds } },
        select: {
          ownerId: true,
          dealValue: true,
          partnerId: true,
          stage: true,
        },
      }),
    ]);

    // Aggregate per rep
    const repMap: Record<string, { repId: string; repName: string; leads: number; meetings: number; revenue: number; revenueUsd: number }> = {};
    for (const log of logs) {
      if (!repMap[log.userId]) {
        repMap[log.userId] = { repId: log.userId, repName: log.user.name, leads: 0, meetings: 0, revenue: 0, revenueUsd: 0 };
      }
      repMap[log.userId].leads += log.newLeads;
      repMap[log.userId].meetings += log.meetingsHeld;
      repMap[log.userId].revenue += log.revenueClosed;
      repMap[log.userId].revenueUsd += Math.round(log.revenueClosed / (usdRates[country] ?? DEFAULT_USD_RATES[country]));
    }

    // Aggregate per partner
    const partnerTotals: Record<string, { id: string; name: string; dealTotal: number; dealTotalUsd: number }> = {};
    for (const p of partners) {
      partnerTotals[p.id] = { id: p.id, name: p.name, dealTotal: 0, dealTotalUsd: 0 };
    }
    for (const deal of deals) {
      if (deal.partnerId && partnerTotals[deal.partnerId]) {
        partnerTotals[deal.partnerId].dealTotal += deal.dealValue;
        partnerTotals[deal.partnerId].dealTotalUsd += Math.round(deal.dealValue / (usdRates[country] ?? DEFAULT_USD_RATES[country]));
      }
    }

    return NextResponse.json({
      country,
      label: COUNTRY_LABEL[country],
      currency: COUNTRY_CURRENCY[country],
      rateToUsd: usdRates[country] ?? DEFAULT_USD_RATES[country],
      reps: Object.values(repMap).sort((a, b) => b.revenue - a.revenue),
      partners: Object.values(partnerTotals).sort((a, b) => b.dealTotal - a.dealTotal),
    });
  }

  // Level 1: all countries summary
  const partners = await prisma.partner.findMany({
    select: { id: true, country: true },
  });

  const partnersByCountry: Record<string, string[]> = {};
  for (const p of partners) {
    if (!partnersByCountry[p.country]) partnersByCountry[p.country] = [];
    partnersByCountry[p.country].push(p.id);
  }

  const [allLogs, allDeals] = await Promise.all([
    prisma.dailyLog.findMany({
      where: { partnerId: { not: null } },
      select: { partnerId: true, newLeads: true, meetingsHeld: true, revenueClosed: true },
    }),
    prisma.deal.findMany({
      where: { partnerId: { not: null } },
      select: { partnerId: true, dealValue: true },
    }),
  ]);

  // Build partner → country map
  const partnerCountry: Record<string, EastAfricanCountry> = {};
  for (const p of partners) partnerCountry[p.id] = p.country;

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

  const countryStats: Record<string, CountryStat> = {};

  for (const c of EAST_AFRICAN_COUNTRIES) {
    countryStats[c] = {
      country: c,
      label: COUNTRY_LABEL[c],
      currency: COUNTRY_CURRENCY[c],
      leads: 0,
      meetings: 0,
      revenue: 0,
      revenueUsd: 0,
      partnerDealTotal: 0,
      partnerDealTotalUsd: 0,
      partnerCount: (partnersByCountry[c] ?? []).length,
    };
  }

  for (const log of allLogs) {
    if (!log.partnerId) continue;
    const c = partnerCountry[log.partnerId];
    if (!c || !countryStats[c]) continue;
    const rate = usdRates[c] ?? DEFAULT_USD_RATES[c];
    countryStats[c].leads += log.newLeads;
    countryStats[c].meetings += log.meetingsHeld;
    countryStats[c].revenue += log.revenueClosed;
    countryStats[c].revenueUsd += Math.round(log.revenueClosed / rate);
  }

  for (const deal of allDeals) {
    if (!deal.partnerId) continue;
    const c = partnerCountry[deal.partnerId];
    if (!c || !countryStats[c]) continue;
    const rate = usdRates[c] ?? DEFAULT_USD_RATES[c];
    countryStats[c].partnerDealTotal += deal.dealValue;
    countryStats[c].partnerDealTotalUsd += Math.round(deal.dealValue / rate);
  }

  // Only return countries that have partners or activity
  const results = Object.values(countryStats).filter(
    (s) => s.partnerCount > 0 || s.leads > 0 || s.revenue > 0
  );

  return NextResponse.json(results);
}
