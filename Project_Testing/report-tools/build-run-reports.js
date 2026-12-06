// Builds the reports of ONE execution folder from what the tests really recorded (<run>/results.jsonl):
//   Test_Cases.xlsx   – every catalogue TC, one sheet per page, 26 columns; TCs that did not run = "Not Executed"
//   Bug_Report.xlsx   – one sheet per page, 23 columns; only verified defects (Test_Data/known-defects.js) whose linked
//                       TC failed again in this run; other failures go to the "Triage" sheet (not bugs until checked)
//   Bug_Documents/<Page>_Bugs.docx – one Word file per page that has bugs, with the screenshot
//   Execution_Report.html – summary per page + every TC with its screenshot
// Usage: node report-tools/build-run-reports.js <run folder>   |   --latest
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const docx = require('docx');
const sizeOf = require('image-size').imageSize;
const runs = require('./run-folder');
const catalog = require('../Test_Data/test-cases');
const DEFECTS = require('../Test_Data/known-defects');
const moduleSummary = require('./module-summary');

const arg = process.argv[2];
const RUN = arg === '--latest' || !arg ? runs.latest() : path.resolve(arg);
if (!RUN || !fs.existsSync(RUN)) { console.log('No execution folder found.'); process.exit(1); }

const info = readJson(path.join(RUN, 'run-info.json')) || {};
const pw = readJson(path.join(RUN, 'playwright-tests.json')) || {};
const runState = readJson(path.join(RUN, 'run-state.json')) || {};
const ENV = process.env.BASE_URL || 'https://sit.bhaskardev.in';
const EXEC_BY = 'QA Automation (Playwright)';
const REF = 'TBD – reference document not provided';
const execId = info.executionId || path.basename(RUN);
function readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }
const istDate = (iso) => { if (!iso) return ''; const d = new Date(new Date(iso).getTime() + 330 * 60000); return d.toISOString().slice(0, 10).split('-').reverse().join('-'); };
const istTime = (iso) => (iso ? new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(11, 19) : '');

// ---------------------------------------------------------------- results (last row per TC wins)
const results = new Map();
const rf = path.join(RUN, 'results.jsonl');
if (fs.existsSync(rf)) for (const l of fs.readFileSync(rf, 'utf8').split('\n').filter(Boolean)) { try { const r = JSON.parse(l); results.set(r.id, r); } catch {} }
// mask anything that looks like an e-mail / mobile / OTP in text that goes into reports (credentials never appear)
// the SIT test OTP never appears in reports (it is replaced by words)
const OTP_VALUE = String(require('../Automation_Scripts/support/env').OTP || '').replace(/\D/g, '');
const OTP_RE = OTP_VALUE ? new RegExp('(?<!\\d)' + OTP_VALUE + '(?!\\d)', 'g') : /$^/;
const mask = (s) => String(s || '').replace(OTP_RE, 'the SIT test OTP').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '«e-mail»').replace(/(?<!\d)[6-9]\d{9}(?!\d)/g, '«mobile»');

// ---------------------------------------------------------------- bugs = registry entries whose TC failed with a matching actual
const bugs = []; const triage = [];
for (const r of results.values()) {
  if (r.status !== 'Fail') continue;
  const d = DEFECTS.find((x) => x.tc === r.id && (!x.match || x.match.test(r.actual)));
  if (d) bugs.push({ d, r, t: catalog.byId(r.id) || { sheet: r.sheet, title: r.id } }); else triage.push(r);
}
const bugOf = (id) => bugs.find((b) => b.r.id === id);

const COLORS = { Pass: 'FFC6EFCE', Fail: 'FFFFC7CE', Blocked: 'FFFFEB9C', 'Not Executed': 'FFE7E6E6' };
const head = (ws, cols) => {
  ws.columns = cols.map((c) => ({ header: c, key: c, width: /Steps|Expected|Actual|Title|Pre-conditions|Remarks|Evidence/.test(c) ? 48 : /Test Data|Module|Area|Journey|Channel|Persona|Data Note|Linked/.test(c) ? 26 : 16 }));
  const h = ws.getRow(1); h.font = { bold: true, color: { argb: 'FFFFFFFF' } }; h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  h.alignment = { wrapText: true, vertical: 'middle' }; h.height = 32; ws.views = [{ state: 'frozen', ySplit: 1 }]; ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
};
const style = (row, statusCol, status) => { row.alignment = { wrapText: true, vertical: 'top' }; if (statusCol && COLORS[status]) row.getCell(statusCol).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS[status] } }; };
const steps = (s) => mask((Array.isArray(s) ? s : [s || '']).map((x, i) => `${i + 1}. ${x}`).join('\n'));

(async () => {
  // ============================================================ Test_Cases.xlsx
  const TC_COLS = ['TC ID', 'Module', 'Functional Area', 'Journey Mapping', 'Test Case Title', 'Pre-conditions', 'Test Data', 'Test Steps', 'Expected Result', 'Priority', 'Test Type', 'Persona / Role', 'Channel / Screen', 'RFP Ref', 'SRS v0.9 Ref', 'LLD Ref', 'Decision Ref', 'Change', 'Original TC ID', 'Actual Result', 'Status', 'Defect ID', 'Defect Severity', 'Executed By', 'Execution Date', 'Remarks'];
  const wb = new ExcelJS.Workbook(); wb.creator = EXEC_BY;
  const sum = wb.addWorksheet('Summary');
  const modSum = wb.addWorksheet('Module Summary'); // Module / Functional Area × Blocker / Critical / Major / Minor (from Priority)
  const rowNo = {}; const counts = {};
  for (const sheet of catalog.SHEETS) {
    const ws = wb.addWorksheet(sheet); head(ws, TC_COLS); counts[sheet] = { Pass: 0, Fail: 0, Blocked: 0, 'Not Executed': 0 };
    for (const t of catalog.list.filter((x) => x.sheet === sheet)) {
      const r = results.get(t.id); const status = r ? r.status : 'Not Executed'; counts[sheet][status] = (counts[sheet][status] || 0) + 1; const b = bugOf(t.id);
      const remarks = [r && r.remarks, r && r.triage ? 'Automation stopped – needs triage (not logged as a defect).' : '', r && r.status === 'Fail' && !b ? 'Failed – listed on the Triage sheet of Bug_Report.xlsx for manual verification.' : '', r && r.screenshot ? `Screenshot: ${r.screenshot}` : '', r && r.data ? `Dummy account: ${r.data}` : '', `Execution ID: ${execId}`].filter(Boolean).join('\n');
      const row = ws.addRow([t.id, t.module, t.area, t.journey, mask(t.title), mask(t.pre || '-'), mask(t.data || '-'), mask(steps(t.steps)), mask(t.expected), t.priority, t.type, t.persona, t.channel, REF, REF, REF, REF, 'New', '-', r ? mask(r.actual) : 'Not executed in this run.', status, b ? b.d.defectId : '', b ? b.d.severity : '', r ? EXEC_BY : '', r ? istDate(r.at) : '', remarks]);
      style(row, 21, status); rowNo[t.id] = row.number;
    }
  }
  head(sum, ['Sheet', 'Total', 'Pass', 'Fail', 'Blocked', 'Not Executed']);
  const tot = { Pass: 0, Fail: 0, Blocked: 0, 'Not Executed': 0 };
  for (const s of catalog.SHEETS) { const c = counts[s]; const n = c.Pass + c.Fail + c.Blocked + c['Not Executed']; Object.keys(tot).forEach((k) => (tot[k] += c[k])); sum.addRow([s, n, c.Pass, c.Fail, c.Blocked, c['Not Executed']]); }
  const all = Object.values(tot).reduce((a, b) => a + b, 0);
  const tr = sum.addRow(['TOTAL', all, tot.Pass, tot.Fail, tot.Blocked, tot['Not Executed']]); tr.font = { bold: true };
  sum.addRow([]); sum.addRow(['Execution ID', execId]); sum.addRow(['Environment', ENV]); sum.addRow(['Suite', pw.suite || process.env.RUN_SUITE || '']); sum.addRow(['Executed By', EXEC_BY]);
  sum.addRow(['Note', 'Status comes only from the tests that really ran. RFP / SRS / LLD / Decision references: reference documents not provided (TBD).']);
  sum.columns.forEach((c, i) => (c.width = i === 0 ? 28 : i === 1 ? 40 : 14));
  moduleSummary.write(modSum, `Test case summary by Module / Functional Area – execution ${execId}`, catalog.list.map((t) => ({ area: t.module, priority: t.priority })));
  await wb.xlsx.writeFile(path.join(RUN, 'Test_Cases.xlsx'));

  // ============================================================ Bug_Report.xlsx
  const BUG_COLS = ['S. No.', 'Source Workbook', 'Source Sheet', 'Source Row', 'TC / Bug ID', 'Defect ID', 'Bug Title', 'Module', 'Functional Area', 'Pre-conditions', 'Steps to Reproduce', 'Expected Result', 'Actual Result', 'Severity', 'Priority', 'Status', 'Executed / Reported By', 'Bug Date', 'Linked / Original TC', 'Evidence', 'Remarks / Environment', 'Data Note', 'Same Defect Already Listed / Blocked By (S. No.)'];
  const bw = new ExcelJS.Workbook(); bw.creator = EXEC_BY; let sno = 0; const firstSno = {};
  const pages = [...new Set(catalog.SHEETS.map((s) => catalog.shotFolder(s)))];
  for (const pg of pages) {
    const ws = bw.addWorksheet(pg); head(ws, BUG_COLS);
    const list = bugs.filter((b) => catalog.shotFolder(b.t.sheet) === pg);
    if (!list.length) { ws.addRow(['', '', '', '', '', '', `No verified defect on this page in execution ${execId}.`]); continue; }
    for (const b of list) {
      sno++; const dup = firstSno[b.d.defectId]; if (!dup) firstSno[b.d.defectId] = sno;
      const row = ws.addRow([sno, 'Test_Cases.xlsx', b.t.sheet, rowNo[b.r.id] || '', b.r.id, b.d.defectId, b.d.title, b.t.module, b.t.area, b.d.pre || b.t.pre, steps(b.d.steps || b.t.steps), b.d.expected || b.t.expected, mask(b.r.actual), b.d.severity, b.d.priority, 'Open', EXEC_BY, istDate(b.r.at), `${b.r.id}${b.d.ref ? ' | ' + b.d.ref : ''}`, b.r.screenshot || '', `SIT ${ENV} · Chromium (Playwright) · Execution ${execId}${b.d.remarks ? '\n' + b.d.remarks : ''}`, b.r.data ? `Dummy account ${b.r.data}` : 'Dummy test data only', dup ? `Same defect as S. No. ${dup}` : '']);
      style(row);
    }
  }
  const tw = bw.addWorksheet('Triage'); head(tw, ['TC ID', 'Sheet', 'Test Case Title', 'Actual Result', 'Evidence', 'Note']);
  for (const r of triage) { const t = catalog.byId(r.id) || {}; style(tw.addRow([r.id, r.sheet, mask(t.title || ''), mask(r.actual), r.screenshot || '', r.triage ? 'Automation stopped before the check – check whether it is an application or a test/environment problem.' : 'Failed check – verify by hand; if it is an application defect add it to Test_Data/known-defects.js and run "npm run report".'])); }
  if (!triage.length) tw.addRow(['', '', 'No unverified failures in this run.']);
  await bw.xlsx.writeFile(path.join(RUN, 'Bug_Report.xlsx'));

  // ============================================================ Bug_Documents/<Page>_Bugs.docx
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ImageRun, HeadingLevel, ShadingType } = docx;
  const cell = (t, bold, shade) => new TableCell({ width: { size: bold ? 28 : 72, type: WidthType.PERCENTAGE }, shading: shade ? { type: ShadingType.CLEAR, color: 'auto', fill: shade } : undefined, children: String(t || '-').split('\n').map((l) => new Paragraph({ children: [new TextRun({ text: l, bold, size: 20 })] })) });
  fs.mkdirSync(path.join(RUN, 'Bug_Documents'), { recursive: true });
  for (const pg of pages) {
    const list = bugs.filter((b) => catalog.shotFolder(b.t.sheet) === pg); if (!list.length) continue;
    const children = [new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(`${pg.replace(/_/g, ' ')} – Bug Report`)] }), new Paragraph({ children: [new TextRun({ text: `Execution ${execId} · ${ENV} · ${EXEC_BY}`, italics: true, size: 18 })] })];
    for (const b of list) {
      const fields = [['Bug ID', b.d.defectId], ['Bug Title', b.d.title], ['Module', b.t.module], ['Functional Area', b.t.area], ['Preconditions', b.d.pre || b.t.pre], ['Steps to Reproduce', steps(b.d.steps || b.t.steps)], ['Expected Result', b.d.expected || b.t.expected], ['Actual Result', mask(b.r.actual)], ['Severity', b.d.severity], ['Priority', b.d.priority], ['Environment', `SIT ${ENV} · Chromium (Playwright) · Windows`], ['Screenshot', b.r.screenshot || 'none'], ['Linked TC', `${b.r.id}${b.d.ref ? ' | ' + b.d.ref : ''}`], ['Bug Status', 'Open'], ['Reported Date', `${istDate(b.r.at)} ${istTime(b.r.at)} IST`]];
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 300 }, children: [new TextRun(`${b.d.defectId} – ${b.d.title}`)] }));
      children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: fields.map(([k, v]) => new TableRow({ children: [cell(k, true, 'D9E2F3'), cell(v)] })) }));
      const img = b.r.screenshot && path.join(RUN, b.r.screenshot);
      if (img && fs.existsSync(img)) { const buf = fs.readFileSync(img); const s = sizeOf(buf); const w = 600; children.push(new Paragraph({ spacing: { before: 200 }, children: [new ImageRun({ type: 'png', data: buf, transformation: { width: w, height: Math.round((s.height / s.width) * w) } })] })); }
    }
    const doc = new Document({ creator: EXEC_BY, title: `${pg} bugs`, sections: [{ children }] });
    fs.writeFileSync(path.join(RUN, 'Bug_Documents', `${pg}_Bugs.docx`), await Packer.toBuffer(doc));
  }

  // ============================================================ Execution_Report.html
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const badge = (s) => `<span class="b ${s.replace(/\s/g, '')}">${s}</span>`;
  const rowsHtml = catalog.SHEETS.map((sheet) => {
    const trs = catalog.list.filter((t) => t.sheet === sheet).map((t) => {
      const r = results.get(t.id); const st = r ? r.status : 'Not Executed'; const b = bugOf(t.id);
      const shot = r && r.screenshot ? `<a href="${esc(r.screenshot)}" target="_blank"><img loading="lazy" src="${esc(r.screenshot)}"></a>` : '';
      return `<tr class="r-${st.replace(/\s/g, '')}"><td>${t.id}</td><td>${esc(mask(t.title))}</td><td>${badge(st)}${b ? `<div class="bug">${b.d.defectId}</div>` : ''}${r && r.triage ? '<div class="tri">triage</div>' : ''}</td><td>${esc(r ? mask(r.actual) : 'Not executed in this run.')}${r && r.remarks ? `<div class="rm">${esc(r.remarks)}</div>` : ''}</td><td>${shot}</td></tr>`;
    }).join('');
    const c = counts[sheet];
    return `<details open><summary><b>${sheet.replace(/_/g, ' ')}</b> ${badge('Pass')} ${c.Pass} ${badge('Fail')} ${c.Fail} ${badge('Blocked')} ${c.Blocked} ${badge('Not Executed')} ${c['Not Executed']}</summary><table><tr><th>TC ID</th><th>Title</th><th>Status</th><th>Actual result</th><th>Screenshot</th></tr>${trs}</table></details>`;
  }).join('');
  const pct = (n) => (all ? Math.round((n / all) * 100) : 0);
  const warnings = runState.warnings || [];
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Execution Report ${esc(execId)}</title><style>
body{font:14px/1.45 Segoe UI,Arial,sans-serif;margin:24px;color:#222}h1{margin:0 0 4px}.meta{color:#555;margin-bottom:16px}
.cards{display:flex;gap:12px;margin:12px 0 20px}.card{border:1px solid #ddd;border-radius:8px;padding:10px 16px;min-width:110px}.card b{font-size:24px;display:block}
.bar{display:flex;height:14px;border-radius:7px;overflow:hidden;margin-bottom:18px;background:#eee}.bar div{height:100%}
table{border-collapse:collapse;width:100%;margin:8px 0 18px}th,td{border:1px solid #ddd;padding:6px 8px;vertical-align:top;text-align:left}th{background:#1F4E78;color:#fff}
td img{width:180px;border:1px solid #ccc}.b{display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;font-weight:600}
.Pass{background:#C6EFCE;color:#006100}.Fail{background:#FFC7CE;color:#9C0006}.Blocked{background:#FFEB9C;color:#7F6000}.NotExecuted{background:#E7E6E6;color:#444}
.bug{color:#9C0006;font-weight:600;font-size:12px;margin-top:4px}.tri{color:#7F6000;font-size:12px}.rm{color:#666;font-size:12px;margin-top:4px}
summary{cursor:pointer;font-size:15px;padding:6px 0}.warn{background:#FFF4E5;border:1px solid #F0B060;padding:8px 12px;border-radius:6px;margin-bottom:12px}
</style></head><body><h1>Execution Report</h1><div class="meta">Execution ID <b>${esc(execId)}</b> · Environment ${esc(ENV)} · Suite ${esc(pw.suite || '')} · Started ${esc(istDate(info.startedAt))} ${esc(istTime(info.startedAt))} IST · Ended ${esc(istTime(pw.endedAt))} IST · Executed by ${EXEC_BY}</div>
${warnings.map((w) => `<div class="warn">${esc(w)}</div>`).join('')}
<div class="cards"><div class="card">Total<b>${all}</b></div><div class="card">Pass<b style="color:#006100">${tot.Pass}</b></div><div class="card">Fail<b style="color:#9C0006">${tot.Fail}</b></div><div class="card">Blocked<b style="color:#7F6000">${tot.Blocked}</b></div><div class="card">Not Executed<b>${tot['Not Executed']}</b></div><div class="card">Defects<b>${bugs.length}</b></div><div class="card">To triage<b>${triage.length}</b></div></div>
<div class="bar"><div class="Pass" style="width:${pct(tot.Pass)}%"></div><div class="Fail" style="width:${pct(tot.Fail)}%"></div><div class="Blocked" style="width:${pct(tot.Blocked)}%"></div></div>
<p>Status comes only from tests that really ran in this execution. "Blocked" = could not be executed safely (reason in the Actual result). A failed test is a defect only after verification (Defect ID shown); other failures are listed for triage.</p>
${rowsHtml}<p class="meta">Files in this folder: Test_Cases.xlsx · Bug_Report.xlsx · Bug_Documents/ · Screenshots/ · Playwright_HTML_Report/index.html</p></body></html>`;
  fs.writeFileSync(path.join(RUN, 'Execution_Report.html'), html);

  console.log(`\nReports built in ${path.relative(process.cwd(), RUN)}\n  Total ${all} · Pass ${tot.Pass} · Fail ${tot.Fail} · Blocked ${tot.Blocked} · Not Executed ${tot['Not Executed']} · Defects ${bugs.length} · To triage ${triage.length}\n  Open Execution_Report.html to see the results.`);
})().catch((e) => { console.error('Report build failed:', e); process.exit(1); });
