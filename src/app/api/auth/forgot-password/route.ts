import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { sendEmail } from "@/lib/resend";
import { PasswordResetEmail } from "../../../../../emails/password-reset-email";
import React from "react";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

  // Always respond with success — never leak whether email exists
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.isActive) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = await hashPassword(token);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Invalidate old tokens for this user
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    // Token in URL encodes userId:token as base64url
    const tokenParam = Buffer.from(`${user.id}:${token}`).toString("base64url");
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password/${tokenParam}`;

    sendEmail({
      to: user.email,
      subject: "Reset your Mitsumi Sales password",
      template: React.createElement(PasswordResetEmail, { name: user.name, resetUrl }),
    }).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
