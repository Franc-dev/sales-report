import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, getSession } from "@/lib/auth";
import { comparePassword, hashPassword } from "@/lib/password";
import { prisma } from "@/lib/db";
import { changePasswordSchema } from "@/lib/zod/auth";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
  }

  const { currentPassword, newPassword } = parsed.data;
  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  const newHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash, mustChangePassword: false },
  });

  const session = await getSession();
  session.userId = user.id;
  session.role = user.role;
  await session.save();

  const redirectTo = user.role === "SUPER_ADMIN" ? "/admin" : "/rep";
  return NextResponse.json({ redirectTo });
}
