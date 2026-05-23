import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import ExcelJS from "exceljs";
import { getWeekEnding } from "@/lib/derived";

const STAGE_LABELS: Record<string, string> = {
  LEAD: "Lead",
  QUALIFIED: "Qualified",
  PROPOSAL_SENT: "Proposal Sent",
  NEGOTIATION: "Negotiation",
  CLOSED_WON: "Closed Won",
  CLOSED_LOST: "Closed Lost",
};

function fmt(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export async function GET(req: NextRequest) {
  await requireAdmin();

  const { searchParams } = new URL(req.url);
  const fromStr = searchParams.get("from");
  const toStr = searchParams.get("to");

  const from = fromStr ? new Date(fromStr + "T00:00:00.000Z") : new Date(Date.UTC(2026, 0, 1));
  const to = toStr ? new Date(toStr + "T00:00:00.000Z") : new Date();

  const [reps, logs, deals, summaries] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SALES_REP", isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.dailyLog.findMany({
      where: { date: { gte: from, lte: to } },
      include: { user: { select: { id: true, name: true } } },
      orderBy: [{ userId: "asc" }, { date: "asc" }],
    }),
    prisma.deal.findMany({
      include: { owner: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.weeklySummary.findMany({
      where: { weekEnding: { gte: from, lte: to } },
      include: { user: { select: { id: true, name: true } } },
      orderBy: [{ userId: "asc" }, { weekEnding: "asc" }],
    }),
  ]);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Mitsumi Sales Dashboard";
  wb.created = new Date();

  // ── Styles ──
  const headerFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  const headerFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4472C4" } } as const;
  const inputFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF00" } } as const;
  const calcFill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFC6EFCE" } } as const;
  const numberFmt = '#,##0';

  // ════════════════════════════
  // Sheet 1: Settings
  // ════════════════════════════
  {
    const ws = wb.addWorksheet("Settings");
    ws.mergeCells("A1:E1");
    const title = ws.getCell("A1");
    title.value = "Salespeople & Monthly Targets";
    title.font = { name: "Calibri", size: 14, bold: true };

    ws.getCell("A5").value = "No.";
    ws.getCell("B5").value = "Salesperson Name";
    ws.getCell("C5").value = "Monthly Revenue Target";
    ws.getCell("D5").value = "Monthly Calls Target";
    ws.getCell("E5").value = "Monthly Meetings Target";

    for (let c = 1; c <= 5; c++) {
      const cell = ws.getCell(5, c);
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center" };
    }

    reps.forEach((r, i) => {
      const row = i + 6;
      ws.getCell(row, 1).value = i + 1;
      ws.getCell(row, 2).value = r.name;
      ws.getCell(row, 3).value = r.monthlyRevenueTarget;
      ws.getCell(row, 4).value = r.monthlyCallsTarget;
      ws.getCell(row, 5).value = r.monthlyMeetingsTarget;
      for (let c = 1; c <= 5; c++) {
        ws.getCell(row, c).fill = inputFill;
      }
    });

    ws.columns = [{ width: 5 }, { width: 25 }, { width: 22 }, { width: 18 }, { width: 22 }];
  }

  // ════════════════════════════
  // Sheet 2: Daily Log
  // ════════════════════════════
  {
    const ws = wb.addWorksheet("Daily Log");
    ws.mergeCells("A1:K1");
    ws.getCell("A1").value = `Daily Activity Log (${fmt(from)} – ${fmt(to)})`;
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    const headers = [
      "Date", "Salesperson", "Calls Made", "Meetings / Visits", "New Leads Added",
      "Proposals / Quotes Sent", "Deals Closed (count)", "Revenue Closed",
      "Week Ending", "Blockers / Help Needed", "Top 3 Priorities",
    ];
    headers.forEach((h, i) => {
      const cell = ws.getCell(4, i + 1);
      cell.value = h;
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center", wrapText: true };
    });

    logs.forEach((l, i) => {
      const row = i + 5;
      ws.getCell(row, 1).value = fmt(l.date);
      ws.getCell(row, 2).value = l.user.name;
      ws.getCell(row, 3).value = l.callsMade;
      ws.getCell(row, 4).value = l.meetingsHeld;
      ws.getCell(row, 5).value = l.newLeads;
      ws.getCell(row, 6).value = l.proposalsSent;
      ws.getCell(row, 7).value = l.dealsClosedCount;
      ws.getCell(row, 8).value = l.revenueClosed;
      ws.getCell(row, 8).numFmt = '#,##0';
      ws.getCell(row, 9).value = fmt(l.weekEnding);
      ws.getCell(row, 9).fill = calcFill;
      ws.getCell(row, 10).value = l.blockers || "";
      ws.getCell(row, 11).value = l.prioritiesTomorrow || "";

      for (let c = 1; c <= 11; c++) {
        const cell = ws.getCell(row, c);
        if (c !== 9) cell.fill = inputFill;
      }
    });

    ws.columns = [
      { width: 16 }, { width: 20 }, { width: 12 }, { width: 16 }, { width: 16 },
      { width: 20 }, { width: 18 }, { width: 16 }, { width: 16 }, { width: 28 }, { width: 28 },
    ];
  }

  // ════════════════════════════
  // Sheet 3: Weekly Summary
  // ════════════════════════════
  {
    const ws = wb.addWorksheet("Weekly Summary");
    ws.mergeCells("A1:H1");
    ws.getCell("A1").value = `Weekly Summaries (${fmt(from)} – ${fmt(to)})`;
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    const headers = [
      "Salesperson", "Week Ending", "Calls", "Meetings", "Leads",
      "Proposals", "Deals Closed", "Revenue Closed",
      "Conversion %", "Avg Deal Size", "Forecast Next Week",
      "Wins", "Losses", "Support Needed",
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
        (l) => l.userId === s.userId && l.weekEnding.toISOString().slice(0, 10) === s.weekEnding.toISOString().slice(0, 10)
      );
      const t = weekLogs.reduce(
        (a, l) => ({
          callsMade: a.callsMade + l.callsMade,
          meetingsHeld: a.meetingsHeld + l.meetingsHeld,
          newLeads: a.newLeads + l.newLeads,
          proposalsSent: a.proposalsSent + l.proposalsSent,
          dealsClosedCount: a.dealsClosedCount + l.dealsClosedCount,
          revenueClosed: a.revenueClosed + l.revenueClosed,
        }),
        { callsMade: 0, meetingsHeld: 0, newLeads: 0, proposalsSent: 0, dealsClosedCount: 0, revenueClosed: 0 }
      );
      const conversion = t.proposalsSent > 0 ? Math.round((t.dealsClosedCount / t.proposalsSent) * 100) : null;
      const avgDeal = t.dealsClosedCount > 0 ? Math.round(t.revenueClosed / t.dealsClosedCount) : null;

      ws.getCell(row, 1).value = s.user.name;
      ws.getCell(row, 2).value = fmt(s.weekEnding);
      ws.getCell(row, 3).value = t.callsMade;
      ws.getCell(row, 4).value = t.meetingsHeld;
      ws.getCell(row, 5).value = t.newLeads;
      ws.getCell(row, 6).value = t.proposalsSent;
      ws.getCell(row, 7).value = t.dealsClosedCount;
      ws.getCell(row, 8).value = t.revenueClosed;
      ws.getCell(row, 8).numFmt = numberFmt;
      ws.getCell(row, 9).value = conversion !== null ? `${conversion}%` : "—";
      ws.getCell(row, 10).value = avgDeal !== null ? avgDeal : "—";
      ws.getCell(row, 11).value = s.forecastNextWeek;
      ws.getCell(row, 11).numFmt = numberFmt;
      ws.getCell(row, 12).value = s.wins || "";
      ws.getCell(row, 13).value = s.losses || "";
      ws.getCell(row, 14).value = s.supportNeeded || "";
    });

    ws.columns = [
      { width: 20 }, { width: 16 }, { width: 10 }, { width: 10 }, { width: 10 },
      { width: 12 }, { width: 14 }, { width: 16 }, { width: 12 }, { width: 14 },
      { width: 18 }, { width: 24 }, { width: 24 }, { width: 24 },
    ];
  }

  // ════════════════════════════
  // Sheet 4: Pipeline Tracker
  // ════════════════════════════
  {
    const ws = wb.addWorksheet("Pipeline Tracker");
    ws.mergeCells("A1:J1");
    ws.getCell("A1").value = "Pipeline Tracker";
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    const headers = [
      "Account", "Contact Person", "Owner (Salesperson)", "Deal Value",
      "Stage", "Probability %", "Weighted Value", "Expected Close Date",
      "Next Step", "Notes",
    ];
    headers.forEach((h, i) => {
      const cell = ws.getCell(4, i + 1);
      cell.value = h;
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center", wrapText: true };
    });

    deals.forEach((d, i) => {
      const row = i + 5;
      ws.getCell(row, 1).value = d.account;
      ws.getCell(row, 2).value = d.contactPerson || "";
      ws.getCell(row, 3).value = d.owner.name;
      ws.getCell(row, 4).value = d.dealValue;
      ws.getCell(row, 4).numFmt = numberFmt;
      ws.getCell(row, 5).value = STAGE_LABELS[d.stage] || d.stage;
      ws.getCell(row, 6).value = d.probability;
      ws.getCell(row, 7).value = Math.round((d.dealValue * d.probability) / 100);
      ws.getCell(row, 7).numFmt = numberFmt;
      ws.getCell(row, 7).fill = calcFill;
      ws.getCell(row, 8).value = d.expectedCloseDate ? fmt(d.expectedCloseDate) : "";
      ws.getCell(row, 9).value = d.nextStep || "";
      ws.getCell(row, 10).value = d.notes || "";

      for (let c = 1; c <= 10; c++) {
        if (c !== 7) ws.getCell(row, c).fill = inputFill;
      }
    });

    ws.columns = [
      { width: 24 }, { width: 20 }, { width: 20 }, { width: 14 },
      { width: 18 }, { width: 12 }, { width: 14 }, { width: 18 },
      { width: 24 }, { width: 28 },
    ];
  }

  // ════════════════════════════
  // Sheet 5: Dashboard
  // ════════════════════════════
  {
    const ws = wb.addWorksheet("Dashboard");
    ws.mergeCells("A1:G1");
    ws.getCell("A1").value = `Team Dashboard — Report Period (${fmt(from)} – ${fmt(to)})`;
    ws.getCell("A1").font = { name: "Calibri", size: 14, bold: true };

    // Performance table header
    const perfHeaders = ["Salesperson", "Calls", "Meetings", "Leads", "Proposals", "Deals Closed", "Revenue Closed"];
    perfHeaders.forEach((h, i) => {
      const cell = ws.getCell(4, i + 1);
      cell.value = h;
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center" };
    });

    let row = 5;
    const grand = { calls: 0, meetings: 0, leads: 0, proposals: 0, deals: 0, revenue: 0 };

    reps.forEach((rep) => {
      const repLogs = logs.filter((l) => l.userId === rep.id);
      if (repLogs.length === 0) return;
      const t = repLogs.reduce(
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
      grand.calls += t.calls;
      grand.meetings += t.meetings;
      grand.leads += t.leads;
      grand.proposals += t.proposals;
      grand.deals += t.deals;
      grand.revenue += t.revenue;

      ws.getCell(row, 1).value = rep.name;
      ws.getCell(row, 2).value = t.calls;
      ws.getCell(row, 3).value = t.meetings;
      ws.getCell(row, 4).value = t.leads;
      ws.getCell(row, 5).value = t.proposals;
      ws.getCell(row, 6).value = t.deals;
      ws.getCell(row, 7).value = t.revenue;
      ws.getCell(row, 7).numFmt = numberFmt;
      row++;
    });

    // Grand total
    ws.getCell(row, 1).value = "TOTAL";
    ws.getCell(row, 1).font = { bold: true };
    ws.getCell(row, 2).value = grand.calls;
    ws.getCell(row, 3).value = grand.meetings;
    ws.getCell(row, 4).value = grand.leads;
    ws.getCell(row, 5).value = grand.proposals;
    ws.getCell(row, 6).value = grand.deals;
    ws.getCell(row, 7).value = grand.revenue;
    ws.getCell(row, 7).numFmt = numberFmt;
    for (let c = 1; c <= 7; c++) ws.getCell(row, c).font = { bold: true };

    // Pipeline by stage
    row += 2;
    ws.getCell(row, 1).value = "Pipeline by Stage";
    ws.getCell(row, 1).font = { name: "Calibri", size: 12, bold: true };
    row++;
    const pipeHeaders = ["Stage", "Deals", "Total Value", "Weighted Value"];
    pipeHeaders.forEach((h, i) => {
      const cell = ws.getCell(row, i + 1);
      cell.value = h;
      cell.font = headerFont;
      cell.fill = headerFill;
      cell.alignment = { horizontal: "center" };
    });
    row++;

    const stageOrder = ["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"];
    let pipeTotal = { count: 0, value: 0, weighted: 0 };
    stageOrder.forEach((stage) => {
      const stageDeals = deals.filter((d) => d.stage === stage);
      if (stageDeals.length === 0) return;
      const totalValue = stageDeals.reduce((a, d) => a + d.dealValue, 0);
      const weightedValue = stageDeals.reduce((a, d) => a + Math.round((d.dealValue * d.probability) / 100), 0);
      pipeTotal.count += stageDeals.length;
      pipeTotal.value += totalValue;
      pipeTotal.weighted += weightedValue;

      ws.getCell(row, 1).value = STAGE_LABELS[stage] || stage;
      ws.getCell(row, 2).value = stageDeals.length;
      ws.getCell(row, 3).value = totalValue;
      ws.getCell(row, 3).numFmt = numberFmt;
      ws.getCell(row, 4).value = weightedValue;
      ws.getCell(row, 4).numFmt = numberFmt;
      row++;
    });

    // Pipeline total
    ws.getCell(row, 1).value = "TOTAL";
    ws.getCell(row, 1).font = { bold: true };
    ws.getCell(row, 2).value = pipeTotal.count;
    ws.getCell(row, 3).value = pipeTotal.value;
    ws.getCell(row, 3).numFmt = numberFmt;
    ws.getCell(row, 4).value = pipeTotal.weighted;
    ws.getCell(row, 4).numFmt = numberFmt;
    for (let c = 1; c <= 4; c++) ws.getCell(row, c).font = { bold: true };

    ws.columns = [
      { width: 22 }, { width: 12 }, { width: 14 }, { width: 14 },
      { width: 14 }, { width: 16 }, { width: 18 },
    ];
  }

  // ── Write buffer ──
  const buf = await wb.xlsx.writeBuffer();

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Sales_Report_${fromStr || "all"}_${toStr || "present"}.xlsx"`,
    },
  });
}
