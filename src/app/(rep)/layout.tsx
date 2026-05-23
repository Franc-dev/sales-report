import { requireRep } from "@/lib/auth";
import { RepSidebar } from "@/components/features/rep-sidebar";
import { LocationTracker } from "@/components/features/location-tracker";

export default async function RepLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRep();
  return (
    <div className="flex min-h-screen bg-background">
      <RepSidebar user={{ name: user.name, email: user.email }} />
      <main className="flex-1 md:pl-60 pt-12 md:pt-0">
        <LocationTracker />
        {children}
      </main>
    </div>
  );
}
