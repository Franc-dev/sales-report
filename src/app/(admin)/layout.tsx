import { requireAdmin } from "@/lib/auth";
import { AdminSidebar } from "@/components/features/admin-sidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar user={{ name: user.name, email: user.email }} />
      <main className="flex-1 md:pl-60 pt-12 md:pt-0">
        {children}
      </main>
    </div>
  );
}
