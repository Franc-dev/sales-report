import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ExcelJS from "exceljs";

const STAGE_LABELS: Record<string, string> = {
  LEAD: "Lead", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal Sent",
  NEGOTIATION: "Negotiation", CLOSED_WON: "Closed Won", CLOSED_LOST: "Closed Lost",
};

function fmt(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  await requireAdmin();
  const { userId } = await params;

  const rep = await prisma.user.findUnique({ where: { id: userId } });
  if (!rep || rep.role !== "SALES_REP") {
    return NextResponse.json({ error: "Sales rep not found" }, { status: 404 });
  }

  const [logs, deals, summaries] = await Promise.all([
    prisma.dailyLog.findMany({
      where: { userId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { date: "asc" },
    }),
    prisma.deal.findMany({
      where: { ownerId: userId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.weeklySummary.findMany({
      where: { userId },
      orderBy: { weekEnding: "asc" },
    }),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Mitsumi Sales Dashboard";
  wb.created = new Date();

  const headerFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  const headerFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4472C4" } } as const;
  const inputFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF00" } } as const;
  const calcFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } } as const;
  const numberFmt = '#,##0';

  // ── Sheet 1: Overview ──
  {
    const ws = wb.addWorksheet("Overview");
    ws.mergeCells("A1:D1");
    ws.getCell("A1").value = `Sales Report — ${rep.name}`;
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    ws.getCell("A3").value = "Metric";
    ws.getCell("B3").value = "Value";
    ws.getCell("A3").font = headerFont; ws.getCell("A3").fill = headerFill;
    ws.getCell("B3").font = headerFont; ws.getCell("B3").fill = headerFill;

    const totals = logs.reduce(
      (a, l) => ({
        calls: a.calls + l.callsMade,
        meetings: a.meetings + l.meetingsHeld,
        leads: a.leads + l.newLeads,
        proposals: a.proposals + l.proposalsSent,
        dealsClosed: a.dealsClosed + l.dealsClosedCount,
        revenue: a.revenue + l.revenueClosed,
      }),
      { calls: 0, meetings: 0, leads: 0, proposals: 0, dealsClosed: 0, revenue: 0 }
    );

    const rows: [string, string | number][] = [
      ["Total Calls", totals.calls],
      ["Total Meetings", totals.meetings],
      ["Total Leads", totals.leads],
      ["Total Proposals", totals.proposals],
      ["Total Deals Closed", totals.dealsClosed],
      ["Total Revenue (USD)", totals.revenue],
      ["Monthly Revenue Target", rep.monthlyRevenueTarget],
      ["Monthly Calls Target", rep.monthlyCallsTarget],
      ["Monthly Meetings Target", rep.monthlyMeetingsTarget],
      ["Open Deals", deals.filter((d) => d.stage !== "CLOSED_WON" && d.stage !== "CLOSED_LOST").length],
      ["Total Deals", deals.length],
    ];

    rows.forEach(([label, value], i) => {
      const row = i + 4;
      ws.getCell(row, 1).value = label;
      ws.getCell(row, 2).value = value;
      if (typeof value === "number") ws.getCell(row, 2).numFmt = numberFmt;
    });

    ws.columns = [{ width: 28 }, { width: 18 }];
  }

  // ── Sheet 2: Daily Log ──
  {
    const ws = wb.addWorksheet("Daily Log");
    ws.mergeCells("A1:K1");
    ws.getCell("A1").value = `Daily Activity Log — ${rep.name}`;
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    const headers = [
      "Date", "Salesperson", "Calls", "Meetings", "Leads",
      "Proposals", "Deals Closed", "Revenue",
      "Week Ending", "Blockers", "Priorities",
    ];
    headers.forEach((h, i) => {
      const cell = ws.getCell(3, i + 1);
      cell.value = h;
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center", wrapText: true };
    });

    logs.forEach((l, i) => {
      const row = i + 4;
      ws.getCell(row, 1).value = fmt(l.date);
      ws.getCell(row, 2).value = l.user.name;
      ws.getCell(row, 3).value = l.callsMade;
      ws.getCell(row, 4).value = l.meetingsHeld;
      ws.getCell(row, 5).value = l.newLeads;
      ws.getCell(row, 6).value = l.proposalsSent;
      ws.getCell(row, 7).value = l.dealsClosedCount;
      ws.getCell(row, 8).value = l.revenueClosed;
      ws.getCell(row, 8).numFmt = numberFmt;
      ws.getCell(row, 9).value = l.weekEnding ? fmt(l.weekEnding) : "";
      ws.getCell(row, 9).fill = calcFill;
      ws.getCell(row, 10).value = l.blockers || "";
      ws.getCell(row, 11).value = l.prioritiesTomorrow || "";
      for (let c = 1; c <= 11; c++) {
        if (c !== 9) ws.getCell(row, c).fill = inputFill;
      }
    });

    ws.columns = [
      { width: 16 }, { width: 20 }, { width: 10 }, { width: 12 }, { width: 10 },
      { width: 14 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 28 }, { width: 28 },
    ];
  }

  // ── Sheet 3: Deals ──
  {
    const ws = wb.addWorksheet("Deals");
    ws.mergeCells("A1:J1");
    ws.getCell("A1").value = `Deals Pipeline — ${rep.name}`;
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    const headers = [
      "Account", "Contact", "Deal Value", "Stage", "Probability %",
      "Weighted Value", "Expected Close", "Next Step", "Notes", "Created",
    ];
    headers.forEach((h, i) => {
      const cell = ws.getCell(3, i + 1);
      cell.value = h;
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center", wrapText: true };
    });

    deals.forEach((d, i) => {
      const row = i + 4;
      ws.getCell(row, 1).value = d.account;
      ws.getCell(row, 2).value = d.contactPerson || "";
      ws.getCell(row, 3).value = d.dealValue;
      ws.getCell(row, 3).numFmt = numberFmt;
      ws.getCell(row, 4).value = STAGE_LABELS[d.stage] || d.stage;
      ws.getCell(row, 5).value = d.probability;
      ws.getCell(row, 6).value = Math.round((d.dealValue * d.probability) / 100);
      ws.getCell(row, 6).numFmt = numberFmt;
      ws.getCell(row, 6).fill = calcFill;
      ws.getCell(row, 7).value = d.expectedCloseDate ? fmt(d.expectedCloseDate) : "";
      ws.getCell(row, 8).value = d.nextStep || "";
      ws.getCell(row, 9).value = d.notes || "";
      ws.getCell(row, 10).value = fmt(d.createdAt);
      for (let c = 1; c <= 10; c++) {
        if (c !== 6) ws.getCell(row, c).fill = inputFill;
      }
    });

    ws.columns = [
      { width: 24 }, { width: 18 }, { width: 14 }, { width: 18 },
      { width: 12 }, { width: 14 }, { width: 18 }, { width: 24 },
      { width: 28 }, { width: 16 },
    ];
  }

  // ── Sheet 4: Weekly Summaries ──
  {
    const ws = wb.addWorksheet("Weekly Summaries");
    ws.mergeCells("A1:H1");
    ws.getCell("A1").value = `Weekly Summaries — ${rep.name}`;
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    const headers = [
      "Week Ending", "Calls", "Meetings", "Leads", "Proposals",
      "Deals Closed", "Revenue", "Forecast", "Wins", "Losses", "Support Needed",
    ];
    headers.forEach((h, i) => {
      const cell = ws.getCell(3, i + 1);
      cell.value = h;
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center", wrapText: true };
    });

    summaries.forEach((s, i) => {
      const row = i + 4;
      const weekLogs = logs.filter(
        (l) => l.weekEnding.toISOString().slice(0, 10) === s.weekEnding.toISOString().slice(0, 10)
      );
      const t = weekLogs.reduce(
        (a, l) => ({
          calls: a.calls + l.callsMade,
          meetings: a.meetings + l.meetingsHeld,
          leads: a.leads + l.newLeads,
          proposals: a.proposals + l.proposalsSent,
          deals: a.deals + l.dealsClosedCount,
          revenue: a.revenue + l.revenueClosed,
        }),
        { calls: 0, meetings: 0, leads: 0, proposals: 0, deals: 0, revenue: 0 }
      );

      ws.getCell(row, 1).value = fmt(s.weekEnding);
      ws.getCell(row, 2).value = t.calls;
      ws.getCell(row, 3).value = t.meetings;
      ws.getCell(row, 4).value = t.leads;
      ws.getCell(row, 5).value = t.proposals;
      ws.getCell(row, 6).value = t.deals;
      ws.getCell(row, 7).value = t.revenue;
      ws.getCell(row, 7).numFmt = numberFmt;
      ws.getCell(row, 8).value = s.forecastNextWeek;
      ws.getCell(row, 8).numFmt = numberFmt;
      ws.getCell(row, 9).value = s.wins || "";
      ws.getCell(row, 10).value = s.losses || "";
      ws.getCell(row, 11).value = s.supportNeeded || "";
    });

    ws.columns = [
      { width: 16 }, { width: 10 }, { width: 12 }, { width: 10 }, { width: 12 },
      { width: 14 }, { width: 14 }, { width: 14 }, { width: 24 }, { width: 24 }, { width: 24 },
    ];
  }

  const buf = await wb.xlsx.writeBuffer();

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Sales_Report_${rep.name.replace(/\s+/g, "_")}.xlsx"`,
    },
  });
}
