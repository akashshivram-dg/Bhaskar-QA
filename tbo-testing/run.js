// Short commands to run the BHASKAR SIT tests from the VS Code terminal (PowerShell or Command Prompt).
// In the project folder type  .\bhaskar <command>   (bhaskar.cmd calls this file; "node tbo-testing/run.js <command>" also works).
// After every test run the reports are saved automatically in tbo-testing\execution-reports\<date>\ (see report-tools).
const fs = require('fs');
const path = require('path');
const { spawnSync, spawn } = require('child_process');

const ROOT = path.join(__dirname, '..'); // project folder (identity-address-playwright)
const CLI = path.join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js');
const CONFIG = 'tbo-testing/playwright.config.js';
const spec = (f) => `tbo-testing/tests/${f}`;
const E2E = ['e2e-registration.spec.js', 'e2e-login.spec.js', 'e2e-a-u1-chain.spec.js', 'e2e-persona.spec.js', 'e2e-dashboard-profile.spec.js'];
const SUITES = {
  e2e: { specs: E2E, what: 'all five end-to-end pages (Registration, Login, Persona Selection, Dashboard, Profile)' },
  registration: { specs: ['e2e-registration.spec.js'], what: 'Registration page (TC_E2E_REG_*)' },
  login: { specs: ['e2e-login.spec.js'], what: 'Login page (TC_E2E_LOG_*)' },
  persona: { specs: ['e2e-a-u1-chain.spec.js', 'e2e-persona.spec.js'], what: 'Persona Selection: Choose Persona, Contact Card, Persona Details (TC_E2E_PER_*)' },
  dashboard: { specs: ['e2e-dashboard-profile.spec.js'], what: 'Dashboard and Profile – Edit and Save (TC_E2E_DSH_*, TC_E2E_PRF_*)' },
  tbo: { specs: ['tbo.spec.js', 'dashboard.spec.js', 'investor.spec.js'], what: 'first Traditional Business Owner suite + Individual Investor (TC_TBO_*, TC_INV_*)' },
  org: { specs: ['organisation.spec.js'], what: 'Organisation registration (TC_ORG_*, about 30 minutes)' },
  allpersonas: { specs: ['all-personas.spec.js'], what: 'one Individual user with all seven personas added one by one (TC_PSN_*)' },
  scheme: { specs: ['scheme-80iac.spec.js', 'scheme-80iac-review.spec.js'], what: 'Scheme Management: startup side (Services + 80-IAC, 7 steps) and admin review, load time per step (TC_SCH_*)' },
  schemeadmin: { specs: ['scheme-80iac-review.spec.js'], what: 'Scheme Management admin review: Ops → Tax Exemptions → 80-IAC → screening → re-submission → documents → NRDC (TC_SCH_101+)' },
  // the main journey only: log-in → Services → 80-IAC → valid data in all 7 steps → Submit → status (about 10 minutes with --watch)
  schemejourney: { specs: ['scheme-80iac.spec.js'], what: 'Scheme Management main journey only: log-in → Services → 80-IAC → 7 steps → Submit → status (no error checks)',
    grep: ['001', '002', '003', '004', '013', '014', '015', '026', '035', '048', '055', '060', '067', '072', '075', '076', '077', '078', '079', '080'].map((n) => `TC_SCH_${n}`).join('|') },
};
SUITES.profile = SUITES.dashboard;
SUITES.all = { specs: [...E2E, ...SUITES.tbo.specs, ...SUITES.org.specs, ...SUITES.allpersonas.specs, ...SUITES.scheme.specs], what: 'every suite (takes a long time)' };
const ALL_SPECS = SUITES.all.specs;
const RUNS = path.join(__dirname, 'execution-reports');
const SCHEME_DIR = path.join(ROOT, 'Scheme Management');
const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

function help() {
  console.log(`
BHASKAR SIT – test commands (type them in the VS Code terminal, in the project folder)

  .\\bhaskar e2e                 ${SUITES.e2e.what}
  .\\bhaskar registration        ${SUITES.registration.what}
  .\\bhaskar login               ${SUITES.login.what}
  .\\bhaskar persona             ${SUITES.persona.what}
  .\\bhaskar dashboard           ${SUITES.dashboard.what}
  .\\bhaskar tbo                 ${SUITES.tbo.what}
  .\\bhaskar org                 ${SUITES.org.what}
  .\\bhaskar allpersonas         ${SUITES.allpersonas.what}
  .\\bhaskar scheme              ${SUITES.scheme.what}
  .\\bhaskar scheme --watch      the same in a visible browser – the load time of every step shows at the bottom left
  .\\bhaskar schemejourney --watch   only the main journey (log-in → 7 steps → Submit → status), visible, about 10 minutes
  .\\bhaskar schemeadmin --watch     ${SUITES.schemeadmin.what}
  .\\bhaskar all                 ${SUITES.all.what}
  .\\bhaskar test TC_E2E_LOG_001 TC_E2E_REG_028    only these test cases (any suite)

  Add  --watch       to see the browser while the test runs (slowed down)
  Add  --no-reports  to skip the automatic reports for that run
  Any other Playwright option is passed on, e.g.  .\\bhaskar login --timeout=120000

  .\\bhaskar today               open today's report folder  (tbo-testing\\execution-reports\\${today()})
  .\\bhaskar folder 2026-11-30   open the report folder of another date
  .\\bhaskar open                open the browser report (all dates, filters, screenshots)
  .\\bhaskar schemefolder        open the "Scheme Management" folder (test cases, bug sheet, bug document, load times)
  .\\bhaskar schemetoday         open today's date folder in "Scheme Management" (add a date: .\\bhaskar schemetoday 2026-12-06)
  .\\bhaskar loadtimes           open the load-time report of the Scheme Management runs in the browser
  .\\bhaskar reports             rebuild all reports (deliverables folder and today's folder)
  .\\bhaskar help                show this list

After every run the reports are saved in one folder per date:
  tbo-testing\\execution-reports\\<date>\\   test cases (Excel), bug sheet (Excel), bug document with screenshots (Word),
                                          Summary_<date>.txt, screenshots\\, runs\\<time>_<suite>\\ for each run
In Command Prompt you can leave out ".\\" (bhaskar e2e).
`);
}

const openPath = (p) => spawn('explorer.exe', [p], { detached: true, stdio: 'ignore' }).unref();
const node = (args, extraEnv = {}) => spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...extraEnv } }).status ?? 1;

function main(argv) {
  const [cmd = 'help', ...rest] = argv;
  const c = cmd.toLowerCase();
  if (['help', '-h', '--help', '/?'].includes(c)) return help(), 0;

  if (c === 'today' || c === 'folder') {
    const key = c === 'today' ? today() : rest[0];
    if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) { console.log('Give the date as YYYY-MM-DD, e.g. .\\bhaskar folder 2026-11-30'); return 1; }
    const dir = path.join(RUNS, key);
    if (!fs.existsSync(dir)) {
      const have = fs.existsSync(RUNS) ? fs.readdirSync(RUNS).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort() : [];
      console.log(`No reports for ${key} yet (they are created by the first test run of that day).${have.length ? `\nDate folders: ${have.join(', ')}` : ''}`);
      return 1;
    }
    console.log(`Opening ${path.relative(ROOT, dir)}`); openPath(dir); return 0;
  }
  if (c === 'schemefolder') { fs.mkdirSync(SCHEME_DIR, { recursive: true }); console.log(`Opening ${path.relative(ROOT, SCHEME_DIR)}`); openPath(SCHEME_DIR); return 0; }
  if (c === 'schemetoday') {
    const dir = path.join(SCHEME_DIR, rest[0] && /^\d{4}-\d{2}-\d{2}$/.test(rest[0]) ? rest[0] : today());
    if (!fs.existsSync(dir)) {
      const have = fs.existsSync(SCHEME_DIR) ? fs.readdirSync(SCHEME_DIR).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort() : [];
      console.log(`No Scheme Management reports for ${path.basename(dir)} yet.${have.length ? `\nDate folders: ${have.join(', ')}` : ''}`); return 1;
    }
    console.log(`Opening ${path.relative(ROOT, dir)}`); openPath(dir); return 0;
  }
  if (c === 'loadtimes') {
    const f = path.join(SCHEME_DIR, 'SCH_Load_Times.html');
    if (!fs.existsSync(f)) { console.log('No load-time report yet – run .\\bhaskar scheme first.'); return 1; }
    console.log(`Opening ${path.relative(ROOT, f)}`); openPath(f); return 0;
  }
  if (c === 'open') {
    const f = path.join(__dirname, 'deliverables', 'Execution_Report.html');
    if (!fs.existsSync(f)) { console.log('The browser report does not exist yet – run .\\bhaskar reports first.'); return 1; }
    console.log(`Opening ${path.relative(ROOT, f)}`); openPath(f); return 0;
  }
  if (c === 'reports') {
    const tools = path.join(__dirname, 'report-tools');
    let status = 0;
    for (const m of ['TBO', 'ORG', 'E2E']) status = node([path.join(tools, 'build-reports.js'), '--module', m]) || status;
    status = node([path.join(tools, 'build-execution-report.js')]) || status;
    status = node([path.join(tools, 'save-run-reports.js'), '--day', 'today']) || status;
    return status;
  }

  // test runs: our own flags, Playwright options (passed on), and words (test case IDs for "test")
  let specs; let grep = null; const pass = []; const env = {}; const words = [];
  const WITH_VALUE = ['-g', '--grep', '--grep-invert', '-j', '--workers', '--retries', '--repeat-each', '--project', '--timeout', '--max-failures'];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    // visible browser. Timed suites (Scheme Management) run at full speed so the load times stay exact, and pause 1.5 s
    // after every timed step so you can see it; other suites are slowed down (slow motion) instead.
    if (a === '--watch' || a === '--headed') {
      const timed = /^scheme/.test(c);
      env.HEADED = '1'; env.SLOWMO = process.env.SLOWMO || (timed ? '0' : '400'); env.STEP_PAUSE_MS = process.env.STEP_PAUSE_MS || (timed ? '1500' : '1000');
    }
    else if (a === '--no-reports') env.AUTO_REPORTS = '0';
    else if (WITH_VALUE.includes(a) && i + 1 < rest.length) pass.push(a, rest[++i]);
    else if (a.startsWith('-')) pass.push(a);
    else words.push(a);
  }
  if (c === 'test') {
    const ids = words.flatMap((w) => w.split(/[,\s]+/)).filter(Boolean);
    if (!ids.length) { console.log('Give one or more test case IDs, e.g. .\\bhaskar test TC_E2E_LOG_001 TC_E2E_REG_028'); return 1; }
    grep = ids.map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    specs = ALL_SPECS;
  } else if (SUITES[c]) {
    specs = SUITES[c].specs;
    if (SUITES[c].grep) grep = SUITES[c].grep;
    if (words.length) { console.log(`Unknown extra word(s): ${words.join(' ')}. For single test cases use: .\\bhaskar test <TC ID> ...`); return 1; }
  } else {
    console.log(`Unknown command "${cmd}".`); help(); return 1;
  }
  if (!fs.existsSync(CLI)) { console.log('Playwright is not installed – run: npm.cmd install'); return 1; }
  env.BHASKAR_CMD = `.\\bhaskar ${argv.join(' ')}`; // shown as the command in the run summaries
  const args = [CLI, 'test', '-c', CONFIG, ...specs.map(spec), ...(grep ? ['-g', grep] : []), ...pass];
  console.log(`Running: npx playwright ${args.slice(1).map((a) => (/[\s|]/.test(a) ? `"${a}"` : a)).join(' ')}${env.HEADED ? '   (browser visible, slowed down)' : ''}${env.AUTO_REPORTS === '0' ? '   (no reports)' : ''}\n`);
  return node(args, env);
}

process.exitCode = main(process.argv.slice(2));
