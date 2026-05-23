"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CountrySelect } from "@/components/ui/country-select";
import { Spinner } from "@/components/ui/spinner";

interface Props {
  onClose: () => void;
}

export function NewPartnerModal({ onClose }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !country) return;
    setSaving(true);
    setError(null);

    const res = await fetch("/api/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, country, notes }),
    });

    if (res.ok) {
      router.refresh();
      onClose();
    } else {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to create partner");
      setSaving(false);
    }
  }

  return (
    <Modal isOpen={true} title="Add Partner" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-sm text-destructive border border-destructive/30 bg-destructive/5 px-3 py-2">{error}</p>
        )}
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-foreground">Partner Name *</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Safaricom PLC" required />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-foreground">Country *</label>
          <CountrySelect value={country} onChange={setCountry} required />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-foreground">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes about this partner"
            rows={3}
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-1 focus:ring-ring resize-none"
          />
        </div>
        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={saving || !name || !country} className="flex-1">
            {saving ? <Spinner size="sm" /> : "Create Partner"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
