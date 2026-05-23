"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

interface Props {
  partnerId: string;
  partnerName: string;
}

export function DeletePartnerButton({ partnerId, partnerName }: Props) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    const res = await fetch(`/api/partners/${partnerId}`, { method: "DELETE" });
    if (res.ok) {
      router.refresh();
    } else {
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (confirming) {
    return (
      <span className="flex items-center gap-1">
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="text-xs text-destructive hover:underline font-medium"
        >
          {deleting ? "Deleting…" : "Confirm"}
        </button>
        <span className="text-muted-foreground">/</span>
        <button onClick={() => setConfirming(false)} className="text-xs text-muted-foreground hover:underline">
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      title={`Delete ${partnerName}`}
      className="text-muted-foreground hover:text-destructive transition-colors"
    >
      <Trash2 size={14} />
    </button>
  );
}
