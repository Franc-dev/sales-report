import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeactivateButton } from "./deactivate-button";
import { UsersHeader } from "./users-header";
import { ExportRepButton } from "./export-rep-button";
import { DeleteUserButton } from "./delete-user-button";

export default async function UsersPage() {
  await requireAdmin();

  const users = await prisma.user.findMany({
    where: { role: "SALES_REP" },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <UsersHeader />

      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted border-b border-border">
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">
                Name
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">
                Email
              </th>
              <th className="hidden sm:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">
                Revenue Target
              </th>
              <th className="hidden md:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">
                Calls Target
              </th>
              <th className="hidden md:table-cell text-right px-4 py-3 text-xs font-medium uppercase text-muted-foreground font-mono">
                Meetings Target
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">
                Status
              </th>
              <th className="px-4 py-3 text-xs font-medium uppercase text-muted-foreground">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-center py-12 text-muted-foreground"
                >
                  No reps yet. Click &quot;+ Add Rep&quot; above to add your first rep.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-border hover:bg-muted/50"
                >
                  <td className="px-4 py-3 font-medium">{user.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {user.email}
                  </td>
                  <td className="hidden sm:table-cell px-4 py-3 text-right font-mono">
                    {user.monthlyRevenueTarget.toLocaleString()}
                  </td>
                  <td className="hidden md:table-cell px-4 py-3 text-right font-mono">
                    {user.monthlyCallsTarget}
                  </td>
                  <td className="hidden md:table-cell px-4 py-3 text-right font-mono">
                    {user.monthlyMeetingsTarget}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={user.isActive ? "secondary" : "muted"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 justify-center">
                        <Link
                          href={`/admin/reps/${user.id}`}
                          className="text-primary text-xs hover:underline"
                        >
                          View
                        </Link>
                        <span className="text-muted-foreground/30">|</span>
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="text-primary text-xs hover:underline"
                        >
                          Edit
                        </Link>
                        <span className="text-muted-foreground/30">|</span>
                        <ExportRepButton userId={user.id} name={user.name} />
                        <span className="text-muted-foreground/30">|</span>
                        <DeactivateButton
                          userId={user.id}
                          isActive={user.isActive}
                          name={user.name}
                        />
                        <span className="text-muted-foreground/30">|</span>
                        <DeleteUserButton userId={user.id} name={user.name} />
                      </div>
                    </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
