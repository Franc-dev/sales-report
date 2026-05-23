import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <div className="border border-border bg-card w-full max-w-sm mx-4">
        <div className="px-8 py-6 border-b border-border">
          <h1 className="text-xl font-bold text-foreground">Reset Password</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Enter your email to receive reset instructions.
          </p>
        </div>
        <div className="px-8 py-6">
          <ForgotPasswordForm />
        </div>
      </div>
    </main>
  );
}
