import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/resend";
import { DailyReminderEmail } from "../../../../../emails/daily-reminder-email";
import React from "react";

export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  const dayOfWeek = today.getUTCDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return NextResponse.json({ skipped: "weekend" });
  }

  today.setUTCHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);

  const reps = await prisma.user.findMany({
    where: { role: "SALES_REP", isActive: true },
  });

  const logsToday = await prisma.dailyLog.findMany({
    where: { date: today },
    select: { userId: true },
  });
  const loggedUserIds = new Set(logsToday.map((l) => l.userId));

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const displayDate = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

  const results = await Promise.allSettled(
    reps
      .filter((rep) => !loggedUserIds.has(rep.id))
      .map((rep) =>
        sendEmail({
          to: rep.email,
          subject: `Reminder: Log your activity for ${displayDate}`,
          template: React.createElement(DailyReminderEmail, {
            name: rep.name,
            date: displayDate,
            logUrl: `${appUrl}/rep/daily-log/${todayStr}`,
          }),
        })
      )
  );

  return NextResponse.json({ sent: results.filter((r) => r.status === "fulfilled").length });
}
