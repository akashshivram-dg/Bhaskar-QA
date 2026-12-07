// @ts-check
/**
 * Scheme Management – ADMIN REVIEW of the Income Tax Exemption (80-IAC) application – TC_SCH_101 onwards.
 * SIT https://sit.bhaskardev.in:
 *   Super admin (shared SIT account, .env SCHEME_ADMIN_USER / SCHEME_ADMIN_PASS) – Ops → Tax Exemptions → 80-IAC tax exemption:
 *     Applications (queue), Dashboard, Reassign, Certificate cancellation, Reports, the application record and its actions.
 *   Startup OI-1226-0001HW (Rohit Sharma, Kaveri Robotics Private Limited, .env SCHEME_USER / SCHEME_PASS) – re-submission.
 * Only Kaveri Robotics' application P041226000009 is ever acted on; the other applications (Nilgiri, Sahyadri, BNC MOTORS)
 * are only viewed, and no bulk action is ever applied.
 *
 * Real actions – each exactly ONCE, state-aware (the review stage is read from the admin API before each of them, and an
 * action that is already done is skipped, so a re-run only verifies):
 *   1 admin "Incomplete" (screening)  2 startup corrects and re-submits  3 admin "Verify documents"  4 admin assigns NRDC
 *   SCH_REVIEW_DRYRUN=1  fills everything but stops before every real action (safe re-runs).
 * Negative cases run with EVERY non-GET request to SIT aborted (scheme-lib blockAll): nothing invalid reaches the server.
 * Downloads (exports, reports, documents) go to the temp folder, are checked and deleted at once – they hold other
 * startups' PAN, e-mail and mobile; result rows mask e-mail, PAN and mobile.
 * The load time of every screen change, tab, open and submit is measured with tests/step-timer.js and written into the
 * actual result of the matching case.
 *
 *   npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/scheme-80iac-review.spec.js
 *   $env:SCH_REVIEW_DRYRUN='1'; npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/scheme-80iac-review.spec.js
 */
const fs = require('fs');
const { test } = require('@playwright/test');
const A = require('./scheme-admin-lib');

const { S, L, T, KAVERI, URLS, API, q, sec, esc } = A;
const DRY = /^(1|true|yes)$/i.test(process.env.SCH_REVIEW_DRYRUN || '');
const REF = KAVERI.ref;
const OTHER_REASON = 'Please also confirm the company website given in Step 1 (QA test of the 80-IAC admin review).';

let B = null; // browser
let X = null; // admin { ctx, page, timer, relogins }
let SU = null; // startup { ctx, page, timer }
let blocker = null;

test.describe.configure({ timeout: 300_000 });
test.beforeAll(async ({ browser }) => { B = browser; A.listUsers(); });
test.afterAll(async () => {
  if (X) { await X.ctx.storageState({ path: A.ADMIN.auth }).catch(() => {}); await X.ctx.close().catch(() => {}); }
  if (SU) { await SU.ctx.storageState({ path: A.STARTUP.auth }).catch(() => {}); await SU.ctx.close().catch(() => {}); }
  X = null; SU = null; blocker = null;
});

async function admin() { if (!X) X = await A.openAdmin(B); return X; }
async function unblock() { if (blocker) { const b = blocker; blocker = null; await b.off().catch(() => {}); } }
async function block(page) { await unblock(); blocker = await S.blockAll(page); return blocker; }

/**
 * Runs an admin case with a valid session. When the session ends during the case (the shared super admin account was
 * signed in elsewhere), the admin logs in again and the case runs once more (cases with a real action re-read the stage
 * first, so nothing is done twice).
 */
async function adm(tc, body) {
  const x = await admin();
  await unblock();
  const relog = await A.ensureAdmin(x, tc);
  try { return await body(x, relog); } catch (e) {
    await unblock();
    const st = await A.sessionState(x.page);
    if (st.ok || /skip/i.test(String(e && e.message))) throw e;
    const why = await A.ensureAdmin(x, tc);
    return body(x, `${relog ? `${relog}; ` : ''}${why} – case repeated`);
  }
}

// ---------------------------------------------------------------------------------------------------- result rows
const Q_URL = '/admin/operations/tax-exemptions?tab=queue';
const PAGE_INFO = {
  'Admin – Log-in': { area: 'Admin – Log-in and access', journeyText: 'Admin portal /admin/operations/tax-exemptions → Keycloak log-in (realm bhaskar-admin) → 80-IAC tax exemption', screenName: `Web (Desktop) – Admin log-in auth-sit.bhaskardev.in (realm bhaskar-admin) → ${Q_URL}` },
  'Admin – Applications': { area: 'Admin – 80-IAC Applications (queue)', journeyText: 'Ops → Tax Exemptions → 80-IAC tax exemption → Applications tab: counts, search, filters, sorting, pages, exports, bulk action', screenName: `Web (Desktop) – 80-IAC tax exemption: Applications  ${Q_URL}` },
  'Admin – Dashboard': { area: 'Admin – 80-IAC Dashboard', journeyText: '80-IAC tax exemption → Dashboard tab: tiles, pending with, observations, certificates, IMB, summaries, date filter, downloads', screenName: 'Web (Desktop) – 80-IAC tax exemption: Dashboard  /admin/operations/tax-exemptions?tab=dashboard' },
  'Admin – Reassign': { area: 'Admin – 80-IAC Reassign', journeyText: '80-IAC tax exemption → Reassign tab: move the open cases of one user to another', screenName: 'Web (Desktop) – 80-IAC tax exemption: Reassign  /admin/operations/tax-exemptions?tab=reassign' },
  'Admin – Certificate cancellation': { area: 'Admin – 80-IAC Certificate cancellation', journeyText: '80-IAC tax exemption → Certificate cancellation tab: search a Certificate of Eligibility, open it', screenName: 'Web (Desktop) – 80-IAC tax exemption: Certificate cancellation  /admin/operations/tax-exemptions?tab=cancel' },
  'Admin – Reports': { area: 'Admin – 80-IAC Reports', journeyText: '80-IAC tax exemption → Reports tab: report type, format, dates, filters, columns → Download; Report history', screenName: 'Web (Desktop) – 80-IAC tax exemption: Reports  /admin/operations/tax-exemptions?tab=reports' },
  'Admin – Application record': { area: 'Admin – 80-IAC application record', journeyText: `Applications → "Open" on ${REF} → record: summary, application, documents, scorecard, recommendations, case thread, audit history`, screenName: `Web (Desktop) – 80-IAC application record  ${Q_URL}&ref=${REF}&id=…` },
  'Admin – Screening': { area: 'Admin – 80-IAC screening', journeyText: `Application record ${REF} → Screening: Verify documents / Incomplete / Reject / Archive → Submit`, screenName: `Web (Desktop) – 80-IAC application record: Screening  ${Q_URL}&ref=${REF}&id=…` },
  'Admin – Technical agency': { area: 'Admin – 80-IAC technical agency', journeyText: `Application record ${REF} → Assign to technical agency: NRDC / TIFAC, cut-off date, IMB meeting numbers → Go`, screenName: `Web (Desktop) – 80-IAC application record: Assign to technical agency  ${Q_URL}&ref=${REF}&id=…` },
  'Startup – Re-submission': { area: 'Startup – 80-IAC re-submission', journeyText: 'Startup log-in → side bar Services → Income Tax Exemption (80-IAC) → status (Incomplete, DPIIT reasons) → correct the application → Submit again', screenName: 'Web (Desktop) – 80-IAC status /recognition-apply/80-iac and application /recognition-apply/80-iac/apply' },
};
const stageText = (c) => (c ? `Kaveri Robotics' 80-IAC application ${REF} is ${c.statusLabel || c.status} (returned incomplete ${c.returnedCount || 0} times; review stage ${A.stageOf(c)})` : `Kaveri Robotics' 80-IAC application ${REF} not found`);
const PRE = {
  admin: (c) => `Super admin (${A.ADMIN.id}, shared SIT account) logged in to the admin portal (realm bhaskar-admin); ${stageText(c)}.`,
  startup: (c) => `Startup ${A.STARTUP.id} – ${A.STARTUP.name}, ${A.STARTUP.entity} (DPIIT recognised) logged in (saved session, or e-mail + password + OTP ${L.OTP}); ${stageText(c)}.`,
};
let LAST_CASE = null; // last admin view of Kaveri's case (for pre-conditions of the startup cases)

/**
 * Personal data on the screen (e-mail – also the log-in e-mail of the startup –, PAN, mobile) is masked in the page just
 * before the evidence screenshot; only the text shown is changed, nothing is saved.
 */
async function maskScreen(page) {
  await page.evaluate(() => {
    const RE = [[/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>'], [/\b[A-Z]{5}\d{4}[A-Z]\b/g, '<PAN>'], [/(?<![\d.])(\+?91[\s-]?)?[6-9]\d{9}(?![\d.])/g, '<mobile>']];
    const fix = (s) => RE.reduce((t, [re, r]) => t.replace(re, r), s);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) { const t = fix(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    for (const i of document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea')) { const v = fix(i.value || ''); if (v !== i.value) i.value = v; }
  }).catch(() => {});
}
/** One result row (lib.record): module, persona, page info, role / ID as test user, personal data masked (text and screen). */
async function R(page, o) {
  await maskScreen(page);
  const info = PAGE_INFO[o.page] || {};
  const who = o.who || 'admin';
  const { who: _w, relog, c, ...rest } = o;
  const remarks = [o.remarks, relog ? `Admin session re-established for this case: ${relog}.` : ''].filter(Boolean).join(' ');
  await L.record(page, {
    module: A.MODULE, persona: A.PERSONA[who] || o.persona, area: info.area, journeyText: info.journeyText, screenName: info.screenName,
    type: o.category, testUser: who === 'admin' ? `Super admin / ${A.ADMIN.id}` : who === 'startup' ? `Startup / ${A.STARTUP.id}` : 'No session (new browser)',
    pre: o.pre || (PRE[who] ? PRE[who](c || LAST_CASE) : '-'), ...rest,
    data: A.mask(o.data || '-'), expected: A.mask(o.expected), actual: A.mask(o.actual), remarks: remarks ? A.mask(remarks) : undefined,
  });
}

// ---------------------------------------------------------------------------------------------------- queue helpers
const main = (p) => p.locator('main');
const H1 = A.queueH1;
const tabLink = (p, name) => main(p).getByRole('link', { name, exact: true }).first();
const search = (p) => p.getByRole('searchbox', { name: 'Search applications' });
const applyBtn = (p) => p.getByRole('button', { name: 'Apply filters' });
const filtersBtn = (p) => main(p).getByRole('button', { name: 'Filters' }).first();
const bulkSel = (p) => p.getByRole('combobox', { name: 'Bulk action' });
const bulkApply = (p) => main(p).getByRole('button', { name: 'Apply', exact: true });
const rowsLoc = (p) => p.locator('main tbody tr');
const EMPTY = 'No applications match these filters.';
const isAppsGet = (r) => /\/80iac\/applications\?/.test(r.url()) && r.request().method() === 'GET';

/** Table rows as objects (empty-state row left out). */
async function queueRows(p) {
  const raw = await p.locator('main tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim())));
  return raw.filter((c) => c.length >= 8 && /^P\d+/.test(c[1])).map((c) => ({ ref: c[1], entity: c[2], state: c[3], applied: c[4], status: c[5], agency: c[6], imb: c[7] }));
}
/** "Total: 4 · Submitted: 3 · …" bar and the pager line. */
async function queueCounts(p) {
  const ls = await A.lines(main(p));
  const counts = {};
  for (const l of ls) { const m = l.match(/^([A-Z][A-Za-z ]+): (\d+)$/); if (m) counts[m[1]] = Number(m[2]); }
  const pager = ls.find((l) => /^Page \d+ of \d+ · \d+ applications?$/.test(l)) || '';
  return { counts, pager };
}
/** A screen opened by its address, timed and booked on the running test case. */
async function goTimed(x, name, url, ready) {
  const tc = (test.info().title.match(/^TC_SCH_\d+/) || [''])[0];
  return x.timer.step(name, () => x.page.goto(url), { ready, tc, soft: true });
}
/** Open the queue (direct address, timed) and wait for its rows or the empty state. */
async function openQueue(x) {
  await goTimed(x, 'Applications list (address)', URLS.queue, rowsLoc(x.page).first());
  await rowsLoc(x.page).first().waitFor({ timeout: 60000 });
  await A.settle(x.page, 800);
}
/** API answer of the queue for the given filters (page 1, 20 rows, open statuses unless given). */
async function apiQueue(p, f = {}) {
  const r = await A.get(p, API.apps(A.qs({ status: A.OPEN, ...f, page: f.page || 1, size: f.size || 20 })));
  return (r.json && { ...r.json, http: r.status }) || { rows: [], total: -1, counts: [], http: r.status };
}
const apiCounts = (j) => Object.fromEntries((j.counts || []).map((c) => [c.label, c.count]));
async function openFilters(p) {
  if ((await filtersBtn(p).getAttribute('aria-expanded')) !== 'true') await filtersBtn(p).click();
  await p.getByRole('checkbox', { name: 'Submitted', exact: true }).waitFor({ timeout: 15000 });
}
const STATUS_LABELS = ['Submitted', 'Under screening', 'Incomplete', 'Under technical evaluation', 'Under IMB consideration', 'Observation communicated', 'Deferred', 'On hold', 'Approved', 'Rejected', 'Expired', 'Cancelled', 'Archived'];
async function checkedStatuses(p) {
  const out = [];
  for (const s of STATUS_LABELS) if (await p.getByRole('checkbox', { name: s, exact: true }).isChecked().catch(() => false)) out.push(s);
  return out;
}
async function onlyStatuses(p, keep) {
  for (const s of STATUS_LABELS) { const c = p.getByRole('checkbox', { name: s, exact: true }); if ((await c.isChecked()) !== keep.includes(s)) await c.click(); }
}
/**
 * The list request STARTED BY the action (an earlier list request still in flight – e.g. from opening the page – is never
 * taken for it), its answer, and the counts bar showing that answer's total, so rows are read only after the refresh.
 */
async function listAfter(page, action) {
  const reqP = page.waitForRequest((q) => /\/80iac\/applications\?/.test(q.url()) && q.method() === 'GET', { timeout: 45000 }).catch(() => null);
  await action();
  const req = await reqP;
  const resp = req ? await req.response().catch(() => null) : null;
  const json = resp && resp.status() === 200 ? await resp.json().catch(() => null) : null;
  if (json && typeof json.total === 'number') await page.getByText(new RegExp(`^Total: ${json.total}$`)).first().waitFor({ timeout: 15000 }).catch(() => {});
  return { req, resp, json };
}
/** Click "Apply filters" (timed) and wait until the list shows the answer of this search. */
async function apply(x, tc, name = 'Apply filters → list') {
  let got = {};
  const m = await x.timer.step(name, async () => { got = await listAfter(x.page, () => applyBtn(x.page).click()); }, { ready: rowsLoc(x.page).first(), tc, soft: true });
  await x.page.waitForTimeout(300);
  return { m, resp: got.resp, json: got.json };
}
const refsOf = (rows) => rows.map((r) => r.ref);
const kaveriRow = (p) => p.locator('main tbody tr', { hasText: REF }).first();

// ---------------------------------------------------------------------------------------------------- record helpers
const recH2 = (p) => p.getByRole('heading', { name: new RegExp(`^${REF} · `) });
const scrSec = (p) => p.getByTestId('screening');
const agencySec = (p) => p.locator('section, div').filter({ has: p.getByRole('heading', { name: new RegExp(`^Assign to technical agency · ${REF}`) }) }).last();
/** Kaveri's record from the queue ("Open", timed). Returns the timer measurement. */
async function openRecord(x, tc, name = `Open ${REF} (Kaveri Robotics)`) {
  if (!(await kaveriRow(x.page).isVisible().catch(() => false))) {
    await x.timer.step('Applications list (address)', () => x.page.goto(URLS.queue), { ready: rowsLoc(x.page).first(), tc, soft: true });
    await search(x.page).fill(REF);
    await listAfter(x.page, () => applyBtn(x.page).click());
    await kaveriRow(x.page).waitFor({ timeout: 45000 });
  }
  const m = await x.timer.step(name, () => kaveriRow(x.page).getByRole('link', { name: 'Open' }).click(), { ready: x.page.getByRole('heading', { name: 'Audit history' }), tc, soft: true });
  await recH2(x.page).waitFor({ timeout: 30000 }).catch(() => {});
  await A.settle(x.page, 600);
  return m;
}
/** "Label value" pairs of the record summary (from the text of <main>). */
const valueAfter = (ls, label) => { const i = ls.indexOf(label); return i >= 0 ? ls[i + 1] || '' : ''; };

const HEADED = !!process.env.HEADED; // playwright.config: headless unless HEADED is set
/**
 * Opens a document link (target _blank) as a user does: a new tab with the PDF. A visible Chrome shows the PDF in that tab
 * – checked from the tab's own answer (address, HTTP 200, application/pdf, first bytes %PDF-); headless Chromium has no
 * PDF viewer and hands the inline PDF over as a file – checked from the file, which is deleted at once.
 * Returns { tab, ok, size, how }.
 */
async function openDoc(page, link) {
  const href = await link.getAttribute('href');
  const name = ((await link.innerText()) || '').trim();
  const popP = page.waitForEvent('popup', { timeout: 30000 }).catch(() => null);
  if (!HEADED) {
    const got = await A.download(page, () => link.click());
    const pop = await popP; if (pop) await pop.close().catch(() => {});
    return { tab: !!pop, ok: !!pop && !!got && got.name === name && got.head.startsWith('%PDF'), size: got ? got.size : 0,
      how: got ? `file ${got.name} received (${got.size} B, %PDF, deleted ${got.deleted})` : 'no file received' };
  }
  // the link answers 302 to a pre-signed address of SIT's media store; the tab's final answer is the PDF itself
  const fromHref = (req) => { for (let x = req; x; x = x.redirectedFrom()) if (x.url().includes(href)) return true; return false; };
  const respP = page.context().waitForEvent('response', { predicate: (r) => r.status() < 300 && fromHref(r.request()), timeout: 30000 }).catch(() => null);
  await link.click();
  const [pop, resp] = await Promise.all([popP, respP]);
  let inTab = false; // the new tab itself loaded the PDF (its own navigation, not a request of the record page)
  try { inTab = !!pop && !!resp && resp.request().isNavigationRequest() && resp.frame().page() === pop; } catch { inTab = false; }
  const hops = resp ? (() => { let n = 0; for (let x = resp.request().redirectedFrom(); x; x = x.redirectedFrom()) n += 1; return n; })() : 0;
  const type = resp ? resp.headers()['content-type'] || '' : '';
  let head = ''; let size = 0; let from = 'the tab\'s answer';
  // Chrome's PDF viewer hands Playwright its own small HTML wrapper as the body of the tab's answer, not the PDF bytes:
  // then the first bytes are read from the same document address (it answers with the same PDF)
  const body = resp ? await resp.body().catch(() => null) : null;
  if (body && body.subarray(0, 5).toString('latin1') === '%PDF-') { head = '%PDF-'; size = body.length; } else { const r = await A.get(page, href); head = r.head.slice(0, 5); size = r.size; from = 'the same address (the PDF viewer keeps the bytes to itself)'; }
  if (pop) await pop.close().catch(() => {}); // a PDF viewer tab never reports "load": closed as soon as the PDF has arrived
  const ok = inTab && resp.status() === 200 && /application\/pdf/.test(type) && head.startsWith('%PDF');
  return { tab: !!pop, ok, size, how: `PDF shown in the tab (${resp ? resp.status() : 'no answer'} ${type || '?'} after ${hops} redirect(s); ${head || '?'} read from ${from}, ${size} B)` };
}

// ============================================================================================================ ADMIN – LOG-IN AND ACCESS
let LOGIN = null; // result of the timed log-in of TC_SCH_101
test('TC_SCH_101 super admin log-in opens the 80-IAC tax exemption queue (every page timed)', async () => {
  test.setTimeout(240_000);
  const x = await admin();
  await x.ctx.clearCookies(); // a real log-in from the start (the saved session is replaced)
  let err = '';
  try { LOGIN = await A.adminLogin(x.page, x.timer, 'TC_SCH_101'); } catch (e) { err = String(e.message || e).split('\n')[0]; }
  await rowsLoc(x.page).first().waitFor({ timeout: 45000 }).catch(() => {});
  const st = await A.sessionState(x.page);
  const pass = !err && st.ok && /tax-exemptions/.test(x.page.url()) && (await H1(x.page).isVisible().catch(() => false));
  await R(x.page, {
    id: 'TC_SCH_101', page: 'Admin – Log-in', category: 'Positive', priority: 'Critical',
    title: 'Super admin logs in to the admin portal (Keycloak realm bhaskar-admin) and lands on "80-IAC tax exemption" (load time of every page)',
    pre: 'Super admin account of SIT (shared); browser without a session.',
    data: `E-mail and password from .env (${A.ADMIN.userVar} / ${A.ADMIN.passVar}); OTP ${L.OTP} if asked`,
    steps: [`Open https://sit.bhaskardev.in${Q_URL}`, 'The admin log-in page (Keycloak) opens', 'Enter the e-mail and the password, click "Log In"', 'Enter the OTP if it is asked for', 'Wait for "80-IAC tax exemption"'],
    expected: 'Log-in page "Login To BHASKAR Admin Portal" → (OTP) → "80-IAC tax exemption" with the Applications list; GET /admin/api/v1/auth/session 200. Every page ready within 3 s (Good) – up to 8 s is Slow.',
    actual: pass ? `Logged in: log-in page ${q(LOGIN.title)} (realm ${LOGIN.realm}) ready in ${sec(LOGIN.t.form)}; "Log In" → ${LOGIN.otp ? `OTP page, then queue in ${sec(LOGIN.t.otp)}` : `80-IAC tax exemption in ${sec(LOGIN.t.login)} (no OTP page)`}; session ${st.status}.`
      : `Not logged in: ${err || `session ${st.status} ${st.reason}`}; page ${x.page.url().replace(/\?.*/, '')}. ${x.timer.summary()}`,
    pass, severity: 'Critical', mark: [pass ? H1(x.page) : x.page.locator('body')], markLabel: pass ? '80-IAC tax exemption after log-in' : 'admin log-in failed',
  });
});

test('TC_SCH_102 admin log-in asks for a second factor (OTP) as the BRD requires for admins', async () => {
  test.skip(!LOGIN, 'needs the log-in of TC_SCH_101 in this run');
  const x = await admin();
  const pass = LOGIN.otp;
  await R(x.page, {
    id: 'TC_SCH_102', page: 'Admin – Log-in', category: 'Negative', priority: 'High',
    title: 'Admin portal log-in asks for the 6-digit OTP (second factor) after the password – MFA always on for admins',
    pre: 'Super admin account of SIT; browser without a session (log-in of TC_SCH_101).',
    data: `E-mail and password from .env (${A.ADMIN.userVar} / ${A.ADMIN.passVar})`,
    steps: ['Open the admin portal', 'Enter the admin e-mail and password, click "Log In"', 'Watch for the OTP page'],
    expected: 'UJ-IDR-23 step 4: "Admin sign-in: official e-mail, password, captcha, Sign in; then 6-digit OTP to mobile and e-mail" (BR-23-01 MFA always on, BR-SF04-11 admin two-factor cannot be switched off, RTM-0128).',
    actual: `Log-in page fields: ${LOGIN.fields || '-'}; captcha shown: ${LOGIN.captcha ? 'yes' : 'no'}; OTP page: ${LOGIN.otp ? 'yes' : 'no – "Log In" opened the 80-IAC queue directly after the password'}.`,
    pass, severity: 'Major', remarks: 'May be a SIT configuration (second factor switched off for testing) – DevOps / BA to confirm that admin MFA and captcha are on in UAT and production.',
    mark: [H1(x.page)], markLabel: pass ? 'OTP asked' : 'admin signed in without OTP',
  });
});

test('TC_SCH_103 admin pages and admin API without a session go to the admin log-in / answer 401', async () => {
  const ctx = await B.newContext({ viewport: { width: 1366, height: 900 } });
  await S.guard(ctx);
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH', journey: 'Admin review – 80-IAC' });
  const m = await timer.step('Admin page without a session → log-in page', () => page.goto(URLS.queue), { ready: A.KC.user(page), tc: 'TC_SCH_103', soft: true });
  const realm = (page.url().match(/realms\/([^/]+)/) || [])[1] || '';
  const api = await ctx.request.get(L.BASE + API.apps(), { failOnStatusCode: false });
  const body = (await api.text()).slice(0, 120);
  const rec = await ctx.request.get(L.BASE + API.app('845fd397-63e2-40f6-9ad0-dbb9d5cea4ee'), { failOnStatusCode: false });
  const pass = !m.error && realm === 'bhaskar-admin' && api.status() === 401 && rec.status() === 401 && !/Kaveri/.test(body);
  await R(page, {
    id: 'TC_SCH_103', page: 'Admin – Log-in', category: 'Negative', priority: 'High', who: 'none',
    title: 'Without a session the 80-IAC admin page goes to the admin log-in page and the admin API answers 401 (no data)',
    pre: 'New browser without any session.', data: '-',
    steps: [`Open https://sit.bhaskardev.in${Q_URL}`, 'GET /admin/api/v1/scm/admin/80iac/applications and /applications/{id} without cookies'],
    expected: 'Redirect to "Login To BHASKAR Admin Portal" (Keycloak realm bhaskar-admin); API 401 "Sign-in required"; no application data.',
    actual: `Landed on ${page.url().replace(/\?.*/, '')} (realm ${realm}) in ${sec(m)}; list API → ${api.status()} ${body}; record API → ${rec.status()}.`,
    pass, severity: 'Critical', mark: [A.KC.user(page)], markLabel: 'admin log-in instead of the queue',
  });
  await ctx.close();
});

test('TC_SCH_104 side bar Ops → Tax Exemptions → 80-IAC tax exemption opens the queue (each click timed)', async () => {
  await adm('TC_SCH_104', async (x, relog) => {
    const { page, timer } = x;
    const t = {};
    t.home = await timer.step('Admin home', () => page.goto(URLS.home), { ready: page.getByRole('button', { name: /^Ops$/ }).first(), tc: 'TC_SCH_104', soft: true });
    t.ops = await timer.step('Ops → OPERATIONS menu', () => page.getByRole('button', { name: /^Ops$/ }).first().click(), { ready: page.getByRole('heading', { name: 'OPERATIONS' }), tc: 'TC_SCH_104', soft: true });
    t.tax = await timer.step('Tax Exemptions → sub-menu', () => page.getByRole('button', { name: 'Tax Exemptions' }).first().click(), { ready: page.getByRole('link', { name: '80-IAC tax exemption', exact: true }).first(), tc: 'TC_SCH_104', soft: true });
    const menu = await page.getByRole('link', { name: /80-IAC|Certificate cancellation|Assign reviewers|Recommendation and scorecard|IMB meeting/ }).evaluateAll((a) => a.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    t.queue = await timer.step('80-IAC tax exemption → Applications', () => page.getByRole('link', { name: '80-IAC tax exemption', exact: true }).first().click(), { ready: rowsLoc(page).first(), tc: 'TC_SCH_104', soft: true });
    const crumbs = ((await page.locator('nav[aria-label*="readcrumb" i], ol').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    const pass = ['home', 'ops', 'tax', 'queue'].every((k) => t[k] && !t[k].error) && /tab=queue/.test(page.url()) && (await H1(page).isVisible());
    await R(page, {
      id: 'TC_SCH_104', page: 'Admin – Applications', category: 'Positive', priority: 'High', relog,
      title: 'Side bar "Ops" → "Tax Exemptions" → "80-IAC tax exemption" opens the Applications list (load time of each click)',
      steps: ['Open the admin home /admin', 'Click "Ops" in the left bar', 'Click "Tax Exemptions" in the OPERATIONS menu', 'Click "80-IAC tax exemption"'],
      expected: 'OPERATIONS menu → Tax Exemptions lists "80-IAC tax exemption" (and the related entries) → /admin/operations/tax-exemptions?tab=queue with heading "80-IAC tax exemption" and the list. Each screen ready within 3 s.',
      actual: `Menu entries: ${menu.map(q).join(', ')}. Page ${page.url().replace(L.BASE, '')}; breadcrumb ${q(crumbs.slice(0, 80))}. Load time – admin home ${sec(t.home)}, OPERATIONS menu ${sec(t.ops)}, Tax Exemptions ${sec(t.tax)}, 80-IAC tax exemption list ${sec(t.queue)}.`,
      pass, severity: 'Major', mark: [page.getByRole('link', { name: '80-IAC tax exemption', exact: true }).first(), H1(page)], markLabel: 'Ops → Tax Exemptions → 80-IAC tax exemption',
    });
  });
});

test('TC_SCH_105 every Tax Exemptions menu entry opens a working screen', async () => {
  await adm('TC_SCH_105', async (x, relog) => {
    const { page } = x;
    await goTimed(x, 'Applications list (address)', URLS.queue, rowsLoc(page).first()); await rowsLoc(page).first().waitFor({ timeout: 45000 });
    if (!(await page.getByRole('link', { name: '80-IAC timers and data sharing (system)' }).isVisible().catch(() => false))) {
      await page.getByRole('button', { name: /^Ops$/ }).first().click().catch(() => {});
      await page.getByRole('button', { name: 'Tax Exemptions' }).first().click().catch(() => {});
    }
    const entries = await page.getByRole('link').evaluateAll((a) => a.filter((e) => /tax-exemptions/.test(e.getAttribute('href') || '') && e.closest('aside, nav')).map((e) => ({ name: e.innerText.replace(/\s+/g, ' ').trim(), href: e.getAttribute('href') })));
    const uniq = [...new Map(entries.filter((e) => e.name && !/^(Applications|Dashboard|Reassign|Reports)$/.test(e.name)).map((e) => [e.name, e])).values()];
    const res = [];
    for (const e of uniq) {
      const r = await page.context().request.get(L.BASE + e.href, { failOnStatusCode: false });
      let shows = '';
      if (/\/sih\//.test(e.href)) {
        await goTimed(x, `Menu entry: ${e.name.slice(0, 40)}`, L.BASE + e.href, page.locator('main h1, main h2').first()); await A.settle(page, 1200);
        shows = /This screen is not built yet/.test(await main(page).innerText().catch(() => '')) ? 'not built yet' : 'screen';
      } else shows = 'screen';
      res.push({ ...e, status: r.status(), shows });
    }
    const placeholders = res.filter((r) => r.shows !== 'screen');
    const sameUrl = Object.entries(res.reduce((a, r) => ((a[r.href] = (a[r.href] || []).concat(r.name)), a), {})).filter(([, n]) => n.length > 1);
    const evidence = placeholders.length ? page.getByText('This screen is not built yet.') : H1(page);
    if (placeholders.length && !(await evidence.isVisible().catch(() => false))) { await page.goto(L.BASE + placeholders[0].href); await A.settle(page, 1200); }
    await R(page, {
      id: 'TC_SCH_105', page: 'Admin – Applications', category: 'Negative', priority: 'Medium', relog,
      title: 'Every entry of the Ops → Tax Exemptions menu opens a working screen (no placeholder, no two entries on one address)',
      steps: ['Open Ops → Tax Exemptions', 'Open every entry of the sub-menu', 'Read what each screen shows'],
      expected: 'Each menu entry opens its own working screen; screens that are not part of the release are not offered in the menu.',
      actual: `${res.length} entries: ${res.map((r) => `${q(r.name)} → ${r.href.replace(/\?.*$/, '')} (${r.shows})`).join('; ')}. ${placeholders.length} show "No Record found. This screen is not built yet."${sameUrl.length ? `; ${sameUrl.map(([u, n]) => `${n.length} entries (${n.map(q).join(', ')}) open the same address ${u}`).join('; ')}` : ''}.`,
      pass: !placeholders.length && !sameUrl.length, severity: 'Minor',
      remarks: 'The admin reaches the agency assignment, scorecard and IMB functions inside the application record; the separate menu entries lead to empty SIH reference pages.',
      mark: [placeholders.length ? page.getByText('This screen is not built yet.') : H1(page)], markLabel: placeholders.length ? 'menu entry opens "not built yet"' : 'menu entries work',
    });
  });
});

// ============================================================================================================ ADMIN – APPLICATIONS
const EXPORT_NOTE = /Export columns: (.+?)\.?$/;
test('TC_SCH_106 Applications tab shows the tabs, counts, search, filters, exports, bulk action and the list columns', async () => {
  await adm('TC_SCH_106', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const tabs = await main(page).getByRole('link').evaluateAll((a) => a.filter((e) => /tab=(queue|dashboard|reassign|cancel|reports)$/.test(e.getAttribute('href') || '')).map((e) => e.innerText.trim()));
    const cols = (await page.locator('main thead th').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
    const ph = await search(page).getAttribute('placeholder');
    const max = await search(page).getAttribute('maxlength');
    const bulk = (await bulkSel(page).locator('option').allInnerTexts()).map((s) => s.trim());
    const note = (await A.lines(main(page))).find((l) => /^Signed in as/.test(l)) || '';
    const { counts, pager } = await queueCounts(page);
    const expTabs = ['Applications', 'Dashboard', 'Reassign', 'Certificate cancellation', 'Reports'];
    const expCols = ['Reference', 'Entity', 'State', 'Applied', 'Status', 'Agency', 'IMB', 'Actions'];
    const pass = JSON.stringify(tabs.slice(0, 5)) === JSON.stringify(expTabs) && JSON.stringify(cols) === JSON.stringify(expCols) && ph === 'Reference, entity, CIN, e-mail or mobile'
      && (await applyBtn(page).isVisible()) && (await page.getByRole('link', { name: 'Export (Excel)' }).isVisible()) && (await page.getByRole('link', { name: 'Export (CSV)' }).isVisible())
      && bulk.includes('Assign to technical agency') && 'Total' in counts && !!pager;
    await R(page, {
      id: 'TC_SCH_106', page: 'Admin – Applications', category: 'Positive', priority: 'High', relog,
      title: 'Applications tab: tabs, counts bar, search, Filters, Apply filters, Export (Excel / CSV), Bulk action and the list columns',
      steps: ['Open 80-IAC tax exemption (Applications tab)', 'Read tabs, counts, search, buttons, bulk actions, column headers and the note under the list'],
      expected: `Tabs ${expTabs.map(q).join(', ')}; counts "Total: n" and per status; search "Reference, entity, CIN, e-mail or mobile"; Filters, Apply filters, Export (Excel), Export (CSV); Bulk action "Assign to technical agency" + Apply; columns ${expCols.join(' | ')}; pager "Page x of y · n applications".`,
      actual: `Tabs ${tabs.map(q).join(', ')}; counts ${JSON.stringify(counts)}; search ${q(ph)} (maxlength ${max}); bulk actions ${bulk.map(q).join(', ')}; columns ${cols.join(' | ')}; pager ${q(pager)}; note ${q(note.slice(0, 200))}.`,
      pass, severity: 'Major', mark: [main(page).getByRole('link', { name: 'Applications', exact: true }).first(), page.locator('main thead').first()], markLabel: 'Applications tab',
    });
  });
});

test('TC_SCH_107 counts bar, list rows and pager agree with each other and with the API', async () => {
  await adm('TC_SCH_107', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const rows = await queueRows(page);
    const { counts, pager } = await queueCounts(page);
    const api = await apiQueue(page);
    const ac = apiCounts(api);
    const byStatus = rows.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
    const countsOk = Object.entries(counts).filter(([k]) => k !== 'Total').every(([k, v]) => byStatus[k] === v && ac[k] === v);
    const pass = counts.Total === rows.length && counts.Total === api.total && countsOk && pager === `Page 1 of 1 · ${api.total} applications` && JSON.stringify(refsOf(rows)) === JSON.stringify(api.rows.map((r) => r.referenceNumber));
    await R(page, {
      id: 'TC_SCH_107', page: 'Admin – Applications', category: 'Positive', priority: 'High', relog,
      title: 'Counts bar (Total and per status), list rows and pager line agree with each other and with GET /80iac/applications',
      steps: ['Open the Applications tab (open statuses, default)', 'Count the rows per status', 'Compare with the counts bar, the pager line and the API answer'],
      expected: 'Total = number of rows = API total; each status count = rows with that status = API count; "Page 1 of 1 · n applications"; same references in the same order as the API.',
      actual: `Counts bar ${JSON.stringify(counts)}; rows ${rows.length} ${JSON.stringify(byStatus)}; pager ${q(pager)}; API total ${api.total} ${JSON.stringify(ac)}; references ${refsOf(rows).join(', ')}.`,
      pass, severity: 'Major', mark: [page.getByText(/^Total: \d+$/).first(), page.locator('main tbody').first()], markLabel: `Total ${counts.Total} = ${rows.length} rows`,
    });
  });
});

test('TC_SCH_108 list order is newest application first; the column headers offer no sorting', async () => {
  await adm('TC_SCH_108', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const rows = await queueRows(page);
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const toIso = (d) => { const [dd, mm, yy] = d.split(' '); return `${yy}-${String(MONTHS.indexOf(mm) + 1).padStart(2, '0')}-${dd}`; };
    const iso = rows.map((r) => toIso(r.applied));
    const desc = iso.every((d, i) => i === 0 || iso[i - 1] >= d);
    const sortable = await page.locator('main thead th').evaluateAll((ths) => ths.filter((th) => th.getAttribute('aria-sort') || th.querySelector('button, a, [role=button]')).map((th) => th.innerText.trim()));
    const before = refsOf(rows);
    await page.locator('main thead th', { hasText: 'Applied' }).click().catch(() => {});
    await page.waitForTimeout(800);
    const after = refsOf(await queueRows(page));
    await R(page, {
      id: 'TC_SCH_108', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: 'The list shows the newest application first (Applied date, descending); clicking a column header does not re-sort',
      steps: ['Open the Applications tab', 'Read the Applied dates top to bottom', 'Look for sortable headers; click "Applied"'],
      expected: 'Applied dates in descending order (newest first). No sorting is described for the 80-IAC queue – the headers are plain text.',
      actual: `Applied dates ${rows.map((r) => r.applied).join(', ')} – ${desc ? 'newest first' : 'NOT in descending order'}; sortable headers: ${sortable.length ? sortable.join(', ') : 'none'}; order after clicking "Applied": ${JSON.stringify(after) === JSON.stringify(before) ? 'unchanged' : after.join(', ')}.`,
      pass: desc, severity: 'Minor', remarks: 'The headers cannot sort the list (no aria-sort, no buttons). Not a requirement in the BRD – BA to confirm whether officers need sorting by Applied / Status once the queue grows.',
      mark: [page.locator('main thead th', { hasText: 'Applied' }).first()], markLabel: 'newest first',
    });
  });
});

/** Search (typed into the box, then Apply filters or Enter, timed) and compare with the API. */
async function searchCase(x, tc, term, { enter = false, label } = {}) {
  const { page, timer } = x;
  await openQueue(x);
  await search(page).fill(term);
  let m;
  if (enter) {
    m = await timer.step(`Search ${label || q(term)} (Enter) → list`, async () => { await listAfter(page, () => search(page).press('Enter')); }, { ready: rowsLoc(page).first(), tc, soft: true });
  } else m = (await apply(x, tc, `Search ${label || q(term)} → list`)).m;
  await page.waitForTimeout(300);
  const rows = await queueRows(page);
  const api = await apiQueue(page, { q: term.trim() });
  return { m, rows, api, empty: await page.getByText(EMPTY).isVisible().catch(() => false) };
}

test('TC_SCH_109 search by reference number finds exactly Kaveri Robotics (timed)', async () => {
  await adm('TC_SCH_109', async (x, relog) => {
    const r = await searchCase(x, 'TC_SCH_109', REF);
    const pass = !r.m.error && r.rows.length === 1 && r.rows[0].ref === REF && r.rows[0].entity === KAVERI.entity && r.api.total === 1;
    await R(x.page, {
      id: 'TC_SCH_109', page: 'Admin – Applications', category: 'Positive', priority: 'High', relog,
      title: `Search "${REF}" + Apply filters shows only Kaveri Robotics' application (load time measured)`,
      data: REF, steps: ['Open the Applications tab', `Type ${REF} in the search box`, 'Click "Apply filters"'],
      expected: `One row: ${REF} · ${KAVERI.entity} · Karnataka; API total 1. List ready within 3 s.`,
      actual: `${r.rows.length} row(s): ${r.rows.map((x2) => `${x2.ref} ${x2.entity} ${x2.status}`).join('; ')}; API total ${r.api.total}. Result ready in ${sec(r.m)}.`,
      pass, severity: 'Major', mark: [search(x.page), kaveriRow(x.page)], markLabel: 'search by reference',
    });
  });
});

test('TC_SCH_110 search by part of the entity name in lower case, with the Enter key', async () => {
  await adm('TC_SCH_110', async (x, relog) => {
    const r = await searchCase(x, 'TC_SCH_110', 'kaveri', { enter: true });
    const pass = !r.m.error && r.rows.length === 1 && r.rows[0].ref === REF && r.api.total === 1;
    await R(x.page, {
      id: 'TC_SCH_110', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: 'Search "kaveri" (part of the name, lower case) with Enter finds Kaveri Robotics Private Limited',
      data: 'kaveri', steps: ['Open the Applications tab', 'Type "kaveri"', 'Press Enter'],
      expected: 'Case-insensitive part match: one row, Kaveri Robotics Private Limited; Enter works like "Apply filters".',
      actual: `${r.rows.length} row(s): ${r.rows.map((x2) => `${x2.ref} ${x2.entity}`).join('; ')}; API total ${r.api.total}; ready in ${sec(r.m)}.`,
      pass, severity: 'Minor', mark: [search(x.page), kaveriRow(x.page)], markLabel: 'search by name part',
    });
  });
});

test('TC_SCH_111 search by CIN finds the startup', async () => {
  await adm('TC_SCH_111', async (x, relog) => {
    const r = await searchCase(x, 'TC_SCH_111', KAVERI.cin);
    const pass = !r.m.error && r.rows.length === 1 && r.rows[0].ref === REF;
    await R(x.page, {
      id: 'TC_SCH_111', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: `Search by CIN ${KAVERI.cin} finds Kaveri Robotics' application`,
      data: KAVERI.cin, steps: ['Open the Applications tab', `Type the CIN ${KAVERI.cin}`, 'Click "Apply filters"'],
      expected: 'One row – the application of the company with that CIN.',
      actual: `${r.rows.length} row(s): ${r.rows.map((x2) => `${x2.ref} ${x2.entity}`).join('; ')}; API total ${r.api.total}; ready in ${sec(r.m)}.`,
      pass, severity: 'Minor', mark: [search(x.page), kaveriRow(x.page)], markLabel: 'search by CIN',
    });
  });
});

test('TC_SCH_112 search by the startup\'s e-mail and by its mobile number', async () => {
  await adm('TC_SCH_112', async (x, relog) => {
    const c = await A.kaveriCase(x.page);
    const email = (c && c.entity && c.entity.email) || '';
    const mobile = (c && c.entity && c.entity.mobile) || '';
    test.skip(!email || !mobile, 'the record shows no contact data for this role');
    const e = await searchCase(x, 'TC_SCH_112', email, { label: 'e-mail' });
    const mob = await searchCase(x, 'TC_SCH_112', mobile, { label: 'mobile' });
    const pass = e.rows.length === 1 && e.rows[0].ref === REF && mob.rows.length === 1 && mob.rows[0].ref === REF;
    await R(x.page, {
      id: 'TC_SCH_112', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog, c,
      title: 'Search by the startup\'s contact e-mail and by its mobile number finds Kaveri Robotics (super admin sees personal data)',
      data: 'Kaveri\'s contact e-mail and mobile as shown on its record (masked here)', steps: ['Search the e-mail → Apply filters', 'Search the mobile number → Apply filters'],
      expected: 'Each search returns Kaveri Robotics\' application (queue options: searchesContacts true for the super admin).',
      actual: `E-mail: ${e.rows.length} row(s) ${e.rows.map((r) => r.ref).join(', ')} (${sec(e.m)}); mobile: ${mob.rows.length} row(s) ${mob.rows.map((r) => r.ref).join(', ')} (${sec(mob.m)}).`,
      pass, severity: 'Minor', mark: [search(x.page), kaveriRow(x.page)], markLabel: 'search by mobile',
    });
  });
});

test('TC_SCH_113 search without a match shows the empty list message', async () => {
  await adm('TC_SCH_113', async (x, relog) => {
    const term = 'ZZQ-NO-MATCH-4711';
    const r = await searchCase(x, 'TC_SCH_113', term);
    const { counts, pager } = await queueCounts(x.page);
    const csv = await x.page.getByRole('link', { name: 'Export (CSV)' }).getAttribute('href');
    const pass = r.rows.length === 0 && r.empty && counts.Total === 0 && pager === 'Page 1 of 1 · 0 applications' && r.api.total === 0 && /[?&]q=ZZQ-NO-MATCH-4711/.test(csv || '');
    await R(x.page, {
      id: 'TC_SCH_113', page: 'Admin – Applications', category: 'Negative', priority: 'Medium', relog,
      title: 'Search without a match: "No applications match these filters.", Total 0, "Page 1 of 1 · 0 applications"',
      data: term, steps: ['Open the Applications tab', `Search ${q(term)}`, 'Click "Apply filters"'],
      expected: `"${EMPTY}", "Total: 0", "Page 1 of 1 · 0 applications"; the export links carry the same search (q=…).`,
      actual: `Rows ${r.rows.length}; empty message ${r.empty}; counts ${JSON.stringify(counts)}; pager ${q(pager)}; API total ${r.api.total}; Export (CSV) → ${csv && csv.replace(/&status=.*?(?=&format)/, '&status=…')}.`,
      pass, severity: 'Minor', mark: [x.page.getByText(EMPTY)], markLabel: 'no match',
    });
  });
});

test('TC_SCH_114 search text over 100 characters is refused with a message; 100 characters are accepted', async () => {
  await adm('TC_SCH_114', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const sent = [];
    page.on('request', (r) => { if (/\/80iac\/applications\?/.test(r.url()) && r.method() === 'GET') sent.push((decodeURIComponent((r.url().match(/[?&]q=([^&]*)/) || [])[1] || '')).length); });
    await search(page).fill('A'.repeat(101));
    const kept = (await search(page).inputValue()).length;
    await applyBtn(page).click(); await page.waitForTimeout(1500);
    const msg = await page.getByText('Up to 100 characters.').isVisible().catch(() => false);
    const sent101 = sent.slice();
    await search(page).fill('A'.repeat(100));
    await apply(x, 'TC_SCH_114', 'Search 100 characters → list');
    const sent100 = sent.slice(sent101.length);
    const msgAfter = await page.getByText('Up to 100 characters.').isVisible().catch(() => false);
    const pass = kept === 101 && msg && !sent101.includes(101) && sent100.includes(100) && !msgAfter;
    if (!pass || msg) { await search(page).fill('A'.repeat(101)); await applyBtn(page).click(); await page.waitForTimeout(800); }
    await R(page, {
      id: 'TC_SCH_114', page: 'Admin – Applications', category: 'Negative', priority: 'Low', relog,
      title: 'Search with 101 characters shows "Up to 100 characters." and sends no request; 100 characters are searched',
      data: '101 × "A", then 100 × "A"', steps: ['Type 101 characters in the search box, click "Apply filters"', 'Type 100 characters, click "Apply filters"'],
      expected: '101 characters: "Up to 100 characters." and no list request; 100 characters: searched normally (empty list).',
      actual: `Box kept ${kept} characters; message shown ${msg}; requests with 101 characters: ${sent101.filter((n) => n === 101).length}; with 100 characters: ${sent100.filter((n) => n === 100).length}; message after 100 characters: ${msgAfter}.`,
      pass, severity: 'Minor', mark: [page.getByText('Up to 100 characters.'), search(page)], markLabel: 'Up to 100 characters.',
    });
  });
});

test('TC_SCH_115 search with spaces only lists everything; script / SQL text is treated as plain text', async () => {
  await adm('TC_SCH_115', async (x, relog) => {
    const { page } = x;
    const dialogs = [];
    const onDialog = (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); };
    page.on('dialog', onDialog);
    const sp = await searchCase(x, 'TC_SCH_115', '     ', { label: 'spaces only' });
    const all = await apiQueue(page);
    const bad = "<script>alert(1)</script>' OR 1=1 --";
    const sc = await searchCase(x, 'TC_SCH_115', bad, { label: 'script / SQL text' });
    page.off('dialog', onDialog);
    const pass = sp.rows.length === all.total && sc.rows.length === 0 && sc.empty && !dialogs.length && sc.api.http === 200;
    await R(page, {
      id: 'TC_SCH_115', page: 'Admin – Applications', category: 'Negative', priority: 'Medium', relog,
      title: 'Search of spaces only is ignored (all applications); script / SQL text finds nothing and runs nothing',
      data: `"     " (5 spaces); ${bad}`, steps: ['Search 5 spaces → Apply filters', `Search ${bad} → Apply filters`],
      expected: 'Spaces: same list as without a search. Script / SQL text: "No applications match these filters.", no alert, no server error (HTTP 200).',
      actual: `Spaces → ${sp.rows.length} rows (all ${all.total}); script → ${sc.rows.length} rows, empty message ${sc.empty}, API ${sc.api.http}, alerts ${dialogs.length}.`,
      pass, severity: 'Major', mark: [search(page), page.getByText(EMPTY)], markLabel: 'script text found nothing',
    });
  });
});

test('TC_SCH_116 Filters panel: open statuses by default, "All", "Clear filters"', async () => {
  await adm('TC_SCH_116', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const m = await x.timer.step('Filters panel', () => filtersBtn(page).click(), { ready: page.getByRole('checkbox', { name: 'Submitted', exact: true }), tc: 'TC_SCH_116', soft: true });
    const def = await checkedStatuses(page);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    const all = await checkedStatuses(page);
    await page.getByRole('button', { name: 'Open statuses', exact: true }).click();
    const open = await checkedStatuses(page);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    await page.getByRole('button', { name: 'Clear filters' }).click(); await page.waitForTimeout(1500);
    if (!(await page.getByRole('checkbox', { name: 'Submitted', exact: true }).isVisible().catch(() => false))) await openFilters(page);
    const cleared = await checkedStatuses(page);
    const fields = await page.locator('main input[type=date]').evaluateAll((a) => a.map((e) => e.getAttribute('aria-label') || (e.labels && e.labels[0] && e.labels[0].innerText.trim()) || e.name));
    const states = await page.locator('main input[type=checkbox]').evaluateAll((a) => a.filter((e) => /Karnataka|Kerala|Delhi/.test((e.labels && e.labels[0] && e.labels[0].innerText) || '')).length);
    const OPENL = STATUS_LABELS.slice(0, 8);
    const pass = !m.error && JSON.stringify(def) === JSON.stringify(OPENL) && all.length === 13 && JSON.stringify(open) === JSON.stringify(OPENL) && JSON.stringify(cleared) === JSON.stringify(OPENL);
    await R(page, {
      id: 'TC_SCH_116', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: 'Filters panel: the 8 open statuses are ticked by default; "All" ticks all 13; "Open statuses" and "Clear filters" go back to the 8',
      steps: ['Click the Filters button', 'Read the ticked statuses', 'Click "All", then "Open statuses"', 'Click "All", then "Clear filters"'],
      expected: `Default = ${OPENL.join(', ')}; All = 13 statuses (adds Approved, Rejected, Expired, Cancelled, Archived); Open statuses / Clear filters = the 8 open ones. Panel also has application and certificate date ranges, "Response received" and the States.`,
      actual: `Panel ready in ${sec(m)}. Default ${def.length}: ${def.join(', ')}; All ${all.length}; Open statuses ${open.length}; after Clear filters ${cleared.length}. Date fields: ${fields.join(', ')}; state boxes found: ${states}.`,
      pass, severity: 'Minor', mark: [page.getByRole('button', { name: 'Clear filters' }), page.getByRole('checkbox', { name: 'Submitted', exact: true })], markLabel: 'status filter',
    });
  });
});

test('TC_SCH_117 status filter "Incomplete" only lists Incomplete applications', async () => {
  await adm('TC_SCH_117', async (x, relog) => {
    const { page } = x;
    await openQueue(x); await openFilters(page);
    await onlyStatuses(page, ['Incomplete']);
    const r = await apply(x, 'TC_SCH_117', 'Status Incomplete → list');
    const rows = await queueRows(page);
    const api = await apiQueue(page, { status: ['INCOMPLETE'] });
    const pass = !r.m.error && rows.every((x2) => x2.status === 'Incomplete') && rows.length === api.total && JSON.stringify(refsOf(rows)) === JSON.stringify(api.rows.map((a) => a.referenceNumber));
    await R(page, {
      id: 'TC_SCH_117', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: 'Only "Incomplete" ticked + Apply filters: every row is Incomplete and the rows match the API',
      data: 'Status = Incomplete', steps: ['Open Filters', 'Untick every status except "Incomplete"', 'Click "Apply filters"'],
      expected: 'Only Incomplete applications; same rows as GET /80iac/applications?status=INCOMPLETE.',
      actual: `${rows.length} row(s): ${rows.map((x2) => `${x2.ref} ${x2.status}`).join('; ') || 'none'}; API ${api.total}: ${api.rows.map((a) => a.referenceNumber).join(', ')}; list in ${sec(r.m)}.`,
      pass, severity: 'Major', mark: [page.getByRole('checkbox', { name: 'Incomplete', exact: true }), page.locator('main tbody').first()], markLabel: 'Incomplete only',
    });
  });
});

test('TC_SCH_118 status "All" also lists closed applications (Cancelled) – total matches the dashboard', async () => {
  await adm('TC_SCH_118', async (x, relog) => {
    const { page } = x;
    await openQueue(x); await openFilters(page);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    const r = await apply(x, 'TC_SCH_118', 'Status All → list');
    const rows = await queueRows(page);
    const { counts } = await queueCounts(page);
    const api = await apiQueue(page, { status: A.ALL });
    const dash = await A.get(page, API.dashboard());
    const received = dash.json ? dash.json.total : -1;
    const closed = rows.filter((x2) => !['Submitted', 'Under screening', 'Incomplete', 'Under technical evaluation', 'Under IMB consideration', 'Observation communicated', 'Deferred', 'On hold'].includes(x2.status));
    const pass = !r.m.error && rows.length === api.total && counts.Total === api.total && api.total === received;
    await R(page, {
      id: 'TC_SCH_118', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: 'Status "All" + Apply filters lists open and closed applications; Total equals the dashboard\'s "Received"',
      data: 'Status = All 13', steps: ['Open Filters', 'Click "All"', 'Click "Apply filters"', 'Compare with the API and the Dashboard tile "Received"'],
      expected: 'Rows = API total for all statuses = Dashboard "Received"; closed applications (e.g. Cancelled) included.',
      actual: `${rows.length} rows (counts ${JSON.stringify(counts)}); closed: ${closed.map((x2) => `${x2.ref} ${x2.status}`).join(', ') || 'none'}; API ${api.total}; Dashboard Received ${received}; list in ${sec(r.m)}.`,
      pass, severity: 'Major', mark: [page.getByText(/^Total: \d+$/).first()], markLabel: `All statuses: ${rows.length}`,
    });
  });
});

test('TC_SCH_119 application date filter (one day) lists only the applications of that day', async () => {
  await adm('TC_SCH_119', async (x, relog) => {
    const { page } = x;
    const day = KAVERI.applied;
    await openQueue(x); await openFilters(page);
    await page.getByLabel('Application date from').fill(day);
    await page.getByLabel('Application date to').fill(day);
    const r = await apply(x, 'TC_SCH_119', 'Application date filter → list');
    const rows = await queueRows(page);
    const api = await apiQueue(page, { appliedFrom: day, appliedTo: day });
    const pass = !r.m.error && rows.length === api.total && rows.every((x2) => x2.applied === A.fmtDate(day)) && api.rows.every((a) => a.appliedOn === day);
    await R(page, {
      id: 'TC_SCH_119', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: `Application date from ${A.fmtDate(day)} to ${A.fmtDate(day)} lists only applications made that day`,
      data: `From ${day} to ${day}`, steps: ['Open Filters', `Application date from ${day}, to ${day}`, 'Click "Apply filters"'],
      expected: `Only rows with Applied ${A.fmtDate(day)}; same as the API with appliedFrom / appliedTo.`,
      actual: `${rows.length} row(s): ${rows.map((x2) => `${x2.ref} ${x2.applied}`).join('; ') || 'none'}; API ${api.total}; list in ${sec(r.m)}.`,
      pass, severity: 'Major', mark: [page.getByLabel('Application date from'), page.locator('main tbody').first()], markLabel: 'application date filter',
    });
  });
});

test('TC_SCH_120 application date "to" before "from" is refused with a message', async () => {
  await adm('TC_SCH_120', async (x, relog) => {
    const { page } = x;
    await openQueue(x); await openFilters(page);
    const before = refsOf(await queueRows(page));
    await page.getByLabel('Application date from').fill('2026-12-07');
    await page.getByLabel('Application date to').fill('2026-12-01');
    const { resp } = await listAfter(page, () => applyBtn(page).click());
    const msg = page.getByText('"To" cannot be before "From".').first();
    const shown = await msg.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    const after = refsOf(await queueRows(page));
    const pass = shown && (!resp || resp.status() === 422);
    await R(page, {
      id: 'TC_SCH_120', page: 'Admin – Applications', category: 'Negative', priority: 'Medium', relog,
      title: 'Application date "to" (01 Dec 2026) before "from" (07 Dec 2026) shows "\\"To\\" cannot be before \\"From\\"." and filters nothing',
      data: 'From 2026-12-07, to 2026-12-01', steps: ['Open Filters', 'From 2026-12-07, To 2026-12-01', 'Click "Apply filters"'],
      expected: '"\\"To\\" cannot be before \\"From\\"." next to the dates; the request is refused (422) – no wrong result list.',
      actual: `Message shown ${shown}; list request → ${resp ? resp.status() : 'not sent'}; rows before ${before.length}, after ${after.length} (the earlier list stays on screen).`,
      pass, severity: 'Minor', mark: [msg, page.getByLabel('Application date to')], markLabel: 'To before From refused',
    });
  });
});

test('TC_SCH_121 State filter: Karnataka lists its applications, Kerala none', async () => {
  await adm('TC_SCH_121', async (x, relog) => {
    const { page } = x;
    await openQueue(x); await openFilters(page);
    await page.getByRole('checkbox', { name: 'Karnataka', exact: true }).check();
    const k = await apply(x, 'TC_SCH_121', 'State Karnataka → list');
    const kr = await queueRows(page);
    const ka = await apiQueue(page, { state: 'Karnataka' });
    await openFilters(page);
    await page.getByRole('checkbox', { name: 'Karnataka', exact: true }).uncheck();
    await page.getByRole('checkbox', { name: 'Kerala', exact: true }).check();
    const e = await apply(x, 'TC_SCH_121', 'State Kerala → list');
    const er = await queueRows(page);
    const ea = await apiQueue(page, { state: 'Kerala' });
    const empty = await page.getByText(EMPTY).isVisible().catch(() => false);
    const pass = !k.m.error && kr.length === ka.total && kr.every((x2) => x2.state === 'Karnataka') && er.length === ea.total && (ea.total > 0 || empty);
    await R(page, {
      id: 'TC_SCH_121', page: 'Admin – Applications', category: 'Positive', priority: 'Low', relog,
      title: 'State filter: "Karnataka" lists only Karnataka applications; "Kerala" (no application) shows the empty message',
      data: 'State = Karnataka; then State = Kerala', steps: ['Open Filters, tick Karnataka, Apply filters', 'Untick Karnataka, tick Kerala, Apply filters'],
      expected: 'Karnataka: rows = API (all State "Karnataka"); Kerala: API count (0) and "No applications match these filters." when 0.',
      actual: `Karnataka ${kr.length} rows (API ${ka.total}) in ${sec(k.m)}; Kerala ${er.length} rows (API ${ea.total}), empty message ${empty}, in ${sec(e.m)}.`,
      pass, severity: 'Minor', mark: [page.getByRole('checkbox', { name: 'Kerala', exact: true }), page.getByText(EMPTY)], markLabel: 'state filter',
    });
  });
});

test('TC_SCH_122 "Response received" filter lists only applications with a startup response', async () => {
  await adm('TC_SCH_122', async (x, relog) => {
    const { page } = x;
    await openQueue(x); await openFilters(page);
    await page.getByRole('checkbox', { name: 'Response received', exact: true }).check();
    const r = await apply(x, 'TC_SCH_122', 'Response received → list');
    const rows = await queueRows(page);
    const api = await apiQueue(page, { responseReceived: 'true' });
    const empty = await page.getByText(EMPTY).isVisible().catch(() => false);
    const pass = !r.m.error && rows.length === api.total && api.rows.every((a) => a.responseReceived) && (api.total > 0 || empty);
    await R(page, {
      id: 'TC_SCH_122', page: 'Admin – Applications', category: 'Positive', priority: 'Low', relog,
      title: '"Response received" + Apply filters lists the applications whose startup has answered (rows = API)',
      data: 'Response received = ticked', steps: ['Open Filters', 'Tick "Response received"', 'Click "Apply filters"'],
      expected: 'Only applications with responseReceived = true (API); the empty message when there is none.',
      actual: `${rows.length} row(s): ${rows.map((x2) => `${x2.ref} ${x2.status}`).join('; ') || 'none'}; API ${api.total}; empty message ${empty}; list in ${sec(r.m)}.`,
      pass, severity: 'Minor', mark: [page.getByRole('checkbox', { name: 'Response received', exact: true })], markLabel: 'Response received filter',
    });
  });
});

test('TC_SCH_123 pages: "Previous" / "Next" with more than 20 applications (larger total in the browser only)', async () => {
  await adm('TC_SCH_123', async (x, relog) => {
    const { page } = x;
    // SIT has fewer than 20 open applications: the total of the GET answer is set to 45 in the browser only, so the pager shows
    const fake = async (route) => { const r = await route.fetch(); let j = null; try { j = await r.json(); } catch { return route.fulfill({ response: r }); } if (j && typeof j.total === 'number') j.total = 45; return route.fulfill({ response: r, json: j }); };
    await page.route('**/admin/api/v1/scm/admin/80iac/applications?*', fake);
    const reqs = [];
    const onReq = (r) => { if (/\/80iac\/applications\?/.test(r.url())) reqs.push((r.url().match(/[?&]page=(\d+)/) || [])[1]); };
    page.on('request', onReq);
    let p1 = ''; let p2 = ''; let prevDis = null; let m = null;
    try {
      await openQueue(x);
      p1 = (await queueCounts(page)).pager;
      prevDis = await main(page).getByRole('button', { name: 'Previous' }).isDisabled().catch(() => null);
      const n0 = reqs.length;
      m = await x.timer.step('Next page', () => main(page).getByRole('button', { name: 'Next' }).click(), { ready: page.getByText(/^Page 2 of 3/), tc: 'TC_SCH_123', soft: true });
      p2 = (await queueCounts(page)).pager;
      reqs.splice(0, n0);
    } finally { await page.unroute('**/admin/api/v1/scm/admin/80iac/applications?*', fake); page.off('request', onReq); }
    const real = await A.get(page, API.apps(A.qs({ status: A.OPEN, page: 2, size: 2 })));
    const r2 = (real.json && real.json.rows) || [];
    const pass = p1 === 'Page 1 of 3 · 45 applications' && prevDis === true && !m.error && /^Page 2 of 3/.test(p2) && reqs.includes('2') && real.status === 200 && real.json.page === 2;
    await R(page, {
      id: 'TC_SCH_123', page: 'Admin – Applications', category: 'Positive', priority: 'Low', relog,
      title: 'Pager: with 45 applications "Page 1 of 3", Previous disabled, "Next" loads page 2; the API returns page 2 of a 2-row page size',
      data: 'Total of the list answer changed to 45 in the browser only (SIT has fewer than 20 open applications); API page=2&size=2',
      steps: ['Open the Applications tab (total 45 in the browser)', 'Read the pager; click "Next"', 'GET /80iac/applications?page=2&size=2'],
      expected: '"Page 1 of 3 · 45 applications", Previous disabled, Next asks for page=2 and shows "Page 2 of 3"; API page 2 returns the 3rd and 4th application.',
      actual: `Pager ${q(p1)}; Previous disabled ${prevDis}; after Next ${q(p2)} in ${sec(m)} (request page=${reqs.join(',')}); API page 2 → ${real.status}, rows ${r2.map((a) => a.referenceNumber).join(', ')}.`,
      pass, severity: 'Minor', mark: [main(page).getByRole('button', { name: 'Next' }), page.getByText(/^Page \d+ of \d+/)], markLabel: 'pager',
    });
  });
});

async function exportCase(x, tc, kind) {
  const { page } = x;
  await openQueue(x);
  const note = (await A.lines(main(page))).find((l) => /^Signed in as/.test(l)) || '';
  const cols = ((note.match(EXPORT_NOTE) || [])[1] || '').split(', ').map((s) => s.trim().replace(/\.$/, ''));
  const total = (await queueCounts(page)).counts.Total;
  const link = page.getByRole('link', { name: kind === 'xlsx' ? 'Export (Excel)' : 'Export (CSV)' });
  const href = await link.getAttribute('href');
  let f = null; let m = null;
  m = await x.timer.step(`Export (${kind === 'xlsx' ? 'Excel' : 'CSV'}) → file`, async () => { f = await A.download(page, () => link.click()); }, { ready: link, tc, soft: true });
  let header = []; let rows = 0; let refs = []; let bom = null;
  if (f) {
    if (kind === 'xlsx') { const w = await A.parseXlsx(f.buf); header = w.rows[0] || []; rows = w.rows.length - 1; refs = w.rows.slice(1).map((r) => r[0]); } else { const c = A.parseCsv(f.buf); bom = c.bom; header = c.rows[0] || []; rows = c.rows.length - 1; refs = c.rows.slice(1).map((r) => r[0]); }
  }
  return { f, m, href, cols, header, rows, refs, total, bom, link };
}

test('TC_SCH_124 Export (Excel) downloads an .xlsx with the listed columns and one row per application', async () => {
  await adm('TC_SCH_124', async (x, relog) => {
    const e = await exportCase(x, 'TC_SCH_124', 'xlsx');
    const pass = !!e.f && e.f.head === 'PK\u0003\u0004' && /\.xlsx$/.test(e.f.name) && JSON.stringify(e.header) === JSON.stringify(e.cols) && e.rows === e.total && e.f.deleted;
    await R(x.page, {
      id: 'TC_SCH_124', page: 'Admin – Applications', category: 'Positive', priority: 'High', relog,
      title: 'Export (Excel): .xlsx file with the columns named under the list and one row per listed application (file deleted after the check)',
      steps: ['Open the Applications tab', 'Click "Export (Excel)"', 'Open the file: sheet, header, rows', 'Delete the file (it holds PAN, e-mail and mobile of startups)'],
      expected: `Excel file 80-iac-applications-<date>.xlsx; header = "Export columns" of the page (${e.cols.length} columns); rows = Total (${e.total}).`,
      actual: e.f ? `File ${e.f.name}, ${e.f.size} bytes, starts PK (zip/xlsx); header ${e.header.length} columns ${JSON.stringify(e.header) === JSON.stringify(e.cols) ? '= the listed export columns' : `≠ listed: ${e.header.join(', ')}`}; ${e.rows} data rows (Total ${e.total}): ${e.refs.join(', ')}; deleted ${e.f.deleted}. Download in ${sec(e.m)}.` : `No download (link ${e.href}).`,
      pass, severity: 'Major', mark: [e.link], markLabel: 'Export (Excel)',
    });
  });
});

test('TC_SCH_125 Export (CSV) downloads a UTF-8 CSV with the listed columns and one row per application', async () => {
  await adm('TC_SCH_125', async (x, relog) => {
    const e = await exportCase(x, 'TC_SCH_125', 'csv');
    const pass = !!e.f && /\.csv$/.test(e.f.name) && JSON.stringify(e.header) === JSON.stringify(e.cols) && e.rows === e.total && e.f.deleted;
    await R(x.page, {
      id: 'TC_SCH_125', page: 'Admin – Applications', category: 'Positive', priority: 'High', relog,
      title: 'Export (CSV): UTF-8 CSV with the columns named under the list and one row per listed application (file deleted after the check)',
      steps: ['Open the Applications tab', 'Click "Export (CSV)"', 'Read header and rows', 'Delete the file'],
      expected: `CSV 80-iac-applications-<date>.csv (UTF-8 with BOM so Excel shows ₹ and names correctly); header = the ${e.cols.length} export columns; rows = Total (${e.total}).`,
      actual: e.f ? `File ${e.f.name}, ${e.f.size} bytes, BOM ${e.bom}; header ${e.header.length} columns ${JSON.stringify(e.header) === JSON.stringify(e.cols) ? '= the listed export columns' : `≠ listed: ${e.header.join(', ')}`}; ${e.rows} data rows (Total ${e.total}): ${e.refs.join(', ')}; deleted ${e.f.deleted}. Download in ${sec(e.m)}.` : `No download (link ${e.href}).`,
      pass, severity: 'Major', mark: [e.link], markLabel: 'Export (CSV)',
    });
  });
});

test('TC_SCH_126 export follows the search: only the searched application is exported', async () => {
  await adm('TC_SCH_126', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    await search(page).fill('Kaveri');
    await apply(x, 'TC_SCH_126', 'Search "Kaveri" → list');
    const link = page.getByRole('link', { name: 'Export (CSV)' });
    const href = await link.getAttribute('href');
    const f = await A.download(page, () => link.click());
    const c = f ? A.parseCsv(f.buf) : { rows: [] };
    const refs = c.rows.slice(1).map((r) => r[0]);
    const pass = /[?&]q=Kaveri/.test(href || '') && refs.length === 1 && refs[0] === REF && !!f && f.deleted;
    await R(page, {
      id: 'TC_SCH_126', page: 'Admin – Applications', category: 'Positive', priority: 'Medium', relog,
      title: 'After searching "Kaveri" the CSV export contains only Kaveri Robotics\' application',
      data: 'Search "Kaveri"', steps: ['Search "Kaveri" → Apply filters', 'Click "Export (CSV)"', 'Count the rows; delete the file'],
      expected: 'Export link carries q=Kaveri; file has 1 data row, reference P041226000009.',
      actual: `Link ${href ? href.replace(/&status=.*?(?=&format)/, '&status=…') : 'none'}; file ${f ? f.name : 'none'} with ${refs.length} row(s): ${refs.join(', ')}; deleted ${f && f.deleted}.`,
      pass, severity: 'Major', mark: [search(page), link], markLabel: 'export of the search result',
    });
  });
});

test('TC_SCH_127 bulk action with nothing selected is refused ("Select at least 1 row.")', async () => {
  await adm('TC_SCH_127', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const calls = await block(page);
    await bulkApply(page).click(); await page.waitForTimeout(1000);
    const m1 = await page.getByText('Select at least 1 row.').isVisible().catch(() => false);
    await bulkSel(page).selectOption('ASSIGN_AGENCY'); await page.waitForTimeout(500);
    const formShown = await page.getByRole('heading', { name: /^Assign to technical agency/ }).count();
    await bulkApply(page).click(); await page.waitForTimeout(1000);
    const m2 = await page.getByText('Select at least 1 row.').isVisible().catch(() => false);
    const sel = ((await A.lines(main(page))).find((l) => /^\d+ selected$/.test(l))) || '';
    const sent = calls.slice();
    await bulkSel(page).selectOption('').catch(() => {});
    const pass = m1 && m2 && !sent.length && sel === '0 selected' && !formShown;
    if (!m2) await bulkApply(page).click().catch(() => {});
    await R(page, {
      id: 'TC_SCH_127', page: 'Admin – Applications', category: 'Negative', priority: 'High', relog,
      title: 'Bulk action "Apply" with no row selected – with no action and with "Assign to technical agency" – shows "Select at least 1 row." and does nothing',
      data: 'No row selected; Bulk action empty, then "Assign to technical agency"', steps: ['Open the Applications tab (every write blocked)', 'Click "Apply" next to Bulk action', 'Choose "Assign to technical agency", click "Apply"'],
      expected: '"Select at least 1 row." both times; no agency form, no request; "0 selected".',
      actual: `Message without action ${m1}; with "Assign to technical agency" ${m2}; agency form shown ${formShown > 0}; ${q(sel)}; writes attempted ${sent.length ? sent.join(', ') : 'none'}.`,
      pass, severity: 'Major', remarks: 'No bulk action is ever applied by this suite (shared SIT data).', mark: [page.getByText('Select at least 1 row.'), bulkApply(page)], markLabel: 'nothing selected',
    });
  });
});

test('TC_SCH_128 "Select all on this page" selects every row and clears again (never applied)', async () => {
  await adm('TC_SCH_128', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const calls = await block(page);
    const n = (await queueRows(page)).length;
    const all = page.getByRole('checkbox', { name: 'Select all on this page' });
    await all.check(); await page.waitForTimeout(400);
    const sel1 = ((await A.lines(main(page))).find((l) => /^\d+ selected$/.test(l))) || '';
    const each = await page.locator('main tbody input[type=checkbox]').evaluateAll((a) => a.filter((e) => e.checked).length);
    await all.uncheck(); await page.waitForTimeout(400);
    const sel0 = ((await A.lines(main(page))).find((l) => /^\d+ selected$/.test(l))) || '';
    await page.getByRole('checkbox', { name: `Select ${REF}` }).check(); await page.waitForTimeout(300);
    const sel1k = ((await A.lines(main(page))).find((l) => /^\d+ selected$/.test(l))) || '';
    await page.getByRole('checkbox', { name: `Select ${REF}` }).uncheck();
    const pass = sel1 === `${n} selected` && each === n && sel0 === '0 selected' && sel1k === '1 selected' && !calls.length;
    await page.getByRole('checkbox', { name: 'Select all on this page' }).check(); await page.waitForTimeout(200);
    await R(page, {
      id: 'TC_SCH_128', page: 'Admin – Applications', category: 'Positive', priority: 'Low', relog,
      title: '"Select all on this page" ticks every row ("n selected"), unticking clears it; one row gives "1 selected" – nothing is applied',
      steps: ['Open the Applications tab (every write blocked)', 'Tick "Select all on this page"', 'Untick it', `Tick only ${REF}`, 'Never click Apply'],
      expected: `"${n} selected" with all ${n} rows ticked; "0 selected" after unticking; "1 selected" for one row; no request.`,
      actual: `${q(sel1)} (${each} rows ticked); ${q(sel0)}; ${q(sel1k)}; writes ${calls.length}.`,
      pass, severity: 'Minor', remarks: 'Screenshot taken with all rows ticked; the selection is cleared afterwards and no bulk action is applied.', mark: [page.getByRole('checkbox', { name: 'Select all on this page' })], markLabel: 'select all (not applied)',
    });
    await page.getByRole('checkbox', { name: 'Select all on this page' }).uncheck().catch(() => {});
  });
});

test('TC_SCH_129 every 80-IAC application has its own reference number in the queue', async () => {
  await adm('TC_SCH_129', async (x, relog) => {
    const { page } = x;
    const api = await apiQueue(page, { status: A.ALL, size: 100 });
    const groups = api.rows.reduce((a, r) => ((a[r.referenceNumber] = (a[r.referenceNumber] || []).concat(`${r.entityName} · ${r.statusLabel} · applied ${A.fmtDate(r.appliedOn)}`)), a), {});
    const dup = Object.entries(groups).filter(([, v]) => v.length > 1);
    await openQueue(x); await openFilters(page);
    await page.getByRole('button', { name: 'All', exact: true }).click();
    if (dup.length) await search(page).fill(dup[0][0]);
    await apply(x, 'TC_SCH_129', 'All statuses + reference → list');
    const rows = await queueRows(page);
    await R(page, {
      id: 'TC_SCH_129', page: 'Admin – Applications', category: 'Negative', priority: 'High', relog,
      title: 'Reference numbers are unique among 80-IAC applications (all statuses): a reference search opens one application',
      steps: ['GET /80iac/applications for all 13 statuses', 'Group the rows by reference', dup.length ? `Filters "All" + search ${dup[0][0]}` : 'Filters "All"'],
      expected: 'Every application has its own reference (UJ-IDR-04 / BR-04-05: status search by application reference).',
      actual: dup.length ? `${dup.map(([k, v]) => `${k} is used by ${v.length} applications: ${v.join(' | ')}`).join('; ')}. The queue search for ${dup[0][0]} lists ${rows.length} rows: ${rows.map((r2) => `${r2.ref} ${r2.status} ${r2.applied}`).join('; ')}.` : `${api.rows.length} applications, all references unique.`,
      pass: !dup.length, severity: 'Major', remarks: dup.length ? 'Same root cause as TC_SCH_088: the 80-IAC application takes the startup\'s recognition reference, so every 80-IAC application of one startup (here a cancelled and a new one) has the same number.' : undefined,
      mark: [page.locator('main tbody').first()], markLabel: dup.length ? `${dup[0][0]} used twice` : 'unique references',
    });
  });
});

// ============================================================================================================ ADMIN – DASHBOARD
const dashH = (p) => p.getByRole('heading', { name: 'Applications by status' });
async function openDash(x, tc) {
  if (!/tab=dashboard/.test(x.page.url())) await openQueue(x);
  return x.timer.step('Dashboard tab', () => tabLink(x.page, 'Dashboard').click(), { ready: dashH(x.page), tc, soft: true });
}
/** "Received 5 today 0 Under screening 3 …" – the tile counts as shown. */
async function tilesShown(p) {
  const t = (await main(p).innerText()).replace(/\s+/g, ' ');
  const part = (t.split(/as on \d{4}-\d{2}-\d{2}/)[1] || t).split('Applications by status')[0];
  return part;
}
test('TC_SCH_130 Dashboard tab opens with its tiles and sections (timed)', async () => {
  await adm('TC_SCH_130', async (x, relog) => {
    const { page } = x;
    const m = await openDash(x, 'TC_SCH_130');
    await A.settle(page, 600);
    const heads = (await page.locator('main h3').allInnerTexts()).map((s) => s.trim());
    const scope = ((await A.lines(main(page))).find((l) => /as on \d{4}-\d{2}-\d{2}/.test(l))) || '';
    const exp = ['Applications by status', 'Pending with', 'Observations (45-day limit)', 'Certificates of Eligibility', 'IMB cases', 'Section 56 declarations (read-only)', 'Applications by month of application', 'Summary by State / UT', 'Summary by entity type'];
    const pass = !m.error && exp.every((h) => heads.includes(h)) && new RegExp(`as on ${A.isoDay()}`).test(scope);
    await R(page, {
      id: 'TC_SCH_130', page: 'Admin – Dashboard', category: 'Positive', priority: 'High', relog,
      title: 'Dashboard tab: scope line "as on <today>", count tiles and the sections status, pending with, observations, certificates, IMB, Section 56, month, State / UT, entity type (load time measured)',
      steps: ['On 80-IAC tax exemption click the "Dashboard" tab', 'Read the scope line, tiles and section headings'],
      expected: `${exp.map(q).join(', ')}; scope "All 80-IAC applications · as on ${A.isoDay()}". Ready within 3 s.`,
      actual: `Scope ${q(scope)}; sections ${heads.map(q).join(', ')}; Dashboard ready in ${sec(m)}.`,
      pass, severity: 'Major', remarks: 'The scope line shows the date as 2026-12-07 while the rest of the portal shows 07 Dec 2026 (cosmetic).', mark: [dashH(page), page.getByText(/as on \d{4}-/).first()], markLabel: 'Dashboard',
    });
  });
});

test('TC_SCH_131 dashboard figures agree with the API and with the Applications list', async () => {
  await adm('TC_SCH_131', async (x, relog) => {
    const { page } = x;
    await openDash(x, 'TC_SCH_131');
    const d = (await A.get(page, API.dashboard())).json || {};
    const shown = await tilesShown(page);
    const tileOk = (d.tiles || []).map((t) => ({ t: t.label, n: t.count, ok: new RegExp(`(^| )${esc(t.label)} ${t.count}( |$)`).test(shown) }));
    const all = await apiQueue(page, { status: A.ALL, size: 100 });
    const open = await apiQueue(page);
    const byStatus = all.rows.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
    const tile = (id) => ((d.tiles || []).find((t) => t.id === id) || {}).count;
    const checks = {
      'Received = all applications': tile('RECEIVED') === all.total,
      'Under screening = Submitted + Under screening': tile('UNDER_SCREENING') === (byStatus.SUBMITTED || 0) + (byStatus.UNDER_SCREENING || 0),
      'Incomplete': tile('INCOMPLETE') === (byStatus.INCOMPLETE || 0),
      'Technical evaluation': tile('TECHNICAL') === (byStatus.UNDER_TECHNICAL_EVALUATION || 0),
      'Cancelled': tile('CANCELLED') === (byStatus.CANCELLED || 0),
      'Month pending = open applications': ((d.byMonth || []).reduce((s, r) => s + r.pending, 0)) === open.total,
    };
    const pass = tileOk.every((t) => t.ok) && Object.values(checks).every(Boolean);
    await R(page, {
      id: 'TC_SCH_131', page: 'Admin – Dashboard', category: 'Positive', priority: 'High', relog,
      title: 'Dashboard tiles show the API counts and agree with the Applications list (received, under screening, incomplete, technical evaluation, cancelled, pending)',
      steps: ['Open the Dashboard tab', 'Read every tile', 'GET /80iac/dashboard and /80iac/applications (all statuses)', 'Compare'],
      expected: 'Each tile = API count; Received = all applications; Under screening = Submitted + Under screening; Incomplete / Technical evaluation / Cancelled = list counts; pending by month = open applications.',
      actual: `Tiles ${tileOk.map((t) => `${t.t} ${t.n}${t.ok ? '' : ' (NOT shown)'}`).join(', ')}. List by status ${JSON.stringify(byStatus)} (open ${open.total}). Checks: ${Object.entries(checks).map(([k, v]) => `${k} ${v ? 'OK' : 'DIFFERENT'}`).join('; ')}.`,
      pass, severity: 'Major', mark: [page.getByText('Received', { exact: true }).first()], markLabel: 'dashboard = list',
    });
  });
});

test('TC_SCH_132 dashboard date filter: one day narrows the figures; "to" before "from" is refused', async () => {
  await adm('TC_SCH_132', async (x, relog) => {
    const { page } = x;
    await openDash(x, 'TC_SCH_132');
    await page.getByRole('button', { name: 'Date filter' }).click();
    await page.getByLabel('Received from').fill(KAVERI.applied);
    await page.getByLabel('Received to').fill(KAVERI.applied);
    const m = await x.timer.step('Dashboard date filter → figures', () => main(page).getByRole('button', { name: 'Apply', exact: true }).click(), { ready: page.getByText(new RegExp(`received from ${KAVERI.applied} to ${KAVERI.applied}`)), tc: 'TC_SCH_132', soft: true });
    const d = (await A.get(page, API.dashboard(A.qs({ from: KAVERI.applied, to: KAVERI.applied })))).json || {};
    const shown = await tilesShown(page);
    const recv = ((d.tiles || []).find((t) => t.id === 'RECEIVED') || {}).count;
    const links = await page.locator('main a[href*="dashboard/export"]').evaluateAll((a) => a.map((e) => e.getAttribute('href')));
    if (!(await page.getByLabel('Received from').isVisible().catch(() => false))) await page.getByRole('button', { name: 'Date filter' }).click();
    await page.getByLabel('Received from').fill('2026-12-07');
    await page.getByLabel('Received to').fill('2026-12-01');
    await main(page).getByRole('button', { name: 'Apply', exact: true }).click();
    const bad = page.getByText('"To" cannot be before "From".').first();
    const badShown = await bad.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    const pass = !m.error && new RegExp(`(^| )Received ${recv}( |$)`).test(shown) && links.every((l) => l.includes(`from=${KAVERI.applied}`)) && badShown;
    await R(page, {
      id: 'TC_SCH_132', page: 'Admin – Dashboard', category: 'Negative', priority: 'Medium', relog,
      title: `Dashboard "Date filter" ${A.fmtDate(KAVERI.applied)} – ${A.fmtDate(KAVERI.applied)} shows that day's figures (downloads follow); "to" before "from" shows "\\"To\\" cannot be before \\"From\\"."`,
      data: `Received from/to ${KAVERI.applied}; then from 2026-12-07 to 2026-12-01`, steps: ['Open the Dashboard', `Date filter: from and to ${KAVERI.applied} → Apply`, 'From 2026-12-07, to 2026-12-01 → Apply'],
      expected: '"80-IAC applications received from … to …"; tiles = API for that range; download links carry from/to; reversed dates refused with a message.',
      actual: `Received ${recv} (API) shown ${new RegExp(`(^| )Received ${recv}( |$)`).test(shown)}; figures in ${sec(m)}; links ${links.map((l) => l.replace(/^.*\?/, '?')).join(', ')}; reversed dates message ${badShown}.`,
      pass, severity: 'Minor', mark: [bad, page.getByLabel('Received to')], markLabel: 'date filter',
    });
  });
});

test('TC_SCH_133 dashboard "Download summary (Excel)" and "CSV" give the summary files', async () => {
  await adm('TC_SCH_133', async (x, relog) => {
    const { page } = x;
    await goTimed(x, 'Dashboard (address)', URLS.tab('dashboard'), dashH(page)); await dashH(page).waitFor({ timeout: 45000 }); await A.settle(page, 600);
    const xl = page.getByRole('link', { name: 'Download summary (Excel)' });
    const csvL = main(page).getByRole('link', { name: 'CSV', exact: true });
    let fx = null; let fc = null;
    const mx = await x.timer.step('Download summary (Excel)', async () => { fx = await A.download(page, () => xl.click()); }, { ready: xl, tc: 'TC_SCH_133', soft: true });
    const mc = await x.timer.step('Download summary (CSV)', async () => { fc = await A.download(page, () => csvL.click()); }, { ready: csvL, tc: 'TC_SCH_133', soft: true });
    const wx = fx ? await A.parseXlsx(fx.buf) : { rows: [] };
    const wc = fc ? A.parseCsv(fc.buf) : { rows: [] };
    const d = (await A.get(page, API.dashboard())).json || {};
    const recvX = (wx.rows.find((r) => r[0] === 'Count tiles' && r[1] === 'Received') || [])[2];
    const recvC = (wc.rows.find((r) => r[0] === 'Count tiles' && r[1] === 'Received') || [])[2];
    const recv = String(((d.tiles || []).find((t) => t.id === 'RECEIVED') || {}).count);
    const pass = !!fx && !!fc && fx.head === 'PK\u0003\u0004' && String(recvX) === recv && String(recvC) === recv && fx.deleted && fc.deleted;
    await R(page, {
      id: 'TC_SCH_133', page: 'Admin – Dashboard', category: 'Positive', priority: 'Medium', relog,
      title: 'Dashboard "Download summary (Excel)" and "CSV" download the dashboard figures (Received = tile)',
      steps: ['Open the Dashboard', 'Click "Download summary (Excel)"', 'Click "CSV"', 'Read the "Count tiles / Received" row; delete the files'],
      expected: 'xlsx and csv files with Section | Item | Count | Approved | Rejected | Pending | Today; Received = the tile.',
      actual: `Excel ${fx ? `${fx.name} (${fx.size} bytes, ${wx.rows.length} rows, header ${(wx.rows[0] || []).join(' | ')}), Received ${recvX}` : 'none'} in ${sec(mx)}; CSV ${fc ? `${fc.name} (${wc.rows.length} rows), Received ${recvC}` : 'none'} in ${sec(mc)}; tile ${recv}; deleted ${fx && fx.deleted}/${fc && fc.deleted}.`,
      pass, severity: 'Minor', mark: [xl, csvL], markLabel: 'dashboard downloads',
    });
  });
});

// ============================================================================================================ ADMIN – REASSIGN
test('TC_SCH_134 Reassign tab opens with From user / To user and the rule text (timed)', async () => {
  await adm('TC_SCH_134', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const m = await x.timer.step('Reassign tab', () => tabLink(page, 'Reassign').click(), { ready: page.getByRole('heading', { name: 'Reassign 80-IAC cases' }), tc: 'TC_SCH_134', soft: true });
    await A.settle(page, 500);
    const sels = await page.locator('main select').evaluateAll((a) => a.map((e) => ({ label: ((e.labels && e.labels[0] && e.labels[0].innerText) || '').replace(/\s+/g, ' ').trim(), opts: [...e.options].map((o) => o.text) })));
    const api = (await A.get(page, API.reassign)).json;
    const txt = (await main(page).innerText()).replace(/\s+/g, ' ');
    const pass = !m.error && sels.length === 2 && /^From user/.test(sels[0].label) && /^To user/.test(sels[1].label) && /When a user leaves, move their open cases to another active user with the same role/.test(txt) && (await main(page).getByRole('button', { name: 'Reassign', exact: true }).isVisible());
    await R(page, {
      id: 'TC_SCH_134', page: 'Admin – Reassign', category: 'Positive', priority: 'Medium', relog,
      title: 'Reassign tab: "Reassign 80-IAC cases" with the rule text, From user and To user lists and the Reassign button (load time measured)',
      steps: ['Click the "Reassign" tab', 'Read the text, the two lists and the button'],
      expected: '"When a user leaves, move their open cases to another active user with the same role…"; From user (users holding open cases) and To user (active users with the same role); "Reassign". Ready within 3 s.',
      actual: `Lists ${sels.map((s) => `${q(s.label)} [${s.opts.join(' / ')}]`).join('; ')}; API ${JSON.stringify(api).slice(0, 160)}; Reassign tab ready in ${sec(m)}.`,
      pass, severity: 'Minor', mark: [page.getByRole('heading', { name: 'Reassign 80-IAC cases' })], markLabel: 'Reassign',
    });
  });
});

test('TC_SCH_135 Reassign without choosing the users is refused', async () => {
  await adm('TC_SCH_135', async (x, relog) => {
    const { page } = x;
    await goTimed(x, 'Reassign (address)', URLS.tab('reassign'), page.getByRole('heading', { name: 'Reassign 80-IAC cases' })); await page.getByRole('heading', { name: 'Reassign 80-IAC cases' }).waitFor({ timeout: 45000 }); await A.settle(page, 500);
    const calls = await block(page);
    await main(page).getByRole('button', { name: 'Reassign', exact: true }).click(); await page.waitForTimeout(1000);
    const m1 = page.getByText('Choose whose cases to move.');
    const m2 = page.getByText('Choose the user to move the cases to.');
    const s1 = await m1.isVisible().catch(() => false); const s2 = await m2.isVisible().catch(() => false);
    const pass = s1 && s2 && !calls.length;
    await R(page, {
      id: 'TC_SCH_135', page: 'Admin – Reassign', category: 'Negative', priority: 'Medium', relog,
      title: 'Reassign with no From user and no To user shows "Choose whose cases to move." and "Choose the user to move the cases to." and sends nothing',
      steps: ['Open the Reassign tab (every write blocked)', 'Leave both lists on "Choose"', 'Click "Reassign"'],
      expected: 'Both messages; no request.', actual: `"Choose whose cases to move." ${s1}; "Choose the user to move the cases to." ${s2}; writes attempted ${calls.length ? calls.join(', ') : 'none'}.`,
      pass, severity: 'Minor', mark: [m1, m2], markLabel: 'users required',
    });
  });
});

// ============================================================================================================ ADMIN – CERTIFICATE CANCELLATION
const certH = (p) => p.getByRole('heading', { name: 'Cancel a Certificate of Eligibility' });
test('TC_SCH_136 Certificate cancellation tab lists the Certificates of Eligibility (timed)', async () => {
  await adm('TC_SCH_136', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const m = await x.timer.step('Certificate cancellation tab', () => tabLink(page, 'Certificate cancellation').click(), { ready: certH(page), tc: 'TC_SCH_136', soft: true });
    await page.locator('main tbody tr').first().waitFor({ timeout: 20000 }).catch(() => {});
    const head = (await page.locator('main thead th').allInnerTexts()).map((s) => s.trim());
    const rows = (await page.locator('main tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const api = (await A.get(page, API.certificates(''))).json;
    const list = Array.isArray(api) ? api : (api && (api.rows || api.items || api.certificates)) || [];
    const pass = !m.error && JSON.stringify(head) === JSON.stringify(['Entity', 'DPIIT number', 'Certificate', 'Issued', 'Status', 'Actions']) && rows.length === list.length && (await page.getByPlaceholder('Recognition number or entity name').getAttribute('maxlength')) === '100';
    await R(page, {
      id: 'TC_SCH_136', page: 'Admin – Certificate cancellation', category: 'Positive', priority: 'Medium', relog,
      title: 'Certificate cancellation tab: search box (100 characters) and the certificates (Entity, DPIIT number, Certificate, Issued, Status, Actions) as in the API (load time measured)',
      steps: ['Click the "Certificate cancellation" tab', 'Read the search box, columns and rows; GET /80iac/certificates?q='],
      expected: '"Cancel a Certificate of Eligibility"; search "Recognition number or entity name"; columns Entity | DPIIT number | Certificate | Issued | Status | Actions; rows = API. Ready within 3 s.',
      actual: `Columns ${head.join(' | ')}; ${rows.length} row(s): ${rows.join(' / ')}; API ${list.length}; tab ready in ${sec(m)}.`,
      pass, severity: 'Minor', mark: [certH(page), page.locator('main table').first()], markLabel: 'Certificates of Eligibility',
    });
  });
});

test('TC_SCH_137 certificate search: "Kaveri" (no certificate) and "DPIIT1"', async () => {
  await adm('TC_SCH_137', async (x, relog) => {
    const { page } = x;
    await goTimed(x, 'Certificate cancellation (address)', URLS.tab('cancel'), certH(page)); await certH(page).waitFor({ timeout: 45000 }); await A.settle(page, 500);
    const box = page.getByPlaceholder('Recognition number or entity name');
    await box.fill('Kaveri');
    const certGet = (term) => page.waitForResponse((r) => r.url().includes('/80iac/certificates?q=' + term) && r.request().method() === 'GET', { timeout: 30000 }).catch(() => null);
    const m1 = await x.timer.step('Certificate search "Kaveri"', async () => { const r = certGet('Kaveri'); await main(page).getByRole('button', { name: 'Search', exact: true }).click(); await r; }, { ready: page.getByText('No certificate found.').or(page.locator('main tbody tr').first()), tc: 'TC_SCH_137', soft: true });
    await page.waitForTimeout(500);
    const none = await page.getByText('No certificate found.').isVisible().catch(() => false);
    await box.fill('DPIIT1');
    const m2 = await x.timer.step('Certificate search "DPIIT1"', async () => { const r = certGet('DPIIT1'); await main(page).getByRole('button', { name: 'Search', exact: true }).click(); await r; }, { ready: page.locator('main tbody tr', { hasText: 'DPIIT1' }).first(), tc: 'TC_SCH_137', soft: true });
    const rows = (await page.locator('main tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const pass = none && !m2.error && rows.length >= 1 && rows.every((r) => /DPIIT1/.test(r));
    await R(page, {
      id: 'TC_SCH_137', page: 'Admin – Certificate cancellation', category: 'Negative', priority: 'Low', relog,
      title: 'Certificate search "Kaveri" (no certificate yet) shows "No certificate found."; "DPIIT1" lists the certificate of that DPIIT number',
      data: '"Kaveri"; "DPIIT1"', steps: ['Open Certificate cancellation', 'Search "Kaveri"', 'Search "DPIIT1"'],
      expected: '"No certificate found." for Kaveri (no Certificate of Eligibility); the DPIIT1 certificate row for "DPIIT1".',
      actual: `Kaveri: "No certificate found." ${none} (${sec(m1)}); DPIIT1: ${rows.join(' / ')} (${sec(m2)}).`,
      pass, severity: 'Minor', mark: [box, page.locator('main tbody').first()], markLabel: 'certificate search',
    });
  });
});

test('TC_SCH_138 opening a cancelled certificate shows its details read-only (view only)', async () => {
  await adm('TC_SCH_138', async (x, relog) => {
    const { page } = x;
    await goTimed(x, 'Certificate cancellation (address)', URLS.tab('cancel'), certH(page)); await certH(page).waitFor({ timeout: 45000 });
    await page.locator('main tbody tr').first().waitFor({ timeout: 20000 });
    const calls = await block(page);
    const row = page.locator('main tbody tr', { hasText: 'Cancelled' }).first();
    test.skip(!(await row.count()), 'no cancelled certificate on SIT');
    const name = ((await row.locator('td').first().innerText()) || '').trim();
    const m = await x.timer.step('Open cancelled certificate', () => row.getByRole('button', { name: 'Open' }).click(), { ready: page.getByRole('heading', { level: 3 }).filter({ hasText: name }).first(), tc: 'TC_SCH_138', soft: true });
    const txt = (await main(page).innerText()).split('\n').map((s) => s.trim()).filter(Boolean);
    const detail = txt.filter((l) => /^Status: |cancelled on/.test(l));
    const inputs = await page.locator('main textarea, main select').count();
    const cancelBtn = await main(page).getByRole('button', { name: /Cancel (the )?certificate|Confirm/i }).count();
    const pass = !m.error && detail.some((l) => /^Status: Cancelled/.test(l)) && !cancelBtn && !calls.length;
    await R(page, {
      id: 'TC_SCH_138', page: 'Admin – Certificate cancellation', category: 'Positive', priority: 'Low', relog,
      title: 'Open on a cancelled Certificate of Eligibility shows status, issue date, application and the cancellation reason, with no way to cancel again (view only)',
      steps: ['Open Certificate cancellation (every write blocked)', `Click "Open" on the cancelled certificate of ${name}`, 'Read the details; click nothing else'],
      expected: '"Status: Cancelled · issued … · application …" and "Certificate of Eligibility cancelled on …: <reason>"; no cancel button; Close.',
      actual: `Details: ${detail.map(q).join(' / ')}; inputs ${inputs}; cancel buttons ${cancelBtn}; writes ${calls.length}; opened in ${sec(m)}.`,
      pass, severity: 'Minor', remarks: 'View only – BNC MOTORS\' certificate is never changed by this suite.', mark: [page.getByText(/^Status: Cancelled/).first()], markLabel: 'cancelled certificate (view only)',
    });
    await main(page).getByRole('button', { name: 'Close' }).click().catch(() => {});
  });
});

// ============================================================================================================ ADMIN – REPORTS
const repH = (p) => p.getByRole('heading', { name: '80-IAC and Section 56 reports' });
const repDownload = (p) => main(p).getByRole('button', { name: 'Download', exact: true });
async function openReports(x, tc) {
  await openQueue(x);
  const m = await x.timer.step('Reports tab', () => tabLink(x.page, 'Reports').click(), { ready: repH(x.page), tc, soft: true });
  await A.settle(x.page, 500);
  return m;
}
test('TC_SCH_139 Reports tab: report types, format, dates, filters, columns and report history (timed)', async () => {
  await adm('TC_SCH_139', async (x, relog) => {
    const { page } = x;
    const m = await openReports(x, 'TC_SCH_139');
    const types = (await page.getByRole('combobox', { name: 'Report' }).locator('option').allInnerTexts()).map((s) => s.trim());
    const fmts = (await page.getByRole('combobox', { name: 'Format' }).locator('option').allInnerTexts()).map((s) => s.trim());
    const cols = await page.locator('main input[type=checkbox]').count();
    const ticked = await page.locator('main input[type=checkbox]:checked').count();
    const opt = (await A.get(page, API.reportOptions)).json || {};
    const hist = (await page.locator('main tbody tr').allInnerTexts()).length;
    const pass = !m.error && types.length === (opt.reports || []).length && types.length === 12 && JSON.stringify(fmts) === JSON.stringify(['Excel (.xlsx)', 'CSV']) && cols === (opt.columns || []).length && (await page.getByRole('heading', { name: 'Report history' }).isVisible());
    await R(page, {
      id: 'TC_SCH_139', page: 'Admin – Reports', category: 'Positive', priority: 'Medium', relog,
      title: 'Reports tab: 12 report types, Excel / CSV, From / To date, Status, State, Sector, Stage, column choice and "Report history" (load time measured)',
      steps: ['Click the "Reports" tab', 'Read the report types, formats, filters, columns and the history'],
      expected: `Report types = API (${(opt.reports || []).length}); formats Excel (.xlsx) / CSV; ${(opt.columns || []).length} columns; Report history "Everyone's reports of the last 3 months". Ready within 3 s.`,
      actual: `Types ${types.length}: ${types.join(', ')}; formats ${fmts.join(' / ')}; columns ${cols} (${ticked} ticked by default); history rows ${hist}; Reports ready in ${sec(m)}.`,
      pass, severity: 'Minor', mark: [repH(page), page.getByRole('heading', { name: 'Report history' })], markLabel: 'Reports',
    });
  });
});

test('TC_SCH_140 report without dates and without columns is refused', async () => {
  await adm('TC_SCH_140', async (x, relog) => {
    const { page } = x;
    await openReports(x, 'TC_SCH_140');
    const calls = await block(page);
    for (const c of await page.locator('main input[type=checkbox]').all()) await c.uncheck().catch(() => {});
    await repDownload(page).click(); await page.waitForTimeout(1200);
    const msgs = ['Enter the From date.', 'Enter the To date.', 'Pick at least 1 column.'];
    const shown = [];
    for (const t of msgs) if (await page.getByText(t).first().isVisible().catch(() => false)) shown.push(t);
    const pass = shown.length === 3 && !calls.length;
    await R(page, {
      id: 'TC_SCH_140', page: 'Admin – Reports', category: 'Negative', priority: 'Medium', relog,
      title: 'Report "Download" without From / To date and without any column shows "Enter the From date.", "Enter the To date.", "Pick at least 1 column." and creates nothing',
      steps: ['Open Reports (every write blocked)', 'Leave the dates empty, untick every column', 'Click "Download"'],
      expected: msgs.map(q).join(', ') + '; no report request.', actual: `Shown: ${shown.map(q).join(', ') || 'none'}; writes attempted ${calls.length ? calls.join(', ') : 'none'}.`,
      pass, severity: 'Minor', mark: [page.getByText('Enter the From date.'), page.getByText('Pick at least 1 column.')], markLabel: 'report needs dates and columns',
    });
  });
});

test('TC_SCH_141 report with "To" before "From" is refused', async () => {
  await adm('TC_SCH_141', async (x, relog) => {
    const { page } = x;
    await openReports(x, 'TC_SCH_141');
    const calls = await block(page);
    await page.getByLabel('From date').fill('2026-12-07');
    await page.getByLabel('To date').fill('2026-12-01');
    await repDownload(page).click(); await page.waitForTimeout(1200);
    const msg = page.getByText('"To" cannot be before "From".').first();
    const shown = await msg.isVisible().catch(() => false);
    await R(page, {
      id: 'TC_SCH_141', page: 'Admin – Reports', category: 'Negative', priority: 'Low', relog,
      title: 'Report with From 07 Dec 2026 and To 01 Dec 2026 shows "\\"To\\" cannot be before \\"From\\"." and creates nothing',
      data: 'From 2026-12-07, To 2026-12-01', steps: ['Open Reports (every write blocked)', 'From 2026-12-07, To 2026-12-01', 'Click "Download"'],
      expected: 'Message under the dates; no report request.', actual: `Message shown ${shown}; writes attempted ${calls.length ? calls.join(', ') : 'none'}.`,
      pass: shown && !calls.length, severity: 'Minor', mark: [msg, page.getByLabel('To date')], markLabel: 'To before From',
    });
  });
});

test('TC_SCH_142 Monthly 80-IAC report (CSV, today) is created, downloaded and listed in the history (once a day)', async () => {
  await adm('TC_SCH_142', async (x, relog) => {
    const { page } = x;
    const today = A.isoDay();
    const histBefore = (await A.get(page, API.reports)).json;
    const listOf = (j) => (Array.isArray(j) ? j : (j && (j.rows || j.items || j.reports)) || []);
    const mine = listOf(histBefore).find((r) => r.report === 'MONTHLY' && r.format === 'csv' && String(r.filters || '').startsWith(`from: ${today}; to: ${today}`) && /Super Admin/i.test(r.by || ''));
    await openReports(x, 'TC_SCH_142');
    await page.getByRole('combobox', { name: 'Report' }).selectOption('MONTHLY');
    await page.getByRole('combobox', { name: 'Format' }).selectOption('csv');
    await page.getByLabel('From date').fill(today);
    await page.getByLabel('To date').fill(today);
    const wanted = ['Reference', 'Entity', 'State', 'Applied on', 'Status'];
    for (const c of await page.locator('main input[type=checkbox]').all()) {
      const lbl = ((await c.evaluate((e) => (e.labels && e.labels[0] ? e.labels[0].innerText : ''))) || '').trim();
      if (wanted.includes(lbl)) await c.check(); else await c.uncheck();
    }
    let f = null; let m = null; let created = false; let respStatus = 0;
    if (mine) {
      // a report of today already exists (earlier run) – it is downloaded from the history instead of creating another one
      const link = page.locator('main tbody tr').filter({ hasText: `from: ${today}; to: ${today}` }).filter({ has: page.locator('td', { hasText: /^csv$/ }) }).first().getByRole('link', { name: 'Download' });
      await link.waitFor({ timeout: 30000 }).catch(() => {}); // the history rows load after the tab
      m = await x.timer.step('Report history → Download', async () => { f = await A.download(page, () => link.click()); }, { ready: link, tc: 'TC_SCH_142', soft: true });
    } else if (DRY) {
      test.skip(true, 'SCH_REVIEW_DRYRUN=1 – the report is not created');
    } else {
      const respP = page.waitForResponse((r) => /\/80iac\/reports$/.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 }).catch(() => null);
      m = await x.timer.step('Report Download → file', async () => { f = await A.download(page, () => repDownload(page).click()); }, { ready: repDownload(page), tc: 'TC_SCH_142', soft: true });
      const resp = await respP; respStatus = resp ? resp.status() : 0; created = true;
    }
    await page.waitForTimeout(1500);
    const c = f ? A.parseCsv(f.buf) : { rows: [] };
    const histRows = (await page.locator('main tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const listed = histRows.some((r) => /Monthly 80-IAC report/.test(r) && r.includes(`from: ${today}; to: ${today}`));
    const pass = !!f && JSON.stringify(c.rows[0] || []) === JSON.stringify(wanted) && listed && f.deleted && (!created || respStatus < 300);
    await R(page, {
      id: 'TC_SCH_142', page: 'Admin – Reports', category: 'Positive', priority: 'Medium', relog,
      title: 'Monthly 80-IAC report, CSV, today, 5 columns: the file has exactly the picked columns and the report is listed in "Report history"',
      data: `Report Monthly 80-IAC report; CSV; From ${today} To ${today}; columns ${wanted.join(', ')}`,
      steps: ['Open Reports', 'Choose Monthly 80-IAC report, CSV, today to today', `Tick only ${wanted.join(', ')}`, mine ? 'A report with these filters was created earlier today – Download it from Report history' : 'Click "Download"', 'Read the header; delete the file; look at Report history'],
      expected: `CSV with header ${wanted.join(', ')}; Report history row "Monthly 80-IAC report · SIT Super Admin · from: ${today}; to: ${today} · csv". Ready within 3 s.`,
      actual: `${created ? `Report created (POST /80iac/reports → ${respStatus})` : 'Report of today taken from the history (not created again)'}; file ${f ? `${f.name}, ${c.rows.length - 1} data row(s), header ${(c.rows[0] || []).join(', ')}` : 'none'}; listed in history ${listed}; deleted ${f && f.deleted}; ${sec(m)}.`,
      pass, severity: 'Major', remarks: 'One report a day at most (state-aware): a re-run downloads the report of the day from the history.', mark: [repDownload(page), page.getByRole('heading', { name: 'Report history' })], markLabel: 'report created and listed',
    });
  });
});

test('TC_SCH_143 Report history "Download" gives the earlier report in its format', async () => {
  await adm('TC_SCH_143', async (x, relog) => {
    const { page } = x;
    await openReports(x, 'TC_SCH_143');
    const row = page.locator('main tbody tr').filter({ hasText: /\bxlsx\b/ }).first().or(page.locator('main tbody tr').first()).first();
    test.skip(!(await row.count()), 'no report in the history');
    const cells = (await row.locator('td').allInnerTexts()).map((s) => s.trim());
    const fmt = cells.find((cc) => /^(xlsx|csv)$/.test(cc)) || '';
    const link = row.getByRole('link', { name: 'Download' });
    let f = null;
    const m = await x.timer.step('Report history → Download', async () => { f = await A.download(page, () => link.click()); }, { ready: link, tc: 'TC_SCH_143', soft: true });
    const okType = f && (fmt === 'xlsx' ? f.head === 'PK\u0003\u0004' : /csv$/.test(f.name));
    let rowsN = -1;
    if (f && fmt === 'xlsx') rowsN = (await A.parseXlsx(f.buf)).rows.length - 1; else if (f) rowsN = A.parseCsv(f.buf).rows.length - 1;
    const rowsCol = cells[5];
    const pass = !!f && okType && String(rowsN) === String(rowsCol) && f.deleted;
    await R(page, {
      id: 'TC_SCH_143', page: 'Admin – Reports', category: 'Positive', priority: 'Low', relog,
      title: 'Report history: "Download" of an earlier report returns a file of the listed format with the listed number of rows',
      steps: ['Open Reports', 'Click "Download" on a Report history row', 'Check type and rows; delete the file'],
      expected: 'File of the row\'s format (xlsx / csv) with as many data rows as the "Rows" column.',
      actual: `Row ${cells.slice(0, 6).join(' | ')}; file ${f ? `${f.name} (${f.size} bytes)` : 'none'}, type ok ${okType}, data rows ${rowsN}; deleted ${f && f.deleted}; ${sec(m)}.`,
      pass, severity: 'Minor', mark: [link], markLabel: 'history download',
    });
  });
});

// ============================================================================================================ ADMIN – KAVERI'S RECORD
test('TC_SCH_144 opening Kaveri Robotics\' application shows the summary from the case data (timed)', async () => {
  await adm('TC_SCH_144', async (x, relog) => {
    const { page } = x;
    await openQueue(x);
    const m = await openRecord(x, 'TC_SCH_144');
    const c = await A.kaveriCase(page); LAST_CASE = c;
    const ls = await A.lines(main(page));
    const h2 = ((await recH2(page).innerText().catch(() => '')) || '').trim();
    const e = c.entity || {};
    const exp = {
      'Applied on': A.fmtDate(c.appliedOn), 'Nature of entity': e.natureOfEntity, 'CIN / LLPIN': e.cinLlpin, Incorporated: A.fmtDate(e.incorporationDate), 'DPIIT number': e.dpiitNumber, State: e.state,
      'Incomplete count': `${c.returnedCount} of ${c.maxReturns}`, 'Status since': A.fmtDate(c.since), 'Self-score': String(c.selfScore), 'Registered office': e.officeAddress,
    };
    const got = Object.fromEntries(Object.keys(exp).map((k) => [k, valueAfter(ls, k)]));
    const appliedLine = ls.find((l) => /^Applied on /.test(l)) || '';
    if (appliedLine) got['Applied on'] = appliedLine.replace(/^Applied on /, '');
    const diffs = Object.keys(exp).filter((k) => String(got[k]) !== String(exp[k]));
    const pass = !m.error && h2 === `${REF} · ${KAVERI.entity} · ${c.statusLabel}` && !diffs.length;
    await R(page, {
      id: 'TC_SCH_144', page: 'Admin – Application record', category: 'Positive', priority: 'Critical', relog, c,
      title: `"Open" on ${REF} shows "${REF} · ${KAVERI.entity} · <status>" and the summary (applied on, entity, CIN, DPIIT number, state, PAN, contact, signatory, incomplete count, self-score, agency) from the case data (load time measured)`,
      steps: ['On the Applications tab click "Open" on Kaveri Robotics\' row', 'Read the heading and the summary', 'Compare with GET /80iac/applications/{id}'],
      expected: `Heading "${REF} · ${KAVERI.entity} · ${c.statusLabel}"; summary = API (${Object.entries(exp).map(([k, v]) => `${k} ${v}`).join('; ')}). Ready within 3 s.`,
      actual: `Heading ${q(h2)}; ${diffs.length ? `different: ${diffs.map((k) => `${k} shown ${q(got[k])} / API ${q(exp[k])}`).join('; ')}` : 'every summary value = API'}; PAN, contact (masked) and signatory ${q(valueAfter(ls, 'Signatory'))} shown. Record ready in ${sec(m)}.`,
      pass, severity: 'Major', mark: [recH2(page)], markLabel: 'Kaveri Robotics – record',
    });
  });
});

test('TC_SCH_145 the record shows the application exactly as the startup submitted it', async () => {
  await adm('TC_SCH_145', async (x, relog) => {
    const { page } = x;
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_145'); }
    const c = await A.kaveriCase(page);
    const f = c.form || {};
    const ls = await A.lines(main(page));
    const exp = { 'Field of innovation': f.fieldOfInnovation, Website: f.website, 'Splitting up or reconstruction': f.formedBySplitting, 'CA membership number': f.caMembershipNumber,
      'MoA / LLP deed': f.moaFile && f.moaFile.name, 'Board resolution': f.boardResolutionFile && f.boardResolutionFile.name, 'Pitch deck': f.pitchDeckFile && f.pitchDeckFile.name, 'CA certificate': f.caCertificateFile && f.caCertificateFile.name };
    const diffs = Object.keys(exp).filter((k) => exp[k] && valueAfter(ls, k) !== String(exp[k]));
    const tables = await page.locator('main table').evaluateAll((ts) => ts.map((t) => [...t.querySelectorAll('tbody tr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim())));
    const holders = (f.shareholdingMoa || []).every((h) => tables[0] && tables[0].some((r) => r.includes(h.name) && r.includes(String(h.sharePercent))))
      && (f.shareholdingCurrent || []).every((h) => tables[1] && tables[1].some((r) => r.includes(h.name) && r.includes(String(h.sharePercent))));
    const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
    const fy = (f.annualAccounts || []).every((a) => tables[2] && tables[2].some((r) => r.startsWith(a.financialYear) && r.includes(inr(a.revenue)) && r.includes(inr(a.profitLoss).replace('₹-', '₹-'))));
    const pass = !diffs.length && holders && fy;
    await R(page, {
      id: 'TC_SCH_145', page: 'Admin – Application record', category: 'Positive', priority: 'High', relog, c,
      title: 'Application section: field of innovation, website, splitting, CA number, document names, both shareholding tables and the accounts per financial year = the submitted form',
      steps: ['Open Kaveri Robotics\' record', 'Read the Application section, Shareholding as per MoA, Current shareholding, Accounts and returns', 'Compare with the form in GET /80iac/applications/{id}'],
      expected: `Values as submitted: ${Object.entries(exp).filter(([, v]) => v).map(([k, v]) => `${k} ${q(v)}`).join('; ')}; shareholders and shares; revenue and profit / loss per year in ₹.`,
      actual: `${diffs.length ? `Different: ${diffs.map((k) => `${k} shown ${q(valueAfter(ls, k))}`).join('; ')}` : 'All values = form'}; MoA table ${q((tables[0] || []).join(' / '))}; current ${q((tables[1] || []).join(' / '))}; accounts ${q((tables[2] || []).join(' / '))}; shareholding ok ${holders}; accounts ok ${fy}.`,
      pass, severity: 'Major', mark: [page.getByRole('heading', { name: 'Application', exact: true })], markLabel: 'application as submitted',
    });
  });
});

test('TC_SCH_146 every document of the application opens as a PDF in a new tab (preview)', async () => {
  await adm('TC_SCH_146', async (x, relog) => {
    const { page } = x;
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_146'); }
    const links = await page.locator('main a[href*="/files/"]').evaluateAll((a) => a.map((e) => ({ text: e.innerText.trim(), href: e.getAttribute('href'), target: e.getAttribute('target'), rel: e.getAttribute('rel') })));
    const res = [];
    for (const l of links) {
      const r = await A.get(page, l.href);
      const fname = (r.disposition.match(/filename="?([^";]+)"?/) || [])[1] || '';
      res.push({ ...l, status: r.status, ok: r.status === 200 && /application\/pdf/.test(r.type) && r.head.startsWith('%PDF-') && /^inline/.test(r.disposition) && fname === l.text && l.target === '_blank', size: r.size });
    }
    // preview of the first document in a new tab (timed; visible browser: PDF in the tab, headless: PDF handed over as a file)
    let doc = null; let m = null;
    if (links.length) {
      m = await x.timer.step(`Preview ${links[0].text} (new tab)`, async () => { doc = await openDoc(page, page.locator('main a[href*="/files/"]').first()); }, { ready: recH2(page), tc: 'TC_SCH_146', soft: true });
    }
    const pass = links.length > 0 && res.every((r) => r.ok) && !!doc && doc.tab && doc.ok;
    await R(page, {
      id: 'TC_SCH_146', page: 'Admin – Application record', category: 'Positive', priority: 'High', relog,
      title: `Each of the ${links.length} document links (MoA, board resolution, pitch deck, CA certificate, supporting documents, balance sheets, P&L, ITRs) opens the PDF inline in a new tab`,
      steps: ['Open Kaveri Robotics\' record', 'Click the first document (new tab opens)', 'Request every document link: status, type, first bytes, Content-Disposition', 'Close the tab'],
      expected: 'Every link: target _blank; HTTP 200, application/pdf, starts %PDF-, "inline; filename=<the name shown>" (preview in the browser, not a forced download).',
      actual: `${res.filter((r) => r.ok).length} of ${res.length} documents ok: ${res.map((r) => `${r.text} ${r.status}${r.ok ? '' : ' NOT OK'} (${r.size} B)`).join('; ')}. Click on ${links[0] && links[0].text}: new tab ${doc && doc.tab ? 'opened' : 'NOT opened'}, ${doc ? doc.how : 'not clicked'} in ${sec(m)} (${HEADED ? 'visible browser' : 'headless run – a visible browser shows the PDF in the tab'}).`,
      pass, severity: 'Major', mark: [page.locator('main a[href*="/files/"]').first()], markLabel: `${links.length} documents open as PDF`,
    });
  });
});

test('TC_SCH_147 80-IAC scorecard: self marks add up to the self-score; admin not scored yet', async () => {
  await adm('TC_SCH_147', async (x, relog) => {
    const { page } = x;
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_147'); }
    const c = await A.kaveriCase(page);
    const sc = page.locator('section, div').filter({ has: page.getByRole('heading', { name: '80-IAC scorecard' }) }).last();
    const rows = await sc.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.innerText.trim())));
    const sum = rows.reduce((s, r) => s + (Number(r[3]) || 0), 0);
    const ls = await A.lines(sc);
    const selfLine = ls.find((l) => /^Self:/.test(l)) || '';
    const adminLine = ls.find((l) => /^Admin:/.test(l)) || '';
    const total = Number((selfLine.match(/(\d+) of 350/) || [])[1]);
    const pass = rows.length === 12 && sum === c.selfScore && total === c.selfScore && /not scored yet|of 350/.test(adminLine);
    await R(page, {
      id: 'TC_SCH_147', page: 'Admin – Application record', category: 'Positive', priority: 'Medium', relog, c,
      title: '80-IAC scorecard lists the 12 parameters with answer, evidence and self marks; their sum = self-score (of 350); admin marks not given yet',
      steps: ['Open Kaveri Robotics\' record', 'Read the 80-IAC scorecard', 'Add the self marks'],
      expected: `12 parameters; sum of self marks = ${c.selfScore} = "… · ${c.selfScore} of 350"; "Admin: not scored yet" before evaluation.`,
      actual: `${rows.length} parameters; self marks ${rows.map((r) => `${r[0]} ${r[3]}`).join(', ')} = ${sum}; ${q(selfLine)}; ${q(adminLine)}.`,
      pass, severity: 'Major', mark: [page.getByRole('heading', { name: '80-IAC scorecard' })], markLabel: `self-score ${sum}`,
    });
  });
});

test('TC_SCH_148 recommendations, case thread notice and "Export thread as PDF"', async () => {
  await adm('TC_SCH_148', async (x, relog) => {
    const { page } = x;
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_148'); }
    const c = await A.kaveriCase(page);
    const reco = await page.getByText('No recommendation yet.').isVisible().catch(() => false);
    const notice = await page.getByText('The startup never sees this thread. Comments cannot be edited after saving.').isVisible().catch(() => false);
    const link = page.getByRole('link', { name: 'Export thread as PDF' });
    let f = null;
    const m = await x.timer.step('Export thread as PDF', async () => { f = await A.download(page, () => link.click()); }, { ready: link, tc: 'TC_SCH_148', soft: true });
    const pass = notice && !!f && f.head.startsWith('%PDF') && f.name === `80-iac-thread-${REF}.pdf` && f.deleted;
    await R(page, {
      id: 'TC_SCH_148', page: 'Admin – Application record', category: 'Positive', priority: 'Low', relog, c,
      title: 'Recommendations ("No recommendation yet."), case thread notice "The startup never sees this thread…" and "Export thread as PDF" → PDF file',
      steps: ['Open Kaveri Robotics\' record', 'Read Recommendations and Case thread', 'Click "Export thread as PDF"; delete the file'],
      expected: `Notice shown; file 80-iac-thread-${REF}.pdf (PDF).`,
      actual: `Recommendations "No recommendation yet." ${reco}; notice ${notice}; comments ${(c.comments || []).length}; file ${f ? `${f.name}, ${f.size} bytes, starts ${q(f.head)}` : 'none'} in ${sec(m)}; deleted ${f && f.deleted}.`,
      pass, severity: 'Minor', mark: [link, page.getByRole('heading', { name: 'Case thread (DPIIT users only)' })], markLabel: 'thread PDF',
    });
  });
});

test('TC_SCH_149 case thread: an empty comment and a comment over 1,000 characters are refused', async () => {
  await adm('TC_SCH_149', async (x, relog) => {
    const { page } = x;
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_149'); }
    const calls = await block(page);
    const ta = page.getByRole('textbox', { name: 'Comment', exact: true });
    const add = page.getByRole('button', { name: 'Add comment' });
    await ta.fill('   ');
    await add.click(); await page.waitForTimeout(800);
    const e1 = await page.getByText('Enter a comment.').isVisible().catch(() => false);
    await ta.fill('x'.repeat(1001));
    const counter = ((await A.lines(main(page))).find((l) => /^\d+ \/ 1000$/.test(l))) || '';
    await add.click(); await page.waitForTimeout(800);
    const e2 = await page.getByText('Up to 1,000 characters.').isVisible().catch(() => false);
    const pass = e1 && e2 && counter === '1001 / 1000' && !calls.length;
    await R(page, {
      id: 'TC_SCH_149', page: 'Admin – Application record', category: 'Negative', priority: 'Medium', relog,
      title: 'Case thread: "Add comment" with spaces only shows "Enter a comment."; 1,001 characters show the counter "1001 / 1000" and "Up to 1,000 characters." – nothing saved',
      data: '3 spaces; 1,001 × "x"', steps: ['Open Kaveri Robotics\' record (every write blocked)', 'Comment of spaces → "Add comment"', 'Comment of 1,001 characters → "Add comment"'],
      expected: '"Enter a comment."; counter in red "1001 / 1000" and "Up to 1,000 characters."; no request.',
      actual: `Spaces: ${e1 ? '"Enter a comment."' : 'no message'}; 1,001: counter ${q(counter)}, ${e2 ? '"Up to 1,000 characters."' : 'no message'}; writes attempted ${calls.length ? calls.join(', ') : 'none'}.`,
      pass, severity: 'Minor', mark: [page.getByText('Up to 1,000 characters.'), ta], markLabel: 'comment limits',
    });
    await ta.fill('');
  });
});

test('TC_SCH_150 audit history lists every status change of the application (date, by, action, from → to)', async () => {
  await adm('TC_SCH_150', async (x, relog) => {
    const { page } = x;
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_150'); }
    const c = await A.kaveriCase(page);
    const sec2 = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Audit history' }) }).last();
    const rows = (await sec2.locator('tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const exp = (c.history || []).map((h) => `${A.fmtInstant(h.at)} ${h.by} ${h.action} ${h.fromLabel || '—'} → ${h.toLabel}`);
    const pass = rows.length === exp.length && exp.every((e, i) => rows[i] && rows[i].startsWith(e));
    await R(page, {
      id: 'TC_SCH_150', page: 'Admin – Application record', category: 'Positive', priority: 'High', relog, c,
      title: 'Audit history shows each event of the application – date, by, action, from → to, reason, notice – as stored',
      steps: ['Open Kaveri Robotics\' record', 'Read the Audit history', 'Compare with "history" of GET /80iac/applications/{id}'],
      expected: `${exp.length} row(s): ${exp.join(' / ')}.`, actual: `${rows.length} row(s): ${rows.join(' / ')}.`,
      pass, severity: 'Major', mark: [page.getByRole('heading', { name: 'Audit history' })], markLabel: 'audit history',
    });
  });
});

// ============================================================================================================ ADMIN – SCREENING (before the decision)
/** Record open with the screening form; the case is skipped when the application is past screening. */
async function screeningOpen(x, tc) {
  const c = await A.kaveriCase(x.page); LAST_CASE = c;
  const st = A.stageOf(c);
  test.skip(!['SCREENING', 'RESUBMITTED'].includes(st), `Kaveri's application is at stage ${st}: the screening form is not offered any more (this case ran while it was Submitted)`);
  if (!(await scrSec(x.page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, tc); }
  await scrSec(x.page).waitFor({ timeout: 20000 });
  return c;
}
const scrRadio = (p, name) => scrSec(p).getByRole('radio', { name, exact: true });
const scrSubmit = (p) => scrSec(p).getByRole('button', { name: 'Submit', exact: true });

test('TC_SCH_151 screening offers Verify documents / Incomplete / Reject / Archive; the technical agency cannot be chosen before verification', async () => {
  await adm('TC_SCH_151', async (x, relog) => {
    const { page } = x;
    const c = await screeningOpen(x, 'TC_SCH_151');
    const status = ((await scrSec(page).locator('p').first().innerText().catch(() => '')) || '').trim();
    const opts = await scrSec(page).getByRole('radio').evaluateAll((a) => a.map((e) => `${e.parentElement.innerText.trim()}${e.disabled ? ' (disabled)' : ''}`));
    const ag = agencySec(page);
    const why = ((await ag.locator('p').first().innerText().catch(() => '')) || '').trim();
    const agDisabled = await ag.locator('input').evaluateAll((a) => a.length > 0 && a.every((e) => e.disabled));
    const goDis = await ag.getByRole('button', { name: 'Go' }).isDisabled().catch(() => null);
    const pass = JSON.stringify(opts) === JSON.stringify(['Verify documents', 'Incomplete', 'Reject', 'Archive']) && new RegExp(`^Current status: ${c.statusLabel} · returned incomplete ${c.returnedCount} of ${c.maxReturns}$`).test(status) && agDisabled && goDis === true;
    await R(page, {
      id: 'TC_SCH_151', page: 'Admin – Screening', category: 'Negative', priority: 'High', relog, c,
      title: 'Screening of a Submitted application: "Current status … · returned incomplete n of 20", options Verify documents / Incomplete / Reject / Archive; "Assign to technical agency" stays locked until the documents are verified',
      steps: ['Open Kaveri Robotics\' record', 'Read the Screening section', 'Read the "Assign to technical agency" section and try its fields'],
      expected: 'Four options enabled; agency section: NRDC, TIFAC, cut-off date, IMB meeting numbers and "Go" disabled with the reason "A technical agency is assigned once the documents are verified…".',
      actual: `${q(status)}; options ${opts.map(q).join(', ')}; agency note ${q(why)}; agency fields all disabled ${agDisabled}; Go disabled ${goDis}.`,
      pass, severity: 'Major', mark: [scrSec(page), ag.getByRole('button', { name: 'Go' })], markLabel: 'agency locked before verification',
    });
  });
});

test('TC_SCH_152 screening Submit without an action is refused ("Choose an action.")', async () => {
  await adm('TC_SCH_152', async (x, relog) => {
    const { page } = x;
    await screeningOpen(x, 'TC_SCH_152');
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    const calls = await block(page);
    await scrSubmit(page).click(); await page.waitForTimeout(800);
    const msg = scrSec(page).getByText('Choose an action.');
    const shown = await msg.isVisible().catch(() => false);
    await R(page, {
      id: 'TC_SCH_152', page: 'Admin – Screening', category: 'Negative', priority: 'Medium', relog,
      title: 'Screening "Submit" with no option chosen shows "Choose an action." and sends nothing',
      steps: ['Open Kaveri Robotics\' record (every write blocked)', 'Choose no screening option', 'Click "Submit"'],
      expected: '"Choose an action."; no request.', actual: `Message ${shown}; writes attempted ${calls.length ? calls.join(', ') : 'none'}.`,
      pass: shown && !calls.length, severity: 'Major', mark: [msg, scrSubmit(page)], markLabel: 'Choose an action.',
    });
  });
});

const REASONS = ['Audited financials', 'Income-tax returns', 'MoA / LLP deed', 'Board resolution', 'Pitch deck', 'Shareholding', 'CA certificate', 'Field of innovation', 'Other'];
test('TC_SCH_153 "Incomplete" lists the 9 reasons with the text the startup will see; no reason is refused', async () => {
  await adm('TC_SCH_153', async (x, relog) => {
    const { page } = x;
    const c = await screeningOpen(x, 'TC_SCH_153');
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    const calls = await block(page);
    await scrRadio(page, 'Incomplete').check();
    const boxes = await scrSec(page).getByRole('checkbox').evaluateAll((a) => a.map((e) => e.closest('label').innerText.replace(/\s+/g, ' ').trim()));
    const apiR = ((c.screening && c.screening.reasons) || []).map((r) => (r.text ? `${r.label} ${r.text}` : r.label));
    await scrSubmit(page).click(); await page.waitForTimeout(800);
    const msg = scrSec(page).getByText('Choose at least 1 reason.');
    const shown = await msg.isVisible().catch(() => false);
    const hint = await scrSec(page).getByText('The startup sees these reasons and can correct and resubmit the application.').isVisible().catch(() => false);
    const pass = boxes.length === 9 && REASONS.every((r, i) => boxes[i] && boxes[i].startsWith(r)) && JSON.stringify(boxes) === JSON.stringify(apiR) && shown && hint && !calls.length;
    await R(page, {
      id: 'TC_SCH_153', page: 'Admin – Screening', category: 'Negative', priority: 'High', relog, c,
      title: '"Incomplete" shows 9 reasons (Audited financials … Field of innovation, Other) with their texts; Submit with no reason ticked shows "Choose at least 1 reason."',
      steps: ['Open the record (every write blocked)', 'Choose "Incomplete"', 'Read the reasons', 'Click "Submit" without ticking a reason'],
      expected: `Reasons ${REASONS.map(q).join(', ')} with the texts of the reason master (API); hint "The startup sees these reasons and can correct and resubmit the application."; "Choose at least 1 reason."; no request.`,
      actual: `${boxes.length} reasons: ${boxes.map((b) => q(b.slice(0, 60))).join(', ')}; same as API ${JSON.stringify(boxes) === JSON.stringify(apiR)}; hint ${hint}; message ${shown}; writes ${calls.length}.`,
      pass, severity: 'Major', mark: [msg, scrRadio(page, 'Incomplete')], markLabel: 'Choose at least 1 reason.',
    });
  });
});

test('TC_SCH_154 "Incomplete" + "Other": the other reason must be 2–1,000 characters', async () => {
  await adm('TC_SCH_154', async (x, relog) => {
    const { page } = x;
    await screeningOpen(x, 'TC_SCH_154');
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    const calls = await block(page);
    await scrRadio(page, 'Incomplete').check();
    await scrSec(page).getByRole('checkbox', { name: 'Other', exact: true }).check();
    const box = scrSec(page).getByRole('textbox', { name: /^Other reason/ });
    const max = await box.getAttribute('maxlength');
    const res = [];
    for (const [label, v] of [['empty', ''], ['spaces only', '     '], ['1 character', 'A'], ['1,001 characters', 'B'.repeat(1001)]]) {
      await box.fill(v); await scrSubmit(page).click(); await page.waitForTimeout(700);
      res.push({ label, len: (await box.inputValue()).length, msg: await scrSec(page).getByText('Enter 2–1,000 characters.').isVisible().catch(() => false) });
    }
    await box.fill('B'.repeat(1001)); await scrSubmit(page).click(); await page.waitForTimeout(600);
    const pass = res.every((r) => r.msg) && max === '1001' && calls.length === 0;
    await R(page, {
      id: 'TC_SCH_154', page: 'Admin – Screening', category: 'Negative', priority: 'Medium', relog,
      title: '"Other" reason empty, spaces only, 1 character or 1,001 characters shows "Enter 2–1,000 characters." and sends nothing',
      data: '""; 5 spaces; "A"; 1,001 × "B"', steps: ['Open the record (every write blocked)', 'Choose "Incomplete", tick "Other"', 'Try each value in "Other reason" and click "Submit"'],
      expected: '"Enter 2–1,000 characters." each time; no request.',
      actual: `${res.map((r) => `${r.label} (${r.len} chars): ${r.msg ? 'message' : 'NO message'}`).join('; ')}; maxlength ${max}; writes attempted ${calls.length ? calls.join(', ') : 'none'}.`,
      pass, severity: 'Minor', mark: [scrSec(page).getByText('Enter 2–1,000 characters.'), box], markLabel: 'Other reason 2–1,000',
    });
  });
});

test('TC_SCH_155 "Reject": the rejection reason must be 2–500 characters', async () => {
  await adm('TC_SCH_155', async (x, relog) => {
    const { page } = x;
    await screeningOpen(x, 'TC_SCH_155');
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    const calls = await block(page);
    await scrRadio(page, 'Reject').check();
    const box = scrSec(page).getByRole('textbox', { name: /^Rejection reason/ });
    const max = await box.getAttribute('maxlength');
    const hint = await scrSec(page).getByText('Shown to the startup. 2–500 characters.').isVisible().catch(() => false);
    const res = [];
    for (const [label, v] of [['empty', ''], ['spaces only', '     '], ['1 character', 'R'], ['501 characters', 'R'.repeat(501)]]) {
      await box.fill(v); await scrSubmit(page).click(); await page.waitForTimeout(700);
      res.push({ label, len: (await box.inputValue()).length, msg: await scrSec(page).getByText('Enter 2–500 characters.').isVisible().catch(() => false) });
    }
    const pass = res.every((r) => r.msg) && max === '501' && hint && calls.length === 0;
    await R(page, {
      id: 'TC_SCH_155', page: 'Admin – Screening', category: 'Negative', priority: 'High', relog,
      title: '"Reject" with the rejection reason empty, spaces only, 1 character or 501 characters shows "Enter 2–500 characters." and sends nothing',
      data: '""; 5 spaces; "R"; 501 × "R"', steps: ['Open the record (every write blocked)', 'Choose "Reject"', 'Try each value in "Rejection reason" and click "Submit"'],
      expected: 'Hint "Shown to the startup. 2–500 characters."; "Enter 2–500 characters." each time; no request.',
      actual: `Hint ${hint}; ${res.map((r) => `${r.label} (${r.len} chars): ${r.msg ? 'message' : 'NO message'}`).join('; ')}; maxlength ${max}; writes attempted ${calls.length ? calls.join(', ') : 'none'}.`,
      pass, severity: 'Major', mark: [scrSec(page).getByText('Enter 2–500 characters.'), box], markLabel: 'Rejection reason 2–500',
    });
  });
});

test('TC_SCH_156 a valid "Reject" goes out as one request with the reason and the expected status (blocked – nothing saved)', async () => {
  await adm('TC_SCH_156', async (x, relog) => {
    const { page } = x;
    const c = await screeningOpen(x, 'TC_SCH_156');
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    const posts = [];
    const onReq = (r) => { if (r.method() === 'POST' && /\/screening$/.test(r.url())) posts.push(r.postData() || ''); };
    page.on('request', onReq);
    const calls = await block(page);
    await scrRadio(page, 'Reject').check();
    await scrSec(page).getByRole('textbox', { name: /^Rejection reason/ }).fill('QA negative test – this rejection is blocked and never saved.');
    await scrSubmit(page).click(); await page.waitForTimeout(1500);
    page.off('request', onReq);
    const err = await scrSec(page).getByText('The screening could not be saved.').isVisible().catch(() => false);
    await unblock();
    const after = await A.kaveriCase(page);
    let body = {}; try { body = JSON.parse(posts[0] || '{}'); } catch { /* */ }
    const pass = posts.length === 1 && body.action === 'REJECT' && body.expectedStatus === c.status && /never saved/.test(body.rejectionReason || '') && err && after.status === c.status;
    await R(page, {
      id: 'TC_SCH_156', page: 'Admin – Screening', category: 'Negative', priority: 'High', relog, c,
      title: 'A valid "Reject" sends exactly one POST …/screening with action REJECT, the reason and expectedStatus; with the write blocked the page says "The screening could not be saved." and the status stays',
      data: 'Rejection reason "QA negative test – this rejection is blocked and never saved."', steps: ['Open the record (every write blocked)', 'Choose "Reject", enter a valid reason', 'Click "Submit"', 'Read the message; re-read the status from the API'],
      expected: `One request {action: REJECT, rejectionReason, expectedStatus: ${c.status}}; error message when it fails; status still ${c.statusLabel} – nothing is rejected.`,
      actual: `Requests ${posts.length}: ${posts.map((p) => p.slice(0, 160)).join(' | ')}; blocked ${calls.length}; message "The screening could not be saved." ${err}; status after ${after.statusLabel}.`,
      pass, severity: 'Major', remarks: 'expectedStatus lets the server refuse a decision taken on an out-of-date page (optimistic locking).', mark: [scrSec(page).getByText('The screening could not be saved.')], markLabel: 'blocked – nothing saved',
    });
  });
});

test('TC_SCH_157 "Archive" asks for a confirmation and a reason before removing a submitted application', async () => {
  await adm('TC_SCH_157', async (x, relog) => {
    const { page } = x;
    const c = await screeningOpen(x, 'TC_SCH_157');
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    const posts = [];
    const dialogs = [];
    const onReq = (r) => { if (r.method() === 'POST' && /\/screening$/.test(r.url())) posts.push(r.postData() || ''); };
    const onDlg = (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); };
    page.on('request', onReq); page.on('dialog', onDlg);
    const calls = await block(page);
    await scrRadio(page, 'Archive').check(); await page.waitForTimeout(400);
    const note = ((await scrSec(page).getByText(/^Archived applications leave/).innerText().catch(() => '')) || '').trim();
    const fields = await scrSec(page).locator('textarea, input[type=text], select').count();
    await scrSubmit(page).click(); await page.waitForTimeout(1500);
    const modal = await page.locator('[role=dialog], [role=alertdialog], dialog[open]').count();
    page.off('request', onReq); page.off('dialog', onDlg);
    await unblock();
    const after = await A.kaveriCase(page);
    const pass = (dialogs.length > 0 || modal > 0 || fields > 0) && posts.length === 0;
    await R(page, {
      id: 'TC_SCH_157', page: 'Admin – Screening', category: 'Negative', priority: 'High', relog, c,
      title: '"Archive" on a submitted application: one click on "Submit" sends the archive at once – no confirmation and no reason for the startup',
      steps: ['Open the record (every write blocked)', 'Choose "Archive"', 'Click "Submit"', 'Watch for a confirmation and a reason field'],
      expected: 'An irreversible action that removes the application from the startup\'s page asks "Are you sure?" and records a reason the startup can read (as Incomplete and Reject do).',
      actual: `Note ${q(note)}; reason fields ${fields}; confirmation ${dialogs.length || modal ? 'shown' : 'none'}; requests sent at once: ${posts.length} (${posts.join(' | ').slice(0, 120)}) – aborted by the test; status after ${after.statusLabel}.`,
      pass, severity: 'Minor', remarks: 'Archive was never really submitted (request blocked). Verify documents also has no confirmation, but it is not destructive.',
      mark: [scrRadio(page, 'Archive'), scrSubmit(page)], markLabel: 'archive without confirmation or reason',
    });
  });
});

test('TC_SCH_158 double-click on screening "Submit" sends only one request', async () => {
  await adm('TC_SCH_158', async (x, relog) => {
    const { page } = x;
    const c = await screeningOpen(x, 'TC_SCH_158');
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    // slow "server": every write waits 2 s and is then aborted (never saved), so a second click lands while the first is pending
    const posts = [];
    const slow = async (route) => { const r = route.request(); if (r.method() === 'GET' || !/sit\.bhaskardev\.in/.test(r.url())) return route.fallback(); if (/\/screening$/.test(r.url())) posts.push(Date.now()); await new Promise((res) => setTimeout(res, 2000)); return route.abort(); };
    await page.route('**/*', slow);
    try {
      await scrRadio(page, 'Verify documents').check();
      await scrSubmit(page).dblclick();
      await page.waitForTimeout(3500);
    } finally { await page.unroute('**/*', slow); }
    const after = await A.kaveriCase(page);
    const pass = posts.length === 1 && after.status === c.status;
    await R(page, {
      id: 'TC_SCH_158', page: 'Admin – Screening', category: 'Negative', priority: 'Medium', relog, c,
      title: 'Double-click on "Submit" (Verify documents) while the first request is pending sends one request only',
      data: 'Every write held 2 s and then aborted (never saved)', steps: ['Open the record', 'Choose "Verify documents"', 'Double-click "Submit"'],
      expected: 'Submit is disabled while saving: exactly one POST …/screening.', actual: `POST …/screening sent ${posts.length} time(s); status after ${after.statusLabel} (nothing saved).`,
      pass, severity: 'Minor', remarks: 'The server also refuses a second decision through expectedStatus.', mark: [scrSubmit(page)], markLabel: `${posts.length} request(s) on double-click`,
    });
  });
});

// ------------------------------------------------------------------------------------------------ REAL ACTION 1: Incomplete
let DECIDED = null; // { at, ms } of the real Incomplete decision of this run
test('TC_SCH_159 REAL – screening "Incomplete" (Field of innovation + Other) returns the application to the startup (timed)', async () => {
  await adm('TC_SCH_159', async (x, relog) => {
    const { page } = x;
    let c = await A.kaveriCase(page); LAST_CASE = c;
    const st = A.stageOf(c);
    test.skip(st !== 'SCREENING', `Kaveri's application is at stage ${st}: the "Incomplete" decision was taken earlier – never twice`);
    if (!(await scrSec(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_159'); }
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    await scrRadio(page, 'Incomplete').check();
    await scrSec(page).getByRole('checkbox', { name: /^Field of innovation/ }).check();
    await scrSec(page).getByRole('checkbox', { name: 'Other', exact: true }).check();
    await scrSec(page).getByRole('textbox', { name: /^Other reason/ }).fill(OTHER_REASON);
    test.skip(DRY, 'SCH_REVIEW_DRYRUN=1 – stopped before the real "Incomplete" decision');
    c = await A.kaveriCase(page); // read again right before the click: another tester may have acted meanwhile
    test.skip(A.stageOf(c) !== 'SCREENING', `stage changed to ${A.stageOf(c)} before the click – nothing done`);
    const respP = page.waitForResponse((r) => r.url().endsWith(API.screening(c.id)) && r.request().method() === 'POST', { timeout: 60000 }).catch(() => null);
    const ok = scrSec(page).getByText(/^Returned incomplete \(\d+ of \d+\)\./).or(page.getByText(/^Returned incomplete \(\d+ of \d+\)\./)).first();
    const m = await x.timer.step('Screening: Incomplete → Submit', () => scrSubmit(page).click(), { ready: ok.or(scrSec(page).getByText('The screening could not be saved.')), tc: 'TC_SCH_159', soft: true, timeout: 60000 });
    const resp = await respP;
    let body = ''; try { body = await resp.request().postData(); } catch { /* */ }
    const msg = ((await ok.innerText().catch(() => '')) || '').trim();
    const after = await A.kaveriCase(page); LAST_CASE = after;
    DECIDED = { at: new Date().toISOString(), ms: m.ms };
    const pass = !m.error && resp && resp.status() === 200 && after.status === 'INCOMPLETE' && after.returnedCount === (c.returnedCount || 0) + 1 && /^Returned incomplete \(1 of 20\)\. The startup sees the reasons and can correct the application\.$/.test(msg);
    await R(page, {
      id: 'TC_SCH_159', page: 'Admin – Screening', category: 'Positive', priority: 'Critical', relog, c,
      title: 'REAL – "Incomplete" with the reasons "Field of innovation" and "Other" sends the application back to the startup: "Returned incomplete (1 of 20)…", status Incomplete (load time measured)',
      data: `Reasons: Field of innovation ("Please describe the innovation more clearly (Entity and innovation).") + Other: "${OTHER_REASON}"`,
      steps: ['Open Kaveri Robotics\' record (status Submitted)', 'Choose "Incomplete"', 'Tick "Field of innovation" and "Other", type the other reason', 'Click "Submit" once'],
      expected: 'POST …/screening {action INCOMPLETE, reasons [FIELD_OF_INNOVATION, OTHER], otherReason, expectedStatus SUBMITTED} → 200; "Returned incomplete (1 of 20). The startup sees the reasons and can correct the application."; status Incomplete, returned 1 of 20. Ready within 3 s.',
      actual: `POST → ${resp ? resp.status() : 'none'} (${(body || '').slice(0, 220)}); message ${q(msg)}; status now ${after.statusLabel}, returned ${after.returnedCount} of ${after.maxReturns}, reasons ${q(after.reasons || '')}. Decision saved in ${sec(m)} at ${DECIDED.at.slice(11, 19)} UTC.`,
      pass, severity: 'Critical', mark: [ok], markLabel: 'returned incomplete to the startup',
    });
  });
});

test('TC_SCH_160 after "Incomplete": queue, counts, record and audit history show the return; the screening options are gone', async () => {
  await adm('TC_SCH_160', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page); LAST_CASE = c;
    const st = A.stageOf(c);
    const inc = (c.history || []).find((h) => h.to === 'INCOMPLETE');
    test.skip(!inc, `no "Incomplete" decision in the history yet (stage ${st})`);
    await openQueue(x);
    const row = (await queueRows(page)).find((r) => r.ref === REF) || {};
    const { counts } = await queueCounts(page);
    const api = await apiQueue(page);
    await openRecord(x, 'TC_SCH_160', `Open ${REF} after the decision`);
    const reasons = ((await page.getByTestId('case-reasons').innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    const count = ((await page.getByTestId('incomplete-count').innerText().catch(() => '')) || '').trim();
    const hist = (await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Audit history' }) }).last().locator('tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const incRow = hist.find((h) => /→ Incomplete/.test(h)) || '';
    const scrShown = await scrSec(page).isVisible().catch(() => false);
    const opts = scrShown ? await scrSec(page).getByRole('radio').evaluateAll((a) => a.map((e) => ({ name: e.parentElement.innerText.trim(), disabled: e.disabled, why: e.closest('label') ? e.closest('label').getAttribute('title') || '' : '' }))) : [];
    const allLocked = !scrShown || (opts.length > 0 && opts.every((o) => o.disabled));
    const goLocked = await agencySec(page).getByRole('button', { name: 'Go' }).isDisabled().catch(() => true);
    const now = st === 'WITH_STARTUP';
    const pass = !!incRow && /Field of innovation|innovation/i.test(incRow + reasons) && (!now || (row.status === 'Incomplete' && counts.Incomplete === apiCounts(api).Incomplete && /^Reasons given to the startup:/.test(reasons) && count === `${c.returnedCount} of ${c.maxReturns}` && allLocked && goLocked));
    await R(page, {
      id: 'TC_SCH_160', page: 'Admin – Screening', category: 'Positive', priority: 'High', relog, c,
      title: 'After "Incomplete": list row and counts show Incomplete, the record shows "Reasons given to the startup", "Incomplete count 1 of 20" and an audit row Submitted → Incomplete; no screening action or agency can be taken while it is with the startup',
      steps: ['Open the Applications tab: Kaveri\'s row and the counts', 'Open the record: reasons, incomplete count, audit history, screening section'],
      expected: 'Row status Incomplete; counts = API; "Reasons given to the startup: …" with both reasons; "1 of 20"; audit row "… Super Admin … Submitted → Incomplete" with the reasons; every screening option disabled with its reason and the agency form locked while the application is with the startup.',
      actual: `Stage ${st}. Row ${row.ref} ${row.status}; counts ${JSON.stringify(counts)}; ${q(reasons.slice(0, 260))}; incomplete count ${q(count)}; audit ${q(incRow.slice(0, 260))}; screening options ${opts.map((o) => `${o.name} ${o.disabled ? 'disabled' : 'ENABLED'}${o.why ? ` (${o.why})` : ''}`).join('; ') || 'not shown'}; agency Go disabled ${goLocked}.`,
      pass, severity: 'Major', mark: [page.getByTestId('case-reasons'), page.getByRole('heading', { name: 'Audit history' })], markLabel: 'returned to the startup',
    });
  });
});

test('TC_SCH_161 browser Back / Forward after the decision show the saved status and send nothing again', async () => {
  await adm('TC_SCH_161', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page);
    test.skip(!(c.history || []).some((h) => h.to === 'INCOMPLETE'), 'runs after the "Incomplete" decision');
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_161'); }
    const posts = [];
    const onReq = (r) => { if (r.method() !== 'GET' && /sit\.bhaskardev\.in\/admin\/api/.test(r.url())) posts.push(`${r.method()} ${r.url().replace(/^https:\/\/[^/]+/, '')}`); };
    page.on('request', onReq);
    const mb = await x.timer.step('Browser Back → list', () => page.goBack(), { ready: kaveriRow(page), tc: 'TC_SCH_161', soft: true });
    await page.waitForTimeout(500);
    const rowB = (await queueRows(page)).find((r) => r.ref === REF) || {};
    const mf = await x.timer.step('Browser Forward → record', () => page.goForward(), { ready: recH2(page), tc: 'TC_SCH_161', soft: true });
    const h2 = ((await recH2(page).innerText().catch(() => '')) || '').trim();
    page.off('request', onReq);
    const pass = !mb.error && !mf.error && rowB.status === c.statusLabel && h2.endsWith(`· ${c.statusLabel}`) && !posts.length;
    await R(page, {
      id: 'TC_SCH_161', page: 'Admin – Screening', category: 'Negative', priority: 'Medium', relog, c,
      title: 'Browser Back after the decision shows the list with the new status; Forward shows the record with the new status; no request is sent again',
      steps: ['On the record after the decision press the browser Back button', 'Press Forward'],
      expected: `List row ${REF} "${c.statusLabel}"; record heading "… · ${c.statusLabel}"; no POST / PUT.`,
      actual: `Back → row ${rowB.ref} ${rowB.status} (${sec(mb)}); Forward → ${q(h2)} (${sec(mf)}); writes sent ${posts.length ? posts.join(', ') : 'none'}.`,
      pass, severity: 'Major', mark: [recH2(page)], markLabel: 'no resubmission on Back / Forward',
    });
  });
});

// ============================================================================================================ STARTUP – RE-SUBMISSION
const SJ = 'Admin review – 80-IAC (startup re-submission)';
const NEW_FOI = 'Autonomous warehouse robots with vision-based picking and fleet software for small manufacturers.';
const STATUS_URL = '/recognition-apply/80-iac';
const statusH = (p) => p.getByRole('heading', { name: /80-IAC application status/i });
const stepH = (p, name) => p.locator('main h2').filter({ hasText: new RegExp(`^${esc(name)}`, 'i') }).first();
const stepBtn = (p, name) => p.locator('aside').getByRole('button', { name: new RegExp(esc(name)) }).first();
const resubmitBtn = (p) => p.getByRole('button', { name: /^(Resubmit|Submit)/ });
const CORR_STEPS = ['Entity and innovation', 'Documents', 'Shareholding', 'Declarations and CA certificate', 'Evaluation parameters', 'Accounts and returns', 'Clarification documents', 'Signature and self-certification'];
const F_ERR = (p) => p.getByText('The 80-IAC application could not be opened.');

/** Startup context: saved session when it is still valid (the dashboard renews it), otherwise one log-in (timed). */
async function startup(tc) {
  if (SU) return SU;
  const acc = A.STARTUP;
  const ctx = await B.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(acc.auth) ? { storageState: acc.auth } : {}) });
  await S.guard(ctx);
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH', journey: SJ });
  let ok = false;
  if (fs.existsSync(acc.auth)) {
    await page.goto(S.PAGE.dash).catch(() => {});
    ok = await S.dashReady(page, acc).waitFor({ timeout: 25000 }).then(() => true).catch(() => false);
    if (ok) ok = (await S.meStatus(page)) === 200;
  }
  let t = null;
  if (!ok) t = await S.login(page, acc, timer, tc);
  await ctx.storageState({ path: acc.auth });
  SU = { ctx, page, timer, t };
  return SU;
}
/** 80-IAC status of the startup (GET /api/v1/scm/80iac/status) and its scheme card (GET /api/v1/scm/me/schemes). */
async function stStatus(page) {
  const r = await S.apiGet(page, S.API.status);
  const a = (r.json && r.json.application) || {};
  return { app: a, actions: (r.json && r.json.actions) || [], card: await S.scheme(page) };
}
/** Admin view of Kaveri's case for the pre-conditions (only when the admin session is valid; never logs in for it). */
async function stCase() {
  try { if (X && (await A.sessionState(X.page)).ok) LAST_CASE = await A.kaveriCase(X.page); } catch { /* optional */ }
  return LAST_CASE;
}

test('TC_SCH_162 startup logs in the normal way (Home → Login / Register → e-mail + password → OTP → dashboard), every page timed', async () => {
  test.setTimeout(240_000);
  const acc = A.STARTUP;
  if (SU) { await SU.ctx.close().catch(() => {}); SU = null; }
  const ctx = await B.newContext({ viewport: { width: 1366, height: 900 } });
  await S.guard(ctx);
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH', journey: SJ });
  let t = null; let err = '';
  try { t = await S.login(page, acc, timer, 'TC_SCH_162'); } catch (e) { err = String(e.message || e).split('\n')[0]; }
  const me = await S.meStatus(page);
  const pass = !err && me === 200 && (await S.dashReady(page, acc).isVisible().catch(() => false));
  if (pass) { await ctx.storageState({ path: acc.auth }); SU = { ctx, page, timer, t }; }
  const c = await stCase();
  await R(page, {
    id: 'TC_SCH_162', page: 'Startup – Re-submission', category: 'Positive', priority: 'Critical', who: 'startup', c,
    title: 'Startup Kaveri Robotics logs in the normal way – Home → "Login / Register" → e-mail + password → OTP → dashboard (load time of every page)',
    pre: `Startup ${acc.id} – ${acc.name}, ${acc.entity}; new browser without a session; ${stageText(c)}.`,
    data: `E-mail and password from .env (${acc.userVar} / ${acc.passVar}); OTP ${L.OTP} (SIT static code)`,
    steps: ['Open https://sit.bhaskardev.in/', 'Click "Login / Register"', 'Enter e-mail and password, click "Log In"', `Enter OTP ${L.OTP}, click "Log In"`, 'Wait for the dashboard'],
    expected: `Keycloak log-in (realm bhaskar) → OTP page → dashboard "Hi ${acc.entity}!"; GET /api/v1/me 200. Each page ready within 3 s.`,
    actual: pass ? `Logged in. Home ${sec(t.home)}, log-in page ${sec(t.login)}, OTP page ${sec(t.otp)}, dashboard ${sec(t.dash)}; /api/v1/me ${me}.` : `Not logged in: ${err || `me ${me}`}; page ${page.url().replace(/\?.*/, '')}. ${timer.summary()}`,
    pass, severity: 'Critical', mark: [pass ? S.dashReady(page, acc) : page.locator('body')], markLabel: pass ? 'startup dashboard' : 'log-in failed',
  });
  if (!pass) await ctx.close().catch(() => {});
});

test('TC_SCH_163 the address auth-sit.bhaskardev.in (given as the log-in address) opens the BHASKAR log-in', async () => {
  const ctx = await B.newContext({ viewport: { width: 1366, height: 900 } });
  await S.guard(ctx);
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH', journey: SJ });
  const m = await timer.step('auth-sit.bhaskardev.in (bare address)', () => page.goto(URLS.authRoot), { tc: 'TC_SCH_163', soft: true, ready: page.locator('form').first() });
  await A.settle(page, 1200);
  const url = page.url();
  const realm = (url.match(/realms\/([^/]+)/) || [])[1] || '';
  const client = (url.match(/client_id=([^&]+)/) || [])[1] || '';
  const title = await page.title();
  const h1 = ((await page.locator('h1').first().innerText().catch(() => '')) || '').trim();
  const consoles = [];
  for (const p of ['/admin/master/console/', '/realms/bhaskar/account', '/realms/bhaskar-admin/account']) {
    const r = await ctx.request.get(`https://auth-sit.bhaskardev.in${p}`, { failOnStatusCode: false, maxRedirects: 0 });
    consoles.push(`${p} → ${r.status()}`);
  }
  const pass = realm === 'bhaskar' && /Startup India|BHASKAR/i.test(`${title} ${h1}`);
  await R(page, {
    id: 'TC_SCH_163', page: 'Startup – Re-submission', category: 'Negative', priority: 'High', who: 'none',
    title: 'https://auth-sit.bhaskardev.in (the log-in address given for the startup) shows the BHASKAR / Startup India log-in, not the identity server\'s administration console',
    pre: 'New browser without a session. Nothing is typed on the page.', data: 'https://auth-sit.bhaskardev.in/',
    steps: ['Open https://auth-sit.bhaskardev.in/ in a new browser', 'Read where it lands (realm, client, title)', 'Request the Keycloak console addresses without signing in'],
    expected: 'The BHASKAR log-in of the participant realm (bhaskar) or a redirect to https://sit.bhaskardev.in – the Keycloak master-realm administration console is not offered on the public log-in host.',
    actual: `Landed on ${url.replace(/\?.*/, '')} (realm ${realm}, client ${client}) in ${sec(m)}: title ${q(title)}, heading ${q(h1)}. Consoles: ${consoles.join(', ')}. Nothing was typed; the startup logged in the normal way (TC_SCH_162).`,
    pass, severity: 'Major', remarks: 'The master realm signs in Keycloak administrators (all realms, users and keys). If SIT keeps it open on purpose, it must still be closed for UAT and production (security hardening). A user who bookmarks this address cannot log in to BHASKAR from it.',
    mark: [page.locator('form').first()], markLabel: 'Keycloak master-realm admin console sign-in',
  });
  await ctx.close();
});

test('TC_SCH_164 the startup\'s session cannot open the admin pages or the admin API', async () => {
  const { page } = await startup('TC_SCH_164');
  const api = await page.context().request.get(L.BASE + API.apps(), { failOnStatusCode: false });
  const body = (await api.text()).slice(0, 120);
  const rec = await page.context().request.get(L.BASE + API.app('845fd397-63e2-40f6-9ad0-dbb9d5cea4ee'), { failOnStatusCode: false });
  const page2 = await page.context().newPage();
  const timer = T.create(page2, { suite: 'SCH', journey: SJ });
  const m = await timer.step('Admin page with the startup\'s session', () => page2.goto(URLS.queue), { ready: A.KC.user(page2), tc: 'TC_SCH_164', soft: true });
  const realm = (page2.url().match(/realms\/([^/]+)/) || [])[1] || '';
  const h1 = ((await page2.locator('h1').first().innerText().catch(() => '')) || '').trim();
  const pass = !m.error && realm === 'bhaskar-admin' && api.status() === 401 && rec.status() === 401 && !/Kaveri|Nilgiri/.test(body);
  await R(page2, {
    id: 'TC_SCH_164', page: 'Startup – Re-submission', category: 'Negative', priority: 'Critical', who: 'startup',
    title: 'A logged-in startup opening /admin/operations/tax-exemptions gets the admin log-in page; the admin API answers 401 – no other startup\'s data',
    steps: ['Logged in as the startup, open https://sit.bhaskardev.in/admin/operations/tax-exemptions?tab=queue', 'GET /admin/api/v1/scm/admin/80iac/applications and /applications/{id} with the startup\'s cookies'],
    expected: 'Admin log-in (realm bhaskar-admin) – the participant session gives no admin access; API 401, no data.',
    actual: `Page → ${page2.url().replace(/\?.*/, '')} (realm ${realm}, heading ${q(h1)}) in ${sec(m)}; list API ${api.status()} ${body}; record API ${rec.status()}.`,
    pass, severity: 'Critical', mark: [A.KC.user(page2)], markLabel: 'startup cannot enter the admin portal',
  });
  await page2.close();
});

test('TC_SCH_165 Services → 80-IAC card shows the state DPIIT left the application in (timed)', async () => {
  const x = await startup('TC_SCH_165');
  const { page, timer } = x;
  if (!/\/profile\/dashboard/.test(page.url())) { await page.goto(S.PAGE.dash); await S.dashReady(page, A.STARTUP).waitFor({ timeout: 30000 }); }
  const m = await timer.step('Services page', () => page.getByRole('link', { name: 'Services', exact: true }).first().click(), { ready: page.getByRole('heading', { level: 1, name: 'Government Schemes' }), tc: 'TC_SCH_165', soft: true });
  await page.getByRole('heading', { name: 'Income Tax Exemption (80-IAC)' }).waitFor({ timeout: 20000 }).catch(() => {});
  await A.settle(page, 1000);
  if (/could not be loaded/i.test(await main(page).innerText())) { await page.reload(); await page.getByRole('heading', { name: 'Income Tax Exemption (80-IAC)' }).waitFor({ timeout: 30000 }); await A.settle(page, 1200); }
  const st = await stStatus(page);
  const card = S.card(page, 'Income Tax Exemption (80-IAC)');
  const txt = ((await card.innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  const action = ((await card.getByRole('link').first().innerText().catch(() => '')) || '').trim();
  const c = await stCase();
  const pass = !m.error && !!st.card && txt.includes(st.card.badge) && (!st.card.note || txt.includes(st.card.note)) && action === st.card.action && st.card.status === st.app.status;
  await R(page, {
    id: 'TC_SCH_165', page: 'Startup – Re-submission', category: 'Positive', priority: 'High', who: 'startup', c,
    title: 'Side bar "Services": the Income Tax Exemption (80-IAC) card shows the current state of the application (badge, note, button) as the API gives it (load time measured)',
    steps: ['On the dashboard click "Services"', 'Read the 80-IAC card', 'Compare with GET /api/v1/scm/me/schemes and /api/v1/scm/80iac/status'],
    expected: 'Badge, note and button = API and = the application status; after DPIIT\'s "Incomplete" the card tells the startup that a correction is needed. Ready within 3 s.',
    actual: `Card ${q(txt.slice(0, 170))}…; button ${q(action)}; API card ${st.card && `${st.card.status} / ${st.card.badge} / ${st.card.note} / ${st.card.action}`}; application ${st.app.status} (${st.app.statusLabel}). Services ready in ${sec(m)}.`,
    pass, severity: 'Major', mark: [card], markLabel: `80-IAC card: ${st.card && st.card.badge}`,
  });
});

test('TC_SCH_166 status page shows "Incomplete", DPIIT\'s reasons and the way to correct the application (timed)', async () => {
  const x = await startup('TC_SCH_166');
  const { page, timer } = x;
  const st0 = await stStatus(page);
  test.skip(!st0.app.history || !st0.app.history.some((h) => h.status === 'INCOMPLETE'), `the application has not been returned incomplete (status ${st0.app.status})`);
  await goTimed(x, 'Services page (address)', S.PAGE.services, page.getByRole('heading', { level: 1, name: 'Government Schemes' })); await page.getByRole('heading', { name: 'Income Tax Exemption (80-IAC)' }).waitFor({ timeout: 30000 }); await A.settle(page, 800);
  const link = S.card(page, 'Income Tax Exemption (80-IAC)').getByRole('link').first();
  const m = await timer.step('80-IAC status page', () => link.click(), { ready: statusH(page), tc: 'TC_SCH_166', soft: true });
  await A.settle(page, 1000);
  const st = await stStatus(page);
  const ls = await A.lines(main(page));
  const text = ls.join(' | ').replace(/\s+/g, ' ');
  const reasons = st.app.reasons || '';
  const reasonShown = !!reasons && text.includes(reasons.replace(/\s+/g, ' ').slice(0, 50));
  const histOk = (st.app.history || []).every((h) => text.includes(h.detail));
  const actions = await main(page).getByRole('link').evaluateAll((a) => a.map((e) => `${e.innerText.trim()} → ${e.getAttribute('href')}`));
  const c = await stCase();
  const now = st.app.status === 'INCOMPLETE';
  const pass = !m.error && histOk && (!now || (valueAfter(ls, 'Status') === st.app.statusLabel && reasonShown && actions.some((a) => /\/recognition-apply\/80-iac\/apply/.test(a))));
  await R(page, {
    id: 'TC_SCH_166', page: 'Startup – Re-submission', category: 'Positive', priority: 'Critical', who: 'startup', c,
    title: 'Status page after DPIIT\'s "Incomplete": status, since, the reasons given by DPIIT, the status history and a link to correct the application (load time measured)',
    steps: ['On Services click the 80-IAC card button', 'Read status, reasons, history and links', 'Compare with GET /api/v1/scm/80iac/status'],
    expected: 'Status "Incomplete" (API statusLabel) with the reasons DPIIT chose (Field of innovation text + the other reason); history ends with the Incomplete entry; a link to correct the application (/recognition-apply/80-iac/apply). Ready within 3 s.',
    actual: `Status ${q(valueAfter(ls, 'Status'))} since ${q(valueAfter(ls, 'Since'))}; API ${st.app.status}, reasons ${q(reasons)}; reasons shown ${reasonShown}; respond by ${st.app.respondBy || '—'}; history ${(st.app.history || []).map((h) => `${h.date} ${h.statusLabel} ${h.detail}`).join(' / ')} (shown ${histOk}); links ${actions.map(q).join(', ')}. Status page ready in ${sec(m)}.`,
    pass, severity: 'Critical', mark: [statusH(page), page.getByText(/Incomplete/).first()], markLabel: 'returned for correction',
  });
});

/** Correction form (opened from the status page when timed, else directly), on the step named; writes optionally blocked. */
async function openCorrection(x, tc, o = {}) {
  const { page } = x;
  await unblock();
  if (o.blocked) await block(page);
  let m = null;
  if (o.timed) {
    await goTimed(x, '80-IAC status page (address)', L.BASE + STATUS_URL, statusH(page)); await statusH(page).waitFor({ timeout: 30000 }); await A.settle(page, 600);
    const link = main(page).locator('a[href*="/recognition-apply/80-iac/apply"]').first();
    const go = (await link.count()) ? () => link.click() : () => page.goto(S.PAGE.apply);
    m = await x.timer.step('Correction form', go, { ready: stepH(page, CORR_STEPS[0]).or(F_ERR(page)), tc, soft: true });
  } else {
    await goTimed(x, 'Correction form (address)', S.PAGE.apply, page.locator('main h2').first().or(F_ERR(page)).first());
    await page.locator('main h2').first().or(F_ERR(page)).first().waitFor({ timeout: 45000 });
  }
  if (await F_ERR(page).isVisible().catch(() => false)) { await page.goto(S.PAGE.dash).catch(() => {}); await A.settle(page, 1500); await page.goto(S.PAGE.apply); await page.locator('main h2').first().waitFor({ timeout: 45000 }); }
  await A.settle(page, 800);
  if (o.step && !(await stepH(page, o.step).isVisible().catch(() => false))) { await stepBtn(page, o.step).click(); await stepH(page, o.step).waitFor({ timeout: 20000 }); }
  return m;
}
const inCorrection = async (page) => { const r = await S.apiGet(page, S.API.app); return { j: r.json || {}, on: !!(r.json && r.json.correction) }; };

test('TC_SCH_167 "Correct your 80-IAC application" opens with DPIIT\'s reasons, the flagged step and the saved answers (timed)', async () => {
  const x = await startup('TC_SCH_167');
  const { page } = x;
  const cr = await inCorrection(page);
  test.skip(!cr.on, 'the application is not open for correction (not returned incomplete, or already re-submitted)');
  const m = await openCorrection(x, 'TC_SCH_167', { timed: true });
  const title = ((await page.locator('aside h1').first().innerText().catch(() => '')) || '').trim();
  const steps = (await page.locator('aside ol > li').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').replace(/^\d+\s*/, '').trim());
  const flagged = steps.filter((s) => /DPIIT asked for a correction here/.test(s));
  const box = ((await page.getByText(/^Reasons:/).first().locator('xpath=..').innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  const foi = await page.getByLabel(/^Field of innovation/).inputValue().catch(() => '');
  const saved = (cr.j.application && cr.j.application.form && cr.j.application.form.fieldOfInnovation) || '';
  const c = await stCase();
  const pass = !m.error && title === 'Correct your 80-IAC application' && steps.length === 8 && /Clarification documents/.test(steps[6] || '') && flagged.some((s) => /^Entity and innovation/.test(s)) && /returned incomplete \d+ of \d+/.test(box) && foi === saved;
  await R(page, {
    id: 'TC_SCH_167', page: 'Startup – Re-submission', category: 'Positive', priority: 'Critical', who: 'startup', c,
    title: '"Correct your 80-IAC application": 8 steps (with "Clarification documents"), Step 1 marked "(DPIIT asked for a correction here)", "Reasons: … (returned incomplete 1 of 20)" and the saved answers filled in (load time measured)',
    steps: ['On the status page click the link to correct the application', 'Read title, steps, reasons box and Step 1'],
    expected: `Title "Correct your 80-IAC application"; steps ${CORR_STEPS.map(q).join(', ')}; Step 1 flagged; reasons box with DPIIT's reasons and "returned incomplete 1 of 20"; Field of innovation = saved answer. Ready within 3 s.`,
    actual: `Title ${q(title)}; ${steps.length} steps: ${steps.map(q).join(', ')}; flagged ${flagged.length}; box ${q(box.slice(0, 300))}; Field of innovation ${foi === saved ? '= saved answer' : `${q(foi)} ≠ saved ${q(saved)}`}. Form ready in ${sec(m)}.`,
    pass, severity: 'Critical', mark: [page.locator('aside').first(), page.getByText(/^Reasons:/).first()], markLabel: 'correction form',
  });
});

test('TC_SCH_168 correction Step 1: empty, too short and wrong-format answers are refused (nothing sent)', async () => {
  const x = await startup('TC_SCH_168');
  const { page } = x;
  test.skip(!(await inCorrection(page)).on, 'the application is not open for correction');
  await openCorrection(x, 'TC_SCH_168', { blocked: true, step: CORR_STEPS[0] });
  const foi = page.getByLabel(/^Field of innovation/);
  const web = page.getByLabel('Website', { exact: true });
  const res = [];
  const tryIt = async (label, fn, msg) => {
    await fn(); await page.getByRole('button', { name: 'Save and continue' }).click(); await page.waitForTimeout(1200);
    res.push({ label, msg, shown: await page.getByText(msg).first().isVisible().catch(() => false), step1: await stepH(page, CORR_STEPS[0]).isVisible().catch(() => false) });
  };
  const keepFoi = await foi.inputValue(); const keepWeb = await web.inputValue();
  await tryIt('Field of innovation empty', () => foi.fill(''), 'Enter the field of innovation.');
  await tryIt('Field of innovation 1 character', () => foi.fill('A'), 'Use 2–200 characters.');
  await foi.fill(keepFoi);
  await tryIt('Website "kaveri robotics"', () => web.fill('kaveri robotics'), 'Start with http://, https:// or www.; up to 300 characters.');
  const sent = blocker ? blocker.slice() : [];
  const pass = res.every((r) => r.shown && r.step1) && !sent.length;
  await R(page, {
    id: 'TC_SCH_168', page: 'Startup – Re-submission', category: 'Negative', priority: 'High', who: 'startup',
    title: 'Correction Step 1: empty Field of innovation, 1 character, and website "kaveri robotics" show their messages and stay on Step 1 – nothing is saved',
    data: 'Field of innovation ""; "A"; Website "kaveri robotics"', steps: ['Open the correction form on Step 1 (every write blocked)', 'Try each value and click "Save and continue"'],
    expected: '"Enter the field of innovation."; "Use 2–200 characters."; "Start with http://, https:// or www.; up to 300 characters."; still Step 1; no request.',
    actual: `${res.map((r) => `${r.label}: ${r.shown ? q(r.msg) : 'NO message'}${r.step1 ? '' : ' (left Step 1)'}`).join('; ')}; writes attempted ${sent.length ? sent.join(', ') : 'none'}.`,
    pass, severity: 'Major', remarks: `Saved answers untouched (website ${q(keepWeb)}).`, mark: [page.getByText('Start with http://, https:// or www.; up to 300 characters.').first(), web], markLabel: 'invalid correction refused',
  });
  await unblock();
});

test('TC_SCH_169 "Resubmit" stays locked until the self-certification is ticked again; an invalid step stops it (nothing sent)', async () => {
  const x = await startup('TC_SCH_169');
  const { page } = x;
  test.skip(!(await inCorrection(page)).on, 'the application is not open for correction');
  await openCorrection(x, 'TC_SCH_169', { blocked: true, step: CORR_STEPS[0] });
  await page.getByLabel(/^Field of innovation/).fill('');
  await stepBtn(page, CORR_STEPS[7]).click(); await stepH(page, CORR_STEPS[7]).waitFor({ timeout: 20000 });
  const tick = main(page).getByRole('checkbox');
  const ticked0 = await tick.isChecked().catch(() => null);
  const dis0 = await resubmitBtn(page).isDisabled().catch(() => null);
  const label = ((await resubmitBtn(page).innerText().catch(() => '')) || '').trim();
  await tick.check();
  const dis1 = await resubmitBtn(page).isDisabled().catch(() => null);
  await resubmitBtn(page).click(); await page.waitForTimeout(2000);
  const back1 = await stepH(page, CORR_STEPS[0]).isVisible().catch(() => false);
  const msg = await page.getByText('Enter the field of innovation.').first().isVisible().catch(() => false);
  const sent = blocker ? blocker.slice() : [];
  const pass = ticked0 === false && dis0 === true && dis1 === false && /^Resubmit/.test(label) && back1 && msg && !sent.length;
  await R(page, {
    id: 'TC_SCH_169', page: 'Startup – Re-submission', category: 'Negative', priority: 'Critical', who: 'startup',
    title: 'Correction: the self-certification starts unticked and "Resubmit" is disabled until it is ticked; "Resubmit" with an empty Field of innovation goes back to Step 1 with its message – nothing is sent',
    data: 'Field of innovation emptied (not saved); self-certification ticked', steps: ['Open the correction form (every write blocked)', 'Empty Field of innovation', 'Go to "Signature and self-certification"', 'Read the tick and the button; tick; click "Resubmit"'],
    expected: 'Tick off and "Resubmit" disabled at first; enabled after ticking; click → Step 1 with "Enter the field of innovation."; no submit request.',
    actual: `Tick at start ${ticked0}; button ${q(label)} disabled ${dis0} → after tick ${dis1}; after the click on Step 1 ${back1}, message ${msg}; writes attempted ${sent.length ? sent.join(', ') : 'none'}.`,
    pass, severity: 'Critical', mark: [page.getByText('Enter the field of innovation.').first(), page.getByLabel(/^Field of innovation/)], markLabel: 'Resubmit checks every step',
  });
  await unblock();
});

test('TC_SCH_170 Clarification documents step: empty list; only a non-empty PDF is accepted (nothing uploaded)', async () => {
  const x = await startup('TC_SCH_170');
  const { page } = x;
  test.skip(!(await inCorrection(page)).on, 'the application is not open for correction');
  await openCorrection(x, 'TC_SCH_170', { blocked: true, step: CORR_STEPS[6] });
  const empty = await page.getByText(/No clarification documents yet/).isVisible().catch(() => false);
  const input = main(page).locator('input[type=file]').first();
  const accept = await input.getAttribute('accept').catch(() => '');
  const res = [];
  for (const [label, file, msg] of [['text file', S.tmpFile('clarification.txt', 'not a pdf'), 'Only a PDF file can be added here.'], ['empty PDF', S.tmpFile('clarification-empty.pdf', ''), 'This file is empty. Please choose another file.']]) {
    await input.setInputFiles(file).catch(() => {}); await page.waitForTimeout(1200);
    res.push({ label, msg, shown: await page.getByText(msg).first().isVisible().catch(() => false) });
  }
  const sent = blocker ? blocker.slice() : [];
  const pass = empty && res.every((r) => r.shown) && !sent.length;
  await R(page, {
    id: 'TC_SCH_170', page: 'Startup – Re-submission', category: 'Negative', priority: 'Medium', who: 'startup',
    title: '"Clarification documents" step: "No clarification documents yet"; a text file and an empty PDF are refused with their messages and nothing is uploaded',
    data: 'clarification.txt; clarification-empty.pdf (0 bytes) – made in the temp folder', steps: ['Open the correction form on "Clarification documents" (every write blocked)', 'Choose a .txt file', 'Choose an empty PDF'],
    expected: '"Only a PDF file can be added here."; "This file is empty. Please choose another file."; no upload request.',
    actual: `Empty list ${empty}; picker accepts ${q(accept)}; ${res.map((r) => `${r.label}: ${r.shown ? q(r.msg) : 'NO message'}`).join('; ')}; writes attempted ${sent.length ? sent.join(', ') : 'none'}.`,
    pass, severity: 'Minor', mark: [page.getByText('Only a PDF file can be added here.').first().or(page.getByText(/No clarification documents yet/)).first()], markLabel: 'only PDF clarifications',
  });
  await unblock();
});

// ------------------------------------------------------------------------------------------------ REAL ACTION 2: startup re-submits
let RESUBMITTED = null;
test('TC_SCH_171 REAL – the startup corrects the Field of innovation and resubmits once (every step timed)', async () => {
  const x = await startup('TC_SCH_171');
  const { page, timer } = x;
  const cr = await inCorrection(page);
  test.skip(!cr.on, `the application is not open for correction (status ${cr.j.application && cr.j.application.status}) – it is never resubmitted twice`);
  await unblock();
  // dry run: every write is blocked for the whole case, so not even the edited Step 1 is saved
  const mOpen = await openCorrection(x, 'TC_SCH_171', { timed: true, blocked: DRY });
  const before = await page.getByLabel(/^Field of innovation/).inputValue();
  const web = await page.getByLabel('Website', { exact: true }).inputValue();
  await page.getByLabel(/^Field of innovation/).fill(NEW_FOI);
  const put = page.waitForResponse((r) => /\/api\/v1\/scm\/80iac\/application$/.test(r.url()) && r.request().method() === 'PUT', { timeout: 30000 }).catch(() => null);
  // (dry run: no save – the write would be blocked anyway)
  const mSave = DRY ? null : await timer.step('Save and continue → Step 2', () => page.getByRole('button', { name: 'Save and continue' }).click(), { ready: stepH(page, CORR_STEPS[1]), tc: 'TC_SCH_171', soft: true });
  const putR = await put;
  const mLast = await timer.step('Step list → Signature and self-certification', () => stepBtn(page, CORR_STEPS[7]).click(), { ready: stepH(page, CORR_STEPS[7]), tc: 'TC_SCH_171', soft: true });
  const sig = { name: await page.getByLabel(/^Name of authorised signatory/).inputValue().catch(() => ''), des: await page.getByLabel(/^Designation/).inputValue().catch(() => ''), place: await page.getByLabel(/^Place/).inputValue().catch(() => '') };
  await main(page).getByRole('checkbox').check();
  test.skip(DRY, 'SCH_REVIEW_DRYRUN=1 – stopped before the real re-submission');
  const again = await inCorrection(page);
  test.skip(!again.on, 'no longer open for correction – nothing done');
  const respP = page.waitForResponse((r) => /\/api\/v1\/scm\/80iac\/application\/submit$/.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 }).catch(() => null);
  const thanks = page.getByRole('heading', { name: 'Thank you. Your corrected 80-IAC application has been resubmitted.' });
  const mSub = await timer.step('Resubmit → confirmation', () => resubmitBtn(page).click(), { ready: thanks, tc: 'TC_SCH_171', soft: true, timeout: 60000 });
  const resp = await respP;
  const text = await main(page).innerText();
  const ref = (text.match(/Reference number\s*\n?\s*(P\d+)/) || [])[1] || '';
  const on = (text.match(/Submitted on ([0-9A-Za-z ]+)\./) || [])[1] || '';
  const score = (text.match(/Self-assessed score: (\d+) of 350/) || [])[1] || '';
  RESUBMITTED = { ref, at: new Date().toISOString() };
  const st = await stStatus(page);
  const pass = !mSub.error && resp && resp.status() === 200 && ref === REF && st.app.status !== 'INCOMPLETE';
  await R(page, {
    id: 'TC_SCH_171', page: 'Startup – Re-submission', category: 'Positive', priority: 'Critical', who: 'startup',
    title: 'REAL – the startup changes the Field of innovation, ticks the self-certification again and clicks "Resubmit" once: "Thank you. Your corrected 80-IAC application has been resubmitted." (load time of every step)',
    data: `Field of innovation "${NEW_FOI}" (was "${before}"); website kept ${q(web)}; signatory ${sig.name}, ${sig.des}, ${sig.place}`,
    steps: ['Status page → correct the application', 'Step 1: change Field of innovation → "Save and continue"', 'Step list → "Signature and self-certification"', 'Tick the self-certification', 'Click "Resubmit" once'],
    expected: 'PUT 200 on save; POST …/application/submit 200; "Thank you. Your corrected 80-IAC application has been resubmitted.", reference P041226000009, submitted today, self-assessed score; status no longer Incomplete. Each step ready within 3 s.',
    actual: `Form ${sec(mOpen)}; save PUT ${putR ? putR.status() : 'none'} → Step 2 in ${sec(mSave)}; last step in ${sec(mLast)}; Resubmit POST ${resp ? resp.status() : 'none'} → confirmation in ${sec(mSub)}: reference ${ref}, submitted on ${on}, score ${score}; status now ${st.app.status} (${st.app.statusLabel}) at ${RESUBMITTED.at.slice(11, 19)} UTC.`,
    pass, severity: 'Critical', mark: [thanks, page.getByText(/Reference number/).first()], markLabel: 'corrected application resubmitted',
  });
});

test('TC_SCH_172 after re-submission: status page, history and Services card show it is back with DPIIT (timed)', async () => {
  const x = await startup('TC_SCH_172');
  const { page, timer } = x;
  const st0 = await stStatus(page);
  const hist = st0.app.history || [];
  const iInc = hist.map((h) => h.status).lastIndexOf('INCOMPLETE');
  test.skip(iInc < 0 || st0.app.status === 'INCOMPLETE', `not re-submitted yet (status ${st0.app.status})`);
  const m = await timer.step('80-IAC status page', () => page.goto(L.BASE + STATUS_URL), { ready: statusH(page), tc: 'TC_SCH_172', soft: true });
  await A.settle(page, 800);
  const ls = await A.lines(main(page));
  const text = ls.join(' | ');
  const after = hist.slice(iInc + 1);
  const histOk = hist.every((h) => text.includes(h.detail));
  const correctLink = await main(page).locator('a[href*="/recognition-apply/80-iac/apply"]').count();
  const card = st0.card || {};
  const c = await stCase();
  const pass = !m.error && after.length >= 1 && histOk && valueAfter(ls, 'Status') === st0.app.statusLabel && !correctLink && card.status === st0.app.status;
  await R(page, {
    id: 'TC_SCH_172', page: 'Startup – Re-submission', category: 'Positive', priority: 'High', who: 'startup', c,
    title: 'After re-submission the status page shows the new status and a history entry after "Incomplete"; no correction link; the Services card follows (load time measured)',
    steps: ['Open /recognition-apply/80-iac', 'Read status and history', 'Compare with GET /api/v1/scm/80iac/status and /scm/me/schemes'],
    expected: 'Status no longer Incomplete (back with DPIIT); history: … Incomplete → re-submitted entry; no correction link; card status = application status. Ready within 3 s.',
    actual: `Status ${q(valueAfter(ls, 'Status'))} since ${q(valueAfter(ls, 'Since'))}; history ${hist.map((h) => `${h.date} ${h.statusLabel} ${h.detail}`).join(' / ')} (shown ${histOk}); correction links ${correctLink}; card ${card.status} / ${card.badge} / ${card.note} / ${card.action}. Status page ready in ${sec(m)}.`,
    pass, severity: 'Major', mark: [statusH(page), page.getByRole('heading', { name: 'Status history' })], markLabel: 'back with DPIIT',
  });
});

test('TC_SCH_173 a re-submitted application cannot be submitted again (form closed; Back / Forward send nothing)', async () => {
  const x = await startup('TC_SCH_173');
  const { page } = x;
  const st0 = await stStatus(page);
  test.skip(!(st0.app.history || []).some((h) => h.status === 'INCOMPLETE') || st0.app.status === 'INCOMPLETE', 'runs after the re-submission');
  const posts = [];
  const onReq = (r) => { if (r.method() !== 'GET' && /\/api\/v1\/scm\//.test(r.url())) posts.push(`${r.method()} ${r.url().replace(/^https:\/\/[^/]+/, '')}`); };
  page.on('request', onReq);
  await goTimed(x, 'Application form address (with DPIIT)', S.PAGE.apply, page.getByText(/Your 80-IAC application P\d+ was/).first());
  const msg = page.getByText(/Your 80-IAC application P\d+ was (re)?submitted on|is with DPIIT/).first();
  const shown = await msg.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  const text = shown ? ((await msg.innerText()) || '').trim() : ((await main(page).innerText().catch(() => '')) || '').slice(0, 200);
  const fields = await page.locator('main input, main textarea, main select').count();
  const submits = await resubmitBtn(page).count();
  await page.goBack().catch(() => {}); await A.settle(page, 800);
  await page.goForward().catch(() => {}); await A.settle(page, 800);
  page.off('request', onReq);
  const pass = shown && fields === 0 && submits === 0 && !posts.length;
  await R(page, {
    id: 'TC_SCH_173', page: 'Startup – Re-submission', category: 'Negative', priority: 'Critical', who: 'startup',
    title: 'After the re-submission /recognition-apply/80-iac/apply shows that the application is with DPIIT – no form, no Submit / Resubmit; Back / Forward send nothing',
    steps: ['Open https://sit.bhaskardev.in/recognition-apply/80-iac/apply', 'Read the page', 'Press Back, then Forward'],
    expected: '"Your 80-IAC application P041226000009 was submitted on … and is with DPIIT." (or similar), no fields, no Submit / Resubmit; no POST / PUT.',
    actual: `Message ${q(text)}; fields ${fields}; submit buttons ${submits}; writes ${posts.length ? posts.join(', ') : 'none'}.`,
    pass, severity: 'Critical', mark: [msg.or(main(page)).first()], markLabel: 'no second submission',
  });
});

test('TC_SCH_174 after a re-submission the startup is shown the date of the re-submission', async () => {
  const x = await startup('TC_SCH_174');
  const { page } = x;
  const st0 = await stStatus(page);
  const hist = st0.app.history || [];
  const iInc = hist.map((h) => h.status).lastIndexOf('INCOMPLETE');
  test.skip(iInc < 0 || st0.app.status === 'INCOMPLETE', 'runs after the re-submission');
  const resub = hist.slice(iInc + 1).find((h) => h.status === 'SUBMITTED') || {};
  await goTimed(x, 'Application form address (with DPIIT)', S.PAGE.apply, page.getByText(/Your 80-IAC application P\d+ was/).first());
  const msg = page.getByText(/Your 80-IAC application P\d+ was (re)?submitted on/).first();
  await msg.waitFor({ timeout: 30000 }).catch(() => {});
  const text = ((await msg.innerText().catch(() => '')) || '').trim();
  const shownDate = (text.match(/submitted on (\d{2} \w{3} \d{4})/) || [])[1] || '';
  const resubDate = A.fmtDate(resub.date);
  const conf = (() => { try { const all = fs.readFileSync(require('path').join(L.OUT, 'results.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)); const r = all.filter((o) => o.id === 'TC_SCH_171' && o.status === 'Pass').pop(); return r ? ((r.actual || '').match(/submitted on ([0-9A-Za-z ]+?), score/) || [])[1] || '' : ''; } catch { return ''; } })();
  const pass = shownDate === resubDate && (!conf || conf === resubDate);
  await R(page, {
    id: 'TC_SCH_174', page: 'Startup – Re-submission', category: 'Negative', priority: 'Low', who: 'startup',
    title: 'After the re-submission the startup sees the date it re-submitted (07 Dec 2026) – the confirmation and the application page say "submitted on 06 Dec 2026", the first submission',
    steps: ['After the re-submission (TC_SCH_171) read the confirmation "Submitted on …"', 'Open /recognition-apply/80-iac/apply and read "Your 80-IAC application … was submitted on …"', 'Compare with the status history (re-submission date)'],
    expected: `The date of the latest (re-)submission, ${resubDate} – or both dates ("submitted on 06 Dec 2026, re-submitted on ${resubDate}").`,
    actual: `Confirmation of TC_SCH_171: "Submitted on ${conf || '?'}"; application page: ${q(text)}; status history re-submission ${resubDate} ("${resub.detail || ''}").`,
    pass, severity: 'Minor', remarks: 'The confirmation after "Resubmit" (TC_SCH_171 screenshot) and the application page both show the first submission date; a startup that has just re-submitted is told it submitted the day before.',
    mark: [msg], markLabel: `shows ${shownDate || '?'} – re-submitted ${resubDate}`,
  });
});

// ============================================================================================================ ADMIN – AFTER THE RE-SUBMISSION
test('TC_SCH_175 the re-submitted application is back in the queue as "Submitted (Edited)" with its history (timed)', async () => {
  await adm('TC_SCH_175', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page); LAST_CASE = c;
    const hist = c.history || [];
    const iInc = hist.map((h) => h.to).lastIndexOf('INCOMPLETE');
    test.skip(iInc < 0 || c.status === 'INCOMPLETE', `not re-submitted yet (stage ${A.stageOf(c)})`);
    await openQueue(x);
    const row = (await queueRows(page)).find((r) => r.ref === REF) || {};
    const { counts } = await queueCounts(page);
    const api = await apiQueue(page);
    const m = await openRecord(x, 'TC_SCH_175', `Open ${REF} after the re-submission`);
    const h2 = ((await recH2(page).innerText().catch(() => '')) || '').trim();
    const ls = await A.lines(main(page));
    const foiShown = valueAfter(ls, 'Field of innovation');
    const audit = (await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Audit history' }) }).last().locator('tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const resubRow = audit.find((a) => /Startup .*Incomplete → Submitted/.test(a)) || '';
    const st = A.stageOf(c);
    const now = st === 'RESUBMITTED';
    const pass = !m.error && !!resubRow && foiShown === (c.form && c.form.fieldOfInnovation) && (!now || (row.status === 'Submitted (Edited)' && h2.endsWith('· Submitted (Edited)') && counts.Total === api.total && valueAfter(ls, 'Incomplete count') === `${c.returnedCount} of ${c.maxReturns}`));
    await R(page, {
      id: 'TC_SCH_175', page: 'Admin – Screening', category: 'Positive', priority: 'High', relog, c,
      title: 'After the startup\'s correction the list shows "Submitted (Edited)", the record shows the corrected Field of innovation, "Incomplete count 1 of 20" and the audit row Startup · Incomplete → Submitted (load time measured)',
      steps: ['Open the Applications tab: Kaveri\'s row and counts', 'Open the record', 'Read the heading, Field of innovation, incomplete count and audit history'],
      expected: 'Row and heading "Submitted (Edited)"; counts = API; Field of innovation = the corrected text; "1 of 20"; audit row "… Startup … Incomplete → Submitted". Ready within 3 s.',
      actual: `Stage ${st}. Row ${row.ref} ${row.status}; counts ${JSON.stringify(counts)} (API ${api.total}); heading ${q(h2)}; Field of innovation ${q(foiShown)}; incomplete count ${q(valueAfter(ls, 'Incomplete count'))}; audit ${q(resubRow)}. Record ready in ${sec(m)}.`,
      pass, severity: 'Major', remarks: 'The "Response received" filter does not list the re-submitted application (responseReceived stays false – the flag belongs to observations) and there is no "Resubmitted" filter; officers find it by the "(Edited)" status text only – BA to confirm (UJ-IDR-18 has a "Resubmitted" tab for recognition).',
      mark: [recH2(page), page.getByRole('heading', { name: 'Audit history' })], markLabel: 'Submitted (Edited)',
    });
  });
});

test('TC_SCH_176 the officer can see what the startup changed in its correction', async () => {
  await adm('TC_SCH_176', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page);
    test.skip(!(c.history || []).some((h) => h.from === 'INCOMPLETE'), 'runs after a re-submission');
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_176'); }
    const appSec = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Application', exact: true }) }).last();
    const markers = await appSec.locator('del, ins, mark, [data-changed], [class*="changed" i], [class*="diff" i]').count();
    const words = ((await main(page).innerText()) || '').split('\n').filter((l) => /\b(changed|previous(ly)?|was:|old value|compare|before correction)\b/i.test(l));
    const compareBtn = await main(page).getByRole('button', { name: /compare|changes|what changed/i }).count() + await main(page).getByRole('link', { name: /compare|changes|what changed/i }).count();
    const pass = markers > 0 || words.length > 0 || compareBtn > 0;
    await R(page, {
      id: 'TC_SCH_176', page: 'Admin – Screening', category: 'Negative', priority: 'Medium', relog, c,
      title: 'On a re-submitted ("Edited") application the officer can see which answers the startup changed (compare view or marked fields)',
      steps: ['Open the re-submitted record', 'Look for a compare view, "changed" markers or the earlier value of the corrected Field of innovation'],
      expected: 'The changed answers are shown or marked (old → new), so the officer can check that the correction addresses the reasons (as for corrected recognition applications: "Resubmitted with a compare view").',
      actual: `Change markers ${markers}; lines naming a change ${words.length ? words.map(q).join(', ') : 'none'}; compare buttons / links ${compareBtn}. The record only shows the current values and the status "(Edited)"; the earlier Field of innovation is not visible anywhere.`,
      pass, severity: 'Minor', remarks: 'BRD UJ-IDR-18 step 7 (recognition): "corrected applications return as Resubmitted with a compare view". Not stated for 80-IAC – BA to confirm.',
      mark: [page.getByRole('heading', { name: 'Application', exact: true }), recH2(page)], markLabel: 'no compare view of the correction',
    });
  });
});

test('TC_SCH_177 before verifying, each document of the application is opened one by one (timed per document)', async () => {
  await adm('TC_SCH_177', async (x, relog) => {
    const { page, timer } = x;
    const c = await A.kaveriCase(page);
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_177'); }
    const links = page.locator('main a[href*="/files/"]');
    const n = await links.count();
    const res = [];
    for (let i = 0; i < n; i++) {
      const l = links.nth(i);
      const name = ((await l.innerText()) || '').trim();
      const where = ((await l.evaluate((e) => { const tr = e.closest('tr'); if (tr) return tr.innerText.split('\t')[0]; const dd = e.closest('dd, div'); const dt = dd && dd.previousElementSibling; return dt ? dt.innerText : ''; }).catch(() => '')) || '').replace(/\s+/g, ' ').trim();
      let d = null;
      const m = await timer.step(`Document ${i + 1}/${n}: ${name}`, async () => { d = await openDoc(page, l); }, { ready: recH2(page), tc: 'TC_SCH_177', soft: true });
      res.push({ name, where: where.slice(0, 40), ok: !!d && d.tab && d.ok, s: m.ms, size: d ? d.size : 0, how: d ? d.how : 'not opened' });
    }
    const pass = n > 0 && res.every((r) => r.ok);
    await R(page, {
      id: 'TC_SCH_177', page: 'Admin – Screening', category: 'Positive', priority: 'High', relog, c,
      title: `Document check before "Verify documents": each of the ${n} documents opens in a new tab as the PDF that was uploaded (load time per document)`,
      steps: ['Open Kaveri Robotics\' record', 'Click every document link in turn (new tab with the PDF)', 'Check that the tab got the PDF (HTTP 200, application/pdf, %PDF-); close the tab'],
      expected: 'Every document opens in a new tab as a PDF. Each within 3 s.',
      actual: `${res.filter((r) => r.ok).length} of ${n} documents opened: ${res.map((r) => `${r.name}${r.where ? ` (${r.where})` : ''} ${(r.s / 1000).toFixed(2)} s${r.ok ? '' : ` NOT OK – ${r.how}`}`).join('; ')}. ${HEADED ? 'Visible browser: each PDF shown in its own tab (the tab\'s answer 200 application/pdf after the redirect to SIT\'s media store; first bytes %PDF- checked at the same address); tab closed after the check.' : 'Headless run: each PDF handed over as a file, checked and deleted at once (a visible browser shows it in the tab).'}`,
      pass, severity: 'Major', remarks: 'SIT has no per-document "verified" tick: "Verify documents" covers all documents at once and does not record which ones were checked.', mark: [links.first()], markLabel: `${n} documents opened`,
    });
  });
});

// ------------------------------------------------------------------------------------------------ REAL ACTION 3: Verify documents
let VERIFIED = null;
test('TC_SCH_178 REAL – "Verify documents" on the re-submitted application: "Documents verified. The application is now Under technical evaluation." (timed)', async () => {
  await adm('TC_SCH_178', async (x, relog) => {
    const { page } = x;
    let c = await A.kaveriCase(page); LAST_CASE = c;
    const st = A.stageOf(c);
    test.skip(st !== 'RESUBMITTED', `Kaveri's application is at stage ${st}: the documents are verified only once, after the re-submission`);
    if (!(await scrSec(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_178'); }
    await page.reload(); await scrSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 500);
    await scrRadio(page, 'Verify documents').check();
    test.skip(DRY, 'SCH_REVIEW_DRYRUN=1 – stopped before the real "Verify documents"');
    c = await A.kaveriCase(page);
    test.skip(A.stageOf(c) !== 'RESUBMITTED', `stage changed to ${A.stageOf(c)} before the click – nothing done`);
    const respP = page.waitForResponse((r) => r.url().endsWith(API.screening(c.id)) && r.request().method() === 'POST', { timeout: 60000 }).catch(() => null);
    const ok = scrSec(page).getByText('Documents verified. The application is now Under technical evaluation.').or(page.getByText('Documents verified. The application is now Under technical evaluation.')).first();
    const m = await x.timer.step('Screening: Verify documents → Submit', () => scrSubmit(page).click(), { ready: ok.or(page.getByText('The screening could not be saved.')).first(), tc: 'TC_SCH_178', soft: true, timeout: 60000 });
    const resp = await respP;
    let body = ''; try { body = resp.request().postData() || ''; } catch { /* */ }
    const msg = ((await ok.innerText().catch(() => '')) || '').trim();
    const after = await A.kaveriCase(page); LAST_CASE = after;
    VERIFIED = { at: new Date().toISOString() };
    const pass = !m.error && resp && resp.status() === 200 && after.status === 'UNDER_TECHNICAL_EVALUATION' && msg === 'Documents verified. The application is now Under technical evaluation.';
    await R(page, {
      id: 'TC_SCH_178', page: 'Admin – Screening', category: 'Positive', priority: 'Critical', relog, c,
      title: 'REAL – "Verify documents" + Submit on the re-submitted application: "Documents verified. The application is now Under technical evaluation."; status Under technical evaluation (load time measured)',
      data: 'Screening action: Verify documents', steps: ['Open Kaveri Robotics\' record (Submitted (Edited))', 'Documents checked one by one (TC_SCH_177)', 'Choose "Verify documents"', 'Click "Submit" once'],
      expected: 'POST …/screening {action VERIFY, expectedStatus SUBMITTED} → 200; message "Documents verified. The application is now Under technical evaluation."; status Under technical evaluation. Ready within 3 s.',
      actual: `POST → ${resp ? resp.status() : 'none'} (${body.slice(0, 120)}); message ${q(msg)}; status now ${after.statusLabel}. Saved in ${sec(m)} at ${VERIFIED.at.slice(11, 19)} UTC.`,
      pass, severity: 'Critical', mark: [ok], markLabel: 'documents verified',
    });
  });
});

const agSec = (p) => p.getByTestId('assign-agency');
const agRadio = (p, n) => agSec(p).getByRole('radio', { name: n, exact: true });
const agCut = (p) => agSec(p).getByLabel('Cut-off date');
const agImb = (p, i) => agSec(p).getByLabel(['First IMB meeting number', 'Second IMB meeting number', 'Third IMB meeting number'][i]);
const agGo = (p) => agSec(p).getByRole('button', { name: 'Go' });
async function agencyOpen(x, tc) {
  const c = await A.kaveriCase(x.page); LAST_CASE = c;
  const st = A.stageOf(c);
  test.skip(st !== 'VERIFIED', `Kaveri's application is at stage ${st}: the agency form is open only between verification and assignment`);
  if (!(await agSec(x.page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, tc); }
  await x.page.reload(); await agSec(x.page).waitFor({ timeout: 30000 }); await A.settle(x.page, 500);
  return c;
}

test('TC_SCH_179 after verification: status Under technical evaluation, screening locked, "Assign to technical agency" open', async () => {
  await adm('TC_SCH_179', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page); LAST_CASE = c;
    const ver = (c.history || []).find((h) => h.to === 'UNDER_TECHNICAL_EVALUATION');
    test.skip(!ver, `documents not verified yet (stage ${A.stageOf(c)})`);
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_179'); }
    await page.reload(); await recH2(page).waitFor({ timeout: 30000 }); await A.settle(page, 600);
    const h2 = ((await recH2(page).innerText().catch(() => '')) || '').trim();
    const scrShown = await scrSec(page).isVisible().catch(() => false);
    const opts = scrShown ? await scrSec(page).getByRole('radio').evaluateAll((a) => a.map((e) => `${e.parentElement.innerText.trim()} ${e.disabled ? 'disabled' : 'enabled'}`)) : [];
    const optState = (name) => (opts.find((o) => o.startsWith(name)) || '').replace(name, '').trim();
    // SIT rule (tooltips): after verification Incomplete and Reject stay possible, Verify documents and Archive do not
    const scrOk = !scrShown || (optState('Verify documents') === 'disabled' && optState('Archive') === 'disabled' && optState('Incomplete') === 'enabled' && optState('Reject') === 'enabled');
    const audit = (await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Audit history' }) }).last().locator('tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const verRow = audit.find((a) => /→ Under technical evaluation/.test(a)) || '';
    const st = A.stageOf(c);
    let ag = {};
    if (st === 'VERIFIED') {
      ag = { note: ((await agSec(page).locator('p').first().innerText().catch(() => '')) || '').trim(), radios: await agSec(page).getByRole('radio').evaluateAll((a) => a.map((e) => `${e.value}${e.disabled ? ' disabled' : ''}`)), min: await agCut(page).getAttribute('min'), go: await agGo(page).isEnabled().catch(() => false) };
    }
    const pass = !!verRow && /SIT Super Admin/.test(verRow) && (st !== 'VERIFIED' || (h2.endsWith('· Under technical evaluation') && scrOk && ag.go && ag.min === A.isoDay() && ag.radios.join(',') === 'NRDC,TIFAC'));
    await R(page, {
      id: 'TC_SCH_179', page: 'Admin – Technical agency', category: 'Positive', priority: 'High', relog, c,
      title: 'After "Verify documents": heading "· Under technical evaluation", audit row "SIT Super Admin · … → Under technical evaluation", Verify documents and Archive locked (Incomplete and Reject still allowed by rule), and the agency form opens (NRDC / TIFAC, cut-off date from today, Go enabled)',
      steps: ['Reload Kaveri Robotics\' record after the verification', 'Read heading, audit history, screening section, agency section'],
      expected: 'Status Under technical evaluation; audit row of the verification; "Verify documents" and "Archive" disabled, "Incomplete" and "Reject" enabled (SIT rule shown in their tooltips: allowed when Submitted or documents verified); agency radios NRDC and TIFAC enabled, cut-off date min = today, IMB fields optional, Go enabled.',
      actual: `Stage ${st}; heading ${q(h2)}; audit ${q(verRow)}; screening ${scrShown ? opts.join(', ') || 'no options' : 'not shown'}; agency ${st === 'VERIFIED' ? `note ${q(ag.note)}, radios ${ag.radios.join(' / ')}, cut-off min ${ag.min}, Go enabled ${ag.go}` : 'already assigned (see TC_SCH_182)'}.`,
      pass, severity: 'Major', mark: [recH2(page), agSec(page)], markLabel: 'ready for the technical agency',
    });
  });
});

test('TC_SCH_180 agency form: nothing chosen, past cut-off date and wrong IMB meeting numbers are refused (nothing sent)', async () => {
  await adm('TC_SCH_180', async (x, relog) => {
    const { page } = x;
    await agencyOpen(x, 'TC_SCH_180');
    const calls = await block(page);
    const res = [];
    const check = async (label, fill, msgs) => {
      await page.reload(); await agSec(page).waitFor({ timeout: 30000 }); await A.settle(page, 400);
      await fill();
      await agGo(page).click(); await page.waitForTimeout(800);
      const shown = []; for (const t of msgs) if (await agSec(page).getByText(t).first().isVisible().catch(() => false)) shown.push(t);
      res.push({ label, msgs, shown });
    };
    const cut = A.isoDay(30);
    await check('nothing chosen', async () => {}, ['Choose NRDC or TIFAC.', 'Enter the cut-off date.']);
    await check('cut-off yesterday', async () => { await agRadio(page, 'NRDC').check(); await agCut(page).fill(A.isoDay(-1)); }, ['The cut-off date must be today or later.']);
    await check('IMB 0 and 10000', async () => { await agRadio(page, 'NRDC').check(); await agCut(page).fill(cut); await agImb(page, 0).fill('0'); await agImb(page, 1).fill('10000'); }, ['Enter a number from 1 to 9999.']);
    await check('second without first', async () => { await agRadio(page, 'NRDC').check(); await agCut(page).fill(cut); await agImb(page, 1).fill('12'); }, ['Enter the first meeting number first.']);
    await check('second not greater than first', async () => { await agRadio(page, 'NRDC').check(); await agCut(page).fill(cut); await agImb(page, 0).fill('15'); await agImb(page, 1).fill('15'); }, ['Must be greater than the first meeting number.']);
    await check('third without second', async () => { await agRadio(page, 'NRDC').check(); await agCut(page).fill(cut); await agImb(page, 0).fill('15'); await agImb(page, 2).fill('20'); }, ['Needs a second meeting number.']);
    const sent = calls.slice();
    const pass = res.every((r) => r.shown.length === r.msgs.length) && !sent.length;
    await R(page, {
      id: 'TC_SCH_180', page: 'Admin – Technical agency', category: 'Negative', priority: 'High', relog,
      title: '"Assign to technical agency": Go with nothing chosen, a past cut-off date, IMB meeting numbers 0 / 10000, second without first, second ≤ first, third without second – each refused with its message, nothing sent',
      data: `Cut-off ${A.isoDay(-1)} (yesterday); IMB 0 and 10000; 12 without first; 15 / 15; 15 and third 20 without second; valid cut-off ${cut}`,
      steps: ['Open the verified record (every write blocked)', 'For each case fill the fields and click "Go"'],
      expected: res.map((r) => `${r.label}: ${r.msgs.map(q).join(' + ')}`).join('; ') + '; no request.',
      actual: `${res.map((r) => `${r.label}: ${r.shown.length === r.msgs.length ? 'refused with the message' : `missing ${r.msgs.filter((m2) => !r.shown.includes(m2)).map(q).join(', ')}`}`).join('; ')}; writes attempted ${sent.length ? sent.join(', ') : 'none'}.`,
      pass, severity: 'Major', mark: [agSec(page).getByText('Needs a second meeting number.').or(agSec(page).getByText(/Enter|Must|Choose|cut-off/).first()).first(), agGo(page)], markLabel: 'agency form checks',
    });
  });
});

test('TC_SCH_181 double-click on "Go" sends only one assignment', async () => {
  await adm('TC_SCH_181', async (x, relog) => {
    const { page } = x;
    const c = await agencyOpen(x, 'TC_SCH_181');
    const posts = [];
    const slow = async (route) => { const r = route.request(); if (r.method() === 'GET' || !/sit\.bhaskardev\.in/.test(r.url())) return route.fallback(); if (/\/agency$/.test(r.url())) posts.push(Date.now()); await new Promise((res) => setTimeout(res, 2000)); return route.abort(); };
    await page.route('**/*', slow);
    try {
      await agRadio(page, 'NRDC').check(); await agCut(page).fill(A.isoDay(30));
      await agGo(page).dblclick();
      await page.waitForTimeout(3500);
    } finally { await page.unroute('**/*', slow); }
    const err = await agSec(page).getByText('The technical agency could not be assigned.').isVisible().catch(() => false);
    const after = await A.kaveriCase(page);
    const pass = posts.length === 1 && !(after.assignment && after.assignment.agency);
    await R(page, {
      id: 'TC_SCH_181', page: 'Admin – Technical agency', category: 'Negative', priority: 'Medium', relog, c,
      title: 'Double-click on "Go" (NRDC, valid cut-off) while the first request is pending sends one assignment only',
      data: `NRDC; cut-off ${A.isoDay(30)}; every write held 2 s and then aborted (never saved)`, steps: ['Open the verified record', 'Choose NRDC and a cut-off date', 'Double-click "Go"'],
      expected: 'Go disabled while saving: exactly one POST …/agency.', actual: `POST …/agency sent ${posts.length} time(s); error shown after the abort ${err}; agency after ${after.assignment && after.assignment.agency || 'none'} (nothing saved).`,
      pass, severity: 'Minor', mark: [agGo(page)], markLabel: `${posts.length} request(s) on double-click`,
    });
  });
});

// ------------------------------------------------------------------------------------------------ REAL ACTION 4: NRDC
let ASSIGNED = null;
test('TC_SCH_182 REAL – assign the technical agency NRDC with a cut-off date: "Sent to NRDC. The agency admin is notified." (timed)', async () => {
  await adm('TC_SCH_182', async (x, relog) => {
    const { page } = x;
    let c = await agencyOpen(x, 'TC_SCH_182');
    const cut = A.isoDay(30);
    await agRadio(page, 'NRDC').check();
    await agCut(page).fill(cut);
    test.skip(DRY, 'SCH_REVIEW_DRYRUN=1 – stopped before the real NRDC assignment');
    c = await A.kaveriCase(page);
    test.skip(A.stageOf(c) !== 'VERIFIED', `stage changed to ${A.stageOf(c)} before the click – nothing done`);
    const respP = page.waitForResponse((r) => r.url().endsWith(API.agency(c.id)) && r.request().method() === 'POST', { timeout: 60000 }).catch(() => null);
    const ok = page.getByText('Sent to NRDC. The agency admin is notified.').first();
    const m = await x.timer.step('Technical agency: NRDC → Go', () => agGo(page).click(), { ready: ok.or(page.getByText('The technical agency could not be assigned.')).first(), tc: 'TC_SCH_182', soft: true, timeout: 60000 });
    const resp = await respP;
    let body = ''; try { body = resp.request().postData() || ''; } catch { /* */ }
    const after = await A.kaveriCase(page); LAST_CASE = after;
    ASSIGNED = { at: new Date().toISOString(), cut };
    const shown = await ok.isVisible().catch(() => false);
    const pass = !m.error && resp && resp.status() === 200 && shown && after.assignment && after.assignment.agency === 'NRDC' && after.assignment.cutOffDate === cut;
    await R(page, {
      id: 'TC_SCH_182', page: 'Admin – Technical agency', category: 'Positive', priority: 'Critical', relog, c,
      title: 'REAL – "Assign to technical agency": NRDC, cut-off date, IMB meeting numbers left empty (optional) → Go: "Sent to NRDC. The agency admin is notified." (load time measured)',
      data: `Technical agency NRDC; cut-off date ${cut} (today + 30 days); IMB meeting numbers empty`, steps: ['Open the verified record', 'Choose NRDC', `Cut-off date ${cut}`, 'Click "Go" once'],
      expected: `POST …/agency {agency NRDC, cutOffDate ${cut}} → 200; "Sent to NRDC. The agency admin is notified."; agency NRDC with the cut-off date on the record. Ready within 3 s.`,
      actual: `POST → ${resp ? resp.status() : 'none'} (${body.slice(0, 140)}); message shown ${shown}; agency now ${after.assignment && after.assignment.agencyText} (${after.assignment && after.assignment.agency}), cut-off ${after.assignment && after.assignment.cutOffDate}; status ${after.statusLabel}. Saved in ${sec(m)} at ${ASSIGNED.at.slice(11, 19)} UTC.`,
      pass, severity: 'Critical', mark: [ok, agSec(page)], markLabel: 'sent to NRDC',
    });
  });
});

test('TC_SCH_183 after the NRDC assignment: list (Status, Agency), status filter and dashboard show it (timed)', async () => {
  await adm('TC_SCH_183', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page); LAST_CASE = c;
    test.skip(A.stageOf(c) !== 'WITH_AGENCY', `no agency assigned yet (stage ${A.stageOf(c)})`);
    await openQueue(x);
    const row = (await queueRows(page)).find((r) => r.ref === REF) || {};
    await openFilters(page);
    await onlyStatuses(page, ['Under technical evaluation']);
    const f = await apply(x, 'TC_SCH_183', 'Status Under technical evaluation → list');
    const rows = await queueRows(page);
    const md = await x.timer.step('Dashboard tab', () => tabLink(page, 'Dashboard').click(), { ready: dashH(page), tc: 'TC_SCH_183', soft: true });
    const d = (await A.get(page, API.dashboard())).json || {};
    const tech = ((d.tiles || []).find((t) => t.id === 'TECHNICAL') || {}).count;
    const pend = ((d.pendingWith || []).find((t) => t.id === 'UNDER_TECHNICAL_EVALUATION') || {}).count;
    const shown = await tilesShown(page);
    const pass = row.status === 'Under technical evaluation' && /^NRDC/.test(row.agency) && rows.some((r) => r.ref === REF) && rows.every((r) => r.status === 'Under technical evaluation') && tech >= 1 && new RegExp(`Technical evaluation ${tech}( |$)`).test(shown);
    await R(page, {
      id: 'TC_SCH_183', page: 'Admin – Technical agency', category: 'Positive', priority: 'High', relog, c,
      title: 'After the assignment: Kaveri\'s row shows Status "Under technical evaluation" and Agency "NRDC…"; the status filter lists it; the dashboard counts it under Technical evaluation (load time measured)',
      steps: ['Open the Applications tab, read Kaveri\'s row', 'Filters: only "Under technical evaluation" → Apply filters', 'Open the Dashboard tab'],
      expected: 'Status "Under technical evaluation", Agency "NRDC…"; filter result contains P041226000009; Dashboard "Technical evaluation" and "Pending with Technical agency" = API (≥ 1). Each screen within 3 s.',
      actual: `Row ${row.ref} | ${row.status} | Agency ${q(row.agency)} | IMB ${row.imb}; filter ${rows.map((r) => `${r.ref} ${r.status}`).join('; ')} in ${sec(f.m)}; dashboard Technical evaluation ${tech}, pending with technical agency ${pend} (shown ${new RegExp(`Technical evaluation ${tech}( |$)`).test(shown)}) in ${sec(md)}.`,
      pass, severity: 'Major', mark: [dashH(page)], markLabel: 'counted under Technical evaluation',
    });
  });
});

test('TC_SCH_184 after the NRDC assignment the record shows the agency, cut-off date and the full audit trail; nothing can be decided twice', async () => {
  await adm('TC_SCH_184', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page); LAST_CASE = c;
    test.skip(A.stageOf(c) !== 'WITH_AGENCY', `no agency assigned yet (stage ${A.stageOf(c)})`);
    await openQueue(x);
    const m = await openRecord(x, 'TC_SCH_184', `Open ${REF} after the assignment`);
    const agency = ((await page.getByTestId('case-agency').innerText().catch(() => '')) || '').trim();
    const ls = await A.lines(main(page));
    const cutLine = ls.find((l) => /^Cut-off /.test(l)) || '';
    const audit = (await page.locator('section').filter({ has: page.getByRole('heading', { name: 'Audit history' }) }).last().locator('tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const exp = (c.history || []).map((h) => `${A.fmtInstant(h.at)} ${h.by} ${h.action} ${h.fromLabel || '—'} → ${h.toLabel}`);
    const auditOk = audit.length === exp.length && exp.every((e, i) => audit[i] && audit[i].startsWith(e));
    const scrOpts = (await scrSec(page).isVisible().catch(() => false)) ? await scrSec(page).getByRole('radio').evaluateAll((a) => a.filter((e) => !e.disabled).length) : 0;
    const goEnabled = await agSec(page).getByRole('button', { name: 'Go' }).isEnabled().catch(() => false);
    const pass = !m.error && /^NRDC/.test(agency) && cutLine === `Cut-off ${A.fmtDate(c.assignment.cutOffDate)}` && auditOk && scrOpts === 0;
    await R(page, {
      id: 'TC_SCH_184', page: 'Admin – Technical agency', category: 'Positive', priority: 'High', relog, c,
      title: 'Record after the assignment: Agency "NRDC…" with "Cut-off <date>", audit history Submitted → Incomplete → Submitted (Edited) → Under technical evaluation → agency assigned, and no screening action left (load time measured)',
      steps: ['Open Kaveri Robotics\' record', 'Read Agency, cut-off, audit history, screening and agency sections'],
      expected: `Agency NRDC, ${A.fmtDate(c.assignment && c.assignment.cutOffDate)}; audit = API history (${exp.length} rows); no enabled screening option; agency form not offering a second assignment.`,
      actual: `Agency ${q(agency)} ${q(cutLine)}; audit ${audit.length} rows: ${audit.map((a) => q(a.slice(0, 120))).join(' / ')} (= API ${auditOk}); enabled screening options ${scrOpts}; agency Go enabled ${goEnabled}. Record ready in ${sec(m)}.`,
      pass, severity: 'Major', remarks: goEnabled ? 'The agency form still has an enabled "Go" after the assignment (re-assignment to the other agency possible) – not tried by this suite.' : undefined,
      mark: [page.getByTestId('case-agency'), page.getByRole('heading', { name: 'Audit history' })], markLabel: 'NRDC assigned',
    });
  });
});

test('TC_SCH_185 browser Back / Forward after the assignment show the saved state and send nothing again', async () => {
  await adm('TC_SCH_185', async (x, relog) => {
    const { page } = x;
    const c = await A.kaveriCase(page);
    test.skip(A.stageOf(c) !== 'WITH_AGENCY', 'runs after the NRDC assignment');
    if (!(await recH2(page).isVisible().catch(() => false))) { await openQueue(x); await openRecord(x, 'TC_SCH_185'); }
    const posts = [];
    const onReq = (r) => { if (r.method() !== 'GET' && /sit\.bhaskardev\.in\/admin\/api/.test(r.url())) posts.push(`${r.method()} ${r.url().replace(/^https:\/\/[^/]+/, '')}`); };
    page.on('request', onReq);
    const mb = await x.timer.step('Browser Back → list', () => page.goBack(), { ready: kaveriRow(page), tc: 'TC_SCH_185', soft: true });
    await page.waitForTimeout(500);
    const rowB = (await queueRows(page)).find((r) => r.ref === REF) || {};
    const mf = await x.timer.step('Browser Forward → record', () => page.goForward(), { ready: recH2(page), tc: 'TC_SCH_185', soft: true });
    const agency = ((await page.getByTestId('case-agency').innerText().catch(() => '')) || '').trim();
    page.off('request', onReq);
    const pass = !mb.error && !mf.error && rowB.status === 'Under technical evaluation' && /^NRDC/.test(rowB.agency) && /^NRDC/.test(agency) && !posts.length;
    await R(page, {
      id: 'TC_SCH_185', page: 'Admin – Technical agency', category: 'Negative', priority: 'Medium', relog, c,
      title: 'Browser Back after the assignment shows the list with "Under technical evaluation" / "NRDC…"; Forward shows the record with the agency; no request is sent again',
      steps: ['On the record after the assignment press Back', 'Press Forward'],
      expected: 'List row Under technical evaluation / NRDC; record Agency NRDC; no POST.',
      actual: `Back → ${rowB.ref} ${rowB.status} / ${q(rowB.agency)} (${sec(mb)}); Forward → agency ${q(agency)} (${sec(mf)}); writes ${posts.length ? posts.join(', ') : 'none'}.`,
      pass, severity: 'Major', mark: [page.getByTestId('case-agency')], markLabel: 'no resubmission on Back / Forward',
    });
  });
});

test('TC_SCH_186 the startup\'s status page after the NRDC assignment shows the new status without internal details (timed)', async () => {
  const x = await startup('TC_SCH_186');
  const { page, timer } = x;
  const st0 = await stStatus(page);
  test.skip(st0.app.status !== 'UNDER_TECHNICAL_EVALUATION', `status is ${st0.app.status} – runs after the verification and assignment`);
  const m = await timer.step('80-IAC status page', () => page.goto(L.BASE + STATUS_URL), { ready: statusH(page), tc: 'TC_SCH_186', soft: true });
  await A.settle(page, 800);
  const ls = await A.lines(main(page));
  const text = ls.join(' | ');
  const histOk = (st0.app.history || []).every((h) => text.includes(h.detail));
  const internal = ['evaluator', 'Super Admin', 'case thread', 'DPIIT users only'].filter((w) => new RegExp(w, 'i').test(text));
  const agencyShown = /NRDC|TIFAC/.test(text) ? (ls.find((l) => /NRDC|TIFAC/.test(l)) || '') : '';
  const card = st0.card || {};
  const c = await stCase();
  const pass = !m.error && valueAfter(ls, 'Status') === st0.app.statusLabel && histOk && card.status === st0.app.status && !internal.length;
  await R(page, {
    id: 'TC_SCH_186', page: 'Startup – Re-submission', category: 'Positive', priority: 'High', who: 'startup', c,
    title: 'Startup status page after verification and NRDC assignment: status and history up to date (= API), Services card follows, no officer names or DPIIT-only thread (load time measured)',
    steps: ['Logged in as the startup open /recognition-apply/80-iac', 'Read status and history; compare with GET /api/v1/scm/80iac/status and /scm/me/schemes'],
    expected: 'Status = API statusLabel (technical evaluation); history includes the re-submission, the verification and the agency step; card status = application status; no officer / evaluator names and nothing from the DPIIT-only case thread. Ready within 3 s.',
    actual: `Status ${q(valueAfter(ls, 'Status'))} since ${q(valueAfter(ls, 'Since'))}; history ${(st0.app.history || []).map((h) => `${h.date} ${h.statusLabel} ${h.detail}`).join(' / ')} (shown ${histOk}); card ${card.status} / ${card.badge} / ${card.action}; internal words shown ${internal.length ? internal.join(', ') : 'none'}; agency step shown to the startup ${q(agencyShown)}. Status page ready in ${sec(m)}.`,
    remarks: agencyShown ? 'The startup sees the technical agency and its cut-off date ("NRDC; cut-off …") in the status history – not stated in the BRD whether this is meant for the startup; BA to confirm.' : undefined,
    pass, severity: 'Major', mark: [statusH(page)], markLabel: 'startup view after NRDC',
  });
});
