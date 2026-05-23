import { NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await requireRep();
  const deals = await prisma.deal.findMany({
    where: {
      ownerId: user.id,
      stage: { notIn: ["CLOSED_WON", "CLOSED_LOST"] },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(deals);
}
