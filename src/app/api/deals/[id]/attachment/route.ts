import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRep();
  const { id } = await params;

  const deal = await prisma.deal.findUnique({
    where: { id },
    select: { ownerId: true, attachmentName: true, attachmentData: true },
  });

  if (!deal || (deal.ownerId !== user.id && user.role !== "SUPER_ADMIN")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!deal.attachmentData || !deal.attachmentName) {
    return NextResponse.json({ error: "No attachment" }, { status: 404 });
  }

  return new NextResponse(deal.attachmentData, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${deal.attachmentName}"`,
    },
  });
}
