import { NextRequest, NextResponse } from "next/server";
import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWeekEnding } from "@/lib/derived";
import { z } from "zod";
import { sendEmail } from "@/lib/resend";
import { BlockerAlertEmail } from "../../../../../emails/blocker-alert-email";
import React from "react";

const dailyLogSchema = z.object({
  callsMade: z.coerce.number().min(0),
  meetingsHeld: z.coerce.number().min(0),
  newLeads: z.coerce.number().min(0),
  proposalsSent: z.coerce.number().min(0),
  dealsClosedCount: z.coerce.number().min(0).optional().default(0),
  revenueClosed: z.coerce.number().min(0).optional().default(0),
  blockers: z.string().optional().default(""),
  prioritiesTomorrow: z.string().optional().default(""),
  partnerId: z.string().optional(),
  newLeadName: z.string().optional(),
  newLeadSolutionName: z.string().optional(),
  newLeadSolutionData: z.string().optional(),
  closedDealIds: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  locationAccuracy: z.number().optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ date: string }> }) {
  const user = await requireRep();
  const { date } = await params;
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId") ?? user.id;

  if (userId !== user.id && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const dateObj = new Date(date + "T00:00:00.000Z");
  const log = await prisma.dailyLog.findUnique({
    where: { userId_date: { userId, date: dateObj } },
  });

  return NextResponse.json(log);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ date: string }> }) {
  const user = await requireRep();
  const { date } = await params;

  const body = await req.json();
  const parsed = dailyLogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const dateObj = new Date(date + "T00:00:00.000Z");
  const weekEnding = getWeekEnding(dateObj);

  const { partnerId, newLeadSolutionData, closedDealIds, ...rest } = parsed.data;

  const upsertData: Record<string, unknown> = { ...rest };

  if (partnerId) upsertData.partnerId = partnerId;
  else upsertData.partnerId = null;

  if (newLeadSolutionData) {
    upsertData.newLeadSolutionData = Buffer.from(newLeadSolutionData, "base64");
  }

  if (closedDealIds) {
    let ids: string[] = [];
    try { ids = JSON.parse(closedDealIds); } catch { /* ignore */ }
    if (ids.length > 0) {
      const deals = await prisma.deal.findMany({
        where: { id: { in: ids }, ownerId: user.id },
      });
      const totalRevenue = deals.reduce((sum, d) => sum + d.dealValue, 0);
      upsertData.dealsClosedCount = deals.length;
      upsertData.revenueClosed = totalRevenue;
      await prisma.deal.updateMany({
        where: { id: { in: ids }, ownerId: user.id },
        data: { stage: "CLOSED_WON", closedAt: dateObj },
      });
    }
    upsertData.closedDealIds = closedDealIds;
  }

  const log = await prisma.dailyLog.upsert({
    where: { userId_date: { userId: user.id, date: dateObj } },
    create: { userId: user.id, date: dateObj, weekEnding, ...upsertData } as any,
    update: { weekEnding, ...upsertData } as any,
  });

  if (parsed.data.blockers && parsed.data.blockers.trim().length > 0) {
    const admin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN", isActive: true } });
    if (admin) {
      const appUrl = process.env.APP_URL ?? "http://localhost:3000";
      sendEmail({
        to: admin.email,
        subject: `Blocker reported by ${user.name}`,
        template: React.createElement(BlockerAlertEmail, {
          repName: user.name,
          date: dateObj.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }),
          blockerText: parsed.data.blockers,
          logUrl: `${appUrl}/admin/reps/${user.id}/daily-log`,
        }),
      }).catch(() => {});
    }
  }

  return NextResponse.json(log);
}
