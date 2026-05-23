import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { getWeekEnding } from "@/lib/derived";
import { RepDetailClient } from "./rep-detail-client";

export default async function AdminRepDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const rep = await prisma.user.findUnique({
    where: { id, role: "SALES_REP" },
    select: { id: true, name: true, email: true, monthlyRevenueTarget: true, monthlyCallsTarget: true, monthlyMeetingsTarget: true, isActive: true },
  });

  if (!rep) notFound();

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const defaultWeekEnding = getWeekEnding(today).toISOString().slice(0, 10);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Admin banner */}
      <div className="bg-accent text-accent-foreground px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2">
        <span className="text-xs font-medium uppercase">Admin View</span>
        <span className="text-xs">—</span>
        <span className="text-sm font-semibold">{rep.name}</span>
        <span className="text-xs text-accent-foreground/70 ml-auto">{rep.email}</span>
      </div>

      <div className="p-4 sm:p-6 lg:p-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{rep.name}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Targets — Revenue: <span className="font-mono">{rep.monthlyRevenueTarget.toLocaleString()}</span> &nbsp;|&nbsp;
              Calls: <span className="font-mono">{rep.monthlyCallsTarget}</span> &nbsp;|&nbsp;
              Meetings: <span className="font-mono">{rep.monthlyMeetingsTarget}</span>
            </p>
          </div>
          <a
            href="/admin/users"
            className="text-xs text-muted-foreground hover:text-foreground border border-border px-3 py-1.5 transition-colors"
          >
            ← Back to reps
          </a>
        </div>

        <RepDetailClient repId={rep.id} defaultWeekEnding={defaultWeekEnding} />
      </div>
    </div>
  );
}
