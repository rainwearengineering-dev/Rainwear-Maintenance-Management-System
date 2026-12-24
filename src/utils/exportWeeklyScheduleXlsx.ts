import {
  WeeklyScheduleRow,
  WeeklyScheduleSummary,
} from './weeklySchedule';

export interface WeeklyScheduleMeta {
  plantName: string;
  engineerName: string;
  managerName: string;
}

const THIN_BORDER = {
  top: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
};

const HEADER_BORDER = {
  top: { style: 'thin' as const, color: { argb: 'FF334155' } },
  left: { style: 'thin' as const, color: { argb: 'FF334155' } },
  bottom: { style: 'medium' as const, color: { argb: 'FF0F172A' } },
  right: { style: 'thin' as const, color: { argb: 'FF334155' } },
};

const STATUS_FILLS: Record<string, { bg: string; fg: string }> = {
  SCH: { bg: 'FFEDE9FE', fg: 'FF5B21B6' },
  INP: { bg: 'FFFEF3C7', fg: 'FF92400E' },
  PEN: { bg: 'FFF1F5F9', fg: 'FF475569' },
  COM: { bg: 'FFD1FAE5', fg: 'FF065F46' },
  CLS: { bg: 'FFE2E8F0', fg: 'FF1E293B' },
};

const applyRowBorders = (
  row: { getCell: (c: number) => { border: unknown } },
  colCount: number,
  border: unknown = THIN_BORDER
) => {
  for (let c = 1; c <= colCount; c++) {
    row.getCell(c).border = border;
  }
};

export async function exportWeeklyScheduleToXlsx(
  summary: WeeklyScheduleSummary,
  meta: WeeklyScheduleMeta
): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = ExcelJSModule.default || ExcelJSModule;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = meta.engineerName || 'Maintenance Management System';
  workbook.created = new Date();

  const sheetName = `WK${String(summary.weekNumber).padStart(2, '0')} Schedule`;
  const ws = workbook.addWorksheet(sheetName, {
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9, // A4
      margins: {
        left: 0.25,
        right: 0.25,
        top: 0.35,
        bottom: 0.35,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  const TOTAL_COLS = 22;

  // Column widths mirroring the plant Excel schedule
  ws.columns = [
    { key: 'woNumber', width: 15 },
    { key: 'woType', width: 9 },
    { key: 'equipment', width: 15 },
    { key: 'schedDate', width: 12 },
    { key: 'shift', width: 8 },
    { key: 'description', width: 42 },
    { key: 'membersCount', width: 9 },
    { key: 'duration', width: 9 },
    { key: 'labourHrs', width: 10 },
    { key: 'status', width: 8 },
    { key: 'mon', width: 8.5 },
    { key: 'tue', width: 8.5 },
    { key: 'wed', width: 8.5 },
    { key: 'thu', width: 8.5 },
    { key: 'fri', width: 8.5 },
    { key: 'sat', width: 8.5 },
    { key: 'sun', width: 8.5 },
    { key: 'mem1', width: 12 },
    { key: 'mem2', width: 12 },
    { key: 'mem3', width: 12 },
    { key: 'mem4', width: 12 },
    { key: 'mem5', width: 12 },
  ];

  // Row 1: Title banner + WEEK OF + Maintenance Engineer
  const firstDay = summary.days[0];
  const lastDay = summary.days[6];
  ws.mergeCells('A1:E1');
  ws.getCell('A1').value = 'WEEKLY SCHEDULE FOR MAINTENANCE WORK';
  ws.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.mergeCells('F1:J1');
  ws.getCell('F1').value = `WEEK OF : ${summary.weekNumber},   FROM  ${firstDay.dotDate}  TO  ${lastDay.dotDate}`;
  ws.getCell('F1').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFE2E8F0' } };
  ws.getCell('F1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  ws.getCell('F1').alignment = { vertical: 'middle', horizontal: 'center' };

  ws.mergeCells('K1:O1');
  ws.getCell('K1').value = 'Maintenance Engineer :';
  ws.getCell('K1').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFCBD5E1' } };
  ws.getCell('K1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  ws.getCell('K1').alignment = { vertical: 'middle', horizontal: 'right' };

  ws.mergeCells('P1:V1');
  ws.getCell('P1').value = meta.engineerName || '';
  ws.getCell('P1').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getCell('P1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  ws.getCell('P1').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 24;

  // Row 2: PLANT + Maintenance Manager
  ws.mergeCells('A2:J2');
  ws.getCell('A2').value = `PLANT : ${meta.plantName || 'RAINWEAR PVT LTD'}`;
  ws.getCell('A2').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  ws.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  ws.getCell('A2').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  ws.mergeCells('K2:O2');
  ws.getCell('K2').value = 'Maintenance Manager :';
  ws.getCell('K2').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };
  ws.getCell('K2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  ws.getCell('K2').alignment = { vertical: 'middle', horizontal: 'right' };

  ws.mergeCells('P2:V2');
  ws.getCell('P2').value = meta.managerName || '';
  ws.getCell('P2').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  ws.getCell('P2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  ws.getCell('P2').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 20;

  // Row 3: Blank spacer
  ws.getRow(3).height = 8;

  // Rows 4-6: 3-tier Excel table header
  const leftHeaders = [
    { col: 1, label: 'WO NUMBER' },
    { col: 2, label: 'WO TYPE' },
    { col: 3, label: 'EQUIPMENT' },
    { col: 4, label: 'SCHEDULED\nDATE' },
    { col: 5, label: 'SHIFT' },
    { col: 6, label: 'WO DESCRIPTION' },
    { col: 7, label: 'NO. OF\nMEMBERS' },
    { col: 8, label: 'DURATION' },
    { col: 9, label: 'LABOUR\nHOURS' },
    { col: 10, label: 'STATUS' },
  ];

  for (const h of leftHeaders) {
    ws.mergeCells(4, h.col, 6, h.col);
    const cell = ws.getCell(4, h.col);
    cell.value = h.label;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  }

  for (let i = 0; i < 7; i++) {
    const col = 11 + i;
    const d = summary.days[i];
    const isWeekend = i >= 5;
    const bg = isWeekend ? 'FFE2E8F0' : 'FFCCFBF1';

    const c1 = ws.getCell(4, col);
    c1.value = d.dayShort;
    c1.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    c1.alignment = { vertical: 'middle', horizontal: 'center' };

    const c2 = ws.getCell(5, col);
    c2.value = d.shortDate;
    c2.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF334155' } };
    c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    c2.alignment = { vertical: 'middle', horizontal: 'center' };

    const c3 = ws.getCell(6, col);
    c3.value = 'Plan(Hrs)';
    c3.font = { name: 'Calibri', size: 8, italic: true, color: { argb: 'FF475569' } };
    c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    c3.alignment = { vertical: 'middle', horizontal: 'center' };
  }

  for (let i = 0; i < 5; i++) {
    const col = 18 + i;
    ws.mergeCells(4, col, 6, col);
    const cell = ws.getCell(4, col);
    cell.value = `Mem -${i + 1}`;
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }

  ws.getRow(4).height = 17;
  ws.getRow(5).height = 16;
  ws.getRow(6).height = 15;
  applyRowBorders(ws.getRow(4), TOTAL_COLS, THIN_BORDER);
  applyRowBorders(ws.getRow(5), TOTAL_COLS, THIN_BORDER);
  applyRowBorders(ws.getRow(6), TOTAL_COLS, HEADER_BORDER);

  let rowIdx = 7;

  const writeTaskRow = (r: WeeklyScheduleRow) => {
    const row = ws.getRow(rowIdx);
    row.getCell(1).value = r.woNumber;
    row.getCell(2).value = r.woTypeCode;
    row.getCell(3).value = r.equipmentCode;
    row.getCell(4).value = r.scheduledShortDate;
    row.getCell(5).value = r.shift;
    row.getCell(6).value = r.description;
    row.getCell(7).value = r.memberCount;
    row.getCell(8).value = r.durationHrs;
    row.getCell(9).value = r.labourHrs;
    row.getCell(10).value = r.statusCode;

    for (let i = 0; i < 7; i++) {
      const val = r.dayPlanHrs[i];
      if (val !== null) {
        row.getCell(11 + i).value = val;
        row.getCell(11 + i).numFmt = '0.00';
      }
    }

    for (let i = 0; i < 5; i++) {
      row.getCell(18 + i).value = r.members[i] || '';
    }

    row.font = { name: 'Calibri', size: 9, color: { argb: 'FF0F172A' } };
    row.height = 18;
    for (let c = 1; c <= TOTAL_COLS; c++) {
      const cell = row.getCell(c);
      cell.border = THIN_BORDER;
      if (c === 6 || c >= 18) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: c === 6 };
      } else if (c === 8 || c === 9 || (c >= 11 && c <= 17)) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }
    }

    row.getCell(8).numFmt = '0.00';
    row.getCell(9).numFmt = '0.00';

    if (r.shift === 'NIGHT') {
      row.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0E7FF' } };
      row.getCell(5).font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF3730A3' } };
    }

    const stStyle = STATUS_FILLS[r.statusCode];
    if (stStyle) {
      row.getCell(10).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: stStyle.bg } };
      row.getCell(10).font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: stStyle.fg } };
    }

    const activeDayCol = 11 + r.dayIndex;
    row.getCell(activeDayCol).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFECFDF5' } };
    row.getCell(activeDayCol).font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF065F46' } };

    rowIdx++;
  };

  for (const g of summary.dayGroups) {
    // DATE banner
    ws.mergeCells(rowIdx, 1, rowIdx, TOTAL_COLS);
    const dateCell = ws.getCell(rowIdx, 1);
    dateCell.value = `DATE : ${g.day.fullDateLabel}    (${g.totalTasks} WO${g.totalTasks === 1 ? '' : 's'} | Plan: ${g.totalPlanHrs.toFixed(2)} hrs | Labour: ${g.totalLabourHrs.toFixed(2)} hrs)`;
    dateCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    dateCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBFDBFE' } };
    dateCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    applyRowBorders(ws.getRow(rowIdx), TOTAL_COLS, THIN_BORDER);
    ws.getRow(rowIdx).height = 19;
    rowIdx++;

    // MECHANICAL WORK ORDERS
    ws.mergeCells(rowIdx, 1, rowIdx, 3);
    ws.getCell(rowIdx, 1).value = 'MECHANICAL WORK ORDERS';
    ws.getCell(rowIdx, 4).value = g.day.bannerDate;
    ws.mergeCells(rowIdx, 5, rowIdx, TOTAL_COLS);
    const mechRow = ws.getRow(rowIdx);
    for (let c = 1; c <= TOTAL_COLS; c++) {
      const cell = mechRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF9C3' } };
      cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF713F12' } };
      cell.alignment = { vertical: 'middle', horizontal: c === 4 ? 'center' : 'left', indent: c === 1 ? 1 : 0 };
      cell.border = THIN_BORDER;
    }
    mechRow.height = 17;
    rowIdx++;

    if (g.mechanical.length === 0) {
      ws.getCell(rowIdx, 4).value = g.day.shortDate;
      ws.getCell(rowIdx, 6).value = 'No mechanical work orders scheduled';
      ws.getCell(rowIdx, 8).value = 0;
      ws.getCell(rowIdx, 8).numFmt = '0.00';
      ws.getCell(rowIdx, 9).value = 0;
      ws.getCell(rowIdx, 9).numFmt = '0.00';
      ws.getRow(rowIdx).font = { name: 'Calibri', size: 8.5, italic: true, color: { argb: 'FF94A3B8' } };
      ws.getRow(rowIdx).height = 16;
      applyRowBorders(ws.getRow(rowIdx), TOTAL_COLS, THIN_BORDER);
      rowIdx++;
    } else {
      g.mechanical.forEach(writeTaskRow);
    }

    // ELECTRICAL WORK ORDERS
    ws.mergeCells(rowIdx, 1, rowIdx, 3);
    ws.getCell(rowIdx, 1).value = 'ELECTRICAL WORK ORDERS';
    ws.getCell(rowIdx, 4).value = g.day.bannerDate;
    ws.mergeCells(rowIdx, 5, rowIdx, TOTAL_COLS);
    const elecRow = ws.getRow(rowIdx);
    for (let c = 1; c <= TOTAL_COLS; c++) {
      const cell = elecRow.getCell(c);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
      cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF0C4A6E' } };
      cell.alignment = { vertical: 'middle', horizontal: c === 4 ? 'center' : 'left', indent: c === 1 ? 1 : 0 };
      cell.border = THIN_BORDER;
    }
    elecRow.height = 17;
    rowIdx++;

    if (g.electrical.length === 0) {
      ws.getCell(rowIdx, 4).value = g.day.shortDate;
      ws.getCell(rowIdx, 6).value = 'No electrical work orders scheduled';
      ws.getCell(rowIdx, 8).value = 0;
      ws.getCell(rowIdx, 8).numFmt = '0.00';
      ws.getCell(rowIdx, 9).value = 0;
      ws.getCell(rowIdx, 9).numFmt = '0.00';
      ws.getRow(rowIdx).font = { name: 'Calibri', size: 8.5, italic: true, color: { argb: 'FF94A3B8' } };
      ws.getRow(rowIdx).height = 16;
      applyRowBorders(ws.getRow(rowIdx), TOTAL_COLS, THIN_BORDER);
      rowIdx++;
    } else {
      g.electrical.forEach(writeTaskRow);
    }
  }

  // Weekly Summary Totals Row
  const sumRow = ws.getRow(rowIdx);
  ws.mergeCells(rowIdx, 1, rowIdx, 6);
  sumRow.getCell(1).value = `WEEKLY TOTAL  —  ${summary.totalTasks} Work Orders  (SCH: ${summary.statusCounts.SCH}  |  INP: ${summary.statusCounts.INP}  |  PEN: ${summary.statusCounts.PEN}  |  COM: ${summary.statusCounts.COM}  |  CLS: ${summary.statusCounts.CLS})`;
  sumRow.getCell(7).value = '';
  sumRow.getCell(8).value = summary.totalDurationHrs;
  sumRow.getCell(8).numFmt = '0.00';
  sumRow.getCell(9).value = summary.totalLabourHrs;
  sumRow.getCell(9).numFmt = '0.00';
  for (let i = 0; i < 7; i++) {
    sumRow.getCell(11 + i).value = summary.dailyPlanTotals[i];
    sumRow.getCell(11 + i).numFmt = '0.00';
  }
  for (let c = 1; c <= TOTAL_COLS; c++) {
    const cell = sumRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: c === 1 ? 'left' : c === 8 || c === 9 || (c >= 11 && c <= 17) ? 'right' : 'center',
      indent: c === 1 ? 1 : 0,
    };
    cell.border = HEADER_BORDER;
  }
  sumRow.height = 22;
  rowIdx += 2;

  // Technician Normal / Over Time Summary Table
  ws.mergeCells(rowIdx, 9, rowIdx, 18);
  const techTitle = ws.getCell(rowIdx, 9);
  techTitle.value = 'TECHNICIAN WEEKLY HOURS SUMMARY  (NORMAL / OVER TIME)';
  techTitle.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  techTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  techTitle.alignment = { vertical: 'middle', horizontal: 'center' };
  ws.getRow(rowIdx).height = 20;
  rowIdx++;

  const thRow = ws.getRow(rowIdx);
  thRow.getCell(9).value = 'TECHNICIAN';
  thRow.getCell(10).value = 'CATEGORY';
  for (let i = 0; i < 7; i++) {
    thRow.getCell(11 + i).value = `${summary.days[i].dayShort} (${summary.days[i].shortDate})`;
  }
  thRow.getCell(18).value = 'TOTAL (HRS)';
  for (let c = 9; c <= 18; c++) {
    const cell = thRow.getCell(c);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } };
    cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF0F172A' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = THIN_BORDER;
  }
  thRow.height = 18;
  rowIdx++;

  if (summary.technicianRows.length === 0) {
    ws.mergeCells(rowIdx, 9, rowIdx, 18);
    const emptyCell = ws.getCell(rowIdx, 9);
    emptyCell.value = 'No technician hours assigned for this week.';
    emptyCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF64748B' } };
    emptyCell.alignment = { vertical: 'middle', horizontal: 'center' };
    for (let c = 9; c <= 18; c++) {
      ws.getRow(rowIdx).getCell(c).border = THIN_BORDER;
    }
    rowIdx++;
  } else {
    for (const tech of summary.technicianRows) {
      ws.mergeCells(rowIdx, 9, rowIdx + 1, 9);
      const nameCell = ws.getCell(rowIdx, 9);
      nameCell.value = tech.name;
      nameCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
      nameCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

      const nRow = ws.getRow(rowIdx);
      nRow.getCell(10).value = 'NORMAL';
      for (let i = 0; i < 7; i++) {
        nRow.getCell(11 + i).value = tech.normalByDay[i];
        nRow.getCell(11 + i).numFmt = '0.00';
      }
      nRow.getCell(18).value = tech.normalTotal;
      nRow.getCell(18).numFmt = '0.00';
      for (let c = 9; c <= 18; c++) {
        nRow.getCell(c).border = THIN_BORDER;
        if (c >= 10) {
          nRow.getCell(c).font = { name: 'Calibri', size: 8.5, bold: c === 18, color: { argb: 'FF0F172A' } };
          nRow.getCell(c).alignment = { vertical: 'middle', horizontal: c === 10 ? 'center' : 'right' };
        }
      }
      nRow.height = 17;

      const otRow = ws.getRow(rowIdx + 1);
      otRow.getCell(10).value = 'OVER TIME';
      for (let i = 0; i < 7; i++) {
        otRow.getCell(11 + i).value = tech.overtimeByDay[i];
        otRow.getCell(11 + i).numFmt = '0.00';
      }
      otRow.getCell(18).value = tech.overtimeTotal;
      otRow.getCell(18).numFmt = '0.00';
      for (let c = 9; c <= 18; c++) {
        otRow.getCell(c).border = THIN_BORDER;
        if (c >= 10) {
          otRow.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          otRow.getCell(c).font = { name: 'Calibri', size: 8.5, bold: c === 18, color: { argb: 'FF334155' } };
          otRow.getCell(c).alignment = { vertical: 'middle', horizontal: c === 10 ? 'center' : 'right' };
        }
      }
      otRow.height = 17;
      rowIdx += 2;
    }
  }

  // Trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Weekly_Maintenance_Schedule_WK${String(summary.weekNumber).padStart(2, '0')}_${summary.mondayYmd}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
