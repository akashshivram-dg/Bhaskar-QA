// Builds: TBO_Test_Cases.xlsx, TBO_Bug_Report.xlsx, TBO_Test_Evidence.docx from ../results/results.jsonl
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const sizeOf = require('image-size');
const D = require('docx');

const ROOT = path.join(__dirname, '..');
const RES = path.join(ROOT, 'results');
const OUTDIR = path.join(ROOT, 'deliverables');
fs.mkdirSync(OUTDIR, { recursive: true });

// Requirement references per test case, taken from BRD.docx (see requirement-map.js)
const REQ = require('./requirement-map.js');
const LLD = 'No LLD in BRD';
const ref = (t) => REQ[t.id] || {};

const rows = fs.readFileSync(path.join(RES, 'results.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const byId = new Map(rows.map((r) => [r.id, r]));
const order = (id) => (id.startsWith('TC_TBO') ? 0 : 1);
const tcs = [...byId.values()].sort((a, b) => order(a.id) - order(b.id) || a.id.localeCompare(b.id));
const rd = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
const mainUser = rd(path.join(ROOT, 'explore', 'user.json'));
const freshUser = rd(path.join(RES, 'fresh-user.json'));
const s4User = rd(path.join(RES, 's4-user.json'));
const usersText = [
  mainUser && `${mainUser.id} (${mainUser.email}) – first TBO user: registered, persona TBO selected, Contact Card saved (PAN ABCPK1234L)`,
  freshUser && `${freshUser.id} (${freshUser.email}) – Step 2 & Step 3 cases (TC_TBO_001–019, 059)`,
  s4User && `${s4User.id} (${s4User.email}) – Step 4 Persona Details and Dashboard cases (TC_TBO_020–080)`,
].filter(Boolean).join('\n');

const MODULE = 'Onboarding – Individual: Traditional Business Owner';
const MODULES = 'Traditional Business Owner onboarding + Individual Investor (added persona, same login)';
const modOf = (t) => t.module || MODULE;
const personaOf = (t) => t.persona || 'Individual – Traditional Business Owner';
const ENV = 'SIT – https://sit.bhaskardev.in';
const journey = (a) =>
  /^Investor – After/.test(a) ? 'Add Individual Investor → Submit → Dashboard / Manage Personas / Edit'
  : /^Investor/.test(a) ? 'Dashboard → Manage Personas → Add → Individual Investor (Select → Basic information → Details) → Submit'
  :   /Edit Profile/.test(a) ? 'Publish → Dashboard → Edit Profile / Edit Traditional Business Owner'
  : /Manage Personas/.test(a) ? 'Publish → Dashboard → Manage Personas'
  : /^Dashboard/.test(a) ? 'Save & Publish → Dashboard (post-onboarding)'
  : /Persona Selection/.test(a) ? 'Register → Choose Persona (Step 2 of 4)'
  : /Contact Card/.test(a) ? 'Choose Persona → Contact Card (Step 3 of 4)'
  : 'Contact Card → Persona Details (Step 4 of 4) → Save & Publish';
const screen = (a) =>
  /^Investor – After/.test(a) ? 'Web (Desktop) – Dashboard /profile/dashboard; Manage Personas; Edit /profile/manage-personas/add?role=IndividualInvestor'
  : /^Investor/.test(a) ? 'Web (Desktop) – Add to your profile  /profile/manage-personas/add (Individual Investor)'
  :   /Edit Profile/.test(a) ? 'Web (Desktop) – Edit Profile /profile/sih-profile; Edit TBO /profile/manage-personas/add?role=TradBizOwner'
  : /Manage Personas/.test(a) ? 'Web (Desktop) – Manage Personas  /profile/manage-personas'
  : /^Dashboard/.test(a) ? 'Web (Desktop) – Dashboard  /profile/dashboard'
  : /Persona Selection/.test(a) ? 'Web (Desktop) – Choose your persona  /register/account-type'
  : /Contact Card/.test(a) ? 'Web (Desktop) – Basic user information  /register/basic-information?role=TradBizOwner'
  : 'Web (Desktop) – Public Profile Details  /register/complete-profile?role=TradBizOwner';
const prioMap = { Critical: 'P1 – Critical', High: 'P2 – High', Medium: 'P3 – Medium', Low: 'P4 – Low' };
const steps = (s) => (Array.isArray(s) ? s.map((x, i) => `${i + 1}. ${x}`).join('\n') : s || '');
const day = (iso) => (iso || '').slice(0, 10);

const bugN = {};
for (const t of tcs) if (t.status === 'Fail') { const pre = t.id.startsWith('TC_INV') ? 'BUG_INV_' : 'BUG_TBO_'; bugN[pre] = (bugN[pre] || 0) + 1; t.defectId = pre + String(bugN[pre]).padStart(3, '0'); }
const bugs = tcs.filter((t) => t.status === 'Fail');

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
  const cols = [
    ['TC ID', 14], ['Module', 22], ['Functional Area', 20], ['Journey Mapping', 26], ['Test Case Title', 40], ['Pre-conditions', 36],
    ['Test Data', 30], ['Test Steps', 45], ['Expected Result', 40], ['Priority', 12], ['Test Type', 11], ['Persona / Role', 22],
    ['Channel / Screen', 30], ['RFP Ref', 10], ['SRS v0.9 Ref', 11], ['LLD Ref', 10], ['Decision Ref', 11], ['Change', 9],
    ['Original TC ID', 12], ['Actual Result', 45], ['Status', 9], ['Defect ID', 13], ['Defect Severity', 11], ['Executed By', 16],
    ['Execution Date', 12], ['Remarks', 30],
  ];
  ws.columns = cols.map(([header, width]) => ({ header, width }));
  for (const t of tcs) {
    const r = ws.addRow([
      t.id, modOf(t), t.area, (ref(t).j ? ref(t).j + ' · ' : '') + journey(t.area), t.title, t.pre, t.data, steps(t.steps), t.expected, prioMap[t.priority] || t.priority,
      t.type, personaOf(t), screen(t.area), ref(t).rfp || 'Not in BRD', ref(t).srs || 'Not in BRD', LLD, ref(t).dec || 'None specific', 'New', '-',
      t.actual, t.status, t.defectId || '', t.status === 'Fail' ? t.severity : '', 'Playwright automation', day(t.executedAt),
      [t.remarks, ref(t).note && 'BRD: ' + ref(t).note.replace(/^BRD:?\s*/, ''), 'Evidence: ' + t.screenshot].filter(Boolean).join('\n'),
    ]);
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
  add('Test users (Individual → Traditional Business Owner)', usersText);
  add('OTP used (SIT static)', '448844 – registration email/mobile and login');
  add('Browser', 'Chromium (Playwright, headless), 1366×900');
  add('Execution date', day(tcs[0] && tcs[0].executedAt));
  add('Total test cases', tcs.length);
  add('Positive / Negative', `${tcs.filter((t) => t.type === 'Positive').length} / ${tcs.filter((t) => t.type === 'Negative').length}`);
  add('Passed', pass);
  add('Failed', tcs.length - pass);
  add('Pass %', ((pass / tcs.length) * 100).toFixed(1) + '%');
  add('Defects logged', bugs.length + '  (see TBO_Bug_Report.xlsx)');
  add('RFP / SRS / LLD / Decision Ref', 'Filled from BRD.docx (IDR R1 requirement pages, read 26 Nov 2026). '
    + 'RFP Ref = RFP section and page cited in the BRD. SRS v0.9 Ref = SRS IDs where the BRD cites them (FR-EUP-015, FR-EUP-017 for the Home dashboard), '
    + 'then the RTM requirement IDs, the form spec ID (IDR-Fnnn) and the BRD business rule (BR-nn-nn). LLD Ref = no LLD in the BRD. '
    + 'Decision Ref = decision ID or dated decision from the BRD, "None specific" when no decision applies directly. Journey Mapping starts with the journey / sub-journey IDs.');
  s.addRow([]);
  s.addRow(['Functional Area', 'Total / Pass / Fail']);
  const areas = [...new Set(tcs.map((t) => t.area))];
  for (const a of areas) {
    const x = tcs.filter((t) => t.area === a);
    s.addRow([a, `${x.length} / ${x.filter((t) => t.status === 'Pass').length} / ${x.filter((t) => t.status === 'Fail').length}`]);
  }
  styleHeader(s); borderAll(s);
  const target = path.join(OUTDIR, 'TBO_Test_Cases.xlsx');
  try { await wb.xlsx.writeFile(target); }
  catch (e) { if (e.code !== 'EBUSY') throw e; const alt = target.replace(/\.xlsx$/, '_v2.xlsx'); await wb.xlsx.writeFile(alt); console.log('Test case sheet is open in Excel – written to', path.basename(alt)); }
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
      t.defectId, t.id, modOf(t), t.area, screen(t.area), t.bugTitle || t.title,
      `While testing "${t.title}" on the TBO onboarding flow, the application did not behave as expected.`,
      [`Pre-condition: ${t.pre}`, steps(t.steps)].join('\n'), t.data, t.expected, t.actual, t.severity, prioMap[t.priority] || t.priority, 'New',
      ENV, 'Chromium (Playwright)', /Persona Selection|Contact Card/.test(t.area) ? (freshUser ? freshUser.id + ' / ' + freshUser.email : '') : (s4User ? s4User.id + ' / ' + s4User.email : ''), t.screenshot, 'Playwright automation', day(t.executedAt), '',
      [ref(t).j && `Requirement: ${ref(t).j} · ${ref(t).srs}`, ref(t).note && 'BRD: ' + ref(t).note.replace(/^BRD:?\s*/, ''), t.remarks].filter(Boolean).join('\n'),
    ]);
    r.getCell(1).font = { bold: true, color: { argb: RED } };
    const sevColor = { Critical: 'FFC00000', Major: 'FFFF0000', Minor: 'FFFFC000', Trivial: 'FF92D050' }[t.severity] || 'FFFFC000';
    r.getCell(12).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sevColor } };
    r.getCell(12).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  }
  styleHeader(ws, 'FFC00000'); borderAll(ws);
  const target = path.join(OUTDIR, process.env.BUG_FILE || 'TBO_Bug_Report.xlsx');
  try { await wb.xlsx.writeFile(target); }
  catch (e) { if (e.code !== 'EBUSY') throw e; const alt = target.replace(/\.xlsx$/, '_v2.xlsx'); await wb.xlsx.writeFile(alt); console.log('Bug sheet is open in Excel – written to', path.basename(alt)); }
}

// ------------------------------------------------------------------ Word
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, HeadingLevel, ShadingType, AlignmentType, PageBreak, BorderStyle, PageOrientation } = D;
const cell = (text, opt = {}) => new TableCell({
  width: opt.w ? { size: opt.w, type: WidthType.DXA } : undefined,
  shading: opt.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opt.fill } : undefined,
  children: String(text ?? '').split('\n').map((line) => new Paragraph({ children: [new TextRun({ text: line, bold: !!opt.bold, color: opt.color, size: opt.size || 18, font: 'Calibri' })] })),
});
const kvTable = (pairs, w1 = 2200, w2 = 11800) => new Table({
  width: { size: w1 + w2, type: WidthType.DXA }, columnWidths: [w1, w2],
  rows: pairs.map(([k, v, o]) => new TableRow({ children: [cell(k, { bold: true, fill: 'D9E2F3', w: w1 }), cell(v, { w: w2, ...(o || {}) })] })),
});
const img = (file, maxW = 900) => {
  const p = path.join(RES, file);
  if (!fs.existsSync(p)) return new Paragraph({ children: [new TextRun({ text: '(screenshot missing)', italics: true })] });
  const buf = fs.readFileSync(p); const d = sizeOf(buf);
  const w = Math.min(maxW, d.width); const h = Math.round((d.height * w) / d.width);
  return new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ type: 'png', data: buf, transformation: { width: w, height: h },
    outline: { type: 'solidFill', solidFillType: 'rgb', value: 'FF0000' } })] });
};

async function buildDoc() {
  const pass = tcs.filter((t) => t.status === 'Pass').length;
  const children = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: 'BHASKAR SIT – Traditional Business Owner + Individual Investor: Test Evidence', bold: true })] }),
    kvTable([
      ['Application', 'DPIIT Startup India – BHASKAR'], ['Environment', ENV], ['Modules', MODULES],
      ['Test users', usersText + '\nAll OTPs: SIT static code 448844.'],
      ['Execution', `${day(tcs[0].executedAt)} · Chromium (Playwright) · 1366×900`],
      ['Result', `${tcs.length} test cases · ${pass} Pass · ${tcs.length - pass} Fail · ${bugs.length} defects logged`, { bold: true }],
      ['How to read screenshots', 'The element under test is boxed in RED. Red label "DEFECT:" = failed check; "VERIFIED:" = passed check.', { color: 'C00000', bold: true }],
    ]),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('1. Execution summary')] }),
    new Table({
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
    children.push(kvTable([
      ['Test case', t.id], ['Severity / Priority', `${t.severity} / ${t.priority}`, { bold: true, color: 'C00000' }],
      ['Screen', screen(t.area)], ['Test data', t.data], ['Steps', steps(t.steps)], ['Expected', t.expected],
      ['Actual', t.actual, { color: 'FF0000', bold: true }], ...(t.remarks ? [['Remarks', t.remarks]] : []),
    ]));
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

  const doc = new Document({
    creator: 'QA – Playwright', title: 'TBO Test Evidence',
    styles: { default: { document: { run: { font: 'Calibri', size: 20 } } } },
    sections: [{ properties: { page: { size: { orientation: PageOrientation.LANDSCAPE, width: 16838, height: 11906 }, margin: { top: 720, bottom: 720, left: 720, right: 720 } } }, children }],
  });
  fs.writeFileSync(path.join(OUTDIR, 'TBO_Test_Evidence.docx'), await Packer.toBuffer(doc));
}

(async () => {
  await buildTestCases();
  await buildBugs().catch((e) => console.log("BUG SHEET NOT WRITTEN (" + e.code + "): close it in Excel and run again"));
  await buildDoc();
  console.log(`Built ${tcs.length} TCs, ${bugs.length} bugs ->`, OUTDIR);
  for (const b of bugs) console.log(b.defectId, b.id, b.severity, '|', b.title, '|', b.actual.slice(0, 160));
})().catch((e) => { console.error(e); process.exit(1); });
