"use client";

import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CountrySelect } from "@/components/ui/country-select";
import { useCurrency } from "@/lib/currency";

interface Log {
  callsMade: number;
  meetingsHeld: number;
  newLeads: number;
  proposalsSent: number;
  dealsClosedCount: number;
  revenueClosed: number;
  blockers: string | null;
  prioritiesTomorrow: string | null;
  partnerId: string | null;
  newLeadName: string | null;
  newLeadSolutionName: string | null;
  closedDealIds: string | null;
}

interface PartnerOption {
  id: string;
  name: string;
  country: string;
}

interface DealOption {
  id: string;
  account: string;
  contactPerson: string | null;
  dealValue: number;
  stage: string;
  probability: number;
}

const numFields = [
  { name: "callsMade", label: "Calls Made" },
  { name: "meetingsHeld", label: "Meetings Held" },
  { name: "proposalsSent", label: "Proposals Sent" },
];

export function DailyLogForm({ date, log }: { date: string; log: Log | null }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { format } = useCurrency();

  const [partners, setPartners] = useState<PartnerOption[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(log?.partnerId ?? "");
  const [isNewPartner, setIsNewPartner] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState("");
  const [newPartnerCountry, setNewPartnerCountry] = useState("");
  const [newPartnerFile, setNewPartnerFile] = useState<File | null>(null);

  const [hasNewLead, setHasNewLead] = useState(log ? (log.newLeads ?? 0) > 0 : false);
  const [newLeadName, setNewLeadName] = useState(log?.newLeadName ?? "");
  const [newLeadFile, setNewLeadFile] = useState<File | null>(null);

  const [hasClosedDeal, setHasClosedDeal] = useState(log ? (log.dealsClosedCount ?? 0) > 0 : false);
  const [deals, setDeals] = useState<DealOption[]>([]);
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(new Set(log?.closedDealIds ? JSON.parse(log.closedDealIds) : []));
  const [showDealModal, setShowDealModal] = useState(false);
  const [loadingDeals, setLoadingDeals] = useState(false);

  useEffect(() => {
    fetch("/api/partners")
      .then((r) => r.json())
      .then((d: PartnerOption[]) => setPartners(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (showDealModal) {
      setLoadingDeals(true);
      fetch("/api/deals/my")
        .then((r) => r.json())
        .then((d: DealOption[]) => setDeals(d))
        .catch(() => {})
        .finally(() => setLoadingDeals(false));
    }
  }, [showDealModal]);

  function toggleDeal(id: string) {
    setSelectedDealIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save(goNext: boolean) {
    if (!formRef.current) return;
    setError(null);
    setPending(true);
    const form = formRef.current;

    let resolvedPartnerId: string | undefined = selectedPartnerId || undefined;

    if (isNewPartner && !newPartnerName) {
      setError("Please enter the new partner's name.");
      setPending(false);
      return;
    }
    if (isNewPartner && !newPartnerCountry) {
      setError("Please select the new partner's country.");
      setPending(false);
      return;
    }

    if (isNewPartner && newPartnerName && newPartnerCountry) {
      const partnerRes = await fetch("/api/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPartnerName, country: newPartnerCountry }),
      });
      if (!partnerRes.ok) {
        const j = await partnerRes.json().catch(() => ({}));
        setError(j.error ?? "Failed to create partner");
        setPending(false);
        return;
      }
      const created = await partnerRes.json();
      resolvedPartnerId = created.id;

      if (newPartnerFile) {
        const fd = new FormData();
        fd.append("file", newPartnerFile);
        await fetch(`/api/partners/${resolvedPartnerId}/solution`, { method: "POST", body: fd }).catch(() => {});
      }
    }

    const data: Record<string, unknown> = {};
    numFields.forEach(({ name }) => {
      data[name] = Number((form.elements.namedItem(name) as HTMLInputElement).value);
    });

    data.newLeads = hasNewLead ? 1 : 0;
    data.newLeadName = hasNewLead && newLeadName ? newLeadName : "";
    data.newLeadSolutionName = "";

    if (hasNewLead && newLeadFile) {
      data.newLeadSolutionName = newLeadFile.name;
      const reader = new FileReader();
      await new Promise<void>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          data.newLeadSolutionData = result.split(",")[1];
          resolve();
        };
        reader.onerror = reject;
        reader.readAsDataURL(newLeadFile);
      });
    }

    if (hasClosedDeal && selectedDealIds.size > 0) {
      data.closedDealIds = JSON.stringify([...selectedDealIds]);
    }

    data.blockers = (form.elements.namedItem("blockers") as HTMLTextAreaElement).value;
    data.prioritiesTomorrow = (form.elements.namedItem("prioritiesTomorrow") as HTMLTextAreaElement).value;
    if (resolvedPartnerId) data.partnerId = resolvedPartnerId;

    if (!hasClosedDeal) {
      data.dealsClosedCount = Number((form.elements.namedItem("dealsClosedCount") as HTMLInputElement).value);
      data.revenueClosed = Number((form.elements.namedItem("revenueClosed") as HTMLInputElement).value);
    }

    // capture location if available (best-effort, won't block save)
    const loc = await new Promise<{ latitude: number; longitude: number; accuracy: number } | null>((resolve) => {
      if (!("geolocation" in navigator)) { resolve(null); return; }
      const timeout = setTimeout(() => resolve(null), 3000);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(timeout);
          resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy });
        },
        () => { clearTimeout(timeout); resolve(null); },
        { enableHighAccuracy: true, timeout: 3000, maximumAge: 60000 },
      );
    });
    if (loc) {
      (data as any).latitude = loc.latitude;
      (data as any).longitude = loc.longitude;
      (data as any).locationAccuracy = loc.accuracy;
    }

    try {
      const res = await fetch(`/api/daily-logs/${date}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? "Something went wrong."); return; }
      if (goNext) {
        const next = new Date(date + "T00:00:00.000Z");
        next.setUTCDate(next.getUTCDate() + 1);
        router.push(`/rep/daily-log/${next.toISOString().slice(0, 10)}`);
      } else {
        router.push("/rep/daily-log");
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={(e) => { e.preventDefault(); save(false); }} className="space-y-6">
      {error && <p className="text-destructive text-sm">{error}</p>}

      <div className="border border-border bg-card p-6 space-y-4">
        <h2 className="font-semibold text-foreground">Partner</h2>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Select Existing Partner</label>
          <select
            value={selectedPartnerId}
            onChange={(e) => {
              setSelectedPartnerId(e.target.value);
              if (e.target.value) setIsNewPartner(false);
            }}
            className="h-10 w-full px-3 text-sm bg-background text-foreground border border-border focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">No partner / skip</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isNewPartner"
            checked={isNewPartner}
            onChange={(e) => {
              setIsNewPartner(e.target.checked);
              if (e.target.checked) setSelectedPartnerId("");
            }}
            className="h-4 w-4"
          />
          <label htmlFor="isNewPartner" className="text-sm font-medium cursor-pointer">
            This is a new partner (not in the system yet)
          </label>
        </div>

        {isNewPartner && (
          <div className="space-y-3 border-l-2 border-primary pl-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">Partner Name *</label>
              <Input
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                placeholder="Company or partner name"
                required={isNewPartner}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">Country *</label>
              <CountrySelect value={newPartnerCountry} onChange={setNewPartnerCountry} required={isNewPartner} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">Solution File (Excel, optional)</label>
              <input
                type="file"
                accept=".xlsx"
                onChange={(e) => setNewPartnerFile(e.target.files?.[0] || null)}
                className="text-sm text-foreground file:mr-3 file:h-7 file:px-3 file:text-xs file:border file:border-border file:bg-muted file:text-foreground hover:file:bg-muted/80"
              />
              <p className="text-xs text-muted-foreground">This file will be stored and downloadable from the Partners page.</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-border bg-card p-6 space-y-4">
          <h2 className="font-semibold text-foreground">Activity Numbers</h2>

          {numFields.map(({ name, label }) => (
            <div key={name} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
              <label htmlFor={name} className="text-sm font-medium flex-1">{label}</label>
              <Input
                id={name}
                name={name}
                type="number"
                min="0"
                required
                defaultValue={(log as unknown as Record<string, unknown>)?.[name] as number ?? 0}
                className="w-28 text-right font-mono"
              />
            </div>
          ))}

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">New Lead</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasNewLead}
                  onChange={(e) => setHasNewLead(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-ring peer-focus:ring-offset-2 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-background after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                <span className="ms-3 text-sm font-medium">{hasNewLead ? "Yes" : "No"}</span>
              </label>
            </div>

            {hasNewLead && (
              <div className="space-y-3 border-l-2 border-primary pl-4 ml-1">
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium">Lead Name</label>
                  <Input
                    value={newLeadName}
                    onChange={(e) => setNewLeadName(e.target.value)}
                    placeholder="Enter lead name"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium">Solution File (Excel)</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx"
                    onChange={(e) => setNewLeadFile(e.target.files?.[0] || null)}
                    className="text-sm text-foreground file:mr-3 file:h-7 file:px-3 file:text-xs file:border file:border-border file:bg-muted file:text-foreground hover:file:bg-muted/80"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Closed Deal</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasClosedDeal}
                  onChange={(e) => {
                    setHasClosedDeal(e.target.checked);
                    if (e.target.checked) setShowDealModal(true);
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-muted peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-ring peer-focus:ring-offset-2 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-background after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                <span className="ms-3 text-sm font-medium">{hasClosedDeal ? "Yes" : "No"}</span>
              </label>
            </div>

            {hasClosedDeal && selectedDealIds.size > 0 && (
              <div className="text-xs text-muted-foreground border-l-2 border-primary pl-4 ml-1">
                {selectedDealIds.size} deal(s) selected &middot;{" "}
                <button
                  type="button"
                  onClick={() => setShowDealModal(true)}
                  className="underline hover:text-foreground"
                >
                  Change
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="border border-border bg-card p-6 space-y-4">
          <h2 className="font-semibold text-foreground">Notes</h2>
          <div className="flex flex-col gap-1">
            <label htmlFor="blockers" className="text-sm font-medium">Blockers</label>
            <textarea
              id="blockers"
              name="blockers"
              rows={4}
              defaultValue={log?.blockers ?? ""}
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-border resize-none focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 placeholder:text-muted-foreground"
              placeholder="Any blockers or challenges today?"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="prioritiesTomorrow" className="text-sm font-medium">Top 3 Priorities for Tomorrow</label>
            <textarea
              id="prioritiesTomorrow"
              name="prioritiesTomorrow"
              rows={4}
              defaultValue={log?.prioritiesTomorrow ?? ""}
              className="w-full px-3 py-2 text-sm bg-background text-foreground border border-border resize-none focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 placeholder:text-muted-foreground"
              placeholder="1. ..."
            />
          </div>

          {!hasClosedDeal && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
                <label htmlFor="dealsClosedCount" className="text-sm font-medium flex-1">Deals Closed</label>
                <Input
                  id="dealsClosedCount"
                  name="dealsClosedCount"
                  type="number"
                  min="0"
                  defaultValue={(log as unknown as Record<string, unknown>)?.dealsClosedCount as number ?? 0}
                  className="w-28 text-right font-mono"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
                <label htmlFor="revenueClosed" className="text-sm font-medium flex-1">Revenue Closed (USD)</label>
                <Input
                  id="revenueClosed"
                  name="revenueClosed"
                  type="number"
                  min="0"
                  defaultValue={(log as unknown as Record<string, unknown>)?.revenueClosed as number ?? 0}
                  className="w-28 text-right font-mono"
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending} size="lg">
          {pending ? "Saving..." : "Save"}
        </Button>
        <Button type="button" variant="secondary" size="lg" disabled={pending} onClick={() => save(true)}>
          Save & Log Tomorrow
        </Button>
        <a href="/rep/daily-log" className="inline-flex items-center h-12 px-4 text-sm text-muted-foreground hover:text-foreground border border-border">
          Cancel
        </a>
      </div>

      {showDealModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card border border-border rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="font-semibold text-foreground">Select Deals to Close</h3>
              <button
                type="button"
                onClick={() => { if (selectedDealIds.size === 0) setHasClosedDeal(false); setShowDealModal(false); }}
                className="text-muted-foreground hover:text-foreground text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {loadingDeals ? (
                <div className="flex items-center justify-center py-12">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  <span className="ml-3 text-sm text-muted-foreground">Loading pipeline...</span>
                </div>
              ) : deals.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No active deals in your pipeline. Create one in the Pipeline page first.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="pb-2 w-10"></th>
                        <th className="pb-2">Account</th>
                        <th className="pb-2">Contact</th>
                        <th className="pb-2 text-right pr-8">Value (KES)</th>
                        <th className="pb-2 pl-4">Stage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deals.map((deal) => (
                        <tr
                          key={deal.id}
                          className="border-b border-border/50 hover:bg-muted/50 cursor-pointer"
                          onClick={() => toggleDeal(deal.id)}
                        >
                          <td className="py-2">
                            <input
                              type="checkbox"
                              checked={selectedDealIds.has(deal.id)}
                              onChange={() => toggleDeal(deal.id)}
                              className="h-4 w-4"
                            />
                          </td>
                          <td className="py-2 font-medium">{deal.account}</td>
                          <td className="py-2 text-muted-foreground">{deal.contactPerson ?? "-"}</td>
                          <td className="py-2 text-right font-mono pr-8">{format(deal.dealValue)}</td>
                          <td className="py-2 pl-4">{deal.stage.replace(/_/g, " ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between px-6 py-4 border-t border-border">
              <span className="text-sm text-muted-foreground">
                {selectedDealIds.size} deal(s) selected
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => { if (selectedDealIds.size === 0) setHasClosedDeal(false); setShowDealModal(false); }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={selectedDealIds.size === 0}
                  onClick={() => setShowDealModal(false)}
                >
                  Confirm ({selectedDealIds.size})
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
