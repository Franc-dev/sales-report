import Link from "next/link";
import { TrendingUp, GitBranch, BarChart3 } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <div className="border border-border bg-card p-12 text-center max-w-md w-full mx-4">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-5">
          <TrendingUp className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Mitsumi Sales</h1>
        <p className="text-muted-foreground text-sm mb-8">
          Sales reporting and pipeline management
        </p>
        <div className="flex items-center justify-center gap-6 mb-8 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <BarChart3 size={14} className="text-primary" /> Reports
          </span>
          <span className="flex items-center gap-1.5">
            <GitBranch size={14} className="text-primary" /> Pipeline
          </span>
          <span className="flex items-center gap-1.5">
            <TrendingUp size={14} className="text-primary" /> Insights
          </span>
        </div>
        <Link
          href="/login"
          className="inline-flex items-center justify-center h-11 px-8 bg-primary text-primary-foreground border border-border font-medium text-sm hover:opacity-90 transition-all active:translate-y-px"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
