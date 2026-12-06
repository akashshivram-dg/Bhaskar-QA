// TBO-only test case report: tbo-testing/deliverables/TBO_Module_Summary.xlsx
//   Sheet 1  TBO Test Cases Summary – Module / Functional Area × Blocker / Critical / Major / Minor / Total
//   Sheet 2  Registration            – TBO E2E suite, functional area "Registration …"  (all 26 columns)
//   Sheet 3  Login                   – TBO E2E suite, functional area "Login …"         (all 26 columns)
//   Sheet 4  TBO Onboarding & Persona – TBO_Test_Cases.xlsx                             (all 26 columns)
// Rows, values and cell formats are copied from the source workbooks; nothing is re-run or changed.
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const summary = require('../report-tools/module-summary');

const DIR = path.join(__dirname, '..', '..', 'tbo-testing', 'deliverables');
const OUT = path.join(DIR, process.argv[2] || 'TBO_Test_Cases_Report.xlsx'); // optional file name as first argument
const PARTS = [
  { sheet: 'Registration', file: 'E2E_Test_Cases.xlsx', keep: (r) => /^Registration/i.test(r.area), group: (r) => r.area },
  { sheet: 'Login', file: 'E2E_Test_Cases.xlsx', keep: (r) => /^Login/i.test(r.area), group: (r) => r.area },
  { sheet: 'TBO Onboarding & Persona', file: 'TBO_Test_Cases.xlsx', keep: () => true, group: (r) => `${r.module} – ${r.area}` },
];

/** The test case sheet of a workbook (has TC ID + Priority) and its rows. */
async function load(file) {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(path.join(DIR, file));
  for (const ws of wb.worksheets) {
    if (/summary/i.test(ws.name)) continue;
    const head = ws.getRow(1).values.map((v) => String(v || '').trim());
    const col = (n) => head.indexOf(n);
    if (col('TC ID') < 0 || col('Priority') < 0) continue;
    const rows = [];
    ws.eachRow((r, n) => {
      if (n === 1 || !String(r.getCell(col('TC ID')).value || '').trim()) return;
      rows.push({ row: r, module: String(r.getCell(col('Module')).value || '').trim(), area: String(r.getCell(col('Functional Area')).value || '').trim(), priority: r.getCell(col('Priority')).value,
        id: String(r.getCell(col('TC ID')).value || '').trim(), status: String(r.getCell(col('Status')).value || '').trim(), severity: String(r.getCell(col('Defect Severity')).value || '').trim() });
    });
    return { ws, rows, ncol: head.length - 1 };
  }
  throw new Error(`No test case sheet in ${file}`);
}
const clone = (o) => (o ? JSON.parse(JSON.stringify(o)) : o);
function copyRow(src, dst, ncol) {
  for (let c = 1; c <= ncol; c++) { const a = src.getCell(c); const b = dst.getCell(c); b.value = a.value; b.style = clone(a.style); }
  if (src.height) dst.height = src.height;
}

(async () => {
  const cache = {};
  const out = new ExcelJS.Workbook(); out.creator = 'QA Automation (Playwright)';
  const sumWs = out.addWorksheet('TBO Test Cases Summary');
  const all = []; const notes = [];
  for (const p of PARTS) {
    const src = cache[p.file] || (cache[p.file] = await load(p.file));
    const rows = src.rows.filter(p.keep);
    const ws = out.addWorksheet(p.sheet);
    ws.columns = src.ws.columns.slice(0, src.ncol).map((c) => ({ width: c.width || 18 }));
    copyRow(src.ws.getRow(1), ws.getRow(1), src.ncol);
    rows.forEach((r, i) => copyRow(r.row, ws.getRow(i + 2), src.ncol));
    ws.views = [{ state: 'frozen', ySplit: 1, xSplit: 1 }];
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: src.ncol } };
    all.push(...rows.map((r) => ({ area: p.group(r), id: r.id, status: r.status, severity: r.severity })));
    notes.push(`${p.sheet}: ${rows.length} test cases from ${p.file}`);
  }
  const tot = summary.writeFailed(sumWs, 'TBO (Traditional Business Owner) – failed test cases by Defect Severity, per Module / Functional Area', all);
  const n = sumWs.addRow([`Test case sheets: ${notes.join(' · ')}`]); n.font = { italic: true, color: { argb: 'FF595959' } };
  if (fs.existsSync(OUT)) fs.copyFileSync(OUT, OUT.replace(/\.xlsx$/i, '_previous.xlsx')); // never overwrite silently
  await out.xlsx.writeFile(OUT);
  console.log(`Written ${path.relative(process.cwd(), OUT)} – failed ${tot.Total} (Blocker ${tot.Blocker}, Critical ${tot.Critical}, Major ${tot.Major}, Minor ${tot.Minor}) of ${tot.All} test cases${tot.noSeverity ? `, ${tot.noSeverity} failed without severity` : ''}; ${notes.join('; ')}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
