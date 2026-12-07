// Saves the reports of every test execution into ONE FOLDER PER DATE (India time):
//   tbo-testing/execution-reports/<YYYY-MM-DD>/
//     <M>_Test_Cases_<dd-Mon-yyyy>.xlsx   every test case run that day (its last run that day), 26 columns + Summary
//     <M>_Bug_Report_<dd-Mon-yyyy>.xlsx   bug sheet of that day
//     <M>_Bug_Report_<dd-Mon-yyyy>.docx   bug document: issue, impact, steps to reproduce, red-boxed screenshot per bug
//     Summary_<dd-Mon-yyyy>.txt           totals by page, bugs, and every run of the day (time, command, results)
//     screenshots\                        latest screenshot of each test case run that day
//     runs\<HH-MM-SS>_<suites>\           each run on its own: <M>_Test_Cases.xlsx, <M>_Bug_Report.xlsx/.docx, Run_Summary.txt
// M = suite: TBO (with Individual Investor), ORG or E2E. Afterwards the reports in deliverables/ are refreshed.
//
// Runs automatically after every Playwright run (report-tools/run-reporter.js). By hand:
//   node tbo-testing/report-tools/save-run-reports.js --since "2026-12-01 11:30" [--until "..."] [--label "<command>"] [--no-refresh]
//   node tbo-testing/report-tools/save-run-reports.js --day today       (rebuild the documents of a date folder only)
// A date folder shows the latest result of each test case; a case run again on a later day moves to that day's folder
// when that date folder is rebuilt by hand.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const D = require('./report-data');

const RUNS_DIR = path.join(D.ROOT, 'execution-reports');
const BUILD = path.join(__dirname, 'build-reports.js');
const BUILD_DATEWISE = path.join(__dirname, 'build-execution-report.js');
// suites that also keep their documents in their own folder of the project (TC prefix -> folder)
const MODULE_FOLDERS = { SCH: path.join(D.ROOT, '..', 'Scheme Management') };
const SUITES = ['TBO', 'ORG', 'E2E'];
const suiteOf = (id) => (['TBO', 'INV'].includes(D.prefixOf(id)) ? 'TBO' : D.prefixOf(id));
const suiteSort = (a, b) => (SUITES.indexOf(a) + 1 || 99) - (SUITES.indexOf(b) + 1 || 99);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const istIso = (ms) => new Date(ms + 330 * 60000).toISOString();
const dayLabel = (key) => `${key.slice(8, 10)}-${MONTHS[+key.slice(5, 7) - 1]}-${key.slice(0, 4)}`; // 2026-12-01 -> 01-Dec-2026
const istText = (ms) => { const s = istIso(ms); return `${dayLabel(s.slice(0, 10))} ${s.slice(11, 19)} IST`; };
const dayStart = (key) => Date.parse(`${key}T00:00:00+05:30`);
const duration = (ms) => { const s = Math.round(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`; };
const rel = (p) => path.relative(path.join(D.ROOT, '..'), p);
const TC_RE = /\bTC_[A-Z0-9]+(?:_[A-Z]+)?_\d{3}\b/;
const SEV = ['Critical', 'Major', 'Minor'];

function node(args) {
  const r = spawnSync(process.execPath, args, { cwd: D.ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`.trim() };
}
// builder messages worth passing on: a file that was open (saved as *_v2) or could not be written
const notes = (out) => out.split(/\r?\n/).filter((l) => /is open in (Word|Excel)|NOT WRITTEN/.test(l));
function build(args, label, lines) {
  const r = node([BUILD, ...args]);
  if (!r.ok) lines.push(`  ${label}: report build failed – ${r.out.split(/\r?\n/).slice(-2).join(' ')}`);
  lines.push(...notes(r.out).map((l) => `  ${l}`));
}

// counts for a list of latest-result rows
function tally(rows) {
  const pass = rows.filter((t) => t.status === 'Pass').length;
  const bugs = rows.filter((t) => t.loggedBug);
  return { n: rows.length, pass, fail: rows.length - pass, bugs, text: `${rows.length} test case(s) · ${pass} pass · ${rows.length - pass} fail · ${bugs.length} bug(s)` };
}
function byPage(rows) {
  const m = new Map();
  for (const t of rows) { const k = `${D.pageOf(t)} (${suiteOf(t.id)})`; const s = m.get(k) || { n: 0, p: 0 }; s.n++; if (t.status === 'Pass') s.p++; m.set(k, s); }
  return [...m.entries()].map(([k, s]) => `  ${k}: ${s.n} executed · ${s.p} pass · ${s.n - s.p} fail`);
}
const bugLines = (bugs) => (bugs.length ? ['Bugs:', ...bugs.map((b) => `  ${b.defectId} [${b.severity}] ${b.id} – ${b.bugTitle || b.title}`)] : ['Bugs: none']);
const sevText = (bugs) => (bugs.length ? ` (${SEV.map((s) => `${bugs.filter((b) => b.severity === s).length} ${s.toLowerCase()}`).join(', ')})` : '');

// rows (by test case id) with the latest result, the bug write-up and the defect ID
function withBugInfo(list) {
  const latest = new Map(D.latestResults().map((t) => [t.id, t]));
  return list.map((r) => {
    const l = latest.get(r.id);
    const t = l && l.executedAt === r.executedAt ? { ...l } : { ...r, defectId: r.status === 'Fail' && l && l.status === 'Fail' ? l.defectId : '' };
    t.loggedBug = r.status === 'Fail' && !!l && D.isLoggedBug(l);
    return t;
  }).sort(D.comparePageWise);
}
// test cases run on one date: the last run of each that day
function dayRows(key) {
  const from = dayStart(key); const to = from + 24 * 3600e3;
  const last = new Map();
  for (const r of D.allRuns()) { const t = Date.parse(r.executedAt); if (t >= from && t < to) last.set(r.id, r); }
  return withBugInfo([...last.values()]);
}

const logFile = (dayDir) => path.join(dayDir, 'runs', 'runs-log.json');
const readLog = (dayDir) => { try { return JSON.parse(fs.readFileSync(logFile(dayDir), 'utf8')); } catch { return []; } };

// the documents of one date folder (all suites run that day) and its Summary_<date>.txt
function saveDayReports(key, lines = []) {
  const dayDir = path.join(RUNS_DIR, key);
  const rows = dayRows(key);
  if (!rows.length) { lines.push(`No test results recorded on ${dayLabel(key)}.`); return { dayDir: null, lines }; }
  fs.mkdirSync(dayDir, { recursive: true });
  const suites = [...new Set(rows.map((t) => suiteOf(t.id)))].sort(suiteSort);
  for (const m of suites) build(['--module', m, '--since', new Date(dayStart(key)).toISOString(), '--out', dayDir, '--only', 'testcases,bugs,bugdoc', '--tag', dayLabel(key)], `${m} (day)`, lines);
  const s = tally(rows);
  const runs = readLog(dayDir);
  const files = fs.readdirSync(dayDir).filter((f) => /\.(xlsx|docx)$/.test(f) && !f.startsWith('~$')).sort(); // skip Office lock files
  const what = (f) => (/Test_Cases/.test(f) ? 'every test case run on this day (its last run), 26 columns + Summary' : /Bug_Report.*\.xlsx$/.test(f) ? 'bug sheet' : /Bug_Report.*\.docx$/.test(f) ? 'bug document with red-boxed screenshots' : '');
  const text = [
    `BHASKAR SIT – test executions on ${dayLabel(key)} (India time)`,
    `Updated: ${istText(Date.now())}`,
    '',
    `Test cases executed (last run of each on this day): ${s.text}${sevText(s.bugs)}`,
    '',
    'By page:', ...byPage(rows), '',
    ...bugLines(s.bugs), '',
    runs.length ? 'Runs on this day:' : 'Runs on this day: (none logged)',
    ...runs.flatMap((r) => [
      `  ${r.time}  ${r.suites.join('+')}  ${r.result}  → ${r.folder.replace(/\//g, '\\')}`,
      r.command ? `            ${r.command}` : null,
      ...(r.stopped || []).map((x) => `            stopped before recording a result: ${x}`),
    ].filter(Boolean)),
    '',
    'Files in this folder:',
    ...files.map((f) => `  ${f} – ${what(f)}`),
    '  screenshots\\ – latest screenshot of each test case run on this day (red box = area under test)',
    '  runs\\ – every run on its own: its test cases, bug sheet, bug document and Run_Summary.txt',
  ];
  fs.writeFileSync(path.join(dayDir, `Summary_${dayLabel(key)}.txt`), text.join('\r\n') + '\r\n');
  // suites with their own project folder (e.g. "Scheme Management") also get a date folder there
  for (const m of suites.filter((x) => MODULE_FOLDERS[x])) moduleDayReports(m, key, rows.filter((t) => suiteOf(t.id) === m), lines);
  return { dayDir, lines, tally: s, files };
}

const LOAD_TIMES = path.join(__dirname, 'build-load-times.js');
// <module folder>\<YYYY-MM-DD>\ : that day's test cases, bug sheet, bug document, evidence, load times, screenshots
function moduleDayReports(m, key, rows, lines) {
  const dir = path.join(MODULE_FOLDERS[m], key);
  fs.mkdirSync(path.join(dir, 'screenshots'), { recursive: true });
  build(['--module', m, '--since', new Date(dayStart(key)).toISOString(), '--out', dir, '--only', 'testcases,bugs,bugdoc,evidence', '--tag', dayLabel(key)], `${m} folder (day)`, lines);
  const t = node([LOAD_TIMES, '--suite', m, '--out', dir, '--day', key]);
  if (!t.ok) lines.push(`  ${m} load-time report (day): build failed`);
  let copied = 0;
  for (const r of rows) {
    const src = r.screenshot && path.join(D.RES, r.screenshot);
    if (src && fs.existsSync(src)) { fs.copyFileSync(src, path.join(dir, 'screenshots', path.basename(src))); copied++; }
  }
  const s = tally(rows);
  fs.writeFileSync(path.join(dir, `Summary_${dayLabel(key)}.txt`), [
    `BHASKAR SIT – ${path.basename(MODULE_FOLDERS[m])} – ${dayLabel(key)} (India time)`, `Updated: ${istText(Date.now())}`, '',
    `Test cases executed on this day (last run of each): ${s.text}${sevText(s.bugs)}`, '', 'By page:', ...byPage(rows), '', ...bugLines(s.bugs), '',
    'Files in this folder:',
    `  ${m}_Test_Cases_${dayLabel(key)}.xlsx – test cases (26 columns + Summary)`, `  ${m}_Bug_Report_${dayLabel(key)}.xlsx – bug sheet`,
    `  ${m}_Bug_Report_${dayLabel(key)}.docx – bug document with red-boxed screenshots`, `  ${m}_Test_Evidence_${dayLabel(key)}.docx – every test case with its screenshot`,
    `  ${m}_Load_Times.html / .xlsx – load time of every step on this day`, `  screenshots\\ – ${copied} screenshot(s)`, '  runs\\ – every run of this day on its own',
  ].join('\r\n') + '\r\n');
  return dir;
}

/**
 * Saves one run (called by run-reporter.js after every Playwright run).
 * @param {{since:number, until?:number, status?:string, command?:string, refresh?:boolean,
 *          tests?:{title:string, file:string, status:string, error?:string}[]}} o
 */
function saveRunReports(o) {
  const until = o.until || Date.now();
  const last = new Map(); // results recorded during this run (last row per test case)
  for (const r of D.allRuns()) { const t = Date.parse(r.executedAt); if (t >= o.since && t <= until + 5000) last.set(r.id, r); }
  const tests = o.tests || [];
  const stopped = tests.filter((t) => ['failed', 'timedOut', 'interrupted'].includes(t.status) && !last.has((t.title.match(TC_RE) || [])[0]));
  if (!last.size) return { dir: null, lines: ['No test results were recorded in this run – no reports saved.', ...stopped.map((t) => `  stopped: ${t.title} (${t.status}) ${t.error || ''}`)] };

  const suites = [...new Set([...last.keys()].map(suiteOf))].sort(suiteSort);
  const key = istIso(o.since).slice(0, 10);
  const dayDir = path.join(RUNS_DIR, key);
  const runName = `${istIso(o.since).slice(11, 19).replace(/:/g, '-')}_${suites.join('+')}`;
  const runDir = path.join(dayDir, 'runs', runName);
  fs.mkdirSync(runDir, { recursive: true });
  fs.mkdirSync(path.join(dayDir, 'screenshots'), { recursive: true });
  const lines = [];

  // 1. this run's own test cases, bug sheet and bug document
  for (const m of suites) build(['--module', m, '--since', new Date(o.since).toISOString(), '--out', runDir, '--only', 'testcases,bugs,bugdoc'], m, lines);
  // 2. this run's screenshots into the date folder (the live screenshots folder is overwritten by later runs)
  let copied = 0;
  for (const r of last.values()) {
    const src = r.screenshot && path.join(D.RES, r.screenshot);
    if (src && fs.existsSync(src)) { fs.copyFileSync(src, path.join(dayDir, 'screenshots', path.basename(src))); copied++; }
  }
  // 3. run summary + the date's run log
  const rows = withBugInfo([...last.values()]);
  const s = tally(rows);
  const files = fs.readdirSync(runDir).filter((f) => /\.(xlsx|docx)$/.test(f) && !f.startsWith('~$')).sort();
  const summary = [
    `BHASKAR SIT – test run ${dayLabel(key)} ${runName.slice(0, 8).replace(/-/g, ':')} (${suites.join(', ')})`,
    '',
    `Started:   ${istText(o.since)}`,
    `Finished:  ${istText(until)} (${duration(until - o.since)})`,
    o.command ? `Command:   ${o.command}` : null,
    o.status ? `Playwright run status: ${o.status}` : null,
    tests.length ? `Playwright tests: ${tests.length} (${tests.filter((t) => t.status === 'passed').length} completed, ${tests.filter((t) => t.status === 'skipped').length} skipped, ${stopped.length} stopped before recording a result)` : null,
    '',
    `Test cases executed: ${s.text}${sevText(s.bugs)}`,
    '',
    'By page:', ...byPage(rows), '',
    ...bugLines(s.bugs), '',
    stopped.length ? 'Stopped before recording a result (automation error – check the test, then run it again):' : 'Stopped before recording a result: none',
    ...stopped.map((t) => `  ${t.title} (${t.file}, ${t.status})${t.error ? ` – ${t.error}` : ''}`),
    '',
    'Files in this folder:',
    ...files.map((f) => `  ${f}`),
    `Screenshots of this run: ..\\..\\screenshots\\ (${copied} file(s))`,
  ].filter((l) => l !== null);
  fs.writeFileSync(path.join(runDir, 'Run_Summary.txt'), summary.join('\r\n') + '\r\n');
  const log = readLog(dayDir).filter((r) => r.folder !== `runs/${runName}`);
  log.push({ time: istIso(o.since).slice(11, 19), suites, folder: `runs/${runName}`, result: s.text, command: o.command || '',
    stopped: stopped.map((t) => `${t.title} (${t.status})`) });
  fs.writeFileSync(logFile(dayDir), JSON.stringify(log, null, 1));

  // 4. the date folder's documents (every test case run that day)
  const day = saveDayReports(key, lines);

  lines.unshift(`Reports saved in the date folder: ${rel(dayDir)}\\`,
    `  ${dayLabel(key)} so far: ${day.tally ? day.tally.text : '-'} · ${(day.files || []).join(', ')}`,
    `  this run: runs\\${runName}\\ – ${s.text}`);
  if (stopped.length) lines.push(`  ${stopped.length} test(s) stopped before recording a result – see Run_Summary.txt`);

  // 5. refresh the consolidated reports in deliverables/
  if (o.refresh !== false) {
    for (const m of suites) build(['--module', m], `deliverables ${m}`, lines);
    const r = node([BUILD_DATEWISE]);
    if (!r.ok) lines.push('  date-wise report: build failed');
    lines.push(...notes(r.out).map((l) => `  ${l}`));
    lines.push(`Deliverables refreshed: ${suites.map((m) => `${m}_*`).join(', ')}, Execution_Report_Datewise.xlsx, Execution_Report.html, All_Test_Cases.xlsx`);
  }
  // 6. suites with their own project folder (e.g. "Scheme Management"): the latest documents at the top of the folder,
  //    the date folder (built in step 4) and a folder for this run: <folder>\<YYYY-MM-DD>\runs\<HH-MM-SS>\
  for (const m of suites.filter((x) => MODULE_FOLDERS[x])) {
    const dir = MODULE_FOLDERS[m];
    build(['--module', m, '--out', dir], `${m} folder`, lines);
    const t = node([LOAD_TIMES, '--suite', m, '--out', dir]);
    if (!t.ok) lines.push(`  ${m} load-time report: build failed`);
    const mRun = path.join(dir, key, 'runs', istIso(o.since).slice(11, 19).replace(/:/g, '-'));
    fs.mkdirSync(mRun, { recursive: true });
    build(['--module', m, '--since', new Date(o.since).toISOString(), '--out', mRun, '--only', 'testcases,bugs,bugdoc'], `${m} folder (run)`, lines);
    node([LOAD_TIMES, '--suite', m, '--out', mRun, '--since', new Date(o.since).toISOString()]);
    fs.writeFileSync(path.join(mRun, 'Run_Summary.txt'), summary.join('\r\n').replace(/Screenshots of this run: .*$/m, `Screenshots of this run: ..\\..\\screenshots\\`) + '\r\n');
    lines.push(`${path.basename(dir)} folder updated: ${rel(path.join(dir, key))}\\ (this run: runs\\${path.basename(mRun)}\\) and the latest files at the top of ${rel(dir)}\\`);
  }
  return { dir: dayDir, runDir, lines, rows: s.n, bugs: s.bugs.length };
}

module.exports = { saveRunReports, saveDayReports, RUNS_DIR, dayLabel };

if (require.main === module) {
  const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
  // "2026-12-01 11:30" (no zone) is read as India time; ISO times with Z / offset are used as given
  const parse = (s) => (s ? Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s.trim().replace(' ', 'T')}+05:30`) : NaN);
  if (arg('--day')) {
    const key = arg('--day') === 'today' ? istIso(Date.now()).slice(0, 10) : arg('--day');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) { console.error('--day: use YYYY-MM-DD or today'); process.exit(1); }
    const r = saveDayReports(key);
    console.log(r.dayDir ? `Date folder updated: ${rel(r.dayDir)}\\ – ${r.tally.text}` : r.lines.join('\n'));
    if (r.dayDir && r.lines.length) console.log(r.lines.join('\n'));
  } else {
    const since = parse(arg('--since'));
    if (Number.isNaN(since)) { console.error('Usage: node save-run-reports.js --since "YYYY-MM-DD HH:MM[:SS]" [--until "..."] [--label "<command>"] [--no-refresh]\n       node save-run-reports.js --day YYYY-MM-DD|today'); process.exit(1); }
    const until = arg('--until') ? parse(arg('--until')) : Date.now();
    const r = saveRunReports({ since, until, command: arg('--label') || 'saved by hand: save-run-reports.js', refresh: !process.argv.includes('--no-refresh') });
    console.log(r.lines.join('\n'));
  }
}
