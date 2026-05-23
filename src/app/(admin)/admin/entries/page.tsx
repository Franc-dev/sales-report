import { requireAdmin } from "@/lib/auth";
import { EntriesClient } from "./entries-client";
import { prisma } from "@/lib/db";

export default async function AdminEntriesPage() {
  await requireAdmin();

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));

  const [reps, logs] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SALES_REP" },
      orderBy: { name: "asc" },
    }),
    prisma.dailyLog.findMany({
      where: { date: { gte: monthStart } },
      orderBy: { date: "desc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">All Daily Entries</h1>
        <p className="text-sm text-muted-foreground mt-1">View and filter activity logs across all reps.</p>
      </div>
      <EntriesClient reps={reps} logs={logs} />
    </div>
  );
}
