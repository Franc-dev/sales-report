import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dealSchema } from "@/lib/zod/deals";
import { getWeekEnding } from "@/lib/derived";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRep();
  const { id } = await params;

  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing || existing.ownerId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const contentType = req.headers.get("content-type") ?? "";
  let body: Record<string, unknown>;
  let attachmentName: string | undefined;
  let attachmentData: Uint8Array<ArrayBuffer> | undefined;

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    body = JSON.parse(formData.get("data") as string);
    const file = formData.get("file") as File | null;
    if (file && file.size > 0) {
      attachmentName = file.name;
      attachmentData = new Uint8Array(await file.arrayBuffer() as ArrayBuffer);
    }
  } else {
    body = await req.json();
  }

  const parsed = dealSchema.safeParse({ ...existing, ...body });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { expectedCloseDate, partnerId, ...rest } = parsed.data;
  const wasOpen = !["CLOSED_WON", "CLOSED_LOST"].includes(existing.stage);
  const isNowClosed = ["CLOSED_WON", "CLOSED_LOST"].includes(rest.stage);
  const closedAt = isNowClosed ? (wasOpen ? new Date() : existing.closedAt) : null;

  const updateData: Record<string, unknown> = {
    ...rest,
    expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
    closedAt,
    partnerId: partnerId ?? existing.partnerId ?? null,
  };
  if (attachmentName && attachmentData) {
    updateData.attachmentName = attachmentName;
    updateData.attachmentData = attachmentData;
  }

  const deal = await prisma.deal.update({
    where: { id },
    data: updateData,
    select: {
      id: true, ownerId: true, account: true, contactPerson: true,
      dealValue: true, stage: true, probability: true,
      expectedCloseDate: true, nextStep: true, notes: true,
      closedAt: true, partnerId: true, attachmentName: true,
      createdAt: true, updatedAt: true,
    },
  });

  // Auto-link closed deal to today's daily log
  let linkedToLog = false;
  if (rest.stage === "CLOSED_WON" && wasOpen) {
    try {
      const todayDate = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
      const weekEnding = getWeekEnding(todayDate);
      await prisma.dailyLog.upsert({
        where: { userId_date: { userId: existing.ownerId, date: todayDate } },
        create: {
          userId: existing.ownerId,
          date: todayDate,
          weekEnding,
          dealsClosedCount: 1,
          revenueClosed: deal.dealValue,
        },
        update: {
          dealsClosedCount: { increment: 1 },
          revenueClosed: { increment: deal.dealValue },
        },
      });
      linkedToLog = true;
    } catch (err) {
      console.error("Failed to update daily log for CLOSED_WON:", err);
    }
  }

  return NextResponse.json({ ...deal, weightedValue: Math.round((deal.dealValue * deal.probability) / 100), linkedToLog });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRep();
  const { id } = await params;

  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing || existing.ownerId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.deal.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
