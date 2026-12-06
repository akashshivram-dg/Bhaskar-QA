// Adds (or replaces) a "Module Summary" sheet in an existing test case workbook that has the 26-column layout
// (Module, Functional Area, Priority …). A backup copy <name>_before-summary.xlsx is kept next to it the first time.
// Usage: node tools/add-module-summary.js <workbook.xlsx> [--by module|area|module-area]
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const summary = require('../report-tools/module-summary');

const file = process.argv[2]; const by = (process.argv.find((a) => a.startsWith('--by=')) || '--by=area').slice(5);
if (!file || !fs.existsSync(file)) { console.log('Usage: node tools/add-module-summary.js <workbook.xlsx> [--by=module|area|module-area]'); process.exit(1); }

(async () => {
  const backup = file.replace(/\.xlsx$/i, '_before-summary.xlsx');
  if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(file);
  const rows = [];
  for (const ws of wb.worksheets) {
    if (ws.name === 'Module Summary') continue;
    const head = ws.getRow(1).values.map((v) => String(v || '').trim());
    const iM = head.indexOf('Module'); const iA = head.indexOf('Functional Area'); const iP = head.indexOf('Priority'); const iId = head.indexOf('TC ID');
    if (iP < 0 || iId < 0) continue;
    ws.eachRow((r, n) => {
      if (n === 1 || !String(r.getCell(iId).value || '').trim()) return;
      const mod = String(r.getCell(iM).value || '').trim(); const area = String(r.getCell(iA).value || '').trim();
      rows.push({ area: by === 'module' ? mod : by === 'module-area' ? `${mod} – ${area}` : area, priority: r.getCell(iP).value });
    });
  }
  if (!rows.length) { console.log('No test case rows with TC ID and Priority found.'); process.exit(1); }
  const old = wb.getWorksheet('Module Summary'); if (old) wb.removeWorksheet(old.id);
  const ws = wb.addWorksheet('Module Summary');
  const tot = summary.write(ws, `Test case summary by Module / Functional Area – ${path.basename(file, '.xlsx')}`, rows);
  // show the new sheet first
  ws.orderNo = -1; wb.worksheets.sort((a, b) => a.orderNo - b.orderNo);
  await wb.xlsx.writeFile(file);
  console.log(`Module Summary written to ${path.basename(file)}: Total ${tot.Total} (Blocker ${tot.Blocker}, Critical ${tot.Critical}, Major ${tot.Major}, Minor ${tot.Minor}). Backup: ${path.basename(backup)}`);
})();
