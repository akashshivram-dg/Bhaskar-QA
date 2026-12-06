// Builds VS_Code_Commands/VS_Code_Execution_Commands.docx – every command of this framework explained for a beginner.
const fs = require('fs');
const path = require('path');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType } = require('docx');

const P = (t, o = {}) => new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: t, size: 22, ...o })] });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 120 }, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 80 }, children: [new TextRun(t)] });
const CODE = (t) => new Paragraph({ shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'EDEDED' }, spacing: { after: 120 }, children: [new TextRun({ text: t, font: 'Consolas', size: 21 })] });
const cell = (t, bold, fill) => new TableCell({ shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined, children: [new Paragraph({ children: [new TextRun({ text: t, bold, size: 20, font: bold ? undefined : undefined })] })] });
const table = (rows, hd = ['Command', 'What it does', 'When to use it']) => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ tableHeader: true, children: hd.map((h) => cell(h, true, 'D9E2F3')) }), ...rows.map((r) => new TableRow({ children: [new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: r[0], font: 'Consolas', size: 19 })] })] }), cell(r[1]), cell(r[2])] }))] });
/** One command block: title, command, explanation lines. */
const cmd = (title, command, ...lines) => [H2(title), CODE(command), ...lines.map((l) => P(l))];

const children = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun('BHASKAR SIT – VS Code Execution Commands')] }),
  P('This guide explains, step by step, how to run the automated tests of the Project_Testing framework from Visual Studio Code. No programming knowledge is needed: you type the commands into the VS Code terminal and press Enter.', { italics: true }),

  H1('1. What you need once (setup)'),
  ...cmd('Open the project in VS Code', 'File → Open Folder… → choose the "Project_Testing" folder', 'All commands below must be typed in a terminal whose folder is Project_Testing.'),
  ...cmd('Open the terminal', 'Terminal → New Terminal   (shortcut: Ctrl + `)', 'A panel opens at the bottom of VS Code. The text before the cursor shows the current folder; it must end with "Project_Testing". If not, type the command below.'),
  ...cmd('Go to the project folder', 'cd Project_Testing', '"cd" means "change directory". Use it when the terminal is in the parent folder.'),
  ...cmd('Check that Node.js is installed', 'node -v', 'Shows the Node.js version (for example v22.x). If you see "not recognized", install Node.js LTS from https://nodejs.org and reopen VS Code.'),
  ...cmd('Check npm', 'npm -v', 'npm is the package manager that comes with Node.js. It downloads the libraries the tests need.'),
  ...cmd('Create a project file (only for a brand-new project)', 'npm init -y', 'Creates package.json, the file that lists the libraries and the commands. Project_Testing already has one, so you normally do NOT need this.'),
  ...cmd('Install the libraries', 'npm install', 'Downloads everything listed in package.json (Playwright, Excel and Word writers, dotenv) into the node_modules folder. Run it once after copying the project, and again if package.json changes.'),
  ...cmd('Install the browsers', 'npx playwright install chromium', 'Downloads the Chromium browser that Playwright controls. "npx" runs a tool that was installed by npm. Run it once (and after a Playwright update).'),
  ...cmd('Create your settings file (.env)', 'copy .env.example .env', 'Makes a private copy of the settings template. Open .env and fill TEST_PASSWORD (shared password of the dummy accounts) and, when the dev team gives one, SAFE_TEST_MOBILES. .env is never uploaded to Git. Passwords are never written in the scripts.'),

  H1('2. Run the tests'),
  P('Every run opens a visible Chrome window so you can watch the test (the browser is "headed"). Each run creates a new, dated folder – earlier results are never overwritten:'),
  CODE('Execution_Reports/<YYYY-MM-DD>/RUN-<nn>_<HHMMSS>/'),
  table([
    ['npm test', 'Runs ALL test suites (registration, OTP, login, forgot password / login ID, persona, dashboard, sidebar, E2E) and builds all reports.', 'Full regression run.'],
    ['npm run test:e2e', 'Runs the end-to-end journeys (log-in → persona → dashboard → sidebar → log-out) for every persona.', 'Quick check that the main journeys still work.'],
    ['npm run test:registration', 'Registration page tests only.', 'After a change to sign-up.'],
    ['npm run test:otp', 'E-mail and mobile OTP tests (positive and negative).', 'After a change to OTP / verification.'],
    ['npm run test:login', 'Log-in, wrong password / OTP, log-out and session tests.', 'After a change to log-in.'],
    ['npm run test:forgot', 'Forgot Password and Forgot Login ID tests.', 'After a change to "Unable to Log in?".'],
    ['npm run test:persona', 'Persona selection and every Individual persona form.', 'After a change to personas.'],
    ['npm run test:dashboard', 'Dashboard tests.', 'After a change to the dashboard.'],
    ['npm run test:sidebar', 'Every sidebar item, submenus and access checks.', 'After a change to navigation.'],
    ['npm run test:headless', 'Same as npm test but WITHOUT a visible browser window (faster).', 'Long runs when you do not need to watch.'],
    ['npm run test:failed', 'Runs again only the tests that failed in the previous run (new run folder).', 'After a fix, to re-check failures.'],
  ]),
  P('Tip: to stop a run, click in the terminal and press Ctrl + C.'),

  H1('3. Headed and headless'),
  ...cmd('Visible browser (default)', 'npm test', 'HEADLESS=0 in .env means the browser window is shown. SLOW_MO=150 in .env slows every click by 150 ms so you can follow it; set SLOW_MO=0 for full speed.'),
  ...cmd('Hidden browser', 'npm run test:headless', 'Or set HEADLESS=1 in .env. Screenshots and reports are produced the same way.'),
  ...cmd('Any suite hidden', 'node run.js login --headless', 'run.js is the runner behind the npm commands. The first word is the suite name (all, e2e, registration, otp, login, forgot, persona, dashboard, sidebar, failed).'),

  H1('4. Run one file, one test or debug'),
  ...cmd('Run one test file', 'npx playwright test Automation_Scripts/tests/login.spec.js', 'Runs only that file. Results go into a new run folder. (Reports: run "npm run report" afterwards.)'),
  ...cmd('Run tests whose name matches', 'npx playwright test --grep "TC_LOG_002"', '--grep runs only the tests whose title contains the text – here one test case. Use --grep "Dashboard" for a group.'),
  ...cmd('See the list of tests without running them', 'npx playwright test --list', 'Shows every test case the framework knows.'),
  ...cmd('Debug step by step', 'npx playwright test Automation_Scripts/tests/login.spec.js --debug', 'Opens the Playwright Inspector: the test pauses before each step; press "Step over" to go on. Good for seeing exactly where a test stops.'),
  ...cmd('Debug with the PWDEBUG switch (PowerShell)', '$env:PWDEBUG=1; npx playwright test --grep "TC_LOG_001"', 'Same as --debug. Close the terminal (or run  $env:PWDEBUG=$null ) to switch it off again.'),
  ...cmd('Watch a test in the UI mode', 'npx playwright test --ui', 'Opens a window listing every test; click one to run it and see each step with a screenshot timeline.'),

  H1('5. Reports and screenshots'),
  ...cmd('Rebuild the reports of the latest run', 'npm run report', 'Recreates Test_Cases.xlsx, Bug_Report.xlsx, Bug_Documents and Execution_Report.html of the newest run folder (for example after adding a verified defect to Test_Data/known-defects.js).'),
  ...cmd('Open the execution report', 'start Execution_Reports\\<date>\\<run>\\Execution_Report.html', 'Opens the HTML summary in your browser: totals, every test with its status, actual result and screenshot. You can also right-click the file in VS Code → "Reveal in File Explorer" and double-click it.'),
  ...cmd('Open the Playwright HTML report', 'npx playwright show-report Execution_Reports\\<date>\\<run>\\Playwright_HTML_Report', 'Playwright\'s own report with timings, errors and (for failures) a trace you can replay.'),
  P('Screenshots: Execution_Reports/<date>/<run>/Screenshots/<page>/<TC ID>_<page>_<status>.png. E-mail addresses and mobile numbers are masked, password fields are blacked out, and the checked area is boxed in red.'),
  P('Statuses: Pass – ran and passed. Fail – ran and the result was not as expected (a Defect ID is given only for a verified defect; other failures are on the "Triage" sheet). Blocked – could not run safely (the reason is in Actual Result, for example "needs a safe test mobile range"). Not Executed – not part of this run.'),

  H1('6. Accounts and credentials'),
  ...cmd('Build the login credentials sheet', 'npm run credentials', 'Writes Login_Credentials/Login_Credentials.xlsx (User ID, persona, name, e-mail, mobile, password, status). The folder is git-ignored and the sheet is protected – keep it private, never attach it to reports.'),
  ...cmd('Inspect the application again', 'npm run inspect', 'Re-reads the live pages (fields, buttons, sidebar items) into Test_Data/app-map.json. The sidebar test cases are created from this file, so run it when the menu changes.'),
  ...cmd('Rebuild this document', 'npm run commands-doc', 'Writes this guide again into VS_Code_Commands/VS_Code_Execution_Commands.docx.'),

  H1('7. Safety rules built into the framework'),
  P('• The OTP used is the test OTP configured on SIT only (TEST_OTP in .env); OTPs and CAPTCHAs are never bypassed. The Forgot Login ID CAPTCHA is left to a person.'),
  P('• No mobile number that could belong to a real person is ever used. Without SAFE_TEST_MOBILES in .env, registration and mobile-OTP cases are reported Blocked.'),
  P('• Wrong password / wrong OTP is tried only once per dummy account (3 wrong OTPs lock an account for 30 minutes), and log-in OTPs are kept at least 42 seconds apart.'),
  P('• Passwords stay in .env (and the private Login_Credentials.xlsx); they never appear in scripts, screenshots, Excel or HTML reports.'),

  H1('8. Common problems'),
  table([
    ['"npm" is not recognized', 'Node.js is not installed or VS Code was open during the install.', 'Install Node.js LTS, then close and reopen VS Code.'],
    ['"Cannot find module"', 'Libraries not installed, or the terminal is not in Project_Testing.', 'cd Project_Testing, then npm install.'],
    ['"Executable doesn\'t exist"', 'Playwright browser not downloaded.', 'npx playwright install chromium'],
    ['Log-in failed for an account', 'TEST_PASSWORD in .env is empty or wrong, or the account is locked for 30 minutes.', 'Check .env; wait 30 minutes if locked.'],
    ['Many tests Blocked', 'A safe test mobile range is needed for registration / mobile OTP.', 'Ask the dev team; put the numbers in SAFE_TEST_MOBILES.'],
  ], ['Problem', 'Likely cause', 'What to do']),
];

(async () => {
  const dir = path.join(__dirname, '..', 'VS_Code_Commands'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'VS_Code_Execution_Commands.docx');
  fs.writeFileSync(file, await Packer.toBuffer(new Document({ creator: 'QA Automation', title: 'VS Code Execution Commands', sections: [{ children }] })));
  console.log('Written', path.relative(process.cwd(), file));
})();
