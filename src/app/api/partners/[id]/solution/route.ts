import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRep();
  const { id } = await params;

  const existing = await prisma.partner.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const data = new Uint8Array(await file.arrayBuffer() as ArrayBuffer);
  await prisma.partner.update({
    where: { id },
    data: { solutionFileName: file.name, solutionData: data },
  });

  return NextResponse.json({ ok: true });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  await requireRep();
  const { id } = await params;

  const partner = await prisma.partner.findUnique({
    where: { id },
    select: { solutionFileName: true, solutionData: true },
  });

  if (!partner || !partner.solutionData || !partner.solutionFileName) {
    return NextResponse.json({ error: "No solution file" }, { status: 404 });
  }

  return new NextResponse(partner.solutionData, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${partner.solutionFileName}"`,
    },
  });
}
