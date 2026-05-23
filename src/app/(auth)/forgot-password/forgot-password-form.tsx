"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import Link from "next/link";

export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value;
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setSubmitted(true);
    setPending(false);
  }

  if (submitted) {
    return (
      <div className="bg-muted border border-border px-5 py-5 text-sm text-muted-foreground">
        If an account exists for that email, we&apos;ve sent reset instructions.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          placeholder="you@example.com"
          className="h-11"
        />
      </div>
      <Button type="submit" disabled={pending} className="w-full h-11">
        {pending ? (
          <span className="flex items-center gap-2">
            <Spinner size="sm" />
            Sending...
          </span>
        ) : (
          "Send Reset Link"
        )}
      </Button>
      <Link
        href="/login"
        className="text-sm text-muted-foreground hover:text-foreground text-center pt-1"
      >
        Back to sign in
      </Link>
    </form>
  );
}
