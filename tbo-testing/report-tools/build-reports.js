// Builds the QA deliverables from ../results/results.jsonl.
//   node build-reports.js                 -> TBO_* files for the TBO + Individual Investor cases (TC_TBO_*, TC_INV_*)
//   node build-reports.js --module ORG    -> ORG_* files for the TC_ORG_* cases only (any module code works)
// Files per module: <M>_Test_Cases.xlsx (26 columns + Summary), <M>_Bug_Report.xlsx, <M>_Bug_Report.docx (bugs only,
// with description, steps to reproduce and red-boxed screenshots) and <M>_Test_Evidence.docx (all cases).
// Options used by the auto-save after every test run (report-tools/run-reporter.js → save-run-reports.js):
//   --since <ISO time>   only test cases whose latest run started at / after this time (= one execution)
//   --out <folder>       write the files there instead of deliverables/
//   --only <list>        any of testcases,pagedoc,bugs,bugdoc,evidence (default: all)
//   --tag <text>         add a label to the file names, e.g. --tag 01-Dec-2026 -> E2E_Test_Cases_01-Dec-2026.xlsx
// Optional fields a result row may carry: module, persona, journeyText, screenName, testUser, bugTitle, severity,
// bugDescription, impact, reproSteps (array), remarks.
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const sizeOf = require('image-size');
const D = require('docx');

// Latest result per TC, bug write-ups, requirement references (REQ) and defect IDs come from report-data.js,
// shared with build-execution-report.js so both show the same defect IDs and dates (IST).
const {
  ROOT, RES, PAGE_ORDER, prefixOf, day, dateRange, latestResults, isLoggedBug,
  moduleOf, screenOf, ref, prioMap, steps, COLUMNS, columnValues,
} = require('./report-data');
// ---- options
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const MOD = String(arg('--module') || process.env.MODULE || 'TBO').toUpperCase();
const SINCE = arg('--since') ? Date.parse(arg('--since')) : NaN;
if (arg('--since') && Number.isNaN(SINCE)) { console.error(`--since: not a date/time: ${arg('--since')}`); process.exit(1); }
const ONLY = new Set(String(arg('--only') || 'testcases,pagedoc,bugs,bugdoc,evidence').split(',').map((s) => s.trim()));
const OUTDIR = path.resolve(arg('--out') || path.join(ROOT, 'deliverables'));
fs.mkdirSync(OUTDIR, { recursive: true });

// ---- module selection
const LEGACY = MOD === 'TBO'; // TBO report also carries the Individual Investor cases added to the same login
const include = (t) => (LEGACY ? ['TBO', 'INV'].includes(prefixOf(t.id)) : prefixOf(t.id) === MOD);
const inRun = (t) => Number.isNaN(SINCE) || Date.parse(t.executedAt) >= SINCE;

// Latest row per TC (bug write-ups from results/*-bugs.json merged, defect IDs assigned), in report order.
const tcs = latestResults().filter(include).filter(inRun);
if (!tcs.length) {
  if (!Number.isNaN(SINCE)) { console.log(`No ${MOD} results recorded since ${arg('--since')} – nothing to build`); process.exit(0); }
  console.error(`No results for module ${MOD} in results.jsonl`); process.exit(1);
}

const rd = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
let usersText;
let freshUser = null, s4User = null;
if (LEGACY) {
  const mainUser = rd(path.join(ROOT, 'explore', 'user.json'));
  freshUser = rd(path.join(RES, 'fresh-user.json'));
  s4User = rd(path.join(RES, 's4-user.json'));
  usersText = [
    mainUser && `${mainUser.id} (${mainUser.email}) – first TBO user: registered, persona TBO selected, Contact Card saved (PAN ABCPK1234L)`,
    freshUser && `${freshUser.id} (${freshUser.email}) – Step 2 & Step 3 cases (TC_TBO_001–019, 059)`,
    s4User && `${s4User.id} (${s4User.email}) – Step 4 Persona Details and Dashboard cases (TC_TBO_020–080)`,
  ].filter(Boolean).join('\n');
} else {
  const m = MOD.toLowerCase();
  const list = fs.readdirSync(RES).filter((f) => f === `${m}-users.json` || (f.startsWith(`${m}-`) && f.endsWith('-users.json'))).sort()
    .flatMap((f) => rd(path.join(RES, f)) || []);
  usersText = list.map((u) => `${u.id || '(no BHASKAR ID)'} (${u.email})${u.label ? ' – ' + u.label : ''}`).join('\n') || 'See the Test User column of the bug sheet';
}

const MODULE = LEGACY ? 'Onboarding – Individual: Traditional Business Owner' : (tcs.find((t) => t.module) || {}).module || `${MOD} module`;
const MODULES = LEGACY ? 'Traditional Business Owner onboarding + Individual Investor (added persona, same login)' : [...new Set(tcs.map((t) => t.module).filter(Boolean))].join(' + ') || MODULE;
const TITLE = LEGACY ? 'Traditional Business Owner + Individual Investor' : MODULES;
// Module / persona / journey / screen per row come from report-data.js (same values as the 26-column sheets).
const modOf = moduleOf;
const ENV = 'SIT – https://sit.bhaskardev.in';
const testUserOf = (t) => t.testUser || (LEGACY ? (/Persona Selection|Contact Card/.test(t.area) ? (freshUser ? freshUser.id + ' / ' + freshUser.email : '') : (s4User ? s4User.id + ' / ' + s4User.email : '')) : '');
const repro = (t) => (Array.isArray(t.reproSteps) && t.reproSteps.length ? steps(t.reproSteps) : [`Pre-condition: ${t.pre}`, steps(t.steps)].join('\n'));
const describe = (t) => t.bugDescription || `While testing "${t.title}" (${modOf(t)}), the application did not behave as expected.`;
const reqLine = (t) => (ref(t).j ? `${ref(t).j} · ${ref(t).srs}` : '');
// --tag adds a label before the extension, e.g. E2E_Test_Cases_01-Dec-2026.xlsx for the date-wise folder
const TAG = arg('--tag');
const FILE = (name) => path.join(OUTDIR, `${MOD}_${TAG ? name.replace(/(\.[a-z]+)$/i, `_${TAG}$1`) : name}`);

// Failed cases marked duplicateOf another TC keep Fail status and that TC's defect ID, but are not logged as a separate bug.
const bugs = tcs.filter(isLoggedBug);
const isBug = (t) => bugs.includes(t);

// Word keeps an open document locked: then the new version is written next to it as *_v2.docx.
async function writeDocx(doc, target) {
  const buf = await D.Packer.toBuffer(doc);
  try { fs.writeFileSync(target, buf); }
  catch (e) { if (!['EBUSY', 'EPERM'].includes(e.code)) throw e; const alt = target.replace(/.docx$/, '_v2.docx'); fs.writeFileSync(alt, buf); console.log(path.basename(target), 'is open in Word – written to', path.basename(alt)); }
}

async function writeXlsx(wb, target) {
  try { await wb.xlsx.writeFile(target); }
  catch (e) { if (e.code !== 'EBUSY') throw e; const alt = target.replace(/\.xlsx$/, '_v2.xlsx'); await wb.xlsx.writeFile(alt); console.log(path.basename(target), 'is open in Excel – written to', path.basename(alt)); }
}

// ------------------------------------------------------------------ Excel helpers
const RED = 'FFFF0000';
function styleHeader(ws, fill = 'FF1F3864') {
  const h = ws.getRow(1);
  h.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  h.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  h.height = 32;
  h.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } }; });
  ws.views = [{ state: 'frozen', ySplit: 1, xSplit: 1 }];
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columnCount } };
}
function borderAll(ws) {
  ws.eachRow((r) => r.eachCell({ includeEmpty: true }, (c) => {
    c.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    c.alignment = { ...(c.alignment || {}), vertical: 'top', wrapText: true };
  }));
}

async function buildTestCases() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'QA – Playwright';
  const ws = wb.addWorksheet('Test Cases');
  ws.columns = COLUMNS.map(([header, width]) => ({ header, width }));
  for (const t of tcs) {
    const r = ws.addRow(columnValues(t));
    const st = r.getCell(21);
    st.font = { bold: true, color: { argb: t.status === 'Pass' ? 'FF006100' : 'FF9C0006' } };
    st.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: t.status === 'Pass' ? 'FFC6EFCE' : 'FFFFC7CE' } };
    if (t.status === 'Fail') { r.getCell(22).font = { bold: true, color: { argb: RED } }; r.getCell(20).font = { color: { argb: RED } }; }
  }
  styleHeader(ws); borderAll(ws);
  ws.getRow(1).eachCell((c) => { c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; });

  // Summary sheet
  const s = wb.addWorksheet('Summary');
  s.columns = [{ header: 'Item', width: 34 }, { header: 'Value', width: 70 }];
  const pass = tcs.filter((t) => t.status === 'Pass').length;
  const add = (k, v) => s.addRow([k, v]);
  add('Application', 'DPIIT Startup India – BHASKAR');
  add('Environment', ENV);
  add('Modules', MODULES);
  add(LEGACY ? 'Test users (Individual → Traditional Business Owner)' : 'Test users', usersText);
  add('OTP used (SIT static)', '448844 – registration email/mobile and login');
  add('Browser', 'Chromium (Playwright, headless), 1366×900');
  add('Execution date', dateRange(tcs));
  add('Total test cases', tcs.length);
  add('Positive / Negative', `${tcs.filter((t) => t.type === 'Positive').length} / ${tcs.filter((t) => t.type === 'Negative').length}`);
  add('Passed', pass);
  add('Failed', tcs.length - pass);
  add('Pass %', ((pass / tcs.length) * 100).toFixed(1) + '%');
  add('Defects logged', `${bugs.length}  (see ${MOD}_Bug_Report.xlsx and ${MOD}_Bug_Report.docx)`);
  add('RFP / SRS / LLD / Decision Ref', 'Filled from BRD.docx (IDR R1 requirement pages, read 26 Nov 2026). '
    + 'RFP Ref = RFP section and page cited in the BRD. SRS v0.9 Ref = SRS IDs where the BRD cites them, '
    + 'then the RTM requirement IDs, the form spec ID (IDR-Fnnn) and the BRD business rule (BR-nn-nn). LLD Ref = no LLD in the BRD. '
    + 'Decision Ref = decision ID or dated decision from the BRD, "None specific" when no decision applies directly. Journey Mapping starts with the journey / sub-journey IDs.');
  s.addRow([]);
  s.addRow(['Functional Area', 'Total / Pass / Fail']);
  for (const a of [...new Set(tcs.map((t) => t.area))]) {
    const x = tcs.filter((t) => t.area === a);
    s.addRow([a, `${x.length} / ${x.filter((t) => t.status === 'Pass').length} / ${x.filter((t) => t.status === 'Fail').length}`]);
  }
  styleHeader(s); borderAll(s);
  await writeXlsx(wb, FILE('Test_Cases.xlsx'));
}

async function buildBugs() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Bug Report');
  const cols = [
    ['Defect ID', 13], ['TC ID', 13], ['Module', 22], ['Functional Area', 20], ['Screen / URL', 34], ['Defect Title', 40],
    ['Description', 45], ['Steps to Reproduce', 45], ['Test Data', 28], ['Expected Result', 38], ['Actual Result', 45],
    ['Severity', 10], ['Priority', 12], ['Status', 9], ['Environment', 22], ['Browser', 16], ['Test User', 30],
    ['Screenshot', 30], ['Reported By', 16], ['Reported Date', 12], ['Assigned To', 12], ['Remarks', 30],
  ];
  ws.columns = cols.map(([header, width]) => ({ header, width }));
  for (const t of bugs) {
    const r = ws.addRow([
      t.defectId, t.id, modOf(t), t.area, screenOf(t), t.bugTitle || t.title,
      [describe(t), t.impact && `Impact: ${t.impact}`].filter(Boolean).join('\n'),
      repro(t), t.data, t.expected, t.actual, t.severity, prioMap[t.priority] || t.priority, 'New',
      ENV, 'Chromium (Playwright)', testUserOf(t), t.screenshot, 'Playwright automation', day(t.executedAt), '',
      [reqLine(t) && `Requirement: ${reqLine(t)}`, ref(t).note && 'BRD: ' + ref(t).note.replace(/^BRD:?\s*/, ''), t.remarks].filter(Boolean).join('\n'),
    ]);
    r.getCell(1).font = { bold: true, color: { argb: RED } };
    const sevColor = { Critical: 'FFC00000', Major: 'FFFF0000', Minor: 'FFFFC000', Trivial: 'FF92D050' }[t.severity] || 'FFFFC000';
    r.getCell(12).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sevColor } };
    r.getCell(12).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  }
  styleHeader(ws, 'FFC00000'); borderAll(ws);
  await writeXlsx(wb, process.env.BUG_FILE ? path.join(OUTDIR, process.env.BUG_FILE) : FILE('Bug_Report.xlsx'));
}

// ------------------------------------------------------------------ Word
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, HeadingLevel, ShadingType, AlignmentType, PageBreak, PageOrientation, TableLayoutType } = D;
const cell = (text, opt = {}) => new TableCell({
  width: opt.w ? { size: opt.w, type: WidthType.DXA } : undefined,
  shading: opt.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opt.fill } : undefined,
  children: String(text ?? '').split('\n').map((line) => new Paragraph({ children: [new TextRun({ text: line, bold: !!opt.bold, color: opt.color, size: opt.size || 18, font: 'Calibri' })] })),
});
const kvTable = (pairs, w1 = 2200, w2 = 11800) => new Table({ layout: TableLayoutType.FIXED,
  width: { size: w1 + w2, type: WidthType.DXA }, columnWidths: [w1, w2],
  rows: pairs.map(([k, v, o]) => new TableRow({ children: [cell(k, { bold: true, fill: 'D9E2F3', w: w1 }), cell(v, { w: w2, ...(o || {}) })] })),
});
const img = (file, maxW = 900) => {
  const p = path.join(RES, file || '');
  if (!file || !fs.existsSync(p)) return new Paragraph({ children: [new TextRun({ text: '(screenshot missing)', italics: true })] });
  const buf = fs.readFileSync(p); const d = sizeOf(buf);
  const w = Math.min(maxW, d.width); const h = Math.round((d.height * w) / d.width);
  return new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: 'png', data: buf, transformation: { width: w, height: h },
    outline: { type: 'solidFill', solidFillType: 'rgb', value: 'FF0000' } })] });
};
const landscape = (children, title) => new Document({
  creator: 'QA – Playwright', title,
  styles: { default: { document: { run: { font: 'Calibri', size: 20 } } } },
  // docx-js swaps width and height for LANDSCAPE, so the A4 portrait size is given here (result: 16838 × 11906 landscape).
  sections: [{ properties: { page: { size: { orientation: PageOrientation.LANDSCAPE, width: 11906, height: 16838 }, margin: { top: 720, bottom: 720, left: 720, right: 720 } } }, children }],
});
const bugDetails = (t) => [
  ['Test case', `${t.id} – ${t.title}`], ['Severity / Priority', `${t.severity} / ${prioMap[t.priority] || t.priority}`, { bold: true, color: 'C00000' }],
  ['Status', 'New'], ['Environment', `${ENV} · Chromium (Playwright) · 1366×900`], ...(testUserOf(t) ? [['Test user', testUserOf(t)]] : []),
  ['Screen', screenOf(t)], ...(reqLine(t) ? [['Requirement', reqLine(t)]] : []),
  ['What is the issue', describe(t), { bold: true }], ...(t.impact ? [['Impact', t.impact]] : []),
  ['Steps to reproduce', repro(t)], ['Test data', t.data], ['Expected result', t.expected],
  ['Actual result', t.actual, { color: 'FF0000', bold: true }],
  ...(ref(t).note ? [['BRD note', ref(t).note.replace(/^BRD:?\s*/, '')]] : []), ...(t.remarks ? [['Remarks', t.remarks]] : []),
];

async function buildDoc() {
  const pass = tcs.filter((t) => t.status === 'Pass').length;
  const children = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: `BHASKAR SIT – ${TITLE}: Test Evidence`, bold: true })] }),
    kvTable([
      ['Application', 'DPIIT Startup India – BHASKAR'], ['Environment', ENV], ['Modules', MODULES],
      ['Test users', usersText + '\nAll OTPs: SIT static code 448844.'],
      ['Execution', `${dateRange(tcs)} · Chromium (Playwright) · 1366×900`],
      ['Result', `${tcs.length} test cases · ${pass} Pass · ${tcs.length - pass} Fail · ${bugs.length} defects logged`, { bold: true }],
      ['How to read screenshots', 'The element under test is boxed in RED. Red label "DEFECT:" = failed check; "VERIFIED:" = passed check.', { color: 'C00000', bold: true }],
    ]),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('1. Execution summary')] }),
    new Table({ layout: TableLayoutType.FIXED,
      width: { size: 14000, type: WidthType.DXA }, columnWidths: [1600, 7000, 1300, 1200, 1100, 1800],
      rows: [
        new TableRow({ tableHeader: true, children: ['TC ID', 'Title', 'Type', 'Priority', 'Status', 'Defect ID'].map((h) => cell(h, { bold: true, fill: '1F3864', color: 'FFFFFF' })) }),
        ...tcs.map((t) => new TableRow({ children: [
          cell(t.id), cell(t.title), cell(t.type), cell(t.priority),
          cell(t.status, { bold: true, color: t.status === 'Pass' ? '006100' : 'C00000', fill: t.status === 'Pass' ? 'C6EFCE' : 'FFC7CE' }),
          cell(t.defectId || '-', { bold: !!t.defectId, color: t.defectId ? 'FF0000' : undefined }),
        ] })),
      ],
    }),
  ];
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: `2. Defects (${bugs.length})`, color: 'C00000' })] }));
  if (!bugs.length) children.push(new Paragraph('No defects found.'));
  for (const t of bugs) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: `${t.defectId} – ${t.bugTitle || t.title}`, color: 'FF0000', bold: true })] }));
    children.push(kvTable(bugDetails(t)));
    children.push(img(t.screenshot));
    children.push(new Paragraph({ children: [new PageBreak()] }));
  }
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('3. Test case evidence (all cases)')] }));
  for (const t of tcs) {
    const fail = t.status === 'Fail';
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: `${t.id} – ${t.title}`, color: fail ? 'FF0000' : undefined })] }));
    children.push(kvTable([
      ['Area / Type / Priority', `${t.area} · ${t.type} · ${t.priority}`], ['Test data', t.data], ['Steps', steps(t.steps)], ['Expected', t.expected],
      ['Actual', t.actual, fail ? { color: 'FF0000', bold: true } : {}],
      ['Status', t.status + (t.defectId ? `  (${t.defectId}, ${t.severity})` : ''), { bold: true, color: fail ? 'FFFFFF' : '006100', fill: fail ? 'FF0000' : 'C6EFCE' }],
    ]));
    children.push(img(t.screenshot, 860));
  }
  await writeDocx(landscape(children, `${MOD} Test Evidence`), FILE('Test_Evidence.docx'));
}

// Bug report document: only the defects, each with what is wrong, impact, steps to reproduce and the red-boxed screenshot.
async function buildBugDoc() {
  const children = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: `BHASKAR SIT – ${TITLE}: Bug Report`, bold: true, color: 'C00000' })] }),
    kvTable([
      ['Application', 'DPIIT Startup India – BHASKAR'], ['Environment', ENV], ['Modules', MODULES],
      ['Execution', `${dateRange(tcs)} · Chromium (Playwright) · 1366×900 · OTP: SIT static code 448844`],
      ['Defects', `${bugs.length} (${['Critical', 'Major', 'Minor'].map((s) => `${bugs.filter((b) => b.severity === s).length} ${s}`).join(', ')}) out of ${tcs.length} test cases`, { bold: true }],
      ['How to read screenshots', 'The problem area is boxed in RED with the label "DEFECT: …".', { color: 'C00000', bold: true }],
    ]),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Defect summary')] }),
    new Table({ layout: TableLayoutType.FIXED,
      width: { size: 14000, type: WidthType.DXA }, columnWidths: [1700, 6900, 1300, 1600, 1100, 1400],
      rows: [
        new TableRow({ tableHeader: true, children: ['Defect ID', 'Title', 'Severity', 'Priority', 'Status', 'TC ID'].map((h) => cell(h, { bold: true, fill: 'C00000', color: 'FFFFFF' })) }),
        ...bugs.map((t) => new TableRow({ children: [
          cell(t.defectId, { bold: true, color: 'FF0000' }), cell(t.bugTitle || t.title), cell(t.severity, { bold: true }),
          cell(prioMap[t.priority] || t.priority), cell('New'), cell(t.id),
        ] })),
      ],
    }),
  ];
  if (!bugs.length) children.push(new Paragraph('No defects found.'));
  for (const t of bugs) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: `${t.defectId} – ${t.bugTitle || t.title}`, color: 'FF0000', bold: true })] }));
    children.push(kvTable(bugDetails(t)));
    children.push(new Paragraph({ spacing: { before: 120 }, children: [new TextRun({ text: 'Evidence', bold: true })] }));
    children.push(img(t.screenshot));
  }
  await writeDocx(landscape(children, `${MOD} Bug Report`), FILE('Bug_Report.docx'));
}

// Page-wise test case document (for suites whose rows carry t.page): per page the test case table, then that page's
// bugs with description, steps to reproduce, expected / actual result and the red-boxed screenshot.
async function buildPageDoc() {
  const pages = [...new Set(tcs.map((t) => t.page).filter(Boolean))].sort((a, b) => (PAGE_ORDER.indexOf(a) + 1 || 99) - (PAGE_ORDER.indexOf(b) + 1 || 99));
  if (!pages.length) return false;
  const kind = (t) => t.category || t.type;
  const count = (list, f) => list.filter(f).length;
  // TC ID | Scenario | Type | Test data | Steps | Expected | Actual | Status | Bug ID – fits the 15398 twips of a landscape A4 page
  const W = [1500, 2100, 1000, 1700, 2500, 2200, 2400, 650, 1300];
  const sc = (text, opt = {}) => cell(text, { size: 16, ...opt });
  const head = (labels, fill = '1F3864') => new TableRow({ tableHeader: true, children: labels.map((h, i) => sc(h, { bold: true, fill, color: 'FFFFFF', w: W[i] })) });
  const pass = count(tcs, (t) => t.status === 'Pass');
  const children = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: `BHASKAR SIT – ${TITLE}: Test Case Document`, bold: true })] }),
    kvTable([
      ['Application', 'DPIIT Startup India – BHASKAR'], ['Environment', ENV], ['Scope', `Page-wise end-to-end functional testing: ${pages.join(' → ')}`],
      ['Requirement reference', 'BRD.docx / BRD.md – IDR (Identity, profile and recognition), Release R1'],
      ['Test users', usersText + '\nAll OTPs: SIT static code 448844. Passwords are kept in the project, not in this document.'],
      ['Execution', `${dateRange(tcs)} · Chromium (Playwright automation) · 1366×900`],
      ['Result', `${tcs.length} test cases · ${pass} Pass · ${tcs.length - pass} Fail · ${bugs.length} bugs`, { bold: true }],
      ['How to read screenshots', 'The problem area is boxed with a RED rectangle and labelled "DEFECT: …".', { color: 'C00000', bold: true }],
    ]),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Summary by page')] }),
    new Table({ layout: TableLayoutType.FIXED,
      width: { size: 14000, type: WidthType.DXA }, columnWidths: [3400, 1200, 1300, 1300, 1300, 1300, 1200, 1200, 1300],
      rows: [
        new TableRow({ tableHeader: true, children: ['Page', 'Total', 'Positive', 'Negative', 'Boundary', 'Validation', 'Pass', 'Fail', 'Bugs'].map((h) => cell(h, { bold: true, fill: '1F3864', color: 'FFFFFF' })) }),
        ...pages.map((p) => {
          const x = tcs.filter((t) => t.page === p);
          return new TableRow({ children: [p, x.length, count(x, (t) => kind(t) === 'Positive'), count(x, (t) => kind(t) === 'Negative'), count(x, (t) => kind(t) === 'Boundary'),
            count(x, (t) => kind(t) === 'Validation'), count(x, (t) => t.status === 'Pass'), count(x, (t) => t.status === 'Fail'), count(x, isBug)].map((v, i) => cell(v, { bold: i === 0 })) });
        }),
      ],
    }),
  ];
  pages.forEach((p, pi) => {
    const x = tcs.filter((t) => t.page === p);
    const xb = x.filter(isBug);
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(`${pi + 1}. ${p}`)] }));
    children.push(new Paragraph({ children: [new TextRun({ text: `${x.length} test cases (${count(x, (t) => kind(t) === 'Positive')} positive, ${count(x, (t) => kind(t) === 'Negative')} negative, ${count(x, (t) => kind(t) === 'Boundary')} boundary, ${count(x, (t) => kind(t) === 'Validation')} validation) · ${count(x, (t) => t.status === 'Pass')} pass · ${count(x, (t) => t.status === 'Fail')} fail · ${xb.length} bugs`, italics: true })] }));
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(`${pi + 1}.1 Test cases`)] }));
    children.push(new Table({ layout: TableLayoutType.FIXED,
      width: { size: W.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: W,
      rows: [head(['TC ID', 'Scenario', 'Type', 'Test data', 'Steps', 'Expected result', 'Actual result', 'Status', 'Bug ID']),
        ...x.map((t) => new TableRow({ children: [
          sc(t.id, { w: W[0] }), sc(t.title, { w: W[1] }), sc(kind(t), { w: W[2] }), sc(t.data, { w: W[3] }), sc(steps(t.steps), { w: W[4] }),
          sc(t.expected, { w: W[5] }), sc(t.actual, { w: W[6], color: t.status === 'Fail' ? 'C00000' : undefined }),
          sc(t.status, { w: W[7], bold: true, color: t.status === 'Pass' ? '006100' : 'C00000', fill: t.status === 'Pass' ? 'C6EFCE' : 'FFC7CE' }),
          sc(t.defectId || '-', { w: W[8], bold: !!t.defectId, color: t.defectId ? 'FF0000' : undefined }),
        ] }))],
    }));
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: `${pi + 1}.2 Bugs found on this page (${xb.length})`, color: xb.length ? 'C00000' : undefined })] }));
    if (!xb.length) children.push(new Paragraph('No bugs found on this page.'));
    for (const t of xb) {
      children.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: `${t.defectId} – ${t.bugTitle || t.title}`, color: 'FF0000', bold: true })] }));
      children.push(kvTable(bugDetails(t)));
      children.push(new Paragraph({ spacing: { before: 120 }, children: [new TextRun({ text: 'Annotated screenshot', bold: true })] }));
      children.push(img(t.screenshot));
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
  });
  // requirement traceability appendix
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Appendix – Requirement traceability (from BRD.docx)')] }));
  children.push(new Table({ layout: TableLayoutType.FIXED,
    width: { size: 14000, type: WidthType.DXA }, columnWidths: [1800, 3600, 2200, 4400, 2000],
    rows: [new TableRow({ tableHeader: true, children: ['TC ID', 'Journey', 'RFP Ref', 'SRS / RTM / Form / BRD rule', 'Decision Ref'].map((h) => sc(h, { bold: true, fill: '1F3864', color: 'FFFFFF' })) }),
      ...tcs.map((t) => new TableRow({ children: [sc(t.id), sc(ref(t).j || '-'), sc(ref(t).rfp || '-'), sc(ref(t).srs || '-'), sc(ref(t).dec || '-')] }))],
  }));
  await writeDocx(landscape(children, `${MOD} Test Case Document`), FILE('Test_Case_Document.docx'));
  return true;
}

(async () => {
  if (ONLY.has('testcases')) await buildTestCases();
  if (ONLY.has('pagedoc')) await buildPageDoc().catch((e) => console.log(`TEST CASE DOCUMENT NOT WRITTEN (${e.code || e.message}): close it in Word and run again`));
  // the bug sheet and bug document are written even when there are no bugs, so every run has the full set of files
  if (ONLY.has('bugs')) await buildBugs().catch((e) => console.log(`BUG SHEET NOT WRITTEN (${e.code}): close it in Excel and run again`));
  if (ONLY.has('bugdoc')) await buildBugDoc().catch((e) => console.log(`BUG DOCUMENT NOT WRITTEN (${e.code}): close it in Word and run again`));
  if (ONLY.has('evidence')) await buildDoc().catch((e) => console.log(`EVIDENCE DOCUMENT NOT WRITTEN (${e.code}): close it in Word and run again`));
  console.log(`Built ${MOD}: ${tcs.length} TCs, ${bugs.length} bugs ->`, OUTDIR);
  for (const b of bugs) console.log(b.defectId, b.id, b.severity, '|', b.bugTitle || b.title, '|', String(b.actual).slice(0, 160));
})().catch((e) => { console.error(e); process.exit(1); });
