import { NextRequest, NextResponse } from "next/server";
import { requireRep, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { partnerSchema } from "@/lib/zod/partners";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRep();
  const { id } = await params;
  const partner = await prisma.partner.findUnique({
    where: { id },
    select: { id: true, name: true, country: true, solutionFileName: true, notes: true, createdAt: true },
  });
  if (!partner) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(partner);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const existing = await prisma.partner.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = partnerSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const partner = await prisma.partner.update({
    where: { id },
    data: parsed.data,
    select: { id: true, name: true, country: true, solutionFileName: true, notes: true, createdAt: true },
  });
  return NextResponse.json(partner);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const existing = await prisma.partner.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.partner.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
