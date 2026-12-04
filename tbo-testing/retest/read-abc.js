// Dump the Organisation and Individual sheets of ABC.xlsx to retest/out/abc.json (input for the retest report).
const ExcelJS = require('../report-tools/node_modules/exceljs'); const fs = require('fs'); const path = require('path');
const SRC = process.argv[2];
(async () => {
  const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(SRC); const out = {};
  for (const ws of wb.worksheets) {
    if (!/organi|indiv/i.test(ws.name)) continue;
    let hdrRow = 0; ws.eachRow((r, i) => { if (!hdrRow && r.values.some((v) => /severity/i.test(String(v || '')))) hdrRow = i; });
    const hdr = ws.getRow(hdrRow).values.map((v) => String(v || '').trim());
    const rows = []; ws.eachRow((r, i) => { if (i <= hdrRow) return; const o = {}; r.values.forEach((v, c) => { if (hdr[c]) o[hdr[c]] = v && v.richText ? v.richText.map((t) => t.text).join('') : v && v.text ? v.text : v && v.result !== undefined ? v.result : v; }); if (Object.values(o).some((x) => x)) rows.push(o); });
    out[ws.name] = { headers: hdr.filter(Boolean), rows };
  }
  fs.writeFileSync(path.join(__dirname, 'out', 'abc.json'), JSON.stringify(out, null, 1));
  for (const [k, v] of Object.entries(out)) console.log(k, v.rows.length, v.headers.join(' | '));
})();
