import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ date: string }> }) {
  const user = await requireRep();
  const { date } = await params;
  const userId = req.nextUrl.searchParams.get("userId") ?? user.id;

  if (userId !== user.id && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const dateObj = new Date(date + "T00:00:00.000Z");
  const log = await prisma.dailyLog.findUnique({
    where: { userId_date: { userId, date: dateObj } },
    select: { newLeadSolutionName: true, newLeadSolutionData: true },
  });

  if (!log?.newLeadSolutionData || !log?.newLeadSolutionName) {
    return NextResponse.json({ error: "No solution file" }, { status: 404 });
  }

  return new NextResponse(log.newLeadSolutionData, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${log.newLeadSolutionName}"`,
    },
  });
}
