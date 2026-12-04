// Lists every bug with Status "Done" in the master sheet "All Bugs by Severity" of ABC.xlsx → retest/out/done.json
const ExcelJS = require('../report-tools/node_modules/exceljs'); const fs = require('fs'); const path = require('path');
(async () => { const wb = new ExcelJS.Workbook(); await wb.xlsx.readFile(process.argv[2]);
  const txt = (v) => String(v && v.richText ? v.richText.map((t) => t.text).join('') : v && v.result !== undefined ? v.result : v && v.text ? v.text : v ?? '').trim();
  const ws = wb.getWorksheet('All Bugs by Severity'); let hr = 0; ws.eachRow((r, i) => { if (!hr && r.values.map(txt).some((v) => /^status$/i.test(v))) hr = i; });
  const hdr = ws.getRow(hr).values.map(txt); const rows = [];
  ws.eachRow((r, i) => { if (i <= hr) return; const o = {}; r.values.forEach((v, c) => { if (hdr[c]) o[hdr[c]] = txt(v); }); if (/^done$/i.test(o.Status || '')) rows.push(o); });
  fs.writeFileSync(path.join(__dirname, 'out', 'done.json'), JSON.stringify(rows, null, 1));
  console.log('headers:', hdr.filter(Boolean).join(' | ')); console.log('done:', rows.length);
  for (const r of rows) console.log([r['S. No.'], r['Source Sheet'], r['TC / Bug ID'], r['Defect ID'], (r['Bug Title'] || '').slice(0, 95), r.Severity].join(' | '));
})();
