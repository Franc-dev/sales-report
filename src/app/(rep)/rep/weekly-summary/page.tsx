import { requireRep } from "@/lib/auth";
import { getWeekEnding } from "@/lib/derived";
import { WeeklySummaryClient } from "./weekly-summary-client";

export default async function WeeklySummaryPage() {
  await requireRep();
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const weekEnding = getWeekEnding(today);
  const weekEndingStr = weekEnding.toISOString().slice(0, 10);

  return <WeeklySummaryClient weekEnding={weekEndingStr} />;
}
