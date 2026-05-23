import { LoginForm } from "./login-form";
import { BarChart3, TrendingUp } from "lucide-react";

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-background flex">
      <div className="hidden lg:flex lg:w-1/2 bg-primary relative items-center justify-center overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-secondary blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-secondary blur-3xl" />
        </div>
        <div className="relative z-10 text-center px-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-foreground/10 mb-6">
            <TrendingUp className="w-8 h-8 text-primary-foreground" />
          </div>
          <h2 className="text-3xl font-bold text-primary-foreground mb-4">
            Mitsumi Distribution
          </h2>
          <p className="text-lg text-primary-foreground/80 max-w-md mx-auto">
            Sales reporting and pipeline management platform. Track performance, manage deals, and drive revenue growth.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-6 max-w-sm mx-auto">
            {[
              { value: "3x", label: "Faster Reporting" },
              { value: "100%", label: "Pipeline Visibility" },
              { value: "Real-time", label: "Team Insights" },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <p className="text-xl font-bold text-primary-foreground">{value}</p>
                <p className="text-xs text-primary-foreground/70 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-4 lg:hidden">
              <BarChart3 className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
            <p className="text-muted-foreground text-sm mt-1">Sign in to your account</p>
          </div>
          <div className="border border-border bg-card p-8">
            <LoginForm />
          </div>
        </div>
      </div>
    </main>
  );
}
