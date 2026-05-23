import { requireRep } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { DailyLogForm } from "./daily-log-form";
import { getWeekEnding } from "@/lib/derived";

export default async function DailyLogPage({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const user = await requireRep();
  const { date } = await params;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();

  const dateObj = new Date(date + "T00:00:00.000Z");
  const weekEnding = getWeekEnding(dateObj);

  const log = await prisma.dailyLog.findUnique({
    where: { userId_date: { userId: user.id, date: dateObj } },
  });

  const displayDate = dateObj.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
      <div className="mb-6">
        <p className="text-xs text-muted-foreground uppercase font-medium mb-1">
          Week ending {weekEnding.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
        </p>
        <h1 className="text-2xl font-bold text-foreground">{displayDate}</h1>
      </div>
      <DailyLogForm date={date} log={log} />
    </div>
  );
}
