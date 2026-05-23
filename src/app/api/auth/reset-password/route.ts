import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { comparePassword, hashPassword } from "@/lib/password";
import { z } from "zod";

const resetSchema = z.object({
  tokenParam: z.string().min(1),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(1),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { tokenParam, newPassword } = parsed.data;

  let userId: string;
  let token: string;
  try {
    const decoded = Buffer.from(tokenParam, "base64url").toString("utf-8");
    const parts = decoded.split(":");
    userId = parts[0];
    token = parts[1];
    if (!userId || !token) throw new Error();
  } catch {
    return NextResponse.json({ error: "Invalid or expired reset link." }, { status: 400 });
  }

  const tokenRecords = await prisma.passwordResetToken.findMany({
    where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });

  let matchedToken = null;
  for (const record of tokenRecords) {
    if (await comparePassword(token, record.tokenHash)) {
      matchedToken = record;
      break;
    }
  }

  if (!matchedToken) {
    return NextResponse.json({ error: "Invalid or expired reset link." }, { status: 400 });
  }

  const newHash = await hashPassword(newPassword);
  await Promise.all([
    prisma.user.update({ where: { id: userId }, data: { passwordHash: newHash, mustChangePassword: false } }),
    prisma.passwordResetToken.update({ where: { id: matchedToken.id }, data: { usedAt: new Date() } }),
  ]);

  return NextResponse.json({ ok: true });
}
