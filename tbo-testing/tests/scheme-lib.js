// Helpers for the Scheme Management suite (TC_SCH_*, tests/scheme-80iac.spec.js): Services page and the
// Income Tax Exemption (80-IAC) application (7 steps) for DPIIT recognised organisation startups on SIT.
// Log-in values come from the project's git-ignored .env (SCHEME_USER / SCHEME_PASS, SCHEME_APPLIED_USER /
// SCHEME_APPLIED_PASS) and are never printed or written: result rows show the BHASKAR ID and the .env variable name.
// Set SCH_SHOW_EMAIL=1 to write the real log-in e-mail into the "testUser" field of the result rows instead.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { need } = require('./env');
const L = require('./lib');

const MODULE = 'Scheme Management – Services / Income Tax Exemption (80-IAC)';
const PERSONA = 'Organisation – Startup (DPIIT recognised)';
const FIX = path.join(L.ROOT, 'fixtures');
const PAGE = {
  home: L.BASE + '/',
  dash: L.BASE + '/profile/dashboard',
  services: L.BASE + '/profile/services',
  apps: L.BASE + '/profile/applications',
  status: L.BASE + '/recognition-apply/80-iac',
  apply: L.BASE + '/recognition-apply/80-iac/apply',
  respond: L.BASE + '/recognition-apply/80-iac/respond',
  s56: L.BASE + '/recognition-apply/section-56',
  verify: L.BASE + '/verify',
  getRecognised: L.BASE + '/apply-for-recognition',
};
const API = {
  me: '/api/v1/me',
  schemes: '/api/v1/scm/me/schemes',
  app: '/api/v1/scm/80iac/application',
  status: '/api/v1/scm/80iac/status',
  cert: '/api/v1/scm/80iac/certificate',
  files: '/api/v1/scm/files',
};
const ACC = {
  main: { key: 'main', id: 'OI-1226-0001HW', name: 'Rohit Sharma', entity: 'Kaveri Robotics Private Limited', userVar: 'SCHEME_USER', passVar: 'SCHEME_PASS', auth: path.join(L.OUT, '.auth-sch.json') },
  applied: { key: 'applied', id: 'OI-1226-0001HX', name: 'Pooja Iyer', entity: 'Nilgiri Healthtech Private Limited', userVar: 'SCHEME_APPLIED_USER', passVar: 'SCHEME_APPLIED_PASS', auth: path.join(L.OUT, '.auth-sch-applied.json'), ref: 'P041226000010' },
};
/** "<BHASKAR ID> / <e-mail>" for result rows – the e-mail stays in .env unless SCH_SHOW_EMAIL=1. */
const who = (acc) => `${acc.id} / ${process.env.SCH_SHOW_EMAIL === '1' ? need(acc.userVar) : `log-in e-mail in .env (${acc.userVar})`}`;
const mask = (s) => String(s == null ? '' : s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>');

/** Accounts used by the suite (git-ignored results/sch-users.json, read by the report builder; no e-mail, no password). */
function listUsers() {
  const f = path.join(L.OUT, 'sch-users.json');
  fs.writeFileSync(f, JSON.stringify([
    { id: ACC.main.id, email: `log-in e-mail in .env (${ACC.main.userVar})`, label: `${ACC.main.name}, ${ACC.main.entity} – DPIIT recognised; Services and the whole 80-IAC application (7 steps)` },
    { id: ACC.applied.id, email: `log-in e-mail in .env (${ACC.applied.userVar})`, label: `${ACC.applied.name}, ${ACC.applied.entity} – 80-IAC already submitted (${ACC.applied.ref}); status page, no second application, My Applications` },
  ], null, 2));
}

/** Requests to any host other than SIT / SIT Keycloak are aborted (the external Seed Fund site is never opened). */
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
async function guard(ctx) { const hits = []; await ctx.route(SIT_ONLY, (r) => { hits.push(r.request().url()); return r.abort(); }); return hits; }

/**
 * Stricter than lib.blockWrites: aborts EVERY non-GET request to SIT (API calls and page / server-action posts alike),
 * so nothing can be saved or submitted while it is on. Returns the list of aborted calls; stop with the returned off().
 */
async function blockAll(page) {
  const calls = [];
  // fail-safe: an error inside the handler aborts the request instead of letting it through
  const handler = (route) => {
    try {
      const q = route.request();
      if (q.method() === 'GET' || q.method() === 'HEAD' || !/sit\.bhaskardev\.in/.test(q.url())) return route.fallback();
      calls.push(`${q.method()} ${q.url().replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '')}`);
    } catch (e) { calls.push(`ABORTED (${String(e && e.message).slice(0, 60)})`); }
    return route.abort();
  };
  await page.route('**/*', handler);
  calls.off = () => page.unroute('**/*', handler);
  return calls;
}

const settle = async (p, ms = 1500) => { await p.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(ms); };
/** GET an API with the page's cookies: { status, json, text, type, size, disposition }. */
async function apiGet(page, p) {
  let r = await page.context().request.get(L.BASE + p, { failOnStatusCode: false, timeout: 30000 });
  if (r.status() === 401) { // the 15-minute session cookie ran out: opening the dashboard renews it, then ask again
    await page.goto(PAGE.dash).catch(() => {}); await settle(page, 1500);
    r = await page.context().request.get(L.BASE + p, { failOnStatusCode: false, timeout: 30000 });
  }
  const type = r.headers()['content-type'] || '';
  const buf = await r.body().catch(() => Buffer.alloc(0));
  let json = null; if (/json/.test(type)) { try { json = JSON.parse(buf.toString('utf8')); } catch { /* not json */ } }
  return { status: r.status(), type, size: buf.length, json, text: /json|text|html/.test(type) ? buf.toString('utf8') : '', head: buf.subarray(0, 8).toString('latin1'), disposition: r.headers()['content-disposition'] || '' };
}
const scheme = async (page, code = '80IAC') => { const r = await apiGet(page, API.schemes); return r.json && Array.isArray(r.json) ? r.json.find((s) => s.code === code) || null : null; };

// ---------------------------------------------------------------- log-in (Keycloak: e-mail + password, then OTP)
const K = {
  link: (p) => p.getByRole('link', { name: /Login|Register/i }).first(),
  user: (p) => p.locator('#username'),
  pw: (p) => p.locator('#password'),
  go: (p) => p.locator('#kc-login'),
  otp: (p) => p.locator('#otp'),
  err: (p) => p.locator('#input-error, .kc-feedback-text, .alert-error, span[id^=input-error]'),
};
/** The dashboard greeting of an organisation account ("Hi <entity>!") – only on /profile/dashboard. */
const dashReady = (p, acc) => p.getByRole('heading', { name: new RegExp(`^Hi ${acc.entity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) }).first();

/**
 * Full log-in from the home page (one attempt only – a wrong password is never retried, so the shared account is not
 * locked). With a step timer every page is timed: Home page, Log-in page, OTP page, Dashboard.
 */
async function login(page, acc, timer, tc) {
  const T = async (name, fn, o) => {
    if (timer) return timer.step(name, fn, { tc, ...o });
    await fn(); await o.ready.waitFor({ state: 'visible', timeout: o.timeout || 60000 }); return null;
  };
  const t = {};
  t.home = await T('Home page', () => page.goto(PAGE.home), { ready: K.link(page) });
  t.login = await T('Log-in page', () => K.link(page).click(), { ready: K.user(page) });
  await K.user(page).fill(need(acc.userVar));
  await K.pw(page).fill(need(acc.passVar));
  t.otp = await T('OTP page', () => K.go(page).click(), { ready: K.otp(page), timeout: 30000 });
  await K.otp(page).fill(L.OTP);
  t.dash = await T('Dashboard', () => K.go(page).click(), { ready: dashReady(page, acc), timeout: 90000 });
  return t;
}
const meStatus = (page) => page.evaluate(() => fetch('/api/v1/me').then((r) => r.status).catch(() => 0)).catch(() => 0);

/**
 * Logged-in context for an account: the saved session is reused (opening the dashboard refreshes it); only when it has
 * expired is the account logged in again (password + OTP). The refreshed session is saved back.
 */
async function openSession(browser, acc, o = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(acc.auth) && !o.fresh ? { storageState: acc.auth } : {}) });
  const blockedHosts = await guard(ctx);
  const page = await ctx.newPage();
  let loggedIn = false;
  if (!o.fresh && fs.existsSync(acc.auth)) {
    await page.goto(PAGE.dash).catch(() => {});
    loggedIn = await dashReady(page, acc).waitFor({ timeout: 25000 }).then(() => true).catch(() => false);
    if (loggedIn) loggedIn = (await meStatus(page)) === 200;
  }
  let timings = null;
  if (!loggedIn) timings = await login(page, acc, o.timer, o.tc);
  await ctx.storageState({ path: acc.auth });
  return { ctx, page, blockedHosts, relogged: !loggedIn, timings };
}

// ---------------------------------------------------------------- 80-IAC form
const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const STEPS = ['Entity and innovation', 'Documents', 'Shareholding', 'Declarations and CA certificate', 'Evaluation parameters', 'Accounts and returns', 'Signature and self-certification'];
const F = {
  heading: (p) => p.locator('main h2').first(),
  aside: (p) => p.locator('aside[aria-label="Steps of the 80-IAC application"]'),
  stepper: (p, n) => p.locator('aside[aria-label="Steps of the 80-IAC application"]').getByRole('button', { name: new RegExp(esc(STEPS[n - 1])) }).first(),
  steps: (p) => p.locator('aside[aria-label="Steps of the 80-IAC application"] ol > li'),
  save: (p) => p.getByRole('button', { name: 'Save and continue' }),
  draft: (p) => p.getByRole('button', { name: 'Save as draft' }),
  preview: (p) => p.getByRole('button', { name: 'Preview' }),
  back: (p) => p.getByRole('button', { name: 'Back', exact: true }),
  submit: (p) => p.getByRole('button', { name: /^Submit/ }),
  error: (p) => p.getByText('The 80-IAC application could not be opened.'),
  tryAgain: (p) => p.getByRole('button', { name: 'Try again' }),
  // step 1
  website: (p) => p.getByLabel('Website', { exact: true }),
  foi: (p) => p.getByLabel(/^Field of innovation/),
  video: (p) => p.getByLabel('Video link', { exact: true }),
  // a field's own block: the label and everything up to the next label (messages included)
  block: (p, labelRe) => p.locator('main label', { hasText: labelRe }).first().locator('xpath=ancestor::div[.//label][1]/..'),
};
const curHeading = async (p) => ((await F.heading(p).innerText().catch(() => '')) || '').trim();
/** Step number shown by the form (1–7) from the heading of its card. */
async function currentStep(p) {
  const h = (await curHeading(p)).toLowerCase();
  const i = STEPS.findIndex((s) => h.startsWith(s.toLowerCase()));
  return i + 1;
}
/** Ready locator of step n: its card heading (the heading is specific to the step). */
const stepReady = (p, n) => p.locator('main h2').filter({ hasText: new RegExp('^' + STEPS[n - 1], 'i') }).first();

/**
 * Opens the form with the saved answers of step n removed IN THE BROWSER ONLY (the GET answer is changed on its way to
 * the page; every write is blocked by the caller), to see the messages for empty mandatory fields on a resumed draft.
 */
function clearStep(form, n) {
  const blank = {
    1: { website: '', fieldOfInnovation: '', videoLink: '' },
    2: { moaFile: null, boardResolutionFile: null, pitchDeckFile: null },
    3: { shareholdingMoa: [], shareholdingCurrent: [] },
    4: { formedBySplitting: null, caCertificateFile: null, caMembershipNumber: '', section56CertificateNumber: '' },
    5: { creditRatingFile: null, scalabilityFile: null, scorecard: {} },
    7: { signatoryName: '', designation: '', place: '', selfCertified: false },
  }[n] || {};
  Object.assign(form, blank);
  if (n === 6) form.annualAccounts = (form.annualAccounts || []).map((a) => ({ ...a, revenue: null, profitLoss: null, balanceSheetFile: null, profitLossFile: null, itrFile: null }));
  return form;
}
async function emptyStepRoute(page, n) {
  const handler = async (route) => {
    if (route.request().method() !== 'GET') return route.abort(); // never let a write through this handler
    const r = await route.fetch();
    let j = null; try { j = await r.json(); } catch { return route.fulfill({ response: r }); }
    if (j && j.application && j.application.form) clearStep(j.application.form, n);
    return route.fulfill({ response: r, json: j });
  };
  await page.route('**/api/v1/scm/80iac/application', handler);
  return () => page.unroute('**/api/v1/scm/80iac/application', handler);
}

/** Open the form; when the API answered 401 / 502 ("could not be opened") the dashboard refreshes the session and it is opened again. */
async function openApply(page) {
  for (let i = 0; i < 3; i++) {
    await page.goto(PAGE.apply);
    const ok = await Promise.race([
      F.heading(page).waitFor({ timeout: 30000 }).then(() => true),
      F.error(page).waitFor({ timeout: 30000 }).then(() => false),
    ]).catch(() => false);
    if (ok) { await settle(page, 800); return true; }
    await page.goto(PAGE.dash).catch(() => {}); await settle(page, 1500);
  }
  return false;
}

// ---------------------------------------------------------------- Services cards
/** The card of a scheme on the Services page (its h3 title and the nearest block holding its links). */
const card = (p, title) => p.locator('main h3', { hasText: title }).first().locator('xpath=ancestor::*[.//a][1]');

// ---------------------------------------------------------------- files
const TMP = path.join(os.tmpdir(), 'bhaskar-sch'); fs.mkdirSync(TMP, { recursive: true });
/** Files made at run time (never kept in the project): over-size, empty, wrong type. */
const tmpFile = (name, data) => { const f = path.join(TMP, name); fs.writeFileSync(f, data); return f; };
const bigPdf = (bytes, name) => { const b = Buffer.alloc(bytes, 0x20); Buffer.from('%PDF-1.4\n% TEST ONLY over-size file\n').copy(b, 0); return tmpFile(name, b); };
const FILES = {
  moa: path.join(FIX, 'sch-moa.pdf'),
  board: path.join(FIX, 'sch-board-resolution.pdf'),
  pitch: path.join(FIX, 'sch-pitch-deck.pdf'),
  ca: path.join(FIX, 'sch-ca-certificate.pdf'),
  support: path.join(FIX, 'sch-supporting.pdf'),
  bs: path.join(FIX, 'sch-balance-sheet.pdf'),
  pl: path.join(FIX, 'sch-profit-loss.pdf'),
  itr: path.join(FIX, 'sch-itr.pdf'),
  jpg: path.join(FIX, 'sch-signature.jpg'),
  png: path.join(FIX, 'sch-signature.png'),
};

// ---------------------------------------------------------------- result rows
/** record() with the module, persona and test user filled in. */
async function rec(page, o) {
  await L.record(page, { module: MODULE, persona: PERSONA, ...o });
}

module.exports = {
  L, MODULE, PERSONA, FIX, URL: PAGE, PAGE, API, ACC, who, mask, listUsers, guard, blockAll, settle, apiGet, scheme, K, dashReady, login, meStatus, openSession,
  STEPS, esc, F, curHeading, currentStep, stepReady, clearStep, emptyStepRoute, openApply, card, TMP, tmpFile, bigPdf, FILES, rec,
};
