// Builds ONE Word document for the test user that holds all personas (TC_PSN_* suite, tests/all-personas.spec.js):
// login details (Startup India ID, e-mail, password, OTP), how to log in, every persona added one by one with its
// result and status, and the screenshots.   node tbo-testing/report-tools/build-user-doc.js
// The file contains the SIT test password, so it is git-ignored (tbo-testing/deliverables/Test_User_*).
const fs = require('fs');
const path = require('path');
const sizeOf = require('image-size');
const D = require('docx');
const R = require('./report-data');
const { PW, OTP, BASE } = require('../tests/lib');

const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, HeadingLevel, ShadingType, AlignmentType,
  PageOrientation, TableLayoutType, LevelFormat, Footer, PageNumber } = D;

const users = JSON.parse(fs.readFileSync(path.join(R.RES, 'psn-users.json'), 'utf8'));
const rows = R.latestResults().filter((t) => R.prefixOf(t.id) === 'PSN').sort((a, b) => a.id.localeCompare(b.id));
// the account the latest results belong to (testUser = "<ID> / <e-mail>"); psn-users.json may list earlier accounts too
const count = (u) => rows.filter((t) => String(t.testUser || '').includes(u.id)).length;
const user = [...users].sort((a, b) => count(b) - count(a))[0];
if (!user || !rows.length) { console.error('No TC_PSN results or psn-users.json yet – run tests/all-personas.spec.js first.'); process.exit(1); }

const PERSONAS = [
  ['Startup Founder / Entrepreneur', /startup founder|entrepreneur/i],
  ['Traditional Business Owner', /traditional business owner|tradbiz/i],
  ['Individual Investor', /individual investor|\binvestor\b/i],
  ['Mentor', /mentor/i],
  ['Enabler', /enabler/i],
  ['Explorer', /explorer/i],
  ['Student', /student/i],
];
const personaOf = (t) => { const s = `${t.personaName || ''} ${t.persona || ''}`; const p = PERSONAS.find(([, re]) => re.test(s)); return p ? p[0] : null; };
const day = (iso) => { const s = new Date(Date.parse(iso) + 330 * 60000).toISOString(); return `${s.slice(8, 10)}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+s.slice(5, 7) - 1]}-${s.slice(0, 4)}`; };

// ---- per persona: its test cases, the verification row (personaStatus / addedVia), result
const groups = PERSONAS.map(([name]) => {
  const list = rows.filter((t) => personaOf(t) === name);
  const check = [...list].reverse().find((t) => t.personaStatus !== undefined || t.addedVia !== undefined);
  const fails = list.filter((t) => t.status === 'Fail');
  const added = !!check && check.status === 'Pass';
  const draft = !!check && /draft/i.test(String(check.personaStatus || ''));
  const result = !list.length ? 'Not tested' : added ? 'Added' : draft ? 'Draft only – Submit refused' : 'Not added';
  return { name, list, check, added, result, fails, bugIds: [...new Set(fails.map((t) => t.defectId).filter(Boolean))],
    order: check ? rows.indexOf(check) : 999 };
}).sort((a, b) => a.order - b.order);
const general = rows.filter((t) => !personaOf(t));
const pass = rows.filter((t) => t.status === 'Pass').length;
const created = day(rows[0].executedAt);

// ---- docx helpers
const cell = (text, opt = {}) => new TableCell({
  width: opt.w ? { size: opt.w, type: WidthType.DXA } : undefined,
  shading: opt.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opt.fill } : undefined,
  margins: { top: 50, bottom: 50, left: 90, right: 90 },
  children: String(text ?? '').split('\n').map((line) => new Paragraph({ children: [new TextRun({ text: line, bold: !!opt.bold, color: opt.color, size: opt.size || 19, font: opt.mono ? 'Consolas' : 'Calibri' })] })),
});
const table = (widths, head, body) => new Table({
  layout: TableLayoutType.FIXED, width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths,
  rows: [
    ...(head ? [new TableRow({ tableHeader: true, children: head.map((h, i) => cell(h, { w: widths[i], bold: true, fill: '1F3864', color: 'FFFFFF' })) })] : []),
    ...body.map((r) => new TableRow({ children: r.map((v, i) => (v instanceof TableCell ? v : cell(v, { w: widths[i] }))) })),
  ],
});
const p = (text, opt = {}) => new Paragraph({ spacing: { before: 60, after: 80 }, children: [new TextRun({ text, ...opt })] });
const h1 = (t, color) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, color })] });
const h2 = (t, color) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, color })] });
const num = (t) => new Paragraph({ numbering: { reference: 'steps', level: 0 }, spacing: { after: 40 }, children: [new TextRun(t)] });
function img(file, maxW = 900) {
  const f = file && path.join(R.RES, file);
  if (!f || !fs.existsSync(f)) return p('(screenshot missing)', { italics: true });
  const buf = fs.readFileSync(f); const d = sizeOf(buf);
  const w = Math.min(maxW, d.width); const h = Math.round((d.height * w) / d.width);
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 80, after: 120 }, children: [new ImageRun({ type: 'png', data: buf, transformation: { width: w, height: h }, outline: { type: 'solidFill', solidFillType: 'rgb', value: 'FF0000' } })] });
}
const statusCell = (s, w) => cell(s, { w, bold: true, color: s === 'Pass' || s === 'Added' ? '006100' : 'C00000', fill: s === 'Pass' || s === 'Added' ? 'C6EFCE' : 'FFC7CE' });

// ---- content
const W = 15398; // usable width of a landscape A4 page (twips)
const children = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: 'BHASKAR SIT – Test user with all personas', bold: true })] }),
  p('Confidential – SIT test account (dummy data). This document contains the log-in password: do not share it outside the project. The file is not committed to git.', { color: 'C00000', bold: true }),

  h1('1. Login details'),
  table([3600, W - 3600], null, [
    ['Environment', `SIT – ${BASE}`],
    ['Account type', 'Individual'],
    ['Startup India ID', user.id || '(not shown)'],
    ['Log-in e-mail (user ID)', cell(user.email, { w: W - 3600, bold: true, mono: true })],
    ['Password', cell(PW, { w: W - 3600, bold: true, mono: true })],
    ['Mobile number', user.mobile ? `+91 ${user.mobile}` : '–'],
    ['Log-in OTP', `${OTP} (SIT static code – also used for the sign-up e-mail and mobile OTPs)`],
    ['Created', `${created} by the automated test TC_PSN suite (tbo-testing/tests/all-personas.spec.js)`],
  ]),
  h2('How to log in'),
  num(`Open ${BASE} and click "Login / Register" in the header.`),
  num('Enter the log-in e-mail and the password above, then click "Log in →".'),
  num(`On the OTP page enter ${OTP} and click "Log in".`),
  num('The dashboard opens; "My personas" lists every persona of this Startup India ID.'),
  p('Many failed log-ins in a row can lock the account on SIT ("Invalid username or password" with the correct details) – wait and try again later.', { italics: true, color: '595959' }),

  h1('2. Personas on this Startup India ID'),
  p(`Added one by one: the first at onboarding (Choose Persona → Contact Card → Persona Details), the others from the dashboard (Manage Personas → Add). Test cases: ${rows.length} · ${pass} pass · ${rows.length - pass} fail.`),
  table([500, 3300, 2100, 1300, 2900, 3398, 1900], ['#', 'Persona', 'Added via', 'Result', 'Status shown', 'Test cases', 'Bug ID'],
    groups.map((g, i) => [String(i + 1), g.name, (g.check && g.check.addedVia) || (g.list.length ? '–' : 'not tested'),
      statusCell(g.result, 1300),
      (g.check && g.check.personaStatus) || '–', g.list.map((t) => t.id).join(', ') || '–', g.bugIds.join(', ') || '–'])),
];

groups.forEach((g, i) => {
  children.push(h2(`2.${i + 1} ${g.name} – ${g.added ? `added${g.check && g.check.personaStatus ? ` (status "${g.check.personaStatus}")` : ''}` : g.result.toLowerCase()}`, g.list.length && !g.added ? 'C00000' : undefined));
  if (!g.list.length) { children.push(p('No test case was run for this persona.', { italics: true })); return; }
  children.push(table([2000, 6000, 1400, 1200, 4798], ['TC ID', 'Test case', 'Type', 'Status', 'Actual result'],
    g.list.map((t) => [t.id, t.title, t.category || t.type || '', statusCell(t.status, 1200), String(t.actual || '').slice(0, 400)])));
  for (const t of g.fails) {
    children.push(p(`${t.defectId || 'Fail'} – ${t.bugTitle || t.title}`, { bold: true, color: 'C00000' }));
    if (t.bugDescription) children.push(p(t.bugDescription));
    children.push(img(t.screenshot));
  }
  const shot = g.check || g.list[g.list.length - 1];
  if (!g.fails.includes(shot)) { children.push(p(`Screenshot – ${shot.id}: ${shot.title}`, { bold: true })); children.push(img(shot.screenshot)); }
});

if (general.length) {
  children.push(h1('3. Sign-up and the dashboard with all personas'));
  children.push(table([2000, 6000, 1400, 1200, 4798], ['TC ID', 'Test case', 'Type', 'Status', 'Actual result'],
    general.map((t) => [t.id, t.title, t.category || t.type || '', statusCell(t.status, 1200), String(t.actual || '').slice(0, 400)])));
  const last = [...general].reverse().find((t) => /all .*persona|personas? .*(listed|dashboard)/i.test(t.title)) || general[general.length - 1];
  children.push(p(`Screenshot – ${last.id}: ${last.title}`, { bold: true }));
  children.push(img(last.screenshot));
  // bugs found in these checks (other than the screenshot above)
  for (const t of general.filter((x) => x.status === 'Fail' && x !== last)) {
    children.push(p(`${t.defectId || 'Fail'} – ${t.bugTitle || t.title}`, { bold: true, color: 'C00000' }));
    if (t.bugDescription) children.push(p(t.bugDescription));
    children.push(img(t.screenshot));
  }
}

const doc = new Document({
  creator: 'QA – Playwright', title: 'BHASKAR SIT – Test user with all personas',
  styles: { default: { document: { run: { font: 'Calibri', size: 20 } }, title: { run: { size: 40, bold: true, color: '1F3864' } },
    heading1: { run: { size: 28, bold: true, color: '1F3864' }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true } },
    heading2: { run: { size: 23, bold: true, color: '1F3864' }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true } } } },
  numbering: { config: [{ reference: 'steps', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 280 } } } }] }] },
  sections: [{
    // docx swaps width and height for LANDSCAPE, so A4 portrait sizes are given (result: landscape)
    properties: { page: { size: { orientation: PageOrientation.LANDSCAPE, width: 11906, height: 16838 }, margin: { top: 720, bottom: 720, left: 720, right: 720 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ size: 16, color: '808080', children: ['Confidential – SIT test account · Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES] })] })] }) },
    children,
  }],
});

const OUT = path.join(R.ROOT, 'deliverables', `Test_User_Login_and_Personas_${String(user.id || 'user').replace(/[^A-Za-z0-9-]/g, '')}.docx`);
Packer.toBuffer(doc).then((buf) => {
  try { fs.writeFileSync(OUT, buf); console.log('written', OUT); }
  catch (e) { if (!['EBUSY', 'EPERM'].includes(e.code)) throw e; const alt = OUT.replace(/\.docx$/, '_v2.docx'); fs.writeFileSync(alt, buf); console.log('open in Word – written', alt); }
  for (const g of groups) console.log(`${g.name}: ${g.list.length ? (g.added ? 'added' : 'NOT added') : 'not tested'}${g.check && g.check.personaStatus ? ` · status "${g.check.personaStatus}"` : ''}${g.bugIds.length ? ` · ${g.bugIds.join(', ')}` : ''}`);
});
