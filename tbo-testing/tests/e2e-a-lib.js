// Helpers for the E2E functional suite, part A (Registration, Login, Persona Selection chain, Dashboard,
// Profile – Edit and Save) for an Individual – Traditional Business Owner. Used by tests/e2e-*.spec.js of part A.
// Rows go to results/results.jsonl through lib.record(); accounts are listed in results/e2e-a-users.json (no passwords).
const fs = require('fs');
const os = require('os');
const path = require('path');
const L = require('./lib');

const MODULE = 'E2E Functional – Individual (Traditional Business Owner)';
const PERSONA = 'Individual – Traditional Business Owner';
const FILES = {
  u1: path.join(L.OUT, 'e2e-u1.json'),
  u2: path.join(L.OUT, 'e2e-u2.json'),
  users: path.join(L.OUT, 'e2e-a-users.json'),
  authU1: path.join(L.OUT, '.auth-e2e-u1.json'),
  authU2: path.join(L.OUT, '.auth-e2e-u2.json'),
  edit: path.join(L.OUT, 'e2e-u1-edit.json'),
  dp: path.join(L.OUT, 'e2e-a-dp-user.json'),
  authDP: path.join(L.OUT, '.auth-e2e-a-dp.json'),
};
const rd = (f, d = null) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const wr = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2));
const U1 = () => rd(FILES.u1, {}) || {};
const U2 = () => rd(FILES.u2, {}) || {};
/** User for the Dashboard and Profile pages: U1 when its onboarding was published, otherwise the published TBO user in e2e-a-dp-user.json. */
const DP = () => { const u1 = U1(); return u1.published ? { ...u1, auth: FILES.authU1, isU1: true } : { ...(rd(FILES.dp, {}) || {}), auth: FILES.authDP, isU1: false }; };
const who = (u) => (u && u.id ? `${u.id} / ${u.email}` : '(account not created yet)');

/** Add or update an account in results/e2e-a-users.json ([{id, email, label}], no passwords). */
function listUser(u, label) {
  const list = rd(FILES.users, []) || [];
  const i = list.findIndex((x) => x.email === u.email);
  const row = { id: u.id || '', email: u.email, label };
  if (i >= 0) list[i] = row; else list.push(row);
  wr(FILES.users, list);
}

const SCREEN = {
  home: 'Web (Desktop) – Startup India home page  /',
  reg: 'Web (Desktop) – Create Your Startup India Account (account type Individual)  /register',
  regPop: 'Web (Desktop) – Create Your Startup India Account: Startup India ID pop-up  /register',
  login: 'Web (Desktop) – Login To Your Startup India Account (Keycloak)  auth-sit.bhaskardev.in/realms/bhaskar',
  otp: 'Web (Desktop) – Log-in OTP page (Keycloak)  auth-sit.bhaskardev.in/realms/bhaskar',
  persona: 'Web (Desktop) – Choose your persona (Step 2 of 4)  /register/account-type',
  cc: 'Web (Desktop) – Contact Card (Step 3 of 4)  /register/basic-information?role=TradBizOwner',
  tbo: 'Web (Desktop) – Persona Details: Traditional Business Owner (Step 4 of 4)  /register/complete-profile?role=TradBizOwner',
  dash: 'Web (Desktop) – Dashboard  /profile/dashboard',
  prof: 'Web (Desktop) – Edit Startup India Profile  /profile/sih-profile',
  editTbo: 'Web (Desktop) – Manage Personas > Edit Traditional Business Owner  /profile/manage-personas/add?role=TradBizOwner',
  privacy: 'Web (Desktop) – Settings > Privacy  /profile/visibility',
  settings: 'Web (Desktop) – Settings (account menu)  /profile/manage-personas',
  db: 'SIT database bhaskar_app, schema application (read-only session)',
};
const JOURNEY = {
  reg: 'UJ-IDR-01 / J-IDR-001 · Register as Individual: names, e-mail and mobile OTP, password, terms → Startup India (BHASKAR) ID',
  regId: 'UJ-IDR-01 / J-IDR-001, J-IDR-080 · Submit → account and BHASKAR ID created → pop-up',
  login: 'UJ-IDR-05 / J-IDR-002 · Log in with e-mail, password and OTP → Home (or onboarding without a persona)',
  recover: 'UJ-IDR-05 / J-IDR-002 → UJ-IDR-06 · "Unable to Log in?" → reset password, enable account, forgot login ID',
  persona: 'UJ-IDR-07 / J-IDR-012 · Onboarding Step 1 → Choose persona: Traditional Business Owner',
  cc: 'UJ-IDR-07 / J-IDR-012 · Onboarding Step 2 → Contact Card and common details',
  tbo: 'UJ-IDR-07 / J-IDR-012 · Onboarding Step 3 → Persona details (Traditional Business Owner) → Save & Publish',
  land: 'UJ-IDR-07 / J-IDR-012 → UJ-IDR-09 / J-IDR-018 · Submit → Dashboard (Home) with persona status',
  dash: 'UJ-IDR-09 / J-IDR-018 · Combined Home dashboard (view only)',
  prof: 'UJ-IDR-26 / J-IDR-017 · Edit profile sections, values saved and shown',
  privacy: 'UJ-IDR-10 / J-IDR-109 → UJ-IDR-26 / J-IDR-017 · Visibility settings (Privacy)',
};

const box = (loc) => loc.locator('xpath=ancestor::div[.//label][1]');
const MSG_RE = /must|invalid|required|please|match|already|\bcharacters\b|\bdigits\b|start with|\benter\b|not |incorrect|attempt|expired|wait|too many|try again|locked|verified|\bsent\b/i;
/** Validation lines inside a field container (label and button texts are dropped). */
const msgIn = async (loc, drop = []) => (await loc.innerText().catch(() => '')).split('\n').map((s) => s.trim())
  .filter((s) => s && MSG_RE.test(s) && s.length < 220 && !drop.includes(s));

/** Requests to any host other than SIT / SIT Keycloak are aborted (no external site is touched). */
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
async function guard(ctx) { const hits = []; await ctx.route(SIT_ONLY, (r) => { hits.push(r.request().url()); return r.abort(); }); return hits; }

/** SIT refuses OTP requests that come too fast from one network: keep 40 s between them (stamp shared with organisation.spec.js). */
const OTP_STAMP = path.join(os.tmpdir(), 'bhaskar-org-otp-last.txt');
async function otpWait(page, gap = 40000) {
  const last = fs.existsSync(OTP_STAMP) ? Number(fs.readFileSync(OTP_STAMP, 'utf8')) || 0 : 0;
  const wait = last + gap - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
  fs.writeFileSync(OTP_STAMP, String(Date.now()));
}

// ---------------------------------------------------------------- registration form
const R = {
  url: L.BASE + '/register',
  group: (p) => p.getByRole('radiogroup', { name: 'Account Type' }),
  ind: (p) => p.getByRole('radio', { name: /Individual/ }),
  org: (p) => p.getByRole('radio', { name: /Organisation/ }),
  first: (p) => p.locator('#reg-first-name'),
  middle: (p) => p.locator('#reg-middle-name'),
  last: (p) => p.locator('#reg-last-name'),
  entity: (p) => p.locator('#reg-entity-name'),
  email: (p) => p.locator('#reg-email'),
  mobile: (p) => p.locator('#reg-mobile'),
  pw: (p) => p.locator('#reg-password'),
  cpw: (p) => p.locator('#reg-confirm-password'),
  terms: (p) => p.locator('#signup-terms'),
  eBox: (p) => box(p.locator('#reg-email')),
  mBox: (p) => box(p.locator('#reg-mobile')),
  eSend: (p) => box(p.locator('#reg-email')).getByRole('button', { name: /Send OTP|Resend/i }).first(),
  mSend: (p) => box(p.locator('#reg-mobile')).getByRole('button', { name: /Send OTP|Resend/i }).first(),
  otp: (p) => p.locator('input[autocomplete="one-time-code"]'),
  submit: (p) => p.getByRole('button', { name: 'Submit', exact: true }),
  hint: (p) => p.getByText(/Submit is enabled when/).first(),
  login: (p) => p.getByRole('button', { name: 'Log in', exact: true }),
  tc: (p) => p.getByRole('link', { name: /Terms & Conditions/ }),
  pp: (p) => p.getByRole('link', { name: /Privacy Policy/ }),
  eye: (p, i) => box(p.locator(i === 0 ? '#reg-password' : '#reg-confirm-password')).getByRole('button', { name: /Show password|Hide password/ }),
};
async function openReg(page, type = 'Individual') {
  await page.goto(R.url); await page.waitForLoadState('networkidle');
  await R.first(page).waitFor({ timeout: 20000 });
  if (type === 'Individual') await R.ind(page).click();
  if (type === 'Organisation') await R.org(page).click();
  await page.waitForTimeout(300);
}
/** Click "Send OTP" next to the e-mail ('e') or mobile ('m') and return the API answer. */
async function sendOtp(page, which) {
  await otpWait(page);
  const btn = which === 'e' ? R.eSend(page) : R.mSend(page);
  const [resp] = await Promise.all([
    page.waitForResponse((r) => /\/registration\/(email|mobile)\/otp(\?|$)/.test(r.url()) && r.request().method() === 'POST', { timeout: 20000 }).catch(() => null),
    btn.click(),
  ]);
  const body = resp ? await resp.text().catch(() => '') : '';
  const out = { status: resp ? resp.status() : 0, body, retryAfter: resp ? resp.headers()['retry-after'] || '' : '' };
  await page.waitForTimeout(1500);
  return out;
}
async function enterOtp(page, code) {
  const d = R.otp(page); await d.first().waitFor({ timeout: 15000 });
  for (let i = 0; i < 6; i++) await d.nth(i).fill(code[i], { timeout: 5000 });
  await page.waitForTimeout(2500);
}
const otpLimited = (o) => o.status === 429;

// ---------------------------------------------------------------- Keycloak log-in
const K = {
  user: (p) => p.locator('#username'),
  pw: (p) => p.locator('#password'),
  submit: (p) => p.locator('#kc-login'),
  otp: (p) => p.locator('#otp'),
  err: (p) => p.locator('#input-error, .kc-feedback-text, .alert-error, [role=alert], span[id^=input-error]'),
  google: (p) => p.locator('#social-google'),
  help: (p) => p.locator('#bk-help-open'),
  eye: (p) => p.getByRole('button', { name: /Show password|Hide password/ }),
};
/** Open the Keycloak log-in page through the app (a protected page redirects to it). */
async function openLogin(page) {
  await page.goto(L.BASE + '/register'); await page.waitForLoadState('networkidle');
  await R.login(page).click();
  await K.user(page).waitFor({ timeout: 20000 });
  await page.waitForLoadState('networkidle').catch(() => {});
}
/** E-mail + password + OTP. Returns {otpPage: bool, url}. */
async function kcLogin(page, email, password, code = L.OTP) {
  await K.user(page).fill(email);
  await K.pw(page).fill(password);
  await K.submit(page).click();
  const otp = await K.otp(page).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
  if (otp && code) {
    await K.otp(page).fill(code);
    await K.submit(page).click();
    await page.waitForURL((u) => !/auth-sit/.test(String(u)), { timeout: 30000 }).catch(() => {});
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(2500);
  }
  return { otpPage: otp, url: page.url() };
}
const meStatus = (page) => page.evaluate(() => fetch('/api/v1/me').then((r) => r.status).catch(() => 0)).catch(() => 0);
const settle = async (p, ms = 2500) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms); };
// close toasts with their own close button (removing their DOM nodes can crash the React page)
const closeToasts = async (p) => { await p.evaluate(() => document.querySelectorAll('.Toastify__close-button').forEach((b) => b.click())).catch(() => {}); await p.waitForTimeout(400); };
const toasts = (p) => p.locator('.Toastify__toast').allInnerTexts().catch(() => []);
const bodyText = (p) => p.locator('body').innerText().catch(() => '');

// ---------------------------------------------------------------- onboarding / profile forms (label based)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const lab = (p, re) => p.locator('label', { hasText: re }).first();
const fbox = (p, re) => lab(p, re).locator('xpath=ancestor::div[.//select or .//input or .//textarea or .//button][1]');
const fld = (p, re) => fbox(p, re).locator('input:not([type=file]), select, textarea').first();
const yn = (p, re, v) => fbox(p, re).getByRole('button', { name: v, exact: true });
const msBtn = (p, re) => fbox(p, re).locator('button[aria-haspopup="listbox"]').first();
const SELECTED = 'ul[role="listbox"]:visible [aria-selected="true"], ul[role="listbox"]:visible [aria-checked="true"], ul[role="listbox"]:visible input:checked';
/** Open the multi-select under the label, click each option (exact text), close it again. */
async function pick(p, re, names) {
  const t = msBtn(p, re); await t.scrollIntoViewIfNeeded(); await t.click(); await p.waitForTimeout(300);
  const lb = p.locator('ul[role="listbox"]:visible').first();
  for (const n of names) await lb.locator('button, li, [role=option]').filter({ hasText: new RegExp('^\\s*' + esc(n) + '\\s*$') }).first().click();
  if (await p.locator('ul[role="listbox"]:visible').count()) await t.click();
  await p.waitForTimeout(200);
}
/** Unselect every option of the multi-select under the label. */
async function unpickAll(p, re) {
  const t = msBtn(p, re); await t.scrollIntoViewIfNeeded(); await t.click(); await p.waitForTimeout(300);
  for (let n = 0; n < 12 && (await p.locator(SELECTED).count()); n++) { await p.locator(SELECTED).first().click(); await p.waitForTimeout(150); }
  if (await p.locator('ul[role="listbox"]:visible').count()) await t.click();
  await p.waitForTimeout(200);
}
const msOptions = async (p, re) => {
  const t = msBtn(p, re); await t.scrollIntoViewIfNeeded(); await t.click(); await p.waitForTimeout(300);
  const o = await p.locator('ul[role="listbox"]:visible').first().locator('button, li, [role=option]').allInnerTexts().catch(() => []);
  if (await p.locator('ul[role="listbox"]:visible').count()) await t.click();
  return [...new Set(o.map((s) => s.trim()).filter(Boolean))];
};
const selOptions = (p, re) => fld(p, re).evaluate((s) => [...s.options].map((o) => o.text.trim()));
const selText = (p, re) => fld(p, re).evaluate((s) => (s.selectedOptions[0] ? s.selectedOptions[0].text.trim() : ''));
/** Validation messages inside the field container (hint texts that are always shown are dropped). */
const HINT_RE = /^Please (select "Yes"|provide your primary|select up to 5|select the types)|^\d+\/\d+$|\(cannot be changed\)|^JPG, PNG|^No file chosen/i;
const errOf = async (p, re) => (await msgIn(fbox(p, re))).filter((m) => !HINT_RE.test(m)).join(' / ');

/** Show database rows as an HTML table in the page (evidence screenshot); returns locators of the highlighted columns. */
async function showDb(page, title, sql, rows, hi = []) {
  const e = (s) => String(s ?? 'NULL').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const html = `<html><body style="font-family:Arial;font-size:13px;padding:16px"><h2 style="margin:0 0 6px">${e(title)}</h2>
    <pre style="background:#f4f4f4;padding:8px;white-space:pre-wrap">${e(sql)}</pre>
    <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse">
    <tr>${cols.map((c) => `<th style="background:#1F3864;color:#fff">${e(c)}</th>`).join('')}</tr>
    ${rows.map((r) => `<tr>${cols.map((c) => `<td data-col="${e(c)}" style="max-width:520px;word-break:break-all">${e(typeof r[c] === 'object' && r[c] !== null ? JSON.stringify(r[c]) : r[c])}</td>`).join('')}</tr>`).join('')}
    </table><p style="color:#555">Read-only session (default_transaction_read_only = on), tenant bhaskar, ${new Date().toISOString()}</p></body></html>`;
  await page.setContent(html);
  return hi.map((c) => page.locator(`td[data-col="${c}"]`).first());
}

/** Record a row with the part-A defaults (module, persona, type derived from category). */
async function rec(page, r) {
  const category = r.category || 'Positive';
  return L.record(page, { module: MODULE, persona: PERSONA, ...r, category, type: category === 'Positive' ? 'Positive' : 'Negative' });
}

module.exports = {
  L, MODULE, PERSONA, FILES, rd, wr, U1, U2, DP, who, listUser, SCREEN, JOURNEY, box, msgIn, MSG_RE, guard, SIT_ONLY, otpWait,
  R, openReg, sendOtp, enterOtp, otpLimited, K, openLogin, kcLogin, meStatus, settle, closeToasts, toasts, bodyText, rec,
  esc, lab, fbox, fld, yn, msBtn, pick, unpickAll, msOptions, selOptions, selText, errOf, HINT_RE, showDb,
};
