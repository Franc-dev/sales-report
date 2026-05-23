"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <div className="border border-border bg-card p-12 text-center max-w-sm">
        <p className="text-2xl font-bold text-destructive mb-2">Something went wrong</p>
        <p className="text-sm text-muted-foreground mb-6">{error.message}</p>
        <button
          onClick={reset}
          className="inline-flex items-center h-9 px-4 bg-primary text-primary-foreground border border-border text-sm font-medium hover:opacity-90"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
