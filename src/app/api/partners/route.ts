import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { partnerSchema } from "@/lib/zod/partners";

export async function GET() {
  await requireRep();
  const partners = await prisma.partner.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, country: true, solutionFileName: true, notes: true, createdAt: true },
  });
  return NextResponse.json(partners);
}

export async function POST(req: NextRequest) {
  const user = await requireRep();
  const body = await req.json();

  const parsed = partnerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const partner = await prisma.partner.create({
    data: { ...parsed.data, createdById: user.id },
    select: { id: true, name: true, country: true, solutionFileName: true, notes: true, createdAt: true },
  });

  return NextResponse.json(partner, { status: 201 });
}
