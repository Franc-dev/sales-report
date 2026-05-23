"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { NewPartnerModal } from "./new-partner-modal";

export function PartnersHeader() {
  const [showModal, setShowModal] = useState(false);

  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Partners</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage East African partner companies</p>
      </div>
      <div className="flex gap-2">
        <Link
          href="/admin/partners/upload"
          className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium border border-border bg-background hover:bg-muted transition-colors"
        >
          <Upload size={14} />
          Bulk Import
        </Link>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 h-9 px-4 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus size={14} />
          Add Partner
        </button>
      </div>
      {showModal && <NewPartnerModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
