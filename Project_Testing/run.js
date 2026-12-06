// One command to run the suite from the VS Code terminal:  npm test   (or  node run.js <suite> [--headless])
// Suites: all, e2e, registration, otp, login, forgot, persona, dashboard, sidebar, failed.
// The browser opens in a visible window (use --headless or HEADLESS=1 to hide it). After the run the reports are built in
// Execution_Reports/<date>/<execution ID>/ : Test_Cases.xlsx, Bug_Report.xlsx, Execution_Report.html, Bug_Documents/, Screenshots/.
const path = require('path');
const { spawnSync } = require('child_process');
const runs = require('./report-tools/run-folder');

const SUITES = {
  registration: ['registration.spec.js'],
  otp: ['email-verification.spec.js', 'email-otp-negative.spec.js', 'mobile-verification.spec.js', 'mobile-otp-negative.spec.js'],
  login: ['login.spec.js'],
  forgot: ['forgot-password.spec.js', 'forgot-login-id.spec.js'],
  persona: ['persona-selection.spec.js', 'persona-forms.spec.js'],
  dashboard: ['dashboard.spec.js'],
  sidebar: ['sidebar.spec.js'],
  e2e: ['e2e-journey.spec.js'],
};
SUITES.all = [...SUITES.registration, ...SUITES.otp, ...SUITES.login, ...SUITES.forgot, ...SUITES.persona, ...SUITES.dashboard, ...SUITES.sidebar, ...SUITES.e2e];

const args = process.argv.slice(2); const suite = (args.find((a) => !a.startsWith('--')) || 'all').toLowerCase();
const headless = args.includes('--headless');
if (!SUITES[suite] && suite !== 'failed') { console.log(`Unknown suite "${suite}". Use one of: ${[...Object.keys(SUITES), 'failed'].join(', ')}`); process.exit(1); }

const prev = runs.latest();
const run = runs.create();
if (suite === 'failed') { // Playwright keeps the failed list in <outputDir>/.last-run.json – bring the previous run's list over
  const fs = require('fs'); const src = prev && path.join(prev, 'test-results', '.last-run.json');
  if (!src || !fs.existsSync(src)) { console.log('No earlier run with failed tests found.'); process.exit(0); }
  fs.mkdirSync(path.join(run.dir, 'test-results'), { recursive: true }); fs.copyFileSync(src, path.join(run.dir, 'test-results', '.last-run.json'));
}
console.log(`\nExecution ${run.date} / ${run.id}\nFolder   ${path.relative(process.cwd(), run.dir)}\nSuite    ${suite}${headless ? ' (headless)' : ' (browser window visible)'}\n`);
const cli = require.resolve('@playwright/test/cli');
const pwArgs = ['test', ...(suite === 'failed' ? ['--last-failed'] : SUITES[suite].map((f) => `Automation_Scripts/tests/${f}`))];
const r = spawnSync(process.execPath, [cli, ...pwArgs], { stdio: 'inherit', cwd: __dirname, env: { ...process.env, RUN_DIR: run.dir, RUN_SUITE: suite, ...(headless ? { HEADLESS: '1' } : {}) } });
const b = spawnSync(process.execPath, [path.join(__dirname, 'report-tools', 'build-run-reports.js'), run.dir], { stdio: 'inherit', cwd: __dirname });
process.exit(r.status || b.status || 0);
