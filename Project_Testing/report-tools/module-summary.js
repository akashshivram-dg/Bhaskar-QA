// "Module Summary" sheet: number of test cases per Module / Functional Area by level (Blocker, Critical, Major, Minor).
// Test cases have a Priority, not a severity, so the level comes from the Priority:
//   Critical / P1 → Critical,  High / P2 → Major,  Medium / P3 and Low / P4 → Minor,  Blocker (if ever used) → Blocker.
const LEVELS = ['Blocker', 'Critical', 'Major', 'Minor'];
const NOTE = 'Level is taken from the test case Priority: Critical (P1) → Critical, High (P2) → Major, Medium (P3) and Low (P4) → Minor. No test case has a Blocker priority.';

function level(priority) {
  const p = String(priority || '').toLowerCase();
  if (/blocker/.test(p)) return 'Blocker';
  if (/critical|p1/.test(p)) return 'Critical';
  if (/high|p2/.test(p)) return 'Major';
  if (/medium|low|p3|p4/.test(p)) return 'Minor';
  return null;
}

/** rows: [{ area, priority }] in display order → [{ area, Blocker, Critical, Major, Minor, Total }] */
function count(rows) {
  const map = new Map(); const other = [];
  for (const r of rows) {
    const lv = level(r.priority); if (!lv) { other.push(r); continue; }
    if (!map.has(r.area)) map.set(r.area, { area: r.area, Blocker: 0, Critical: 0, Major: 0, Minor: 0, Total: 0 });
    const m = map.get(r.area); m[lv]++; m.Total++;
  }
  return { list: [...map.values()], unmapped: other.length };
}

/** Write the summary table into worksheet ws (empty), with a title. */
function write(ws, title, rows) {
  const { list, unmapped } = count(rows);
  ws.columns = [{ width: 58 }, { width: 11 }, { width: 11 }, { width: 11 }, { width: 11 }, { width: 11 }];
  const t = ws.addRow([title]); t.font = { bold: true, size: 13 };
  ws.addRow([]);
  const h = ws.addRow(['Module / Functional Area', ...LEVELS, 'Total']);
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  h.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
  h.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
  const border = { top: { style: 'thin', color: { argb: 'FFBFBFBF' } }, bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } }, left: { style: 'thin', color: { argb: 'FFBFBFBF' } }, right: { style: 'thin', color: { argb: 'FFBFBFBF' } } };
  const tot = { Blocker: 0, Critical: 0, Major: 0, Minor: 0, Total: 0 };
  for (const m of list) {
    const r = ws.addRow([m.area, m.Blocker, m.Critical, m.Major, m.Minor, m.Total]);
    for (const k of Object.keys(tot)) tot[k] += m[k];
    r.eachCell({ includeEmpty: true }, (c, i) => { c.border = border; if (i > 1) c.alignment = { horizontal: 'center' }; });
  }
  const tr = ws.addRow(['Total', tot.Blocker, tot.Critical, tot.Major, tot.Minor, tot.Total]);
  tr.font = { bold: true };
  tr.eachCell({ includeEmpty: true }, (c, i) => { c.border = border; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } }; if (i > 1) c.alignment = { horizontal: 'center' }; });
  ws.addRow([]);
  const n = ws.addRow([NOTE + (unmapped ? ` ${unmapped} test case(s) had no priority and are not counted.` : '')]); n.font = { italic: true, color: { argb: 'FF595959' } };
  ws.mergeCells(n.number, 1, n.number, 6); n.alignment = { wrapText: true }; n.height = 32;
  ws.views = [{ state: 'frozen', ySplit: 3 }];
  return tot;
}
/**
 * Failed test cases per Module / Functional Area by Defect Severity (Blocker / Critical / Major / Minor);
 * Total = failed test cases (sum of the four); last column = all test cases of the row.
 * rows: [{ area, status, severity }]
 */
function writeFailed(ws, title, rows) {
  const map = new Map(); const noSev = [];
  for (const r of rows) {
    if (!map.has(r.area)) map.set(r.area, { area: r.area, Blocker: 0, Critical: 0, Major: 0, Minor: 0, Total: 0, All: 0 });
    const m = map.get(r.area); m.All++;
    if (!/^fail/i.test(String(r.status || '').trim())) continue;
    const s = String(r.severity || '').trim(); const lv = LEVELS.find((l) => l.toLowerCase() === s.toLowerCase());
    if (!lv) { noSev.push(r); continue; }
    m[lv]++; m.Total++;
  }
  ws.columns = [{ width: 58 }, { width: 11 }, { width: 11 }, { width: 11 }, { width: 11 }, { width: 11 }, { width: 16 }];
  const t = ws.addRow([title]); t.font = { bold: true, size: 13 };
  ws.addRow([]);
  const h = ws.addRow(['Module / Functional Area', ...LEVELS, 'Total', 'Total Test Cases']);
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  h.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
  h.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
  const border = { top: { style: 'thin', color: { argb: 'FFBFBFBF' } }, bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } }, left: { style: 'thin', color: { argb: 'FFBFBFBF' } }, right: { style: 'thin', color: { argb: 'FFBFBFBF' } } };
  const tot = { Blocker: 0, Critical: 0, Major: 0, Minor: 0, Total: 0, All: 0 };
  for (const m of map.values()) {
    const r = ws.addRow([m.area, m.Blocker, m.Critical, m.Major, m.Minor, m.Total, m.All]);
    for (const k of Object.keys(tot)) tot[k] += m[k];
    r.eachCell({ includeEmpty: true }, (c, i) => { c.border = border; if (i > 1) c.alignment = { horizontal: 'center' }; });
  }
  const tr = ws.addRow(['Total', tot.Blocker, tot.Critical, tot.Major, tot.Minor, tot.Total, tot.All]);
  tr.font = { bold: true };
  tr.eachCell({ includeEmpty: true }, (c, i) => { c.border = border; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } }; if (i > 1) c.alignment = { horizontal: 'center' }; });
  ws.addRow([]);
  const n = ws.addRow([`Blocker / Critical / Major / Minor = FAILED test cases by their Defect Severity; Total = failed test cases (sum of the four columns); Total Test Cases = all test cases of the row (Pass + Fail).${noSev.length ? ` ${noSev.length} failed test case(s) without a Defect Severity are not in the four columns: ${noSev.map((x) => x.id || '').join(', ')}.` : ''}`]);
  n.font = { italic: true, color: { argb: 'FF595959' } }; ws.mergeCells(n.number, 1, n.number, 7); n.alignment = { wrapText: true }; n.height = 32;
  ws.views = [{ state: 'frozen', ySplit: 3 }];
  return { ...tot, noSeverity: noSev.length };
}
module.exports = { write, writeFailed, count, level, LEVELS, NOTE };
