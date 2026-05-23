"use client";

import { useState, useEffect } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STAGE_PROBABILITY } from "@/lib/derived";
import { Modal } from "@/components/ui/modal";

type DealStage = "LEAD" | "QUALIFIED" | "PROPOSAL_SENT" | "NEGOTIATION" | "CLOSED_WON" | "CLOSED_LOST";

interface Deal {
  id: string;
  account: string;
  contactPerson: string | null;
  dealValue: number;
  stage: DealStage;
  probability: number;
  expectedCloseDate: string | null;
  nextStep: string | null;
  notes: string | null;
  partnerId: string | null;
  attachmentName: string | null;
}

interface PartnerOption {
  id: string;
  name: string;
  country: string;
}

interface DealModalProps {
  deal: Deal | null;
  onClose: () => void;
  onSaved: () => void;
}

const STAGES: DealStage[] = ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"];
const STAGE_LABELS: Record<DealStage, string> = {
  LEAD: "Lead", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal Sent",
  NEGOTIATION: "Negotiation", CLOSED_WON: "Closed Won", CLOSED_LOST: "Closed Lost",
};

export function DealModal({ deal, onClose, onSaved }: DealModalProps) {
  const isEdit = !!deal;
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [stage, setStage] = useState<DealStage>(deal?.stage ?? "LEAD");
  const [probability, setProbability] = useState(deal?.probability ?? STAGE_PROBABILITY["LEAD"]);
  const [partners, setPartners] = useState<PartnerOption[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(deal?.partnerId ?? "");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  useEffect(() => {
    fetch("/api/partners")
      .then((r) => r.json())
      .then((d: PartnerOption[]) => setPartners(d))
      .catch(() => {});
  }, []);

  function handleStageChange(s: DealStage) {
    setStage(s);
    setProbability(STAGE_PROBABILITY[s]);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = e.currentTarget;

    const dealData = {
      account: (form.elements.namedItem("account") as HTMLInputElement).value,
      contactPerson: (form.elements.namedItem("contactPerson") as HTMLInputElement).value,
      dealValue: Number((form.elements.namedItem("dealValue") as HTMLInputElement).value),
      stage,
      probability,
      expectedCloseDate: (form.elements.namedItem("expectedCloseDate") as HTMLInputElement).value || undefined,
      nextStep: (form.elements.namedItem("nextStep") as HTMLInputElement).value,
      notes: (form.elements.namedItem("notes") as HTMLTextAreaElement).value,
      partnerId: selectedPartnerId || undefined,
    };

    try {
      const url = isEdit ? `/api/deals/${deal.id}` : "/api/deals";
      const method = isEdit ? "PATCH" : "POST";
      let res: Response;

      if (attachmentFile) {
        const fd = new FormData();
        fd.append("data", JSON.stringify(dealData));
        fd.append("file", attachmentFile);
        res = await fetch(url, { method, body: fd });
      } else {
        res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dealData),
        });
      }

      const json = await res.json();
      if (!res.ok) { setError(json.error ?? "Something went wrong."); return; }
      if (json.linkedToLog) {
        alert("Deal marked as Won! Today’s daily log has been updated automatically.");
      }
      onSaved();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    if (!deal || !confirm(`Delete deal "${deal.account}"?`)) return;
    await fetch(`/api/deals/${deal.id}`, { method: "DELETE" });
    onSaved();
  }

  return (
    <Modal isOpen={true} onClose={onClose} title={isEdit ? "Edit Deal" : "New Deal"} maxWidth="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p className="text-destructive text-sm">{error}</p>}
        <div className="flex flex-col gap-1">
          <label htmlFor="account" className="text-sm font-medium">Account *</label>
          <Input id="account" name="account" required defaultValue={deal?.account} placeholder="Company Name" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="contactPerson" className="text-sm font-medium">Contact Person</label>
          <Input id="contactPerson" name="contactPerson" defaultValue={deal?.contactPerson ?? ""} placeholder="Jane Smith" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="dealValue" className="text-sm font-medium">Deal Value (USD) *</label>
          <Input id="dealValue" name="dealValue" type="number" min="0" required defaultValue={deal?.dealValue ?? 0} className="font-mono" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Stage *</label>
          <select
            value={stage}
            onChange={(e) => handleStageChange(e.target.value as DealStage)}
            className="h-10 w-full px-3 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="probability" className="text-sm font-medium">Probability %</label>
          <Input
            id="probability"
            name="probability"
            type="number"
            min="0"
            max="100"
            value={probability}
            onChange={(e) => setProbability(Number(e.target.value))}
            className="font-mono"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="expectedCloseDate" className="text-sm font-medium">Expected Close Date</label>
          <Input
            id="expectedCloseDate"
            name="expectedCloseDate"
            type="date"
            defaultValue={deal?.expectedCloseDate ? new Date(deal.expectedCloseDate).toISOString().slice(0, 10) : ""}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="nextStep" className="text-sm font-medium">Next Step</label>
          <Input id="nextStep" name="nextStep" defaultValue={deal?.nextStep ?? ""} placeholder="Schedule demo call" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="notes" className="text-sm font-medium">Notes</label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            defaultValue={deal?.notes ?? ""}
            className="w-full px-3 py-2 text-sm bg-background text-foreground border border-border resize-none focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Partner</label>
          <select
            value={selectedPartnerId}
            onChange={(e) => setSelectedPartnerId(e.target.value)}
            className="h-10 w-full px-3 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">No partner</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Attachment (Excel)</label>
          {deal?.attachmentName && !attachmentFile && (
            <a
              href={`/api/deals/${deal.id}/attachment`}
              className="inline-flex items-center gap-1 text-xs text-primary underline mb-1"
              target="_blank"
              rel="noreferrer"
            >
              <Download size={12} />
              {deal.attachmentName}
            </a>
          )}
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)}
            className="text-sm text-foreground file:mr-3 file:h-7 file:px-3 file:text-xs file:border file:border-border file:bg-muted file:text-foreground hover:file:bg-muted/80"
          />
          {attachmentFile && (
            <p className="text-xs text-muted-foreground">{attachmentFile.name} selected</p>
          )}
        </div>
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={pending} className="flex-1">
            {pending ? "Saving..." : isEdit ? "Save Changes" : "Create Deal"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        </div>
        {isEdit && (
          <button
            type="button"
            onClick={handleDelete}
            className="w-full text-xs text-destructive hover:underline py-1"
          >
            Delete deal
          </button>
        )}
      </form>
    </Modal>
  );
}
