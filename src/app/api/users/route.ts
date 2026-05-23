import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createUserSchema } from "@/lib/zod/users";
import { generateTempPassword, hashPassword } from "@/lib/password";
import { sendEmail } from "@/lib/resend";
import { WelcomeEmail } from "../../../../emails/welcome-email";
import React from "react";

export async function POST(req: NextRequest) {
  await requireAdmin();

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { name, email, ...targets } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "A user with that email already exists." }, { status: 409 });
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: "SALES_REP", mustChangePassword: true, isActive: true, ...targets },
  });

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  // fire-and-forget
  sendEmail({
    to: email,
    subject: "Welcome to Mitsumi Sales — your account is ready",
    template: React.createElement(WelcomeEmail, { name, email, tempPassword, loginUrl: `${appUrl}/login` }),
  }).catch(() => {});

  return NextResponse.json({ id: user.id }, { status: 201 });
}
