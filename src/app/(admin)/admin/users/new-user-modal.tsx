"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface NewUserModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NewUserModal({ isOpen, onClose }: NewUserModalProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = e.currentTarget;
    const data = {
      name: (form.elements.namedItem("name") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      monthlyRevenueTarget: Number((form.elements.namedItem("monthlyRevenueTarget") as HTMLInputElement).value),
      monthlyCallsTarget: Number((form.elements.namedItem("monthlyCallsTarget") as HTMLInputElement).value),
      monthlyMeetingsTarget: Number((form.elements.namedItem("monthlyMeetingsTarget") as HTMLInputElement).value),
    };
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? "Something went wrong."); return; }
      router.refresh();
      onClose();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add Rep" maxWidth="md">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && <p className="text-destructive text-sm">{error}</p>}
        <div className="flex flex-col gap-1">
          <label htmlFor="name" className="text-sm font-medium">Name</label>
          <Input id="name" name="name" required placeholder="Jane Smith" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium">Email</label>
          <Input id="email" name="email" type="email" required placeholder="jane@example.com" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="monthlyRevenueTarget" className="text-sm font-medium">Monthly Revenue Target (USD)</label>
          <Input id="monthlyRevenueTarget" name="monthlyRevenueTarget" type="number" min="0" required defaultValue="0" className="font-mono" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="monthlyCallsTarget" className="text-sm font-medium">Calls Target</label>
            <Input id="monthlyCallsTarget" name="monthlyCallsTarget" type="number" min="0" required defaultValue="0" className="font-mono" />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="monthlyMeetingsTarget" className="text-sm font-medium">Meetings Target</label>
            <Input id="monthlyMeetingsTarget" name="monthlyMeetingsTarget" type="number" min="0" required defaultValue="0" className="font-mono" />
          </div>
        </div>
        <div className="flex gap-3 mt-2">
          <Button type="submit" disabled={pending} className="flex-1">{pending ? "Creating..." : "Create Rep"}</Button>
          <Button variant="outline" type="button" onClick={onClose}>Cancel</Button>
        </div>
        <p className="text-xs text-muted-foreground">A temporary password will be generated. The rep must change it on first login.</p>
      </form>
    </Modal>
  );
}
