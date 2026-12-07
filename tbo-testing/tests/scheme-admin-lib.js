// Helpers for the 80-IAC ADMIN REVIEW suite (TC_SCH_101 onwards, tests/scheme-80iac-review.spec.js):
// super admin (Ops → Tax Exemptions → 80-IAC tax exemption) and the startup's re-submission.
// Log-in values come from the project's git-ignored .env (SCHEME_ADMIN_USER / SCHEME_ADMIN_PASS, SCHEME_USER / SCHEME_PASS)
// through env.need() and are never printed or written; result rows name the role and the BHASKAR ID / admin name only.
//
// The super admin account is SHARED and SIT keeps one session per user (BR-05-09, DEC-IDR-070): when someone else logs in,
// this session ends with "You were logged out because you logged in elsewhere". ensureAdmin() checks the session before
// every case and logs in again (one attempt, never a wrong password; at most SCH_ADMIN_MAX_LOGINS password log-ins a run).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { need } = require('./env');
const S = require('./scheme-lib');
const T = require('./step-timer');

const L = S.L;
const BASE = L.BASE;
const MODULE = 'Scheme Management – Admin review of Income Tax Exemption (80-IAC)';
const PERSONA = { admin: 'Super admin (DPIIT operations)', startup: 'Organisation – Startup (DPIIT recognised)' };
const ADMIN = { key: 'admin', id: 'SIT Super Admin', role: 'Super admin', userVar: 'SCHEME_ADMIN_USER', passVar: 'SCHEME_ADMIN_PASS', auth: path.join(L.OUT, '.auth-sch-admin.json') };
const STARTUP = S.ACC.main; // OI-1226-0001HW – Rohit Sharma, Kaveri Robotics Private Limited
const KAVERI = { ref: 'P041226000009', entity: 'Kaveri Robotics Private Limited', cin: 'U72900KA2025PTC850501', dpiit: 'DPIIT13', state: 'Karnataka', applied: '2026-12-06' };
const VIEW_ONLY = { P041226000010: 'Nilgiri Healthtech Private Limited', P041226000011: 'Sahyadri Fintech Private Limited', P031226000001: 'BNC MOTORS PRIVATE LIMITED' };
const ADM = '/admin/operations/tax-exemptions';
const URLS = {
  home: BASE + '/admin',
  queue: `${BASE}${ADM}?tab=queue`,
  tab: (t) => `${BASE}${ADM}?tab=${t}`,
  record: (id) => `${BASE}${ADM}?tab=queue&ref=${KAVERI.ref}&id=${id}`,
  authRoot: 'https://auth-sit.bhaskardev.in/',
};
const API = {
  session: '/admin/api/v1/auth/session',
  options: '/admin/api/v1/scm/admin/80iac/queue/options',
  apps: (q = '') => `/admin/api/v1/scm/admin/80iac/applications${q ? `?${q}` : ''}`,
  app: (id) => `/admin/api/v1/scm/admin/80iac/applications/${id}`,
  screening: (id) => `/admin/api/v1/scm/admin/80iac/applications/${id}/screening`,
  agency: (id) => `/admin/api/v1/scm/admin/80iac/applications/${id}/agency`,
  thread: (id) => `/admin/api/v1/scm/admin/80iac/applications/${id}/comments/export`,
  dashboard: (q = '') => `/admin/api/v1/scm/admin/80iac/dashboard${q ? `?${q}` : ''}`,
  reassign: '/admin/api/v1/scm/admin/80iac/reassign',
  certificates: (q = '') => `/admin/api/v1/scm/admin/80iac/certificates?q=${encodeURIComponent(q)}`,
  reportOptions: '/admin/api/v1/scm/admin/80iac/reports/options',
  reports: '/admin/api/v1/scm/admin/80iac/reports',
};
const OPEN = ['SUBMITTED', 'UNDER_SCREENING', 'INCOMPLETE', 'UNDER_TECHNICAL_EVALUATION', 'UNDER_IMB_CONSIDERATION', 'OBSERVATION_COMMUNICATED', 'DEFERRED', 'ON_HOLD'];
const ALL = [...OPEN, 'APPROVED', 'REJECTED', 'EXPIRED', 'CANCELLED', 'ARCHIVED'];
const qs = (o) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) for (const x of (Array.isArray(v) ? v : [v])) if (x != null && x !== '') p.append(k, String(x)); return p.toString(); };
const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sec = (m) => (m ? `${(m.ms / 1000).toFixed(2)} s (${m.rating})` : 'not measured');
const q = (s) => `"${s}"`;
/** Personal data of startups is never written to the reports: e-mail, PAN and mobile are masked. */
const mask = (s) => String(s == null ? '' : s)
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>')
  .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '<PAN>')
  .replace(/(?<![\d.])(\+?91[\s-]?)?[6-9]\d{9}(?![\d.])/g, '<mobile>');
const IST = () => new Date(Date.now() + 330 * 60000);
const isoDay = (offsetDays = 0) => new Date(IST().getTime() + offsetDays * 86400000).toISOString().slice(0, 10);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => { if (!iso) return '—'; const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d} ${MON[+m - 1]} ${y}`; };
const fmtInstant = (iso) => { if (!iso) return '—'; const d = new Date(Date.parse(iso) + 330 * 60000); return `${String(d.getUTCDate()).padStart(2, '0')} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const settle = S.settle;
const lines = async (loc) => ((await loc.innerText().catch(() => '')) || '').split('\n').map((s) => s.trim()).filter(Boolean);
const diff = (before, after) => after.filter((x) => !before.includes(x));

// ---------------------------------------------------------------- GET with the page's cookies (never a write)
async function get(page, p) {
  const r = await page.context().request.get(BASE + p, { failOnStatusCode: false, timeout: 45000 });
  const type = r.headers()['content-type'] || '';
  const buf = await r.body().catch(() => Buffer.alloc(0));
  let json = null;
  if (/json/.test(type)) { try { json = JSON.parse(buf.toString('utf8')); } catch { /* not json */ } }
  return { status: r.status(), type, json, buf, size: buf.length, head: buf.subarray(0, 8).toString('latin1'), disposition: r.headers()['content-disposition'] || '', text: /json|text|html/.test(type) ? buf.toString('utf8') : '' };
}

// ---------------------------------------------------------------- admin session
const MAX_LOGINS = Number(process.env.SCH_ADMIN_MAX_LOGINS || 4);
const AUTH_STATE = { logins: 0, failed: '', events: [] };
const loggedOutModal = (p) => p.getByText('You were logged out because you logged in elsewhere');
const queueH1 = (p) => p.getByRole('heading', { name: '80-IAC tax exemption', level: 1 });
const KC = { user: (p) => p.locator('#username'), pw: (p) => p.locator('#password'), go: (p) => p.locator('#kc-login'), otp: (p) => p.locator('#otp'), err: (p) => p.locator('#input-error, .kc-feedback-text, .alert-error, span[id^=input-error]').first() };

async function sessionState(page) {
  const r = await page.context().request.get(BASE + API.session, { failOnStatusCode: false, timeout: 30000 }).catch(() => null);
  if (!r) return { ok: false, status: 0, reason: 'no answer' };
  let reason = '';
  if (r.status() !== 200) { try { const j = await r.json(); reason = j.reason || j.code || ''; } catch { /* */ } }
  return { ok: r.status() === 200, status: r.status(), reason };
}

/**
 * Admin log-in through the admin Keycloak realm (bhaskar-admin): e-mail + password, OTP when the page asks for it.
 * One attempt; a Keycloak error stops every later attempt (the shared account must not be locked). With a timer every
 * page is timed. Returns { otp, captcha, title, t: {form, login, otp} }.
 */
async function adminLogin(page, timer, tc, label = '') {
  if (AUTH_STATE.failed) throw new Error(`admin log-in failed earlier in this run (${AUTH_STATE.failed}) – not retried, the shared account must not be locked`);
  if (AUTH_STATE.logins >= MAX_LOGINS) throw new Error(`admin log-in limit reached (${MAX_LOGINS} per run): the shared super admin account keeps being signed in elsewhere`);
  AUTH_STATE.logins += 1;
  const step = async (name, fn, o) => {
    if (timer) return timer.step(`${label}${name}`, fn, { tc, ...o });
    await fn(); if (o.ready.waitFor) await o.ready.waitFor({ state: 'visible', timeout: o.timeout || 60000 }); else await o.ready(); return null;
  };
  const res = { otp: false, captcha: false, title: '', t: {} };
  res.t.form = await step('Admin portal → log-in page', () => page.goto(URLS.queue), {
    ready: async () => {
      await KC.user(page).or(loggedOutModal(page)).first().waitFor({ timeout: 60000 });
      if (await loggedOutModal(page).isVisible().catch(() => false)) { await page.getByRole('button', { name: 'OK' }).click(); await KC.user(page).waitFor({ timeout: 60000 }); }
    },
  });
  res.title = ((await page.locator('h1').first().innerText().catch(() => '')) || '').trim();
  res.realm = (page.url().match(/realms\/([^/]+)/) || [])[1] || '';
  res.captcha = (await page.locator('iframe[src*="captcha" i], .g-recaptcha, .h-captcha, input[name*="captcha" i], img[alt*="captcha" i]').count()) > 0;
  res.fields = (await page.locator('form input:visible').evaluateAll((a) => a.map((e) => e.type))).join(', ');
  await KC.user(page).fill(need(ADMIN.userVar));
  await KC.pw(page).fill(need(ADMIN.passVar));
  const after = queueH1(page).or(KC.otp(page)).or(KC.err(page));
  res.t.login = await step('Log In → 80-IAC tax exemption', () => KC.go(page).click(), { ready: after, timeout: 90000 });
  if (await KC.err(page).isVisible().catch(() => false)) {
    AUTH_STATE.failed = `Keycloak: ${((await KC.err(page).innerText().catch(() => '')) || '').trim()}`;
    throw new Error(AUTH_STATE.failed);
  }
  if (await KC.otp(page).isVisible().catch(() => false)) {
    res.otp = true;
    await KC.otp(page).fill(L.OTP);
    res.t.otp = await step('OTP → 80-IAC tax exemption', () => KC.go(page).click(), { ready: queueH1(page), timeout: 90000 });
  }
  await queueH1(page).waitFor({ timeout: 60000 });
  await page.context().storageState({ path: ADMIN.auth });
  AUTH_STATE.events.push(`${new Date().toISOString().slice(11, 19)} UTC log-in (${tc || 'start'})`);
  return res;
}

/** Valid admin session before a case: when it has ended (signed in elsewhere / expired) the admin logs in again. */
async function ensureAdmin(x, tc) {
  const st = await sessionState(x.page);
  if (st.ok) return '';
  const why = st.reason === 'SIGNED_IN_ELSEWHERE' ? 'the shared super admin account was signed in elsewhere' : `session answered ${st.status} ${st.reason}`.trim();
  await adminLogin(x.page, x.timer, tc, 'Re-log-in: ');
  x.relogins.push(`${tc}: ${why}`);
  return why;
}

async function openAdmin(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true, ...(fs.existsSync(ADMIN.auth) ? { storageState: ADMIN.auth } : {}) });
  await S.guard(ctx);
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH', journey: 'Admin review – 80-IAC' });
  return { ctx, page, timer, relogins: [] };
}

// ---------------------------------------------------------------- Kaveri's case and its review stage
async function findKaveri(page) {
  const r = await get(page, API.apps(qs({ q: KAVERI.ref, status: ALL, size: 50 })));
  const rows = (r.json && r.json.rows) || [];
  return rows.find((x) => x.referenceNumber === KAVERI.ref && x.entityName === KAVERI.entity) || null;
}
/** Kaveri's case as the admin API returns it ({ row, id, status, returnedCount, history, assignment, … }) or null. */
async function kaveriCase(page) {
  const row = await findKaveri(page);
  if (!row) return null;
  const d = await get(page, API.app(row.id));
  return d.json ? { ...d.json, row, id: row.id } : { row, id: row.id, status: row.status };
}
/**
 * Review stage of Kaveri's application (every real action is done once, only at its own stage):
 *   SCREENING     Submitted, never returned           → real action 1: admin "Incomplete"
 *   WITH_STARTUP  Incomplete                          → real action 2: startup corrects and re-submits
 *   RESUBMITTED   Submitted again after a return      → real action 3: admin "Verify documents"
 *   VERIFIED      Under technical evaluation, no agency → real action 4: admin assigns NRDC
 *   WITH_AGENCY   Under technical evaluation with an agency (end of this suite)
 */
function stageOf(c) {
  if (!c) return 'UNKNOWN';
  const returned = Number(c.returnedCount || 0);
  const agency = (c.assignment && (c.assignment.agency || c.assignment.agencyText)) || (c.row && (c.row.agencyCode || c.row.agency)) || '';
  if (['SUBMITTED', 'UNDER_SCREENING'].includes(c.status)) return returned === 0 ? 'SCREENING' : 'RESUBMITTED';
  if (c.status === 'INCOMPLETE') return 'WITH_STARTUP';
  if (c.status === 'UNDER_TECHNICAL_EVALUATION') return agency ? 'WITH_AGENCY' : 'VERIFIED';
  return `OTHER (${c.status})`;
}
const STAGES = ['SCREENING', 'WITH_STARTUP', 'RESUBMITTED', 'VERIFIED', 'WITH_AGENCY'];
const atOrAfter = (stage, s) => STAGES.indexOf(stage) >= STAGES.indexOf(s) && STAGES.indexOf(stage) >= 0;

// ---------------------------------------------------------------- downloads (temp folder, deleted at once)
const DL = path.join(os.tmpdir(), 'bhaskar-sch-adm-dl');
/** Click → download event → saved to the temp folder → read → DELETED. Returns { name, size, head, buf, deleted }. */
async function download(page, click) {
  fs.mkdirSync(DL, { recursive: true });
  const dlP = page.waitForEvent('download', { timeout: 45000 }).catch(() => null);
  await click();
  const dl = await dlP;
  if (!dl) return null;
  const name = dl.suggestedFilename();
  const f = path.join(DL, `${Date.now()}-${name}`);
  await dl.saveAs(f);
  const buf = fs.readFileSync(f);
  fs.unlinkSync(f);
  await dl.delete().catch(() => {});
  return { name, size: buf.length, head: buf.subarray(0, 4).toString('latin1'), buf, deleted: !fs.existsSync(f) };
}
/** Minimal CSV reader (quoted fields, BOM). */
function parseCsv(buf) {
  let s = buf.toString('utf8'); const bom = s.charCodeAt(0) === 0xfeff; if (bom) s = s.slice(1);
  const rows = []; let row = []; let cur = ''; let inq = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inq) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else inq = false; } else cur += ch; continue; }
    if (ch === '"') inq = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return { bom, rows: rows.filter((r) => r.some((c) => c !== '')) };
}
async function parseXlsx(buf) {
  const ExcelJS = require(path.join(L.ROOT, 'report-tools', 'node_modules', 'exceljs'));
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
  const ws = wb.worksheets[0];
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (r) => rows.push((r.values || []).slice(1).map((v) => (v && typeof v === 'object' && 'text' in v ? v.text : v == null ? '' : String(v)))));
  return { sheets: wb.worksheets.map((w) => w.name), rows };
}

// ---------------------------------------------------------------- users list for the report builder (no e-mail, no password)
function listUsers() {
  const f = path.join(L.OUT, 'sch-users.json');
  let list = [];
  try { list = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* new file */ }
  list = list.filter((u) => u.id !== ADMIN.id);
  if (!list.some((u) => u.id === STARTUP.id)) list.push({ id: STARTUP.id, email: `log-in e-mail in .env (${STARTUP.userVar})`, label: `${STARTUP.name}, ${STARTUP.entity}` });
  list.push({ id: ADMIN.id, email: `log-in e-mail in .env (${ADMIN.userVar})`, label: 'SIT super admin (shared) – 80-IAC admin review: queue, tabs, screening, document verification, technical agency' });
  fs.writeFileSync(f, JSON.stringify(list, null, 2));
}

module.exports = {
  S, L, T, BASE, MODULE, PERSONA, ADMIN, STARTUP, KAVERI, VIEW_ONLY, URLS, API, OPEN, ALL, qs, esc, sec, q, mask, isoDay, fmtDate, fmtInstant, settle, lines, diff,
  get, MAX_LOGINS, AUTH_STATE, loggedOutModal, queueH1, KC, sessionState, adminLogin, ensureAdmin, openAdmin,
  findKaveri, kaveriCase, stageOf, STAGES, atOrAfter, DL, download, parseCsv, parseXlsx, listUsers,
};
