import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const user = await requireRep();
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") ?? user.id;

  // Admin can view any rep; rep can only view own
  if (userId !== user.id && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const logs = await prisma.dailyLog.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 30,
  });

  return NextResponse.json(logs);
}
