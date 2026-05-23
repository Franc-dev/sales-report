import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  await requireAdmin();
  const { searchParams } = new URL(req.url);
  const repId = searchParams.get("repId");
  const weekEnding = searchParams.get("weekEnding");

  if (!repId || !weekEnding) {
    return NextResponse.json({ error: "repId and weekEnding are required" }, { status: 400 });
  }

  const weekStart = new Date(weekEnding + "T00:00:00.000Z");
  weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  const weekEnd = new Date(weekEnding + "T00:00:00.000Z");

  const [dailyLogs, deals, weeklySummary, rep] = await Promise.all([
    prisma.dailyLog.findMany({
      where: { userId: repId, date: { gte: weekStart, lte: weekEnd } },
      orderBy: { date: "asc" },
    }),
    prisma.deal.findMany({
      where: { ownerId: repId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.weeklySummary.findUnique({
      where: { userId_weekEnding: { userId: repId, weekEnding: weekEnd } },
    }),
    prisma.user.findUnique({
      where: { id: repId },
      select: { id: true, name: true },
    }),
  ]);

  return NextResponse.json({ rep, dailyLogs, deals, weeklySummary });
}
