// Date-wise execution report for every suite (TBO, INV, ORG, E2E), page-wise, with the 26 test case columns.
//   node tbo-testing/report-tools/build-execution-report.js
// Writes deliverables/Execution_Report_Datewise.xlsx and deliverables/Execution_Report.html (opens in any browser).
// Execution Date is the run date in IST. A test case run several times on one day counts once (its last run that day);
// a test case re-run on a later day appears under both days. Defect IDs are the same as in the module reports.
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const D = require('./report-data');

const OUTDIR = path.join(D.ROOT, 'deliverables');
const XLSX = path.join(OUTDIR, 'Execution_Report_Datewise.xlsx');
const HTML = path.join(OUTDIR, 'Execution_Report.html');
const ENV = 'SIT – https://sit.bhaskardev.in';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDay = (d) => `${d.slice(8, 10)}-${MONTHS[+d.slice(5, 7) - 1]}-${d.slice(0, 4)}`;
const toDate = (d) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)));
const nowIst = new Date(Date.now() + 330 * 60000).toISOString();
const GENERATED = `${fmtDay(nowIst.slice(0, 10))} ${nowIst.slice(11, 16)} IST`;

// ------------------------------------------------------------------ data
const final = D.latestResults(); // latest run of each test case, defect IDs assigned
const finalById = new Map(final.map((t) => [t.id, t]));
const perDay = new Map(); // "<id>|<day>" -> last run of that test case on that day
for (const r of D.allRuns()) perDay.set(`${r.id}|${D.day(r.executedAt)}`, r);
const daysOf = new Map();
for (const k of perDay.keys()) { const [id, d] = k.split('|'); if (!daysOf.has(id)) daysOf.set(id, []); daysOf.get(id).push(d); }
for (const v of daysOf.values()) v.sort();

const executions = [...perDay.entries()].map(([k, r]) => {
  const day = k.split('|')[1];
  const f = finalById.get(r.id);
  const isFinal = r.executedAt === f.executedAt;
  let t;
  if (isFinal) t = { ...f };
  else {
    // an earlier day's run: same bug write-up and defect ID when it failed the same way
    const sameFail = r.status === 'Fail' && f.status === 'Fail';
    t = { ...r, defectId: sameFail ? f.defectId : '', severity: r.severity || f.severity, bugTitle: f.bugTitle, duplicateOf: f.duplicateOf };
    t.remarks = [r.remarks, `Re-executed on ${fmtDay(D.day(f.executedAt))} – result then: ${f.status}${f.status === r.status ? ' (same)' : ''}. The evidence screenshot is from that later run.`].filter(Boolean).join('\n');
  }
  const other = daysOf.get(r.id).filter((x) => x !== day);
  if (isFinal && other.length) t.remarks = [t.remarks, `Also executed on ${other.map(fmtDay).join(', ')}.`].filter(Boolean).join('\n');
  return Object.assign(t, { execDay: day, isFinal, pageName: D.pageOf(t), loggedBug: r.status === 'Fail' && D.isLoggedBug(f) });
}).sort((a, b) => a.execDay.localeCompare(b.execDay) || D.comparePageWise(a, b));

const finals = executions.filter((t) => t.isFinal);
const days = [...new Set(executions.map((t) => t.execDay))].sort();
const bugs = final.filter(D.isLoggedBug).sort(D.comparePageWise);
const dupsOf = new Map();
for (const t of final) if (t.status === 'Fail' && t.duplicateOf) { if (!dupsOf.has(t.duplicateOf)) dupsOf.set(t.duplicateOf, []); dupsOf.get(t.duplicateOf).push(t.id); }

// groups (page, module) of a list, in page order then suite order
function groups(list) {
  const m = new Map();
  for (const t of list) { const k = `${t.pageName}|${D.moduleOf(t)}`; if (!m.has(k)) m.set(k, { page: t.pageName, module: D.moduleOf(t), rows: [] }); m.get(k).rows.push(t); }
  return [...m.values()].sort((a, b) => D.pageRank(a.page) - D.pageRank(b.page) || D.suiteRank(a.rows[0].id) - D.suiteRank(b.rows[0].id));
}
const cnt = (list, f) => list.filter(f).length;
const isPass = (t) => t.status === 'Pass';
const isFail = (t) => t.status === 'Fail';

// ------------------------------------------------------------------ Excel
const FONT = 'Arial';
const NAVY = 'FF1F3864';
const BAND = 'FFD9E2F3';
const font = (o = {}) => ({ name: FONT, size: 10, ...o });
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const thin = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
const LOG = "'Execution Log'";
const sheetName = (d) => fmtDay(d);

function headerRow(ws, rowNo, labels, argb = NAVY) {
  const r = ws.getRow(rowNo);
  labels.forEach((h, i) => { const c = r.getCell(i + 1); c.value = h; c.font = font({ bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = fill(argb); c.border = thin; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; });
  r.height = 30;
}
function statusStyle(c, status) {
  c.font = font({ bold: true, color: { argb: status === 'Pass' ? 'FF006100' : 'FF9C0006' } });
  c.fill = fill(status === 'Pass' ? 'FFC6EFCE' : 'FFFFC7CE');
}
// 26 columns of one test case; Execution Date as a real date so Excel can filter by day
function tcRow(ws, t) {
  const v = D.columnValues(t);
  v[24] = toDate(D.day(t.executedAt));
  const r = ws.addRow(v);
  r.eachCell({ includeEmpty: true }, (c) => { c.font = font(); c.border = thin; c.alignment = { vertical: 'top', wrapText: true }; });
  r.getCell(25).numFmt = 'dd-mmm-yyyy';
  statusStyle(r.getCell(21), t.status);
  if (isFail(t)) { r.getCell(20).font = font({ color: { argb: 'FFC00000' } }); r.getCell(22).font = font({ bold: true, color: { argb: 'FFFF0000' } }); }
  return r;
}
function tcSheet(wb, name, tabColor) {
  const ws = wb.addWorksheet(name, { properties: { tabColor: { argb: tabColor } }, views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
  ws.columns = D.COLUMNS.map(([, width]) => ({ width }));
  headerRow(ws, 1, D.COLUMNS.map(([h]) => h));
  return ws;
}

async function buildXlsx() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'QA – Playwright';
  wb.calcProperties.fullCalcOnLoad = true;
  const summary = wb.addWorksheet('Summary', { properties: { tabColor: { argb: NAVY } } });

  // ---- one sheet per execution date: the 26 columns, page by page (a band row per page with live counts)
  for (const d of days) {
    const ws = tcSheet(wb, sheetName(d), 'FF2E75B6');
    for (const g of groups(executions.filter((t) => t.execDay === d))) {
      const band = ws.addRow([]);
      ws.mergeCells(band.number, 1, band.number, 26);
      const first = band.number + 1; const last = band.number + g.rows.length;
      const label = `${g.page}  |  ${g.module}`;
      band.getCell(1).value = {
        formula: `"${label}:  "&COUNTA(A${first}:A${last})&" executed · "&COUNTIF(U${first}:U${last},"Pass")&" Pass · "&COUNTIF(U${first}:U${last},"Fail")&" Fail"`,
        result: `${label}:  ${g.rows.length} executed · ${cnt(g.rows, isPass)} Pass · ${cnt(g.rows, isFail)} Fail`,
      };
      band.getCell(1).font = font({ bold: true, size: 11, color: { argb: NAVY } });
      band.getCell(1).fill = fill(BAND);
      band.getCell(1).alignment = { vertical: 'middle' };
      band.height = 22;
      for (const t of g.rows) tcRow(ws, t);
    }
  }

  // ---- all test cases, final result (latest run)
  const all = tcSheet(wb, 'All Test Cases', 'FF548235');
  for (const t of [...finals].sort((a, b) => a.execDay.localeCompare(b.execDay) || D.comparePageWise(a, b))) tcRow(all, t);
  all.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 26 } };

  // ---- all bugs
  const bw = wb.addWorksheet('All Bugs', { properties: { tabColor: { argb: 'FFC00000' } }, views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] });
  const bugCols = [['Defect ID', 13], ['Defect Severity', 11], ['Module', 24], ['Page', 18], ['TC ID', 16], ['Bug Title', 40], ['What is wrong', 50], ['Impact', 34],
    ['Steps to Reproduce', 45], ['Expected Result', 40], ['Actual Result', 45], ['Same defect also seen in', 18], ['Execution Date', 12], ['Evidence', 18]];
  bw.columns = bugCols.map(([, width]) => ({ width }));
  headerRow(bw, 1, bugCols.map(([h]) => h), 'FFC00000');
  for (const t of bugs) {
    const r = bw.addRow([t.defectId, t.severity, D.moduleOf(t), t.pageName || D.pageOf(t), t.id, t.bugTitle || t.title,
      t.bugDescription || `While testing "${t.title}", the application did not behave as expected.`, t.impact || '',
      D.steps(Array.isArray(t.reproSteps) && t.reproSteps.length ? t.reproSteps : t.steps), t.expected, t.actual,
      (dupsOf.get(t.id) || []).join('\n'), toDate(D.day(t.executedAt)),
      t.screenshot ? { text: 'Open screenshot', hyperlink: `../results/${t.screenshot}` } : '']);
    r.eachCell({ includeEmpty: true }, (c) => { c.font = font(); c.border = thin; c.alignment = { vertical: 'top', wrapText: true }; });
    r.getCell(1).font = font({ bold: true, color: { argb: 'FFFF0000' } });
    const sev = { Critical: 'FFC00000', Major: 'FFFF0000', Minor: 'FFFFC000' }[t.severity] || 'FFFFC000';
    r.getCell(2).fill = fill(sev); r.getCell(2).font = font({ bold: true, color: { argb: 'FFFFFFFF' } });
    r.getCell(13).numFmt = 'dd-mmm-yyyy';
    if (t.screenshot) r.getCell(14).font = font({ color: { argb: 'FF0563C1' }, underline: true });
  }
  bw.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: bugCols.length } };

  // ---- execution log: one row per test case per execution date (source of the Summary formulas)
  const lw = wb.addWorksheet('Execution Log', { properties: { tabColor: { argb: 'FF7F7F7F' } }, views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }] });
  const logCols = [['Execution Date', 13], ['Module', 34], ['Page', 22], ['Functional Area', 30], ['TC ID', 17], ['Test Case Title', 60], ['Test Type', 11],
    ['Priority', 10], ['Status', 8], ['Defect ID', 13], ['Defect Severity', 10], ['Logged bug (1 = counted)', 11], ['Final run', 8], ['Final result', 9], ['Final execution date', 13]];
  lw.columns = logCols.map(([, width]) => ({ width }));
  headerRow(lw, 1, logCols.map(([h]) => h), 'FF595959');
  for (const t of executions) {
    const f = finalById.get(t.id);
    const r = lw.addRow([toDate(t.execDay), D.moduleOf(t), t.pageName, t.area, t.id, t.title, t.category || t.type, t.priority, t.status, t.defectId || '',
      isFail(t) ? t.severity || '' : '', t.loggedBug ? 1 : 0, t.isFinal ? 'Yes' : 'No', f.status, toDate(D.day(f.executedAt))]);
    r.eachCell({ includeEmpty: true }, (c) => { c.font = font(); c.border = thin; c.alignment = { vertical: 'top', wrapText: false }; });
    r.getCell(1).numFmt = 'dd-mmm-yyyy'; r.getCell(15).numFmt = 'dd-mmm-yyyy';
    statusStyle(r.getCell(9), t.status);
  }
  lw.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: logCols.length } };

  // ---- Summary (formulas over the Execution Log, All Test Cases and All Bugs sheets)
  const s = summary;
  s.columns = [{ width: 25 }, { width: 50 }, { width: 24 }, { width: 11 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 16 }];
  const put = (cell, value, f = {}) => { const c = s.getCell(cell); c.value = value; c.font = font(f.font || {}); if (f.fill) c.fill = fill(f.fill); if (f.numFmt) c.numFmt = f.numFmt; if (f.border !== false) c.border = thin; if (f.align) c.alignment = f.align; return c; };
  const text = (cell, value, f = {}) => put(cell, value, { border: false, ...f });
  s.mergeCells('A1:I1'); text('A1', 'BHASKAR SIT – Date-wise Test Execution Report', { font: { bold: true, size: 16, color: { argb: NAVY } } });
  s.mergeCells('A2:I2'); text('A2', `Environment: ${ENV} · Chromium (Playwright automation, 1366×900) · Generated: ${GENERATED}`, { font: { italic: true, color: { argb: 'FF595959' } } });
  s.mergeCells('A3:I3'); text('A3', 'Execution Date is the run date in India time (IST). A test case run several times on one day counts once (its last run that day); a test case re-run on a later day counts on both days. '
    + 'Bugs = failed test cases logged as a separate defect; a failure that repeats an already-logged defect keeps that Defect ID and is not counted again.', { font: { color: { argb: 'FF595959' } }, align: { wrapText: true, vertical: 'top' } });
  s.getRow(3).height = 42;

  // KPI row (final result of each test case)
  const kpi = ['Test cases', 'Pass', 'Fail', 'Pass %', 'Bugs logged', 'Critical', 'Major', 'Minor', 'Executions'];
  kpi.forEach((h, i) => put(`${'ABCDEFGHI'[i]}5`, h, { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: NAVY, align: { horizontal: 'center', wrapText: true } }));
  const sevN = (x) => cnt(bugs, (b) => b.severity === x);
  const kpiF = [
    ["COUNTA('All Test Cases'!$A:$A)-1", finals.length], ["COUNTIF('All Test Cases'!$U:$U,\"Pass\")", cnt(finals, isPass)], ["COUNTIF('All Test Cases'!$U:$U,\"Fail\")", cnt(finals, isFail)],
    ['IF(A6=0,0,B6/A6)', finals.length ? cnt(finals, isPass) / finals.length : 0], ["COUNTA('All Bugs'!$A:$A)-1", bugs.length],
    ["COUNTIF('All Bugs'!$B:$B,\"Critical\")", sevN('Critical')], ["COUNTIF('All Bugs'!$B:$B,\"Major\")", sevN('Major')], ["COUNTIF('All Bugs'!$B:$B,\"Minor\")", sevN('Minor')],
    [`COUNTA(${LOG}!$A:$A)-1`, executions.length],
  ];
  kpiF.forEach(([formula, result], i) => put(`${'ABCDEFGHI'[i]}6`, { formula, result }, { font: { bold: true, size: 14, color: { argb: i === 2 ? 'FF9C0006' : i === 1 ? 'FF006100' : NAVY } }, numFmt: i === 3 ? '0.0%' : '0', align: { horizontal: 'center' } }));
  s.mergeCells('A7:I7'); text('A7', 'Test cases, Pass, Fail and Bugs: final result of each test case (latest run). Executions: test case runs counted per date (re-runs on another day count again).', { font: { italic: true, size: 9, color: { argb: 'FF595959' } } });

  // 1. date-wise, page-wise
  let row = 9;
  s.mergeCells(`A${row}:I${row}`); text(`A${row}`, '1. Date-wise execution, page by page', { font: { bold: true, size: 12, color: { argb: NAVY } } });
  row++;
  ['Execution Date', 'Module', 'Page', 'Executed', 'Pass', 'Fail', 'Pass %', 'Bugs', 'Detail sheet'].forEach((h, i) => put(`${'ABCDEFGHI'[i]}${row}`, h, { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: NAVY, align: { horizontal: 'center', vertical: 'middle', wrapText: true } }));
  const crit = (r) => `${LOG}!$A:$A,$A${r},${LOG}!$B:$B,$B${r},${LOG}!$C:$C,$C${r}`;
  const subtotalRows = [];
  for (const d of days) {
    const ex = executions.filter((t) => t.execDay === d);
    const firstRow = row + 1;
    for (const g of groups(ex)) {
      row++;
      put(`A${row}`, toDate(d), { numFmt: 'dd-mmm-yyyy' }); put(`B${row}`, g.module); put(`C${row}`, g.page);
      put(`D${row}`, { formula: `COUNTIFS(${crit(row)})`, result: g.rows.length }, { numFmt: '0' });
      put(`E${row}`, { formula: `COUNTIFS(${crit(row)},${LOG}!$I:$I,"Pass")`, result: cnt(g.rows, isPass) }, { numFmt: '0', font: { color: { argb: 'FF006100' } } });
      put(`F${row}`, { formula: `COUNTIFS(${crit(row)},${LOG}!$I:$I,"Fail")`, result: cnt(g.rows, isFail) }, { numFmt: '0', font: { color: { argb: 'FF9C0006' } } });
      put(`G${row}`, { formula: `IF(D${row}=0,0,E${row}/D${row})`, result: cnt(g.rows, isPass) / g.rows.length }, { numFmt: '0.0%' });
      put(`H${row}`, { formula: `SUMIFS(${LOG}!$L:$L,${crit(row)})`, result: cnt(g.rows, (t) => t.loggedBug) }, { numFmt: '0' });
      put(`I${row}`, { text: sheetName(d), hyperlink: `#'${sheetName(d)}'!A1` }, { font: { color: { argb: 'FF0563C1' }, underline: true } });
    }
    row++;
    subtotalRows.push(row);
    const sub = { font: { bold: true }, fill: BAND };
    put(`A${row}`, toDate(d), { ...sub, numFmt: 'dd-mmm-yyyy' }); put(`B${row}`, `Total for ${fmtDay(d)}`, sub); put(`C${row}`, '', sub);
    [['D', ex.length], ['E', cnt(ex, isPass)], ['F', cnt(ex, isFail)], ['H', cnt(ex, (t) => t.loggedBug)]].forEach(([col, result]) => put(`${col}${row}`, { formula: `SUM(${col}${firstRow}:${col}${row - 1})`, result }, { ...sub, numFmt: '0' }));
    put(`G${row}`, { formula: `IF(D${row}=0,0,E${row}/D${row})`, result: ex.length ? cnt(ex, isPass) / ex.length : 0 }, { ...sub, numFmt: '0.0%' });
    put(`I${row}`, { text: sheetName(d), hyperlink: `#'${sheetName(d)}'!A1` }, { ...sub, font: { bold: true, color: { argb: 'FF0563C1' }, underline: true } });
  }
  row++;
  const tot = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: NAVY };
  put(`A${row}`, 'All dates', tot); put(`B${row}`, 'Executions on all dates (Bugs: distinct defects)', tot); put(`C${row}`, '', tot);
  [['D', executions.length], ['E', cnt(executions, isPass)], ['F', cnt(executions, isFail)]].forEach(([col, result]) => put(`${col}${row}`, { formula: `SUM(${subtotalRows.map((r) => col + r).join(',')})`, result }, { ...tot, numFmt: '0' }));
  put(`G${row}`, { formula: `IF(D${row}=0,0,E${row}/D${row})`, result: cnt(executions, isPass) / executions.length }, { ...tot, numFmt: '0.0%' });
  put(`H${row}`, { formula: "COUNTA('All Bugs'!$A:$A)-1", result: bugs.length }, { ...tot, numFmt: '0' });
  put(`I${row}`, { text: 'Execution Log', hyperlink: "#'Execution Log'!A1" }, { ...tot, font: { bold: true, color: { argb: 'FFFFFFFF' }, underline: true } });

  // 2. final status by page
  row += 2;
  s.mergeCells(`A${row}:I${row}`); text(`A${row}`, '2. Final status by page (latest run of each test case)', { font: { bold: true, size: 12, color: { argb: NAVY } } });
  row++;
  ['Page', 'Module', 'Last executed', 'Test cases', 'Pass', 'Fail', 'Pass %', 'Bugs', ''].forEach((h, i) => { if (h) put(`${'ABCDEFGHI'[i]}${row}`, h, { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: NAVY, align: { horizontal: 'center', vertical: 'middle', wrapText: true } }); });
  const first2 = row + 1;
  const crit2 = (r) => `${LOG}!$C:$C,$A${r},${LOG}!$B:$B,$B${r},${LOG}!$M:$M,"Yes"`;
  for (const g of groups(finals)) {
    row++;
    const lastDay = g.rows.map((t) => t.execDay).sort().pop();
    put(`A${row}`, g.page, { font: { bold: true } }); put(`B${row}`, g.module); put(`C${row}`, toDate(lastDay), { numFmt: 'dd-mmm-yyyy' });
    put(`D${row}`, { formula: `COUNTIFS(${crit2(row)})`, result: g.rows.length }, { numFmt: '0' });
    put(`E${row}`, { formula: `COUNTIFS(${crit2(row)},${LOG}!$I:$I,"Pass")`, result: cnt(g.rows, isPass) }, { numFmt: '0', font: { color: { argb: 'FF006100' } } });
    put(`F${row}`, { formula: `COUNTIFS(${crit2(row)},${LOG}!$I:$I,"Fail")`, result: cnt(g.rows, isFail) }, { numFmt: '0', font: { color: { argb: 'FF9C0006' } } });
    put(`G${row}`, { formula: `IF(D${row}=0,0,E${row}/D${row})`, result: cnt(g.rows, isPass) / g.rows.length }, { numFmt: '0.0%' });
    put(`H${row}`, { formula: `SUMIFS(${LOG}!$L:$L,${crit2(row)})`, result: cnt(g.rows, (t) => t.loggedBug) }, { numFmt: '0' });
  }
  row++;
  put(`A${row}`, 'Total', tot); put(`B${row}`, '', tot); put(`C${row}`, '', tot);
  [['D', finals.length], ['E', cnt(finals, isPass)], ['F', cnt(finals, isFail)], ['H', bugs.length]].forEach(([col, result]) => put(`${col}${row}`, { formula: `SUM(${col}${first2}:${col}${row - 1})`, result }, { ...tot, numFmt: '0' }));
  put(`G${row}`, { formula: `IF(D${row}=0,0,E${row}/D${row})`, result: cnt(finals, isPass) / finals.length }, { ...tot, numFmt: '0.0%' });

  // 3. where to find everything
  row += 2;
  s.mergeCells(`A${row}:I${row}`); text(`A${row}`, '3. Where to find everything (folder tbo-testing)', { font: { bold: true, size: 12, color: { argb: NAVY } } });
  const files = [
    ['Browser view (filters, screenshots, slideshow)', 'deliverables\\Execution_Report.html'],
    ['This workbook', 'deliverables\\Execution_Report_Datewise.xlsx'],
    ['All test cases in one sheet (26 columns)', 'deliverables\\All_Test_Cases.xlsx'],
    ['Reports of every date (saved automatically)', 'execution-reports\\<date>\\ – test cases, bug sheet, bug document, Summary, screenshots, runs\\'],
    ['E2E page-wise test case document (with bugs)', 'deliverables\\E2E_Test_Case_Document.docx'],
    ['Test cases per suite (26 columns)', 'deliverables\\E2E_Test_Cases.xlsx · ORG_Test_Cases.xlsx · TBO_Test_Cases.xlsx (TBO + Individual Investor)'],
    ['Bug sheets per suite', 'deliverables\\E2E_Bug_Report.xlsx · ORG_Bug_Report.xlsx · TBO_Bug_Report.xlsx'],
    ['Bug documents per suite (issue, steps, screenshot)', 'deliverables\\E2E_Bug_Report.docx · ORG_Bug_Report.docx · TBO_Bug_Report.docx'],
    ['Evidence documents (every case + screenshot)', 'deliverables\\E2E_Test_Evidence.docx · ORG_Test_Evidence.docx · TBO_Test_Evidence.docx'],
    ['Screenshots (red box = area under test)', 'results\\screenshots\\'],
    ['How to run the tests and rebuild the reports', 'deliverables\\Test_Execution_Guide.docx'],
  ];
  files.forEach(([what, where], i) => { row++; s.mergeCells(`C${row}:I${row}`); text(`A${row}`, i + 1, { align: { horizontal: 'right' } }); text(`B${row}`, what); text(`C${row}`, where, { font: { color: { argb: NAVY } } }); });

  try { await wb.xlsx.writeFile(XLSX); return XLSX; }
  catch (e) { if (e.code !== 'EBUSY') throw e; const alt = XLSX.replace(/\.xlsx$/, '_v2.xlsx'); await wb.xlsx.writeFile(alt); console.log('Execution_Report_Datewise.xlsx is open in Excel – written to', path.basename(alt)); return alt; }
}

// ------------------------------------------------------------------ All_Test_Cases.xlsx (one file to download / share)
// Every test case once, with its latest result, in the 26 columns; suite → page → TC ID. Second sheet: live counts.
const ALL_XLSX = path.join(OUTDIR, 'All_Test_Cases.xlsx');
async function buildAllTestCases() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'QA – Playwright';
  wb.calcProperties.fullCalcOnLoad = true;
  const list = [...finals].sort(D.comparePageWise);
  const ws = tcSheet(wb, 'All Test Cases', NAVY);
  for (const t of list) tcRow(ws, t);
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 26 } };

  const s = wb.addWorksheet('Summary', { properties: { tabColor: { argb: 'FF548235' } }, views: [{ state: 'frozen', ySplit: 1 }] });
  s.columns = [{ width: 52 }, { width: 46 }, { width: 12 }, { width: 10 }, { width: 10 }, { width: 10 }];
  headerRow(s, 1, ['Module', 'Functional Area', 'Test cases', 'Pass', 'Fail', 'Pass %']);
  const TC = "'All Test Cases'";
  const areas = [];
  for (const t of list) { const k = `${D.moduleOf(t)}|${t.area}`; if (!areas.some((a) => a.k === k)) areas.push({ k, mod: D.moduleOf(t), area: t.area, rows: [] }); areas.find((a) => a.k === k).rows.push(t); }
  const style = (r, o = {}) => r.eachCell({ includeEmpty: true }, (c, i) => { c.font = font(o.font || {}); c.border = thin; if (o.fill) c.fill = fill(o.fill); if (i >= 3) c.numFmt = i === 6 ? '0.0%' : '0'; });
  for (const a of areas) {
    const n = s.rowCount + 1;
    const crit = `${TC}!$B:$B,$A${n},${TC}!$C:$C,$B${n}`;
    const r = s.addRow([a.mod, a.area,
      { formula: `COUNTIFS(${crit})`, result: a.rows.length },
      { formula: `COUNTIFS(${crit},${TC}!$U:$U,"Pass")`, result: cnt(a.rows, isPass) },
      { formula: `COUNTIFS(${crit},${TC}!$U:$U,"Fail")`, result: cnt(a.rows, isFail) },
      { formula: `IF(C${n}=0,0,D${n}/C${n})`, result: cnt(a.rows, isPass) / a.rows.length }]);
    style(r);
  }
  const last = s.rowCount; const n = last + 1;
  const tot = s.addRow(['Total', '', { formula: `SUM(C2:C${last})`, result: list.length }, { formula: `SUM(D2:D${last})`, result: cnt(list, isPass) },
    { formula: `SUM(E2:E${last})`, result: cnt(list, isFail) }, { formula: `IF(C${n}=0,0,D${n}/C${n})`, result: cnt(list, isPass) / list.length }]);
  style(tot, { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: NAVY });
  s.addRow([]);
  const note = s.addRow([`Latest result of each test case · ${ENV} · Generated ${GENERATED}. Counts are formulas over the All Test Cases sheet; bug details: Execution_Report_Datewise.xlsx (All Bugs) or the <suite>_Bug_Report files.`]);
  s.mergeCells(note.number, 1, note.number, 6);
  note.getCell(1).font = font({ italic: true, color: { argb: 'FF595959' } });
  note.getCell(1).alignment = { wrapText: true, vertical: 'top' };
  note.height = 30;

  try { await wb.xlsx.writeFile(ALL_XLSX); return ALL_XLSX; }
  catch (e) { if (e.code !== 'EBUSY') throw e; const alt = ALL_XLSX.replace(/\.xlsx$/, '_v2.xlsx'); await wb.xlsx.writeFile(alt); console.log('All_Test_Cases.xlsx is open in Excel – written to', path.basename(alt)); return alt; }
}

// ------------------------------------------------------------------ HTML (browser view)
// One self-contained file: data embedded as JSON, screenshots linked from ../results/screenshots.
function buildHtml() {
  const shot = (f) => (f && fs.existsSync(path.join(D.RES, f)) ? `../results/${String(f).replace(/\\/g, '/')}` : '');
  const rows = executions.map((t) => {
    const c = D.columnValues(t).map((v) => (v == null ? '' : String(v)));
    c[24] = fmtDay(D.day(t.executedAt));
    return { c, id: t.id, day: t.execDay, page: t.pageName, mod: D.moduleOf(t), st: t.status, fin: t.isFinal ? 1 : 0, bug: t.loggedBug ? 1 : 0,
      def: t.defectId || '', type: t.category || t.type || '', pri: t.priority || '', shot: shot(t.screenshot) };
  });
  const bugList = bugs.map((t) => ({
    def: t.defectId, sev: t.severity, id: t.id, title: t.bugTitle || t.title, page: D.pageOf(t), mod: D.moduleOf(t), day: D.day(t.executedAt),
    desc: t.bugDescription || '', impact: t.impact || '', exp: t.expected || '', act: t.actual || '', user: t.testUser || '', dups: dupsOf.get(t.id) || [],
    steps: (Array.isArray(t.reproSteps) && t.reproSteps.length ? t.reproSteps : Array.isArray(t.steps) ? t.steps : [String(t.steps || '')]).map(String),
    shot: shot(t.screenshot),
  }));
  const data = { generated: GENERATED, env: ENV, columns: D.COLUMNS.map(([h]) => h), pages: D.PAGES, days: days.map((d) => ({ d, label: fmtDay(d) })), rows, bugs: bugList };
  // keep the JSON inert inside <script>: no "</script>" or HTML comment can be formed by the data
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const html = fs.readFileSync(path.join(__dirname, 'execution-report-template.html'), 'utf8').replace('__DATA__', () => json);
  fs.writeFileSync(HTML, html);
  return HTML;
}

module.exports = { executions, finals, bugs, days, groups, fmtDay, dupsOf, GENERATED, ENV };

if (require.main === module) {
  (async () => {
    const x = await buildXlsx();
    console.log(`Excel: ${x}`);
    console.log(`All test cases: ${await buildAllTestCases()}`);
    console.log(`Browser: ${buildHtml()}`);
    console.log(`${finals.length} test cases (${cnt(finals, isPass)} Pass, ${cnt(finals, isFail)} Fail), ${bugs.length} bugs; ${executions.length} executions on ${days.map(fmtDay).join(', ')}`);
    for (const d of days) { const ex = executions.filter((t) => t.execDay === d); console.log(`  ${fmtDay(d)}: ${ex.length} executed · ${cnt(ex, isPass)} Pass · ${cnt(ex, isFail)} Fail · ${cnt(ex, (t) => t.loggedBug)} bugs`); }
  })().catch((e) => { console.error(e); process.exit(1); });
}
