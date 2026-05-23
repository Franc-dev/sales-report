import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateTempPassword, hashPassword } from "@/lib/password";
import { sendEmail } from "@/lib/resend";
import { WelcomeEmail } from "../../../../../emails/welcome-email";
import React from "react";

function parseExcel(wb: any): Array<{ name: string; email: string; revenue: number; calls: number; meetings: number }> {
  const results: Array<{ name: string; email: string; revenue: number; calls: number; meetings: number }> = [];
  const ws = wb.getWorksheet("Settings") || wb.getWorksheet(1);
  if (!ws) return results;

  ws.eachRow((row: any, rowNum: number) => {
    if (rowNum < 6) return;
    const name = String(row.getCell(2).value || "").trim();
    if (!name) return;
    results.push({
      name,
      email: String(row.getCell(3).value || "").trim() || (name.toLowerCase().replace(/\s+/g, ".") + "@mitsumidistribution.com"),
      revenue: Number(row.getCell(4).value) || 0,
      calls: Number(row.getCell(5).value) || 0,
      meetings: Number(row.getCell(6).value) || 0,
    });
  });
  return results;
}

function parseCSV(text: string): Array<{ name: string; email: string; revenue: number; calls: number; meetings: number }> {
  const lines = text.split("\n").filter(Boolean);
  const results: Array<{ name: string; email: string; revenue: number; calls: number; meetings: number }> = [];
  let started = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) continue;
    const parts = trimmed.split(",").map((p) => p.trim());

    // Skip header row
    if (!started) {
      if (parts[0]?.toLowerCase() === "name" || parts[0]?.toLowerCase() === "email") continue;
      started = true;
    }

    const name = parts[0] || "";
    if (!name) continue;
    results.push({
      name,
      email: parts[1] || "",
      revenue: Number(parts[2]) || 0,
      calls: Number(parts[3]) || 0,
      meetings: Number(parts[4]) || 0,
    });
  }
  return results;
}

export async function POST(req: NextRequest) {
  await requireAdmin();

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

  let reps: Array<{ name: string; email: string; revenue: number; calls: number; meetings: number }> = [];

  if (file.name.endsWith(".csv")) {
    const text = await file.text();
    reps = parseCSV(text);
  } else {
    const ExcelJS = await import("exceljs");
    const buf = new Uint8Array(await file.arrayBuffer());
    const wb = new ExcelJS.Workbook();
    // @ts-expect-error
    await wb.xlsx.load(Buffer.from(buf));
    reps = parseExcel(wb);
  }

  if (reps.length === 0) {
    return NextResponse.json({ error: "No valid salespeople found in the file. Check that the Settings sheet has data from row 6 onward." }, { status: 400 });
  }

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const results = { created: 0, skipped: 0, errors: [] as string[] };

  for (const r of reps) {
    if (!r.email && !r.name) {
      results.errors.push(`Row missing both name and email`);
      continue;
    }

    const email = r.email || r.name.toLowerCase().replace(/\s+/g, ".") + "@mitsumidistribution.com";

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      results.skipped++;
      continue;
    }

    const tempPassword = generateTempPassword();
    const passwordHash = await hashPassword(tempPassword);

    try {
      await prisma.user.create({
        data: {
          name: r.name,
          email,
          passwordHash,
          role: "SALES_REP",
          mustChangePassword: true,
          isActive: true,
          monthlyRevenueTarget: r.revenue,
          monthlyCallsTarget: r.calls,
          monthlyMeetingsTarget: r.meetings,
        },
      });

      sendEmail({
        to: email,
        subject: "Welcome to Mitsumi Sales — your account is ready",
        template: React.createElement(WelcomeEmail, {
          name: r.name,
          email,
          tempPassword,
          loginUrl: `${appUrl}/login`,
        }),
      }).catch(() => {});

      results.created++;
    } catch (e: any) {
      results.errors.push(`${email}: ${e.message}`);
    }
  }

  return NextResponse.json(results);
}
