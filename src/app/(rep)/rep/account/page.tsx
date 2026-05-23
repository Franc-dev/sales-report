import { getCurrentUser } from "@/lib/auth";
import { AccountClient } from "./account-client";
import { redirect } from "next/navigation";

export default async function RepAccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account and view your targets.</p>
      </div>
      <AccountClient user={user} />
    </div>
  );
}
