import { ChangePasswordForm } from "./change-password-form";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <div className="border border-border bg-card w-full max-w-sm mx-4">
        <div className="px-8 py-6 border-b border-border">
          <div className="bg-muted px-4 py-3 mb-4 text-sm text-muted-foreground">
            Please set a new password before continuing.
          </div>
          <h1 className="text-xl font-bold text-foreground">Change Password</h1>
        </div>
        <div className="px-8 py-6">
          <ChangePasswordForm />
        </div>
      </div>
    </main>
  );
}
