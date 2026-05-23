import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/resend";
import { WeeklyDigestEmail } from "../../../../../emails/weekly-digest-email";
import { getWeekEnding } from "@/lib/derived";
import React from "react";

export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Last week's ending (Monday morning → last Sunday)
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  const lastSunday = new Date(now);
  lastSunday.setUTCDate(lastSunday.getUTCDate() - 1);
  const weekEnding = getWeekEnding(lastSunday);

  const [admins, reps, logs, blockerLogs] = await Promise.all([
    prisma.user.findMany({ where: { role: "SUPER_ADMIN", isActive: true } }),
    prisma.user.findMany({ where: { role: "SALES_REP", isActive: true } }),
    prisma.dailyLog.findMany({ where: { weekEnding } }),
    prisma.dailyLog.findMany({ where: { weekEnding, blockers: { not: "" } }, include: { user: { select: { name: true } } } }),
  ]);

  const repSummaries = reps.map((rep) => {
    const repLogs = logs.filter((l) => l.userId === rep.id);
    return {
      name: rep.name,
      callsMade: repLogs.reduce((a, l) => a + l.callsMade, 0),
      meetingsHeld: repLogs.reduce((a, l) => a + l.meetingsHeld, 0),
      newLeads: repLogs.reduce((a, l) => a + l.newLeads, 0),
      proposalsSent: repLogs.reduce((a, l) => a + l.proposalsSent, 0),
      dealsClosedCount: repLogs.reduce((a, l) => a + l.dealsClosedCount, 0),
      revenueClosed: repLogs.reduce((a, l) => a + l.revenueClosed, 0),
    };
  });

  const blockers = blockerLogs
    .filter((l) => l.blockers && l.blockers.trim())
    .map((l) => ({
      repName: l.user.name,
      date: l.date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
      text: l.blockers ?? "",
    }));

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const weekEndingStr = weekEnding.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  await Promise.allSettled(
    admins.map((admin) =>
      sendEmail({
        to: admin.email,
        subject: `Weekly digest — ${weekEndingStr}`,
        template: React.createElement(WeeklyDigestEmail, {
          weekEnding: weekEndingStr,
          reps: repSummaries,
          blockers,
          dashboardUrl: `${appUrl}/admin`,
        }),
      })
    )
  );

  return NextResponse.json({ ok: true });
}
