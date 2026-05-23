import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  void admin;

  const reps = await prisma.user.findMany({
    where: { role: "SALES_REP", isActive: true },
    select: { id: true, name: true },
  });

  const locations = await Promise.all(
    reps.map(async (rep) => {
      const latest = await prisma.location.findFirst({
        where: { userId: rep.id },
        orderBy: { timestamp: "desc" },
      });
      return {
        repId: rep.id,
        repName: rep.name,
        latitude: latest?.latitude ?? null,
        longitude: latest?.longitude ?? null,
        accuracy: latest?.accuracy ?? null,
        timestamp: latest?.timestamp?.toISOString() ?? null,
      };
    })
  );

  return NextResponse.json(locations);
}
