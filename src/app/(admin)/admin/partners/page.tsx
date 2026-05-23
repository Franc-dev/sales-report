import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { COUNTRY_LABEL, COUNTRY_CURRENCY } from "@/lib/countries";
import { PartnersHeader } from "./partners-header";
import { PartnersActions } from "./partners-actions";

export default async function PartnersPage() {
  await requireAdmin();

  const partners = await prisma.partner.findMany({
    orderBy: { createdAt: "desc" },
    include: { createdBy: { select: { name: true } } },
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <PartnersHeader />

      <div className="overflow-x-auto border border-border bg-card">
        {partners.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground text-sm">
            No partners yet. Add one manually or use Bulk Import.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted border-b border-border">
                  <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Partner Name</th>
                  <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Country</th>
                  <th className="hidden sm:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Currency</th>
                  <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Created By</th>
                  <th className="hidden md:table-cell text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Added</th>
                  <th className="text-left px-4 py-3 text-xs font-medium uppercase text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {partners.map((p) => (
                  <tr key={p.id} className="border-b border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium text-foreground">{p.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{COUNTRY_LABEL[p.country as keyof typeof COUNTRY_LABEL] ?? p.country}</td>
                    <td className="hidden sm:table-cell px-4 py-3 font-mono text-xs">{COUNTRY_CURRENCY[p.country as keyof typeof COUNTRY_CURRENCY] ?? "—"}</td>
                    <td className="hidden md:table-cell px-4 py-3 text-muted-foreground">{p.createdBy.name}</td>
                    <td className="hidden md:table-cell px-4 py-3 text-muted-foreground text-xs">
                      {p.createdAt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3">
                      <PartnersActions partner={{ id: p.id, name: p.name, country: p.country, notes: p.notes }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
