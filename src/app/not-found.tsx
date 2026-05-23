import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <div className="border border-border bg-card p-12 text-center max-w-sm">
        <p className="text-5xl font-bold font-mono text-foreground mb-4">404</p>
        <p className="text-muted-foreground mb-6">This page doesn&apos;t exist.</p>
        <Link href="/" className="inline-flex items-center h-9 px-4 bg-primary text-primary-foreground border border-border text-sm font-medium hover:opacity-90">
          Go home
        </Link>
      </div>
    </main>
  );
}
