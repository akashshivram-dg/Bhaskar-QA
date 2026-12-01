// Shared data layer for the report builders (build-reports.js, build-execution-report.js).
// Reads ../results/results.jsonl, keeps the latest row per TC ID, merges the bug write-ups from results/*-bugs.json,
// and assigns defect IDs (BUG_<prefix>_nnn) in one fixed order, so every report shows the same defect ID for a case.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RES = path.join(ROOT, 'results');

// Requirement references per test case, taken from BRD.docx: requirement-map.js plus any requirement-map-*.js
const REQ = Object.assign({}, ...fs.readdirSync(__dirname).filter((f) => /^requirement-map.*\.js$/.test(f)).sort().map((f) => require('./' + f)));

const prefixOf = (id) => String(id).split('_')[1] || 'GEN';
const order = (id) => ({ TBO: 0, INV: 1 }[prefixOf(id)] ?? 2);
// Page-wise suites set t.page; pages are kept in journey order.
const PAGE_ORDER = ['Registration', 'Login', 'Persona Selection', 'Dashboard', 'Profile – Edit and Save'];
const pageIdx = (t) => (t.page ? (PAGE_ORDER.indexOf(t.page) + 1 || 99) : 0);
const compare = (a, b) => order(a.id) - order(b.id) || pageIdx(a) - pageIdx(b) || a.id.localeCompare(b.id);

// Execution date in India time (results.jsonl stores UTC timestamps).
const IST_MS = 330 * 60000;
const day = (iso) => { const ms = Date.parse(iso || ''); return Number.isNaN(ms) ? String(iso || '').slice(0, 10) : new Date(ms + IST_MS).toISOString().slice(0, 10); };
const time = (iso) => { const ms = Date.parse(iso || ''); return Number.isNaN(ms) ? '' : new Date(ms + IST_MS).toISOString().slice(11, 16); };
const dateRange = (list) => { const d = [...new Set(list.map((t) => day(t.executedAt)).filter(Boolean))].sort(); return d.length > 1 ? `${d[0]} to ${d[d.length - 1]}` : d[0] || ''; };

// Every executed row, oldest first (one line per run of a case).
function allRuns() {
  return fs.readFileSync(path.join(RES, 'results.jsonl'), 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
}

// Latest row per TC ID with bug write-ups merged and defect IDs assigned; sorted in report order.
function latestResults() {
  const byId = new Map(allRuns().map((r) => [r.id, r]));
  // Bug write-ups kept outside results.jsonl (results/*-bugs.json: { "<TC ID>": { bugTitle, severity, bugDescription, impact, reproSteps, duplicateOf, ... } })
  // are merged into the latest row of each test case, so parallel test runs never have to rewrite results.jsonl.
  for (const f of fs.readdirSync(RES).filter((n) => /-bugs\.json$/.test(n)).sort()) {
    const map = JSON.parse(fs.readFileSync(path.join(RES, f), 'utf8'));
    for (const [id, extra] of Object.entries(map)) if (byId.has(id)) byId.set(id, { ...byId.get(id), ...extra });
  }
  const tcs = [...byId.values()].sort(compare);
  // Each failed case gets a defect ID, except failures marked duplicateOf another TC: they keep Fail status but point
  // to that TC's defect ID and are not logged as a separate bug.
  const bugN = {};
  for (const t of tcs) if (t.status === 'Fail' && !t.duplicateOf) { const pre = `BUG_${prefixOf(t.id)}_`; bugN[pre] = (bugN[pre] || 0) + 1; t.defectId = pre + String(bugN[pre]).padStart(3, '0'); }
  const tcById = new Map(tcs.map((t) => [t.id, t]));
  for (const t of tcs) if (t.status === 'Fail' && t.duplicateOf) {
    const p = tcById.get(t.duplicateOf);
    t.defectId = (p && p.defectId) || '';
    t.remarks = [t.remarks, `Same defect as ${t.duplicateOf}${t.defectId ? ` (${t.defectId})` : ''} – not logged as a separate bug.`].filter(Boolean).join('\n');
  }
  return tcs;
}
const isLoggedBug = (t) => t.status === 'Fail' && !t.duplicateOf;

// ---- the 26 test case columns (same values in every report)
// The first suites (TC_TBO_*, TC_INV_*) carry no module / journey / screen fields; they are derived from the functional area.
const isLegacy = (t) => ['TBO', 'INV'].includes(prefixOf(t.id));
const legacyJourney = (a) => (/^Investor – After/.test(a) ? 'Add Individual Investor → Submit → Dashboard / Manage Personas / Edit'
  : /^Investor/.test(a) ? 'Dashboard → Manage Personas → Add → Individual Investor (Select → Basic information → Details) → Submit'
  : /Edit Profile/.test(a) ? 'Publish → Dashboard → Edit Profile / Edit Traditional Business Owner'
  : /Manage Personas/.test(a) ? 'Publish → Dashboard → Manage Personas'
  : /^Dashboard/.test(a) ? 'Save & Publish → Dashboard (post-onboarding)'
  : /Persona Selection/.test(a) ? 'Register → Choose Persona (Step 2 of 4)'
  : /Contact Card/.test(a) ? 'Choose Persona → Contact Card (Step 3 of 4)'
  : 'Contact Card → Persona Details (Step 4 of 4) → Save & Publish');
const legacyScreen = (a) => (/^Investor – After/.test(a) ? 'Web (Desktop) – Dashboard /profile/dashboard; Manage Personas; Edit /profile/manage-personas/add?role=IndividualInvestor'
  : /^Investor/.test(a) ? 'Web (Desktop) – Add to your profile  /profile/manage-personas/add (Individual Investor)'
  : /Edit Profile/.test(a) ? 'Web (Desktop) – Edit Profile /profile/sih-profile; Edit TBO /profile/manage-personas/add?role=TradBizOwner'
  : /Manage Personas/.test(a) ? 'Web (Desktop) – Manage Personas  /profile/manage-personas'
  : /^Dashboard/.test(a) ? 'Web (Desktop) – Dashboard  /profile/dashboard'
  : /Persona Selection/.test(a) ? 'Web (Desktop) – Choose your persona  /register/account-type'
  : /Contact Card/.test(a) ? 'Web (Desktop) – Basic user information  /register/basic-information?role=TradBizOwner'
  : 'Web (Desktop) – Public Profile Details  /register/complete-profile?role=TradBizOwner');
const moduleOf = (t) => t.module || (isLegacy(t) ? 'Onboarding – Individual: Traditional Business Owner' : `${prefixOf(t.id)} module`);
const personaOf = (t) => t.persona || (isLegacy(t) ? 'Individual – Traditional Business Owner' : '-');
const journeyOf = (t) => t.journeyText || (isLegacy(t) ? legacyJourney(t.area) : t.area);
const screenOf = (t) => t.screenName || (isLegacy(t) ? legacyScreen(t.area) : 'Web (Desktop) – SIT');
const ref = (t) => REQ[t.id] || {};
const LLD = 'No LLD in BRD';
const prioMap = { Critical: 'P1 – Critical', High: 'P2 – High', Medium: 'P3 – Medium', Low: 'P4 – Low' };
const steps = (s) => (Array.isArray(s) ? s.map((x, i) => `${i + 1}. ${x}`).join('\n') : s || '');

// Page of a test case. The page-wise suites (TC_E2E_*) set t.page; the earlier suites are mapped from their functional area.
// "Persona Selection" covers the onboarding steps after sign-up (Choose Persona, Contact Card, Entity / Persona Details),
// as in the end-to-end task.
const AREA_PAGE = {
  'Sign-up – Organisation': 'Registration',
  'Persona Selection': 'Persona Selection', 'Contact Card': 'Persona Selection', 'Persona Details': 'Persona Selection',
  'Persona Details – Contact': 'Persona Selection', 'Persona Details – Profile': 'Persona Selection',
  'Choose Persona – Organisation': 'Persona Selection', 'Contact Card – Organisation': 'Persona Selection',
  'Entity Details': 'Persona Selection', 'Persona Details – Startup': 'Persona Selection',
  'Dashboard': 'Dashboard', 'After Submit': 'Dashboard', 'Investor – After Submit': 'Dashboard',
  'Dashboard – Edit Profile': 'Profile – Edit and Save',
  'Dashboard – Manage Personas': 'Manage Personas', 'Investor – Add Persona': 'Manage Personas', 'Investor – Details': 'Manage Personas',
  'Database checks': 'Database checks',
};
const PAGES = [...PAGE_ORDER, 'Manage Personas', 'Database checks'];
const pageOf = (t) => t.page || AREA_PAGE[t.area] || t.area || 'Other';
const pageRank = (p) => (PAGES.indexOf(p) + 1 || 99);
const SUITE_ORDER = ['TBO', 'INV', 'ORG', 'E2E'];
const suiteRank = (id) => (SUITE_ORDER.indexOf(prefixOf(id)) + 1 || 99);
// module → page → TC ID: the order used by the date-wise reports
const comparePageWise = (a, b) => suiteRank(a.id) - suiteRank(b.id) || pageRank(pageOf(a)) - pageRank(pageOf(b)) || a.id.localeCompare(b.id);

const COLUMNS = [
  ['TC ID', 14], ['Module', 22], ['Functional Area', 20], ['Journey Mapping', 26], ['Test Case Title', 40], ['Pre-conditions', 36],
  ['Test Data', 30], ['Test Steps', 45], ['Expected Result', 40], ['Priority', 12], ['Test Type', 11], ['Persona / Role', 22],
  ['Channel / Screen', 30], ['RFP Ref', 10], ['SRS v0.9 Ref', 11], ['LLD Ref', 10], ['Decision Ref', 11], ['Change', 9],
  ['Original TC ID', 12], ['Actual Result', 45], ['Status', 9], ['Defect ID', 13], ['Defect Severity', 11], ['Executed By', 16],
  ['Execution Date', 12], ['Remarks', 30],
];
const columnValues = (t) => [
  t.id, moduleOf(t), t.area, (ref(t).j ? ref(t).j + ' · ' : '') + journeyOf(t), t.title, t.pre, t.data, steps(t.steps), t.expected, prioMap[t.priority] || t.priority,
  t.category || t.type, personaOf(t), screenOf(t), ref(t).rfp || 'Not in BRD', ref(t).srs || 'Not in BRD', LLD, ref(t).dec || 'None specific', 'New', '-',
  t.actual, t.status, t.defectId || '', t.status === 'Fail' ? t.severity : '', 'Playwright automation', day(t.executedAt),
  [t.remarks, ref(t).note && 'BRD: ' + ref(t).note.replace(/^BRD:?\s*/, ''), 'Evidence: ' + t.screenshot].filter(Boolean).join('\n'),
];

module.exports = {
  ROOT, RES, REQ, PAGE_ORDER, prefixOf, order, pageIdx, compare, day, time, dateRange, allRuns, latestResults, isLoggedBug,
  isLegacy, moduleOf, personaOf, journeyOf, screenOf, ref, LLD, prioMap, steps, COLUMNS, columnValues,
  PAGES, pageOf, pageRank, suiteRank, comparePageWise,
};
