import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import ExcelJS from "exceljs";
import { EAST_AFRICAN_COUNTRIES } from "@/lib/countries";

export const dynamic = "force-dynamic";

export async function GET() {
  await requireAdmin();

  const wb = new ExcelJS.Workbook();
  wb.creator = "Mitsumi Sales Dashboard";
  wb.created = new Date();

  const ws = wb.addWorksheet("Partners");

  ws.mergeCells("A1:D1");
  ws.getCell("A1").value = "Partners Import Template";
  ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

  ws.mergeCells("A3:D3");
  ws.getCell("A3").value = `Fill in the fields below. Row 6+ is imported. Country must be one of: ${EAST_AFRICAN_COUNTRIES.join(", ")}`;
  ws.getCell("A3").font = { name: "Calibri", size: 10, italic: true };

  const headerFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  const headerFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4472C4" } } as const;

  ws.getCell("A5").value = "No.";
  ws.getCell("B5").value = "Partner Name";
  ws.getCell("C5").value = "Country";
  ws.getCell("D5").value = "Notes";

  for (let c = 1; c <= 4; c++) {
    const cell = ws.getCell(5, c);
    cell.font = headerFont;
    cell.fill = headerFill;
    cell.alignment = { horizontal: "center" };
  }

  const samples = [
    [1, "Safaricom PLC", "KENYA", "Mobile telecoms partner"],
    [2, "MTN Uganda", "UGANDA", ""],
    [3, "Vodacom Tanzania", "TANZANIA", ""],
    [4, "", "", ""],
    [5, "", "", ""],
  ];

  samples.forEach((row, i) => {
    const r = i + 6;
    row.forEach((val, j) => {
      ws.getCell(r, j + 1).value = val;
    });
  });

  ws.columns = [{ width: 6 }, { width: 32 }, { width: 16 }, { width: 40 }];

  const buf = await wb.xlsx.writeBuffer();

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="partners_import_template.xlsx"',
    },
  });
}
