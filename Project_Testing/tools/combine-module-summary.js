// Module Summary workbook for several test case workbooks (26-column layout: TC ID, Module, Functional Area, Priority …).
// Usage:
//   node tools/combine-module-summary.js <out.xlsx> <input> [<input> …] [--combined="Sheet name"] [--all="Sheet name"]
// <input> = <workbook.xlsx>[=module|area|module-area][@Sheet name][~Module filter regex]
//   =…        how rows are grouped (default module)
//   @…        name of the input's own summary sheet
//   ~…        keep only test cases whose Module or grouped name matches the regex (e.g. ~^(Registration|Login) )
// --combined  first sheet: all inputs (with their filters) in ONE table with one grand total
// --all       last sheet: all inputs WITHOUT filters in one table
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const summary = require('../report-tools/module-summary');

const args = process.argv.slice(2);
const opt = (k) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3).replace(/^"|"$/g, '') : null; };
const [out, ...inputs] = args.filter((a) => !a.startsWith('--'));
if (!out || !inputs.length) { console.log('Usage: node tools/combine-module-summary.js <out.xlsx> <workbook.xlsx>[=module|area|module-area][@Sheet][~filter] … [--combined="Sheet"] [--all="Sheet"]'); process.exit(1); }

async function rowsOf(file, by) {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(file); const rows = [];
  for (const ws of wb.worksheets) {
    if (/summary/i.test(ws.name)) continue;
    const head = ws.getRow(1).values.map((v) => String(v || '').trim());
    const iM = head.indexOf('Module'); const iA = head.indexOf('Functional Area'); const iP = head.indexOf('Priority'); const iId = head.indexOf('TC ID');
    if (iP < 0 || iId < 0) continue;
    ws.eachRow((r, n) => {
      if (n === 1 || !String(r.getCell(iId).value || '').trim()) return;
      const mod = String(r.getCell(iM).value || '').trim(); const area = String(r.getCell(iA).value || '').trim();
      rows.push({ module: mod, area: by === 'area' ? area : by === 'module-area' ? `${mod} – ${area}` : mod, priority: r.getCell(iP).value });
    });
  }
  return rows;
}

(async () => {
  const parts = [];
  for (const arg of inputs) {
    const m = arg.match(/^(.*?)(?:=(module-area|module|area))?(?:@([^~]+))?(?:~(.+))?$/);
    const file = m[1]; const by = m[2] || 'module'; const filter = m[4] ? new RegExp(m[4], 'i') : null;
    if (!fs.existsSync(file)) { console.log(`Not found: ${file}`); process.exit(1); }
    const allRows = await rowsOf(file, by); const rows = filter ? allRows.filter((r) => filter.test(r.module) || filter.test(r.area)) : allRows;
    parts.push({ file: path.basename(file), sheet: (m[3] || path.basename(file, '.xlsx')).trim().slice(0, 31), rows, allRows, filtered: !!filter });
  }
  if (fs.existsSync(out)) fs.copyFileSync(out, out.replace(/\.xlsx$/i, '_previous.xlsx')); // never overwrite silently
  const wb = new ExcelJS.Workbook(); wb.creator = 'QA Automation (Playwright)';
  const note = (ws, t) => { const r = ws.addRow([t]); r.font = { italic: true, color: { argb: 'FF595959' } }; };
  const src = (p, rows) => `${p.file} (${rows.length}${p.filtered && rows === p.rows ? ` of ${p.allRows.length} – ${p.sheet} only` : ''})`;
  const log = [];
  const combined = opt('combined');
  if (combined) {
    const ws = wb.addWorksheet(combined.slice(0, 31)); const rows = parts.flatMap((p) => p.rows);
    const tot = summary.write(ws, `Test case summary by Module / Functional Area – ${combined}`, rows);
    note(ws, `Sources: ${parts.map((p) => src(p, p.rows)).join('; ')}`); log.push(`${combined}: ${tot.Total}`);
  }
  for (const p of parts) {
    const ws = wb.addWorksheet(p.sheet);
    const tot = summary.write(ws, `Test case summary by Module / Functional Area – ${p.sheet}`, p.rows);
    note(ws, `Source: ${src(p, p.rows)}`); log.push(`${p.sheet}: ${tot.Total}`);
  }
  const allName = opt('all');
  if (allName) {
    const ws = wb.addWorksheet(allName.slice(0, 31)); const rows = parts.flatMap((p) => p.allRows);
    const tot = summary.write(ws, `Test case summary by Module / Functional Area – ${allName} (no filter)`, rows);
    note(ws, `Sources: ${parts.map((p) => `${p.file} (${p.allRows.length})`).join('; ')}`); log.push(`${allName}: ${tot.Total}`);
  }
  await wb.xlsx.writeFile(out);
  console.log(`Written ${out} – sheets ${log.join(', ')}`);
})();
