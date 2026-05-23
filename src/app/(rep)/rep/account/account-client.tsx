"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/lib/currency";

interface User {
  id: string;
  name: string;
  email: string;
  monthlyRevenueTarget: number;
  monthlyCallsTarget: number;
  monthlyMeetingsTarget: number;
}

interface AccountClientProps {
  user: User;
}

export function AccountClient({ user }: AccountClientProps) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const { format } = useCurrency();

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!pw || pw.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }
    if (pw !== pw2) {
      setMessage("Passwords do not match.");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pw, newPassword: pw, confirmPassword: pw2 }),
      });
      const json = await res.json();
      if (!res.ok) { setMessage(json.error || "Something went wrong."); return; }
      setPw(""); setPw2("");
      setMessage("Password successfully changed!");
    } catch {
      setMessage("Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="border border-border bg-card">
        <div className="px-6 py-4 border-b border-border">
          <p className="text-base font-semibold text-foreground">My Account</p>
        </div>
        <div className="divide-y divide-border">
          <div className="flex justify-between px-6 py-4">
            <span className="text-sm text-muted-foreground">Name</span>
            <span className="text-sm text-foreground font-medium">{user.name}</span>
          </div>
          <div className="flex justify-between px-6 py-4">
            <span className="text-sm text-muted-foreground">Email</span>
            <span className="text-sm text-foreground font-mono">{user.email}</span>
          </div>
          <div className="flex justify-between px-6 py-4">
            <span className="text-sm text-muted-foreground">Monthly Revenue Target</span>
            <span className="text-sm text-foreground font-medium">{format(user.monthlyRevenueTarget)}</span>
          </div>
          <div className="flex justify-between px-6 py-4">
            <span className="text-sm text-muted-foreground">Monthly Calls Target</span>
            <span className="text-sm text-foreground font-medium">{user.monthlyCallsTarget}</span>
          </div>
          <div className="flex justify-between px-6 py-4">
            <span className="text-sm text-muted-foreground">Monthly Meetings Target</span>
            <span className="text-sm text-foreground font-medium">{user.monthlyMeetingsTarget}</span>
          </div>
        </div>
        <div className="px-6 py-3 bg-muted/30 border-t border-border">
          <p className="text-xs text-muted-foreground">Ask your admin to change your targets.</p>
        </div>
      </div>

      <div className="border border-border bg-card">
        <div className="px-6 py-4 border-b border-border">
          <p className="text-base font-semibold text-foreground">Change Password</p>
        </div>
        <div className="p-6">
          <form onSubmit={changePassword} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">New Password</label>
                <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Confirm Password</label>
                <Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
              </div>
            </div>
            {message && (
              <div className={`text-sm ${message.includes("success") ? "text-secondary" : "text-destructive"}`}>
                {message}
              </div>
            )}
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
