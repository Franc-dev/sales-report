import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { EditUserForm } from "./edit-user-form";
import { ExportRepButton } from "../export-rep-button";
import { DeleteUserButton } from "../delete-user-button";

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id, role: "SALES_REP" },
  });

  if (!user) notFound();

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Edit Rep</h1>
        <div className="flex items-center gap-2">
          <ExportRepButton userId={user.id} name={user.name} />
          <DeleteUserButton userId={user.id} name={user.name} />
        </div>
      </div>
      <div className="border border-border bg-card">
        <div className="px-6 py-6">
          <div className="mb-4 pb-4 border-b border-border">
            <p className="text-sm font-medium text-foreground">{user.name}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
          <EditUserForm user={user} />
        </div>
      </div>
    </div>
  );
}
