"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";

interface User {
  id: string;
  name: string;
  monthlyRevenueTarget: number;
  monthlyCallsTarget: number;
  monthlyMeetingsTarget: number;
  isActive: boolean;
}

export function EditUserForm({ user }: { user: User }) {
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
      monthlyRevenueTarget: Number((form.elements.namedItem("monthlyRevenueTarget") as HTMLInputElement).value),
      monthlyCallsTarget: Number((form.elements.namedItem("monthlyCallsTarget") as HTMLInputElement).value),
      monthlyMeetingsTarget: Number((form.elements.namedItem("monthlyMeetingsTarget") as HTMLInputElement).value),
      isActive: (form.elements.namedItem("isActive") as RadioNodeList).value === "true",
    };
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) { setError(json.error ?? "Something went wrong."); return; }
      router.push("/admin/users");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <p className="text-destructive text-sm">{error}</p>}
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="text-sm font-medium">Name</label>
        <Input id="name" name="name" required defaultValue={user.name} />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="monthlyRevenueTarget" className="text-sm font-medium">Monthly Revenue Target (USD)</label>
        <Input id="monthlyRevenueTarget" name="monthlyRevenueTarget" type="number" min="0" required defaultValue={user.monthlyRevenueTarget} className="font-mono" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="monthlyCallsTarget" className="text-sm font-medium">Calls Target</label>
          <Input id="monthlyCallsTarget" name="monthlyCallsTarget" type="number" min="0" required defaultValue={user.monthlyCallsTarget} className="font-mono" />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="monthlyMeetingsTarget" className="text-sm font-medium">Meetings Target</label>
          <Input id="monthlyMeetingsTarget" name="monthlyMeetingsTarget" type="number" min="0" required defaultValue={user.monthlyMeetingsTarget} className="font-mono" />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Status</label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="isActive" value="true" defaultChecked={user.isActive} />
            Active
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="isActive" value="false" defaultChecked={!user.isActive} />
            Inactive
          </label>
        </div>
      </div>
      <div className="flex gap-3 mt-2">
        <Button type="submit" disabled={pending} className="flex-1">{pending ? "Saving..." : "Save Changes"}</Button>
        <Link href="/admin/users"><Button variant="outline" type="button">Cancel</Button></Link>
      </div>
    </form>
  );
}
