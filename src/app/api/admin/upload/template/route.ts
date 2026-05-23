import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import ExcelJS from "exceljs";

export async function GET() {
  await requireAdmin();

  const wb = new ExcelJS.Workbook();
  wb.creator = "Mitsumi Sales Dashboard";
  wb.created = new Date();

  const ws = wb.addWorksheet("Settings");

  ws.mergeCells("A1:E1");
  ws.getCell("A1").value = "Salespeople Import Template";
  ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

  ws.mergeCells("A3:E3");
  ws.getCell("A3").value = "Fill in the fields below. Row 6+ is imported. Leave Email blank to auto-generate.";
  ws.getCell("A3").font = { name: "Calibri", size: 10, italic: true };

  const headerFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  const headerFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4472C4" } } as const;

  ws.getCell("A5").value = "No.";
  ws.getCell("B5").value = "Salesperson Name";
  ws.getCell("C5").value = "Email";
  ws.getCell("D5").value = "Monthly Revenue Target";
  ws.getCell("E5").value = "Monthly Calls Target";
  ws.getCell("F5").value = "Monthly Meetings Target";

  for (let c = 1; c <= 6; c++) {
    const cell = ws.getCell(5, c);
    cell.font = headerFont;
    cell.fill = headerFill;
    cell.alignment = { horizontal: "center" };
  }

  // Sample rows
  const samples = [
    [1, "Francis Mwangi", "francismwanik254@gmail.com", 500000, 200, 40],
    [2, "Jane Smith", "esoftware385@gmail.com", 450000, 180, 35],
    [3, "", "", "", "", ""],
    [4, "", "", "", "", ""],
    [5, "", "", "", "", ""],
  ];

  samples.forEach((row, i) => {
    const r = i + 6;
    row.forEach((val, j) => {
      ws.getCell(r, j + 1).value = val;
    });
  });

  ws.columns = [
    { width: 6 }, { width: 28 }, { width: 34 }, { width: 24 }, { width: 18 }, { width: 22 },
  ];

  const buf = await wb.xlsx.writeBuffer();

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="salespeople_import_template.xlsx"',
    },
  });
}
