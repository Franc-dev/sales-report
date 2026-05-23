import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateTempPassword, hashPassword } from "@/lib/password";
import { sendEmail } from "@/lib/resend";
import { WelcomeEmail } from "../../../../../emails/welcome-email";
import React from "react";

export async function POST(req: NextRequest) {
  await requireAdmin();

  const { reps } = await req.json();
  if (!Array.isArray(reps) || reps.length === 0) {
    return NextResponse.json({ error: "Provide at least one rep" }, { status: 400 });
  }

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const results = { created: 0, errors: [] as string[] };

  for (const r of reps) {
    if (!r.name || !r.email) {
      results.errors.push(`Missing name or email for "${r.name || r.email || "?"}"`);
      continue;
    }

    const existing = await prisma.user.findUnique({ where: { email: r.email } });
    if (existing) {
      results.errors.push(`"${r.email}" already exists`);
      continue;
    }

    const tempPassword = generateTempPassword();
    const passwordHash = await hashPassword(tempPassword);

    try {
      await prisma.user.create({
        data: {
          name: r.name,
          email: r.email,
          passwordHash,
          role: "SALES_REP",
          mustChangePassword: true,
          isActive: true,
          monthlyRevenueTarget: r.monthlyRevenueTarget || 0,
          monthlyCallsTarget: r.monthlyCallsTarget || 0,
          monthlyMeetingsTarget: r.monthlyMeetingsTarget || 0,
        },
      });

      // Send welcome email programmatically
      sendEmail({
        to: r.email,
        subject: "Welcome to Mitsumi Sales — your account is ready",
        template: React.createElement(WelcomeEmail, {
          name: r.name,
          email: r.email,
          tempPassword,
          loginUrl: `${appUrl}/login`,
        }),
      }).catch(() => {});

      results.created++;
    } catch (e: any) {
      results.errors.push(`${r.email}: ${e.message}`);
    }
  }

  return NextResponse.json(results, { status: results.created > 0 ? 200 : 400 });
}
