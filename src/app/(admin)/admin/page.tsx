import { requireAdmin } from "@/lib/auth";
import { getWeekEnding } from "@/lib/derived";
import { AdminDashboardClient } from "./admin-dashboard-client";

export default async function AdminDashboardPage() {
  await requireAdmin();
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const weekEnding = getWeekEnding(today).toISOString().slice(0, 10);
  return <AdminDashboardClient defaultWeekEnding={weekEnding} />;
}
