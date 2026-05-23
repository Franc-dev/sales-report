import { ResetPasswordForm } from "./reset-password-form";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <div className="border border-border bg-card w-full max-w-sm mx-4">
        <div className="px-8 py-6 border-b border-border">
          <h1 className="text-xl font-bold text-foreground">Set New Password</h1>
        </div>
        <div className="px-8 py-6">
          <ResetPasswordForm token={token} />
        </div>
      </div>
    </main>
  );
}
