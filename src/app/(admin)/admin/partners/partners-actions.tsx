"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { EditPartnerModal } from "./edit-partner-modal";
import { DeletePartnerButton } from "./delete-partner-button";

interface Partner {
  id: string;
  name: string;
  country: string;
  notes: string | null;
}

export function PartnersActions({ partner }: { partner: Partner }) {
  const [editing, setEditing] = useState(false);

  return (
    <span className="flex items-center gap-2">
      <button
        onClick={() => setEditing(true)}
        title="Edit partner"
        className="text-muted-foreground hover:text-foreground transition-colors"
      >
        <Pencil size={14} />
      </button>
      <DeletePartnerButton partnerId={partner.id} partnerName={partner.name} />
      {editing && <EditPartnerModal partner={partner} onClose={() => setEditing(false)} />}
    </span>
  );
}
