import { requireAdmin } from "@/lib/auth";
import { AdminPipelineClient } from "./pipeline-client";
import { prisma } from "@/lib/db";

export default async function AdminPipelinePage() {
  await requireAdmin();

  const [reps, deals] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SALES_REP" },
      orderBy: { name: "asc" },
    }),
    prisma.deal.findMany({
      orderBy: { dealValue: "desc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">All Deals Pipeline</h1>
        <p className="text-sm text-muted-foreground mt-1">View and filter open and closed deals across all reps.</p>
      </div>
      <AdminPipelineClient reps={reps} deals={deals} />
    </div>
  );
}
