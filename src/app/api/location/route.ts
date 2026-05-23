import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { latitude, longitude, accuracy } = body;

    if (typeof latitude !== "number" || typeof longitude !== "number") {
      return NextResponse.json({ error: "latitude and longitude must be numbers" }, { status: 400 });
    }

    await prisma.location.create({
      data: {
        userId: user.id,
        latitude,
        longitude,
        accuracy: typeof accuracy === "number" ? accuracy : null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Location API] error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ status: "ok", endpoint: "POST /api/location" });
}
