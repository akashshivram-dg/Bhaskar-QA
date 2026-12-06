// Builds deliverables/Test_Execution_Guide.docx: the terminal commands to run every test suite and build the reports.
//   node tbo-testing/report-tools/build-run-guide.js
const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel, ShadingType, BorderStyle, LevelFormat, AlignmentType, Footer, PageNumber } = require('docx');

const OUT = path.join(__dirname, '..', 'deliverables', 'Test_Execution_Guide.docx');
const CFG = 'npx.cmd playwright test -c tbo-testing/playwright.config.js';
const spec = (f) => `${CFG} tbo-testing/tests/${f}`;

const p = (text, opt = {}) => new Paragraph({ spacing: { before: 60, after: 100 }, ...opt.para, children: [new TextRun({ text, ...opt.run })] });
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const bullet = (t) => new Paragraph({ numbering: { reference: 'bullets', level: 0 }, spacing: { after: 60 }, children: [new TextRun(t)] });
// a command in a shaded box (one line, monospace)
const cmd = (text) => new Paragraph({
  spacing: { before: 60, after: 160 }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F2F2F2' },
  border: { left: { style: BorderStyle.SINGLE, size: 18, color: 'C4400D', space: 6 } },
  children: [new TextRun({ text, font: 'Consolas', size: 19 })],
});
const step = (label, command) => [p(label, { run: { bold: true } }), cmd(command)];

const cell = (text, w, opt = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA }, margins: { top: 60, bottom: 60, left: 100, right: 100 },
  shading: opt.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opt.fill } : undefined,
  children: [new Paragraph({ children: [new TextRun({ text, bold: !!opt.bold, color: opt.color, font: opt.mono ? 'Consolas' : 'Calibri', size: opt.mono ? 17 : 19 })] })],
});
const W = [2600, 6760];
const table = (rows) => new Table({
  width: { size: W[0] + W[1], type: WidthType.DXA }, columnWidths: W,
  rows: [new TableRow({ tableHeader: true, children: [cell('What it does', W[0], { bold: true, fill: '1F3864', color: 'FFFFFF' }), cell('Command', W[1], { bold: true, fill: '1F3864', color: 'FFFFFF' })] }),
    ...rows.map(([a, b]) => new TableRow({ children: [cell(a, W[0]), cell(b, W[1], { mono: true })] }))],
});

const children = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: 'BHASKAR SIT – Test Execution Guide', bold: true })] }),
  p('How to run every automated test suite from the VS Code terminal and where the reports are saved. All tests run against SIT (https://sit.bhaskardev.in) with Playwright.', { run: { italics: true } }),

  h1('1. Quick start in the VS Code terminal'),
  bullet('Open the project folder identity-address-playwright in VS Code, then Terminal → New Terminal. The terminal starts in the project folder.'),
  bullet('Type a short command and press Enter. In PowerShell keep the .\\ in front (.\\bhaskar e2e); in Command Prompt leave it out (bhaskar e2e).'),
  table([
    ['All five end-to-end pages', '.\\bhaskar e2e'],
    ['Registration page', '.\\bhaskar registration'],
    ['Login page', '.\\bhaskar login'],
    ['Persona Selection (Choose Persona, Contact Card, Persona Details)', '.\\bhaskar persona'],
    ['Dashboard and Profile – Edit and Save', '.\\bhaskar dashboard'],
    ['Only chosen test cases (any suite)', '.\\bhaskar test TC_E2E_LOG_001 TC_E2E_REG_028'],
    ['Watch the run in a visible browser, slowed down', '.\\bhaskar login --watch'],
    ['Run without saving reports', '.\\bhaskar login --no-reports'],
    ['First Traditional Business Owner suite + Individual Investor', '.\\bhaskar tbo'],
    ['Organisation registration (about 30 minutes)', '.\\bhaskar org'],
    ['One Individual user with all seven personas added one by one (TC_PSN)', '.\\bhaskar allpersonas'],
    ['Scheme Management – main journey with the 80-IAC Submit, visible browser, load time of every step', '.\\bhaskar schemejourney --watch'],
    ['Scheme Management – all test cases (Services + 80-IAC, positive and negative)', '.\\bhaskar scheme'],
    ['Open the Scheme Management folder / the load-time report', '.\\bhaskar schemefolder  ·  .\\bhaskar loadtimes'],
    ["Open today's report folder", '.\\bhaskar today'],
    ['Open the report folder of another date', '.\\bhaskar folder 2026-11-30'],
    ['Open the browser report (all dates, filters, screenshots)', '.\\bhaskar open'],
    ['Rebuild every report', '.\\bhaskar reports'],
    ['Show all commands', '.\\bhaskar help'],
  ]),
  p('Without typing: Terminal → Run Task… → choose a "BHASKAR: …" task (for example "BHASKAR: Login page" or "BHASKAR: Run test cases by ID"). To stop a run, press Ctrl+C in the terminal.'),

  h2('After every run: one folder per date'),
  p('Each run saves its reports automatically in tbo-testing\\execution-reports\\<date>\\ (India time, for example 2026-12-01). The terminal shows the folder at the end of the run. In the date folder:'),
  bullet('<suite>_Test_Cases_<date>.xlsx – every test case run that day (its last run that day), 26 columns + Summary sheet'),
  bullet('<suite>_Bug_Report_<date>.xlsx – bug sheet of that day'),
  bullet('<suite>_Bug_Report_<date>.docx – bug document: issue, impact, steps to reproduce and the red-boxed screenshot of each bug'),
  bullet('Summary_<date>.txt – pass / fail per page, the bugs, and every run of the day with its time and command'),
  bullet('screenshots\\ – the latest screenshot of each test case run that day'),
  bullet('runs\\<time>_<suite>\\ – each run on its own: its test cases, bug sheet, bug document and Run_Summary.txt'),
  p('<suite> is E2E, TBO or ORG. The reports in tbo-testing\\deliverables\\ (all dates together) are refreshed after every run as well.'),

  h1('2. Before you start'),
  bullet('Close the Excel and Word reports before a run; a report that is open is saved as a "_v2" copy instead.'),
  bullet('Do not run a suite while an automated agent is running the same suite (same test users and results file).'),
  bullet('All OTPs on SIT use the static code 448844. Test-user passwords are in tbo-testing/tests/lib.js (PW).'),
  bullet('If you type the long Playwright commands below yourself, use npx.cmd, not npx – PowerShell on this PC blocks the npx script.'),
  ...step('Go to the project folder (only needed outside VS Code):', 'cd C:\\Users\\akash.shivram\\Downloads\\identity-address-playwright'),

  h1('3. End-to-end functional testing – long commands'),
  ...step('Registration page:', spec('e2e-registration.spec.js')),
  ...step('Login page:', spec('e2e-login.spec.js')),
  ...step('Persona Selection – main user journey (Traditional Business Owner → Contact Card → Persona Details → Submit):', spec('e2e-a-u1-chain.spec.js')),
  ...step('Persona Selection – in depth (all fields, positive / negative / boundary / validation):', spec('e2e-persona.spec.js')),
  ...step('Dashboard and Profile – Edit and Save:', spec('e2e-dashboard-profile.spec.js')),
  ...step('All end-to-end pages in one run:', `${CFG} tbo-testing/tests/e2e-registration.spec.js tbo-testing/tests/e2e-login.spec.js tbo-testing/tests/e2e-a-u1-chain.spec.js tbo-testing/tests/e2e-persona.spec.js tbo-testing/tests/e2e-dashboard-profile.spec.js`),
  p('The reports are rebuilt automatically after every run; the build commands below are only needed to rebuild them by hand (.\\bhaskar reports does all of them).', { run: { italics: true } }),
  ...step('Build the page-wise test case document, Excel test cases, bug sheet and bug document (E2E_*):', 'node tbo-testing/report-tools/build-reports.js --module E2E'),
  ...step('Build the date-wise execution report for every suite – Excel (Execution_Report_Datewise.xlsx), All_Test_Cases.xlsx and the browser view (Execution_Report.html):', 'node tbo-testing/report-tools/build-execution-report.js'),

  h1('4. Earlier test suites – long commands'),
  ...step('Traditional Business Owner onboarding (TC_TBO_001–063):', spec('tbo.spec.js')),
  ...step('Dashboard, Edit Profile, Manage Personas (TC_TBO_064–080):', spec('dashboard.spec.js')),
  ...step('Individual Investor added to the same login (TC_INV):', spec('investor.spec.js')),
  ...step('Build the TBO + Investor reports (TBO_*):', 'node tbo-testing/report-tools/build-reports.js'),
  ...step('Register as an Organisation (TC_ORG, about 30 minutes):', spec('organisation.spec.js')),
  ...step('Build the Organisation reports (ORG_*):', 'node tbo-testing/report-tools/build-reports.js --module ORG'),

  h1('5. Useful options'),
  ...step('Run a single test case with the long command – put its ID after -g (example):', `${spec('e2e-login.spec.js')} -g "TC_E2E_LOG_009"`),
  ...step('Visible, slowed-down browser for the long commands (back to hidden: Remove-Item Env:HEADED, Env:SLOWMO):', "$env:HEADED='1'; $env:SLOWMO='400'"),
  ...step('Skip the automatic reports for the next runs (switch back on: Remove-Item Env:AUTO_REPORTS):', "$env:AUTO_REPORTS='0'"),
  ...step('Save the reports of a run by hand, for every result recorded since a time (India time):', 'node tbo-testing/report-tools/save-run-reports.js --since "2026-12-01 11:30"'),
  ...step("Rebuild the documents of today's date folder:", 'node tbo-testing/report-tools/save-run-reports.js --day today'),
  p('If you add your own --reporter option to a test command, add the auto-save reporter too: --reporter=list,./tbo-testing/report-tools/run-reporter.js'),
  ...step('Read-only database connection check (needs the .env file with the SIT database access):', 'node tbo-testing/db-tools/db-check.js'),
  ...step('Rebuild this guide:', 'node tbo-testing/report-tools/build-run-guide.js'),

  h1('6. Where to find the results'),
  table([
    ['Reports of each date: test cases, bug sheet, bug document with screenshots, Summary, screenshots, runs\\', 'tbo-testing\\execution-reports\\<date>\\'],
    ['Date-wise execution report, all suites (pass / fail per date and page, 26 columns)', 'tbo-testing\\deliverables\\Execution_Report_Datewise.xlsx'],
    ['All test cases in one sheet (26 columns)', 'tbo-testing\\deliverables\\All_Test_Cases.xlsx'],
    ['Scheme Management: test cases, bug sheet, bug document, evidence, load times (SCH_*)', 'Scheme Management\\  (in the project folder)'],
    ['Log-in details and personas of the all-personas test user (contains the password; not in git). Rebuild: node tbo-testing/report-tools/build-user-doc.js', 'tbo-testing\\deliverables\\Test_User_Login_and_Personas_<ID>.docx'],
    ['Same report in the browser (filters, bugs, screenshot slideshow)', 'tbo-testing\\deliverables\\Execution_Report.html'],
    ['Test case documents and bug reports per suite (all dates)', 'tbo-testing\\deliverables\\'],
    ['Latest screenshots (red box = area under test)', 'tbo-testing\\results\\screenshots\\'],
    ['Raw results (one line per run; latest wins)', 'tbo-testing\\results\\results.jsonl'],
    ['Requirement document (IDR R1)', 'BRD.docx (searchable text: BRD.md)'],
  ]),

  h1('7. Good to know'),
  bullet('SIT limits sign-up OTP codes per network. After many sign-ups it answers "Too many codes" for several hours; registration cases that send an OTP fail until it clears.'),
  bullet('The Registration and Organisation suites sign up new test users on every run; single cases run with -g reuse the users saved from the last full run.'),
  bullet('Many log-ins in a row can lock a test account on the login page ("Invalid username or password" with correct details). The suites log in once and reuse the session.'),
  bullet('Persona Selection cases TC_E2E_PER_010–022 fail when re-run on account IN-1126-0001CL, because it already has a Traditional Business Owner draft – not a product change.'),
  bullet('The date folders in execution-reports keep each day as it was, so they are the execution history; the reports in deliverables always show the latest result of each test case.'),
  bullet('A full end-to-end run adds about 50 MB (mostly screenshots) to its date folder; delete old date folders when they are no longer needed. The folder is not committed to git.'),
  bullet('Execution dates are in India time (IST). A test case run several times on one day counts once (its last run that day); a case re-run on another day appears under both days.'),
];

const doc = new Document({
  creator: 'QA', title: 'BHASKAR SIT – Test Execution Guide',
  styles: {
    default: {
      document: { run: { font: 'Calibri', size: 21 } },
      title: { run: { font: 'Calibri', size: 44, bold: true, color: '1F3864' }, paragraph: { spacing: { before: 0, after: 160 } } },
      heading1: { run: { font: 'Calibri', size: 30, bold: true, color: '1F3864' }, paragraph: { spacing: { before: 320, after: 120 }, keepNext: true } },
      heading2: { run: { font: 'Calibri', size: 24, bold: true, color: 'C4400D' }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true } },
    },
  },
  numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ size: 16, color: '808080', children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES] })] })] }) },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log('written', OUT, buf.length, 'bytes'); });
