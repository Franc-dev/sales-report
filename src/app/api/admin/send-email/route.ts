import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/resend";
import * as React from "react";

export async function POST(req: NextRequest) {
  await requireAdmin();

  const { subject, body } = await req.json();
  if (!subject || !body) {
    return NextResponse.json({ error: "Subject and body are required" }, { status: 400 });
  }

  const reps = await prisma.user.findMany({
    where: { role: "SALES_REP", isActive: true },
  });

  if (reps.length === 0) {
    return NextResponse.json({ error: "No active sales reps found" }, { status: 400 });
  }

  const results = { sent: 0, failed: 0, errors: [] as string[] };

  await Promise.all(
    reps.map(async (rep) => {
      try {
        await sendEmail({
          to: rep.email,
          subject,
          template: React.createElement(
            "div",
            {
              style: {
                fontFamily: "Arial, sans-serif",
                padding: "24px",
                maxWidth: "600px",
                margin: "0 auto",
              },
            },
            React.createElement("h2", { style: { color: "#1a1a2e" } }, `Hi ${rep.name},`),
            React.createElement(
              "div",
              {
                style: {
                  color: "#333",
                  lineHeight: "1.6",
                  whiteSpace: "pre-wrap",
                },
              },
              body
            ),
            React.createElement("hr", { style: { margin: "24px 0", border: "none", borderTop: "1px solid #e5e5e5" } }),
            React.createElement(
              "p",
              { style: { color: "#94a3b8", fontSize: "12px" } },
              "Sent from Mitsumi Sales Dashboard"
            )
          ),
        });
        results.sent++;
      } catch (e: any) {
        results.failed++;
        results.errors.push(`${rep.email}: ${e.message}`);
      }
    })
  );

  return NextResponse.json({
    message: `Sent to ${results.sent} rep(s), ${results.failed} failed`,
    results,
  });
}
