"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface DealInfo {
  id: string;
  account: string;
  attachmentName: string | null;
}

export function DealFilesButton({ deals }: { deals: DealInfo[] }) {
  const [open, setOpen] = useState(false);

  const hasFiles = deals.some((d) => d.attachmentName);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-primary hover:underline text-sm"
      >
        {hasFiles ? "📎 " : ""}{deals.length} deal{deals.length > 1 ? "s" : ""}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setOpen(false)}>
          <div
            className="bg-card border border-border rounded-lg shadow-xl w-full max-w-lg p-6 mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Closed Deals</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-muted-foreground hover:text-foreground text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {deals.map((deal) => (
                <div key={deal.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <span className="text-sm font-medium text-foreground">{deal.account}</span>
                  {deal.attachmentName ? (
                    <a
                      href={`/api/deals/${deal.id}/attachment`}
                      className="inline-flex items-center gap-1 text-xs text-primary underline"
                    >
                      <Download size={12} />
                      {deal.attachmentName}
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">No file</span>
                  )}
                </div>
              ))}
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
