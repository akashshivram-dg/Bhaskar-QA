// Builds the 03-12-2026 retest deliverables from retest/out/retest-results.jsonl + retest/out/abc.json (ABC.xlsx bug sheets).
//   node retest/build-retest-report.js
// Writes deliverables/Retest_Report_03-12-2026.xlsx and deliverables/Retest_Evidence_03-12-2026.docx.
// Scope: Organisation + Individual sheets of ABC.xlsx – every Critical / High bug and every bug with Developer Status "Done".
// No credentials, OTPs, e-mail addresses or mobile numbers are written (screenshots were masked when taken).
const fs = require('fs');
const path = require('path');
const NM = path.join(__dirname, '..', 'report-tools', 'node_modules');
const ExcelJS = require(path.join(NM, 'exceljs'));
const D = require(path.join(NM, 'docx'));
const sizeOf = require(path.join(NM, 'image-size'));
const OUT = path.join(__dirname, 'out'); const DEL = path.join(__dirname, '..', 'deliverables');
const DATE = '03-12-2026';
const abc = JSON.parse(fs.readFileSync(path.join(OUT, 'abc.json'), 'utf8'));

// latest row per bug + part (BUG-004 / BUG-006 have several paths: shotSuffix; TC-ORG-048 has persona parts: part)
const latest = new Map();
for (const l of fs.readFileSync(path.join(OUT, 'retest-results.jsonl'), 'utf8').trim().split('\n')) { const r = JSON.parse(l); latest.set(`${r.bug}|${r.part || r.shotSuffix || ''}`, r); }
const parts = [...latest.values()];
const byBug = (id) => parts.filter((p) => p.bug === id);

// scope 1: every bug with Status "Done" in the master sheet "All Bugs by Severity" (retest/out/done.json, read-done.js)
// scope 2: Critical / High bugs of the Organisation and Individual sheets that are not Done (retested on the first request)
const idOf = (r) => (r['Defect ID'] && /^BUG-\d+$/.test(r['Defect ID']) ? r['Defect ID'] : r['TC / Bug ID'] || `ADMIN-${r['S. No.']}`);
const scope = []; const seen = new Set();
for (const r of JSON.parse(fs.readFileSync(path.join(OUT, 'done.json'), 'utf8'))) { const id = idOf(r); if (seen.has(id)) continue; seen.add(id); scope.push({ sheet: r['Source Sheet'] === 'INDIVIDUAL' ? 'Individual' : r['Source Sheet'], id, src: r, why: 'Status Done (master sheet)' }); }
for (const [sheetName, v] of Object.entries(abc)) for (const r of v.rows) {
  const sev = String(r.Severity || ''); const id = idOf(r);
  if (!/critical|high/i.test(sev) || seen.has(id)) continue; seen.add(id);
  scope.push({ sheet: sheetName, id, src: r, why: 'Critical / High (not Done)' });
}
const overall = (ps) => {
  const v = new Set(ps.map((p) => p.verdict));
  if (!ps.length) return 'Not Retested';
  if (v.size === 1) return [...v][0];
  if (v.has('Not Fixed')) return v.has('Fixed') ? 'Partially Fixed' : 'Not Fixed';
  if (v.has('Partially Fixed')) return 'Partially Fixed';
  if (v.has('Fixed') && v.has('Blocked')) return 'Fixed – part Blocked';
  return [...v].join(' / ');
};
const join = (ps, k) => ps.map((p) => (ps.length > 1 ? `[${p.part || p.shotSuffix}] ` : '') + (Array.isArray(p[k]) ? p[k].map((s, i) => `${i + 1}. ${s}`).join('\n') : p[k] || '')).filter((s) => s.replace(/^\[[^\]]*\] /, '')).join('\n');
const shotsOf = (ps) => ps.flatMap((p) => [p.shot, ...(p.extraShots || [])]).filter(Boolean).filter((s, i, a) => a.indexOf(s) === i);
const rows = scope.map((s, i) => { const ps = byBug(s.id); return { n: i + 1, ...s, ps, verdict: overall(ps) }; });
const news = parts.filter((p) => /^NEW-/.test(p.bug));
const COLOR = { Fixed: 'C6EFCE', 'Not Fixed': 'FFC7CE', 'Partially Fixed': 'FFEB9C', Blocked: 'D9D9D9', 'Fixed – part Blocked': 'E2EFDA', 'New Bug': 'FFC7CE' };
const privacy = (t) => String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '«e-mail»').replace(/(\+91[\s-]?)?\b[6-9]\d{9}\b/g, '«mobile»');

(async () => {
  // ------------------------------------------------------------ Excel
  const wb = new ExcelJS.Workbook(); wb.creator = 'QA';
  const hdrStyle = (ws) => { const h = ws.getRow(1); h.font = { bold: true, color: { argb: 'FFFFFFFF' } }; h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } }; h.alignment = { vertical: 'middle', wrapText: true }; ws.views = [{ state: 'frozen', ySplit: 1 }]; };
  const paint = (cell, v) => { const c = COLOR[v]; if (c) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + c } }; cell.font = { bold: true }; };

  const sm = wb.addWorksheet('Summary');
  const sheets = [...new Set(rows.map((r) => r.sheet))];
  sm.columns = [{ width: 34 }, ...sheets.map(() => ({ width: 15 })), { width: 10 }];
  sm.addRow([`Retest of ABC.xlsx bugs – SIT https://sit.bhaskardev.in – ${DATE}`]).font = { bold: true, size: 14 };
  sm.addRow([`Scope: all ${rows.filter((r) => /Done/.test(r.why)).length} bugs with Status "Done" in the master sheet "All Bugs by Severity", plus ${rows.filter((r) => !/Done/.test(r.why)).length} Critical / High bugs of the Organisation and Individual sheets that are not Done.`]);
  sm.addRow(['Test data: dummy SIT accounts only (example.com e-mails, generated PAN / CIN). No CAPTCHA bypassed; no SMS OTP sent; no admin-portal access.']);
  sm.addRow([]);
  const hr = sm.addRow(['Retest verdict', ...sheets.map((s) => `${s} (source tab)`), 'Total']); hr.font = { bold: true }; hr.alignment = { wrapText: true };
  const verdicts = [...new Set(rows.map((r) => r.verdict))].sort();
  for (const v of verdicts) { const n = sheets.map((s) => rows.filter((r) => r.verdict === v && r.sheet === s).length); const row = sm.addRow([v, ...n, n.reduce((a, b) => a + b, 0)]); paint(row.getCell(1), v); }
  sm.addRow(['Total', ...sheets.map((s) => rows.filter((r) => r.sheet === s).length), rows.length]).font = { bold: true };
  sm.addRow([]); sm.addRow(['New bugs found during the retest', news.length]).font = { bold: true };
  sm.addRow([]); sm.addRow(['Verdicts: Fixed = retest passed; Not Fixed = bug reproduced; Partially Fixed = part still failing; Blocked = could not be retested (reason in Remarks); Fixed – part Blocked = retested parts fixed, other part blocked.']);

  const ws = wb.addWorksheet('Retest Results');
  const cols = [['S. No.', 6], ['Sheet', 13], ['TC / Bug ID', 13], ['Defect ID', 11], ['Bug Title', 40], ['Severity', 14], ['Priority', 12], ['Status (ABC.xlsx)', 11], ['Developer Status', 11], ['Developer Note', 40], ['In scope because', 16], ['Retest Date', 12], ['Retest Steps', 50], ['Expected Result', 40], ['Actual Result (retest)', 60], ['Retest Verdict', 16], ['Test Account (dummy)', 30], ['Evidence (screenshots)', 36], ['Retest Remarks', 50]];
  ws.columns = cols.map(([header, width]) => ({ header, width }));
  for (const r of rows) {
    const s = r.src;
    const row = ws.addRow([r.n, r.sheet, s['TC / Bug ID'], s['Defect ID'] || '', s['Bug Title'], s.Severity, s.Priority, s.Status, s['Developer Status'], s['Developer Note'], r.why, DATE,
      privacy(join(r.ps, 'steps')), privacy(join(r.ps, 'expected')), privacy(join(r.ps, 'actual')), r.verdict, privacy([...new Set(r.ps.map((p) => p.account).filter(Boolean))].join('; ')), shotsOf(r.ps).map((x) => path.basename(x)).join('\n'), privacy(join(r.ps, 'remarks'))]);
    row.alignment = { vertical: 'top', wrapText: true }; paint(row.getCell(16), r.verdict);
  }
  hdrStyle(ws); ws.autoFilter = { from: 'A1', to: `S${rows.length + 1}` };

  const pw = wb.addWorksheet('Retest Detail (per path)');
  pw.columns = [['Bug', 13], ['Part / path', 22], ['Title', 45], ['Verdict', 14], ['Actual Result', 70], ['Screenshot', 36], ['Run at (UTC)', 22]].map(([header, width]) => ({ header, width }));
  for (const p of parts.filter((x) => !/^NEW-/.test(x.bug))) { const row = pw.addRow([p.bug, p.part || p.shotSuffix || '', p.title, p.verdict, privacy(p.actual), path.basename(p.shot || ''), p.at]); row.alignment = { vertical: 'top', wrapText: true }; paint(row.getCell(4), p.verdict); }
  hdrStyle(pw);

  const nb = wb.addWorksheet('New Bugs (retest)');
  nb.columns = [['Bug ID', 12], ['Sheet', 13], ['Bug Title', 50], ['Severity', 10], ['Steps to Reproduce', 50], ['Expected Result', 40], ['Actual Result', 60], ['Test Account (dummy)', 30], ['Evidence', 40], ['Found on', 12], ['Related bug', 14]].map(([header, width]) => ({ header, width }));
  for (const p of news) { const row = nb.addRow([p.bug, p.sheet, p.title, p.severity || '', p.steps.map((s, i) => `${i + 1}. ${s}`).join('\n'), p.expected, privacy(p.actual), privacy(p.account), shotsOf([p]).map((x) => path.basename(x)).join('\n'), DATE, 'TC-ORG-047 retest']); row.alignment = { vertical: 'top', wrapText: true }; }
  hdrStyle(nb);
  const xlsx = path.join(DEL, `Retest_Report_${DATE}.xlsx`); await wb.xlsx.writeFile(xlsx);

  // ------------------------------------------------------------ Word evidence
  const P = (text, o = {}) => new D.Paragraph({ spacing: { after: 80 }, ...o, children: [new D.TextRun({ text: String(text), size: 20, ...(o.run || {}) })] });
  const H = (text, level) => new D.Paragraph({ heading: level, spacing: { before: 200, after: 100 }, children: [new D.TextRun({ text })] });
  const cell = (t, w, opt = {}) => new D.TableCell({ width: { size: w, type: D.WidthType.DXA }, shading: opt.fill ? { type: D.ShadingType.CLEAR, color: 'auto', fill: opt.fill } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: String(t || '').split('\n').map((line) => new D.Paragraph({ children: [new D.TextRun({ text: line, size: 18, bold: !!opt.bold })] })) });
  const kv = (pairs) => new D.Table({ width: { size: 9360, type: D.WidthType.DXA }, columnWidths: [2200, 7160], rows: pairs.map(([k, v, fill]) => new D.TableRow({ children: [cell(k, 2200, { bold: true, fill: 'EDEDED' }), cell(v, 7160, { fill })] })) });
  const img = (rel) => { const f = path.join(OUT, rel); if (!fs.existsSync(f)) return [P(`(screenshot missing: ${path.basename(rel)})`)]; const d = sizeOf(fs.readFileSync(f)); const w = 600; const h = Math.round((d.height / d.width) * w);
    return [new D.Paragraph({ children: [new D.ImageRun({ type: 'png', data: fs.readFileSync(f), transformation: { width: w, height: h } })] }), P(path.basename(rel), { run: { italics: true, size: 16, color: '666666' } })]; };

  const body = [
    new D.Paragraph({ heading: D.HeadingLevel.TITLE, children: [new D.TextRun({ text: 'Retest Evidence – ABC.xlsx Critical / High and Developer-Done bugs' })] }),
    P(`Environment: SIT https://sit.bhaskardev.in · Retest date: ${DATE} · Sheets: Organisation, Individual`),
    P('Data: dummy SIT accounts only. E-mail addresses and mobile numbers are masked in every screenshot. No CAPTCHA was bypassed and no SMS OTP was sent; cases that need them are marked Blocked.'),
    H('Summary', D.HeadingLevel.HEADING_1),
    new D.Table({ width: { size: 9360, type: D.WidthType.DXA }, columnWidths: [1500, 1300, 4560, 2000], rows: [
      new D.TableRow({ tableHeader: true, children: ['Bug', 'Sheet', 'Title', 'Retest verdict'].map((t, i) => cell(t, [1500, 1300, 4560, 2000][i], { bold: true, fill: 'D9E2F3' })) }),
      ...rows.map((r) => new D.TableRow({ children: [cell(r.id, 1500), cell(r.sheet, 1300), cell(r.src['Bug Title'], 4560), cell(r.verdict, 2000, { bold: true, fill: COLOR[r.verdict] })] })),
      ...news.map((p) => new D.TableRow({ children: [cell(p.bug, 1500), cell(p.sheet, 1300), cell(p.title, 4560), cell('New Bug (' + (p.severity || '') + ')', 2000, { bold: true, fill: COLOR['New Bug'] })] })) ] }),
  ];
  for (const r of rows) {
    body.push(new D.Paragraph({ pageBreakBefore: true, heading: D.HeadingLevel.HEADING_1, children: [new D.TextRun({ text: `${r.n}. ${r.id} – ${r.src['Bug Title']}`.slice(0, 220) })] }));
    body.push(kv([['Sheet / TC', `${r.sheet} · ${r.src['TC / Bug ID']}${r.src['Defect ID'] ? ' · ' + r.src['Defect ID'] : ''}`], ['Severity / Priority', `${r.src.Severity || ''} / ${r.src.Priority || ''}`], ['Developer status', `${r.src['Developer Status'] || ''} – ${r.src['Developer Note'] || ''}`], ['Original actual result', r.src['Actual Result'] || ''],
      ['Retest verdict', r.verdict, COLOR[r.verdict]]]));
    for (const p of r.ps) {
      if (r.ps.length > 1) body.push(H(`Part: ${p.part || p.shotSuffix} – ${p.verdict}`, D.HeadingLevel.HEADING_2));
      body.push(P(''));
      body.push(kv([['Steps', (p.steps || []).map((s, i) => `${i + 1}. ${s}`).join('\n')], ['Expected', p.expected || ''], ['Actual (retest)', privacy(p.actual)], ['Account', privacy(p.account || '')], ...(p.remarks ? [['Remarks', privacy(p.remarks)]] : []), ['Verdict', p.verdict, COLOR[p.verdict]]]));
      for (const s of shotsOf([p])) body.push(...img(s));
    }
    if (r.id === 'BUG-002' && fs.existsSync(path.join(OUT, 'shots', 'BUG-002_newtab.png'))) body.push(...img('shots/BUG-002_newtab.png'));
    if (r.id === 'BUG-004' && fs.existsSync(path.join(OUT, 'shots', 'BUG-004_options.png'))) body.push(...img('shots/BUG-004_options.png'));
  }
  body.push(new D.Paragraph({ pageBreakBefore: true, heading: D.HeadingLevel.HEADING_1, children: [new D.TextRun({ text: 'New bugs found during the retest' })] }));
  for (const p of news) {
    body.push(H(`${p.bug} – ${p.title}`, D.HeadingLevel.HEADING_2));
    body.push(kv([['Severity', p.severity || ''], ['Steps', p.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')], ['Expected', p.expected], ['Actual', privacy(p.actual)], ['Account', privacy(p.account)]]));
    for (const s of shotsOf([p])) body.push(...img(s));
  }
  const doc = new D.Document({ styles: { default: { document: { run: { font: 'Arial', size: 20 } } } }, sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, bottom: 1080, left: 1440, right: 1440 } } },
    footers: { default: new D.Footer({ children: [new D.Paragraph({ alignment: D.AlignmentType.CENTER, children: [new D.TextRun({ text: `Retest ${DATE} – page `, size: 16 }), new D.TextRun({ children: [D.PageNumber.CURRENT], size: 16 })] })] }) }, children: body }] });
  const docx = path.join(DEL, `Retest_Evidence_${DATE}.docx`); fs.writeFileSync(docx, await D.Packer.toBuffer(doc));
  console.log(xlsx); console.log(docx);
  const count = {}; rows.forEach((r) => { count[r.verdict] = (count[r.verdict] || 0) + 1; }); console.log(JSON.stringify(count), 'new bugs', news.length);
  for (const r of rows) console.log(` ${r.id.padEnd(11)} ${r.sheet.padEnd(13)} ${r.verdict}`);
})();
