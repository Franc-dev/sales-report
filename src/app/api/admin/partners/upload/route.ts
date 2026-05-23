import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { EAST_AFRICAN_COUNTRIES, type EastAfricanCountry } from "@/lib/countries";

function parsePartnersExcel(wb: any): Array<{ name: string; country: string; notes: string }> {
  const results: Array<{ name: string; country: string; notes: string }> = [];
  const ws = wb.getWorksheet("Partners") || wb.getWorksheet(1);
  if (!ws) return results;

  ws.eachRow((row: any, rowNum: number) => {
    if (rowNum < 6) return;
    const name = String(row.getCell(2).value || "").trim();
    if (!name) return;
    const countryRaw = String(row.getCell(3).value || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "_");
    results.push({
      name,
      country: countryRaw,
      notes: String(row.getCell(4).value || "").trim(),
    });
  });
  return results;
}

export async function POST(req: NextRequest) {
  const user = await requireAdmin();

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });

  let rows: Array<{ name: string; country: string; notes: string }> = [];

  const ExcelJS = await import("exceljs");
  const buf = new Uint8Array(await file.arrayBuffer());
  const wb = new ExcelJS.Workbook();
  // @ts-expect-error exceljs load accepts Buffer
  await wb.xlsx.load(Buffer.from(buf));
  rows = parsePartnersExcel(wb);

  if (rows.length === 0) {
    return NextResponse.json(
      { error: "No valid partners found. Check the Partners sheet has data from row 6 onward." },
      { status: 400 }
    );
  }

  const results = { created: 0, skipped: 0, errors: [] as string[] };

  for (const r of rows) {
    if (!EAST_AFRICAN_COUNTRIES.includes(r.country as EastAfricanCountry)) {
      results.errors.push(`"${r.name}": invalid country "${r.country}". Must be one of: ${EAST_AFRICAN_COUNTRIES.join(", ")}`);
      continue;
    }

    try {
      await prisma.partner.create({
        data: {
          name: r.name,
          country: r.country as EastAfricanCountry,
          notes: r.notes || "",
          createdById: user.id,
        },
      });
      results.created++;
    } catch (e: any) {
      results.errors.push(`"${r.name}": ${e.message}`);
    }
  }

  return NextResponse.json(results);
}
