"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export function LeadDetailButton({ name, solutionName, date }: { name: string; solutionName: string | null; date: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-primary hover:underline text-sm"
      >
        {name}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setOpen(false)}>
          <div
            className="bg-card border border-border rounded-lg shadow-xl w-full max-w-md p-6 mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Lead Details</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-muted-foreground hover:text-foreground text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <span className="text-xs text-muted-foreground uppercase">Name</span>
                <p className="text-sm font-medium text-foreground">{name}</p>
              </div>
              {solutionName ? (
                <div>
                  <span className="text-xs text-muted-foreground uppercase">Solution File</span>
                  <a
                    href={`/api/daily-logs/${date}/solution`}
                    className="inline-flex items-center gap-1 text-sm text-primary underline mt-1"
                  >
                    <Download size={14} />
                    {solutionName}
                  </a>
                </div>
              ) : null}
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="button" size="sm" onClick={() => setOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
