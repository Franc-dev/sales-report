import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dealSchema } from "@/lib/zod/deals";
import { STAGE_PROBABILITY } from "@/lib/derived";

export async function GET(req: NextRequest) {
  const user = await requireRep();
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") ?? user.id;
  const filter = searchParams.get("filter") ?? "open";

  if (userId !== user.id && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  type DealStageFilter =
    | { stage: { in: ("LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION")[] } }
    | { stage: { in: ("CLOSED_WON" | "CLOSED_LOST")[] } }
    | Record<string, never>;

  const stageFilter: DealStageFilter =
    filter === "open"
      ? { stage: { in: ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION"] as const } }
      : filter === "closed"
      ? { stage: { in: ["CLOSED_WON", "CLOSED_LOST"] as const } }
      : {};

  const deals = await prisma.deal.findMany({
    where: { ownerId: userId, ...stageFilter },
    orderBy: [{ expectedCloseDate: "asc" }, { stage: "asc" }],
    select: {
      id: true,
      ownerId: true,
      account: true,
      contactPerson: true,
      dealValue: true,
      stage: true,
      probability: true,
      expectedCloseDate: true,
      nextStep: true,
      notes: true,
      closedAt: true,
      partnerId: true,
      attachmentName: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const withWeighted = deals.map((d) => ({
    ...d,
    weightedValue: Math.round((d.dealValue * d.probability) / 100),
  }));

  return NextResponse.json(withWeighted);
}

export async function POST(req: NextRequest) {
  const user = await requireRep();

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

  if (body.probability === undefined && body.stage) {
    body.probability = STAGE_PROBABILITY[body.stage as string] ?? 10;
  }

  const parsed = dealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { expectedCloseDate, partnerId, ...rest } = parsed.data;
  const closedAt =
    rest.stage === "CLOSED_WON" || rest.stage === "CLOSED_LOST" ? new Date() : null;

  const deal = await prisma.deal.create({
    data: {
      ownerId: user.id,
      ...rest,
      expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
      closedAt,
      partnerId: partnerId ?? null,
      ...(attachmentName && attachmentData ? { attachmentName, attachmentData } : {}),
    },
  });

  return NextResponse.json(
    { ...deal, attachmentData: undefined, weightedValue: Math.round((deal.dealValue * deal.probability) / 100) },
    { status: 201 }
  );
}
