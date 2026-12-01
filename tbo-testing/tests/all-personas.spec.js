// @ts-check
/**
 * BHASKAR SIT – ONE Individual user holds all seven Individual personas (TC_PSN_nnn).
 * Flow (serial, one user, one browser session reused by every test):
 *   [sign-up, TC_PSN_001] → log-in without persona opens onboarding → onboarding with Explorer (Choose persona →
 *   Contact Card → Persona Details → Submit) → every other persona added one at a time via Manage Personas → Add
 *   (Traditional Business Owner last) → checks on the dashboard "My personas" and in Manage Personas → final checks.
 * Negative cases call blockWrites() after the page has loaded (and unroute afterwards), so nothing invalid reaches the server.
 *
 * User: results/psn-users.json ([{id, email, mobile, label}], no password) and the session results/.auth-psn.json (both
 * git-ignored). SIT limits sign-up OTPs per network (HTTP 429), so a saved user is re-used and TC_PSN_001 is skipped;
 * PSN_NEW_USER=1 ignores the saved user and signs up a fresh one (one attempt per OTP, no retry loop).
 * Steps already done for the saved user (persona held) are skipped on a re-run; the rows of the earlier run stand.
 *
 * Run (from the project root):
 *   npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/all-personas.spec.js [-g "TC_PSN_0xx"]
 *   $env:PSN_NEW_USER='1'; npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/all-personas.spec.js
 */
const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const A = require('./e2e-a-lib');
const { R, openReg, sendOtp, enterOtp, settle, bodyText, meStatus } = A;

// ------------------------------------------------------------------------------------------------ files and user
const USERS_FILE = path.join(L.OUT, 'psn-users.json');
const AUTH = path.join(L.OUT, '.auth-psn.json');
const NEW_USER = process.env.PSN_NEW_USER === '1';
let signedUpNow = false;
const rd = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const savedUsers = () => rd(USERS_FILE, []) || [];
const USER = () => (NEW_USER && !signedUpNow ? null : savedUsers()[0] || null);
const WHO = () => { const u = USER(); return u ? `${u.id} / ${u.email}` : '(account not created yet)'; };
/** The new user goes first (it is the one the suite uses); earlier users stay listed after it. */
function saveUser(u, label) {
  const rest = savedUsers().filter((x) => x.email !== u.email).map((x) => ({ ...x, label: /^Earlier/.test(x.label) ? x.label : `Earlier PSN user: ${x.label}` }));
  fs.writeFileSync(USERS_FILE, JSON.stringify([{ id: u.id, email: u.email, mobile: u.mobile, label }, ...rest], null, 2));
}

// ------------------------------------------------------------------------------------------------ constants
const MODULE = 'Individual – all personas on one BHASKAR ID';
const LINK = {
  reg: L.BASE + '/register', persona: L.BASE + '/register/account-type', dash: L.BASE + '/profile/dashboard',
  manage: L.BASE + '/profile/manage-personas', add: L.BASE + '/profile/manage-personas/add',
  step3: (code) => `${L.BASE}/register/basic-information?role=${code}`, step4: (code) => `${L.BASE}/register/complete-profile?role=${code}`,
};
const SCREEN = {
  reg: 'Web (Desktop) – Create Your Startup India Account (account type Individual)  /register',
  pop: 'Web (Desktop) – Create Your Startup India Account: Startup India ID pop-up  /register',
  persona: 'Web (Desktop) – Choose your persona (Step 2 of 4)  /register/account-type',
  cc: (code) => `Web (Desktop) – Basic user information / Contact Card (Step 3 of 4)  /register/basic-information?role=${code}`,
  s4: (code) => `Web (Desktop) – Persona Details (Step 4 of 4)  /register/complete-profile?role=${code}`,
  dash: 'Web (Desktop) – Dashboard "My personas"  /profile/dashboard',
  manage: 'Web (Desktop) – Settings > Manage Personas "You are onboarded as"  /profile/manage-personas',
  both: 'Web (Desktop) – Dashboard "My personas" /profile/dashboard and Manage Personas /profile/manage-personas',
  add: 'Web (Desktop) – Manage Personas > Add  /profile/manage-personas/add',
};
const JOURNEY = {
  reg: 'UJ-IDR-01 / J-IDR-001, J-IDR-080 · Register as Individual: names, e-mail and mobile OTP, password, terms → Startup India (BHASKAR) ID pop-up',
  onb: 'UJ-IDR-07 / J-IDR-012 · Onboarding: choose persona → Contact Card and common details → persona details → Submit',
  add: 'UJ-IDR-08 / J-IDR-013 · Get a new persona: Manage Personas → Add → persona form → Submit',
  dash: 'UJ-IDR-09 / J-IDR-018 · Dashboard "My personas"; UJ-IDR-08 / J-IDR-013 "You are onboarded as …"',
};
const ID_RE = /\b(IN|OI)-\d{4}-\d{4}[A-Z]{2}\b/;
const PERSONAS = ['Startup Founder / Entrepreneur', 'Traditional Business Owner', 'Individual Investor', 'Mentor', 'Enabler', 'Explorer', 'Student'];
const BRD_STATUS = /^(Verified|Under DPIIT review|Clarification asked|Rejected)$/i;
const STATUS_NOTE = (s) => (BRD_STATUS.test(s) ? '' : `Status shown "${s}" is not one of the BRD persona statuses (BR-08-09 / BR-09-06 / BR-SF12-10: Verified, Under DPIIT review, Clarification asked, Rejected; an individual whose checks pass is "Verified", BR-07-10, BR-08-08) – BA to confirm; not failed on the label alone.`);

/** Record one row with this suite's defaults. category Positive → type Positive; Negative / Boundary / Validation → Negative. */
async function rec(p, r) {
  const category = r.category || 'Positive';
  return L.record(p, { module: MODULE, testUser: WHO(), ...r, category, type: category === 'Positive' ? 'Positive' : 'Negative' });
}

// ------------------------------------------------------------------------------------------------ session
let ctx; let page;
/** Every non-GET /api/ response of the session (method, path, status, error body). */
const W = [];
test.describe.configure({ mode: 'serial', timeout: 300_000 });
test.beforeAll(async ({ browser }) => {
  const useSaved = !NEW_USER && fs.existsSync(AUTH);
  ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(useSaved ? { storageState: AUTH } : {}) });
  await A.guard(ctx);
  page = await ctx.newPage();
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || r.request().method() === 'GET') return;
    const e = { m: r.request().method(), p: new URL(r.url()).pathname, s: r.status(), b: '' };
    W.push(e);
    if (r.status() >= 400) e.b = (await r.text().catch(() => '')).replace(/"(correlationId|instance|type)":"[^"]*",?/g, '').slice(0, 700);
  });
});
test.afterAll(async () => { if (ctx) { if (USER()) await ctx.storageState({ path: AUTH }).catch(() => {}); await ctx.close(); } });
const wtext = (ws) => ws.map((e) => `${e.m} ${e.p} → ${e.s}`).join(', ') || 'none';
const wfail = (ws) => ws.filter((e) => e.s >= 400);

/** Make sure the saved user is logged in (one Keycloak log-in with password + OTP only when the saved session has ended). */
async function ensureLogin() {
  const u = USER();
  if (!u) throw new Error('PSN user not available (TC_PSN_001 / psn-users.json)');
  if (!/sit\.bhaskardev\.in/.test(page.url())) { await page.goto(LINK.dash); await settle(page, 2500); }
  if ((await meStatus(page)) === 200) return;
  await A.openLogin(page); await A.kcLogin(page, u.email, L.PW);
  await ctx.storageState({ path: AUTH });
}
/** GET an API path in the page (session cookies). */
const api = (u) => page.evaluate((x) => fetch(x).then(async (r) => ({ s: r.status, j: await r.json().catch(() => null) })), u);
/** Personas the user holds (GET /api/v1/me/personas). */
async function held() { const r = await api('/api/v1/me/personas'); return Array.isArray(r.j) ? r.j : []; }
const codeOf = (x) => (typeof x === 'string' ? x : x.roleCode || x.role || x.code || '');
const holds = async (code) => (await held()).some((x) => codeOf(x) === code);

/** Abort every write while fn runs (negative cases); the route is removed afterwards so later saves go through. */
async function blocked(fn) {
  const calls = await L.blockWrites(page);
  try { return await fn(calls); } finally { await page.unroute('**/api/**').catch(() => {}); }
}

// ------------------------------------------------------------------------------------------------ form helpers
const lab = (re) => A.lab(page, re);
const fbox = (re) => A.fbox(page, re);
const fld = (re) => A.fld(page, re);
const yn = (re, v) => A.yn(page, re, v);
const has = async (re) => (await lab(re).count()) > 0 && (await lab(re).isVisible().catch(() => false));
async function choose(re, text) {
  const s = fld(re);
  const opts = await s.evaluate((e) => [...e.options].map((o) => o.text.trim()));
  const hit = opts.find((o) => o === text) || opts.find((o) => o.includes(text));
  if (!hit) throw new Error(`option "${text}" not in ${re}: ${opts.slice(0, 8).join('/')}`);
  await s.selectOption({ label: hit });
}
async function waitSelectReady(src) {
  await page.waitForFunction((s) => {
    const re = new RegExp(s); const l = [...document.querySelectorAll('label')].find((x) => re.test(x.innerText.trim()));
    const box = l && l.closest('div') && l.closest('div').parentElement; const sel = box && box.querySelector('select');
    return !!sel && !sel.disabled && sel.options.length > 1;
  }, src, { timeout: 15000 }).catch(() => {});
}
/** Validation message(s) inside the container of the field with this label (class field-error). */
const errAt = async (re) => (await fbox(re).locator('.field-error').allInnerTexts().catch(() => [])).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x && x !== '*').join(' / ');
/** Messages SIT shows for the common (Contact Card) fields. */
const COMMON_MSG = {
  yob: /Year of Birth is required/i, gender: /Gender is required/i, pin: /Pin code is required/i, state: /^State is required/i, district: /District is required/i,
  addr1: /Address (line )?1 is required/i, headline: /Professional headline is required/i, intro: /Brief introduction is required/i, prof: /Please select Yes or No/i,
  primary: /Primary sector is required/i, stakeholder: /stakeholder/i,
};
/** Validation messages shown on the page (class field-error), without the bare "*". */
const fieldErrors = () => page.locator('main .field-error').allInnerTexts().then((a) => [...new Set(a.map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s && s !== '*'))]).catch(() => []);
/** Visible labels grouped by the section heading (h1 / h2) above them; "*" kept as the mandatory mark. */
async function sections() {
  return page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const out = []; let cur = '(top)';
    const main = document.querySelector('main') || document.body;
    for (const n of main.querySelectorAll('h1, h2, label')) {
      if (!vis(n)) continue;
      if (n.tagName !== 'LABEL') { cur = n.innerText.replace(/\s+/g, ' ').trim(); continue; }
      const first = [...n.childNodes].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find(Boolean) || '';
      if (!first || /^(Choose File|Yes|No)$/.test(first)) continue;
      out.push({ sec: cur, label: first.replace(/\s*\*$/, '') + (/\*/.test(n.innerText) ? ' *' : '') });
    }
    return out;
  });
}
const bySection = (list) => { const m = {}; for (const x of list) (m[x.sec] = m[x.sec] || []).push(x.label); return m; };
const fmtSections = (m) => Object.entries(m).map(([s, ls]) => `${s}: ${ls.join(' | ')}`).join(' || ');

// ------------------------------------------------------------------------------------------------ onboarding data
const C = {
  yob: /^Year of Birth/, gender: /^Gender/, pan: /^PAN/, pin: /^Pin Code/, state: /^State\s*\*?$/, district: /^District\s*\*?$/,
  addr1: /^Address line 1/, primaryMail: /^Is this your primary Email ID/, headline: /^Professional Headline/, intro: /^Brief Introduction/,
  prof: /^Are you a professional/, primary: /^Primary sector/, stakeholder: /^What type of stakeholder/, collab: /^Possible roles for collaborations/,
};
const CCV = {
  yob: '1996', gender: 'Male', pin: '110001', state: 'Delhi', district: 'New Delhi', addr1: '21, Residency Road, Connaught Place',
  headline: 'Explorer and ed-tech professional preparing an agritech venture',
  intro: 'Engineer with five years in education technology. I am exploring startup ideas in agritech and climate and want to connect with mentors, incubators and early-stage founders.',
  primary: 'Education', stakeholder: ['Startups'], years: '5 Years',
};
const ONB = { name: 'Explorer', code: 'Explorer' }; // onboarding persona: no persona-specific mandatory field, no PAN (DEC-IDR-028)
const CC_REQUIRED = { yob: 'Year of Birth', gender: 'Gender', pin: 'Pin Code', state: 'State', district: 'District', addr1: 'Address line 1', headline: 'Professional Headline', intro: 'Brief Introduction', prof: 'Are you a professional?', primary: 'Primary sector', stakeholder: 'What type of stakeholder' };
const S4_COMMON = { headline: 'Professional Headline', intro: 'Brief Introduction', primary: 'Primary sector', prof: 'Are you a professional?', stakeholder: 'What type of stakeholder', addr1: 'Address line 1' };

async function professionalYes(years = CCV.years) {
  const y = yn(C.prof, 'Yes');
  if ((await y.getAttribute('aria-pressed').catch(() => '')) !== 'true') await y.click();
  await page.waitForTimeout(500);
  const ys = page.locator('select', { has: page.locator('option', { hasText: /^\s*0 Years\s*$/ }) });
  if (await ys.count()) { const v = await ys.first().inputValue(); if (!v) await ys.first().selectOption({ label: years }).catch(() => ys.first().selectOption({ index: 5 })); }
}
async function fillContactCard() {
  await choose(C.yob, CCV.yob); await choose(C.gender, CCV.gender);
  await fld(C.pin).fill(CCV.pin); await fld(C.pin).blur(); await page.waitForTimeout(3000);
  if (!(await A.selText(page, C.state)).includes(CCV.state)) { await choose(C.state, CCV.state); await page.waitForTimeout(1500); }
  await waitSelectReady('^District');
  await choose(C.district, CCV.district);
  await fld(C.addr1).fill(CCV.addr1);
  await yn(C.primaryMail, 'Yes').click();
  await fld(C.headline).fill(CCV.headline); await fld(C.intro).fill(CCV.intro);
  await professionalYes();
  await choose(C.primary, CCV.primary);
  if (!(await A.msBtn(page, C.stakeholder).innerText()).includes('Startups')) await A.pick(page, C.stakeholder, CCV.stakeholder);
}
/** Values of the common (Contact Card) fields shown on a persona form. */
async function commonValues() {
  const v = {};
  v.headline = (await has(C.headline)) ? await fld(C.headline).inputValue() : 'not asked';
  v.intro = (await has(C.intro)) ? await fld(C.intro).inputValue() : 'not asked';
  v.primary = (await has(C.primary)) ? await A.selText(page, C.primary) : 'not asked';
  v.stakeholder = (await has(C.stakeholder)) ? (await A.msBtn(page, C.stakeholder).innerText()).replace(/\s+/g, ' ').trim() : 'not asked';
  v.addr1 = (await has(C.addr1)) ? await fld(C.addr1).inputValue() : 'not asked';
  return v;
}
const emptyVal = (v) => v !== 'not asked' && (!v || /^Select/.test(v));
/** Fill the common fields of a persona form that are empty (they are asked again on the persona step). */
async function fillCommonIfEmpty() {
  const v = await commonValues();
  if (emptyVal(v.headline)) await fld(C.headline).fill(CCV.headline);
  if (emptyVal(v.intro)) await fld(C.intro).fill(CCV.intro);
  if (emptyVal(v.primary)) await choose(C.primary, CCV.primary);
  if (await has(C.prof)) await professionalYes();
  if (emptyVal(v.stakeholder)) await A.pick(page, C.stakeholder, CCV.stakeholder);
  if (emptyVal(v.addr1)) await fld(C.addr1).fill(CCV.addr1);
  return v;
}
/** Empty the common fields of a persona form (for the empty-Submit negative cases). */
async function clearCommon() {
  const fixed = [];
  if (await has(C.headline)) await fld(C.headline).fill('');
  if (await has(C.intro)) await fld(C.intro).fill('');
  if (await has(C.primary)) {
    const placeholderFree = await fld(C.primary).evaluate((e) => e.options.length > 0 && !e.options[0].disabled);
    if (placeholderFree) await fld(C.primary).selectOption({ index: 0 }).catch(() => {});
    if (await A.selText(page, C.primary).then((t) => !!t && !/^Select/.test(t))) fixed.push('Primary sector (a chosen sector cannot be set back to "Select Primary Sector")');
  }
  if (await has(C.stakeholder)) await A.unpickAll(page, C.stakeholder).catch(() => {});
  if (await has(C.addr1)) await fld(C.addr1).fill('');
  return fixed;
}

// ================================================================================================ REGISTRATION
const newPhone = () => '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
/**
 * Send an OTP. On HTTP 429 ("Too many codes from this network") it waits for Retry-After and tries again only while
 * maxMin minutes are left; the suite calls it with 0 = one attempt, no retry loop.
 */
async function sendPatient(which, maxMin) {
  const end = Date.now() + maxMin * 60000;
  for (;;) {
    const o = await sendOtp(page, which);
    if (o.status !== 429 || Date.now() > end) return o;
    const wait = Math.min(Math.max((Number(o.retryAfter) || 120) + 30, 60), 6 * 3600) * 1000;
    console.log(`[${new Date().toISOString()}] ${which} OTP: HTTP 429 (Retry-After ${o.retryAfter}s), next try at ${new Date(Date.now() + wait).toISOString()}`);
    await page.waitForTimeout(wait);
  }
}
const verified = async (which) => {
  const bx = which === 'e' ? R.eBox(page) : R.mBox(page);
  const t = (await bx.innerText().catch(() => '')).replace(/\s+/g, ' ');
  const dis = await (which === 'e' ? R.email(page) : R.mobile(page)).isDisabled().catch(() => false);
  return /verified/i.test(t) || dis;
};

test('TC_PSN_001 sign up one new Individual user', async () => {
  test.setTimeout(600_000); // one attempt per OTP: on HTTP 429 (network limit) the case stops – no retry loop
  test.skip(!!USER(), `PSN user already saved (${WHO()}) – re-used, never registered twice (PSN_NEW_USER=1 signs up a fresh one)`);
  const ts = Date.now();
  const u = { first: 'Asha', last: 'Allpersona', email: `qa.psn.${ts}@example.com`, mobile: newPhone() };
  await openReg(page);
  await R.first(page).fill(u.first); await R.last(page).fill(u.last); await R.email(page).fill(u.email);
  const o1 = await sendPatient('e', 0);
  if (o1.status === 429) throw new Error(`e-mail OTP refused by the SIT network limit (HTTP 429, Retry-After ${o1.retryAfter}s)`);
  await enterOtp(page, L.OTP);
  const eOk = await verified('e');
  await R.mobile(page).fill(u.mobile);
  let o2 = await sendPatient('m', 0);
  if (o2.status === 409) { u.mobile = newPhone(); await R.mobile(page).fill(u.mobile); o2 = await sendPatient('m', 0); }
  if (o2.status === 429) throw new Error(`mobile OTP refused by the SIT network limit (HTTP 429, Retry-After ${o2.retryAfter}s)`);
  await enterOtp(page, L.OTP);
  const mOk = await verified('m');
  await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.cpw(page).blur();
  await R.terms(page).click({ force: true }); await page.waitForTimeout(400);
  const [resp] = await Promise.all([
    page.waitForResponse((r) => /\/registration$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST', { timeout: 30000 }).catch(() => null),
    R.submit(page).click(),
  ]);
  const idText = page.getByText(ID_RE).first();
  const created = await idText.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  const dlg = page.locator('[role=dialog]').first();
  const popText = (await dlg.innerText().catch(() => bodyText(page))).replace(/\s+/g, ' ');
  const id = (popText.match(ID_RE) || [''])[0] || ((await bodyText(page)).match(ID_RE) || [''])[0];
  if (id) {
    signedUpNow = true;
    saveUser({ id, email: u.email, mobile: u.mobile }, 'All-personas user – signed up by TC_PSN_001; personas added one by one by TC_PSN');
    await ctx.storageState({ path: AUTH });
  }
  const btns = (await dlg.locator('button, a').allInnerTexts().catch(() => [])).map((s) => s.trim()).filter(Boolean);
  await rec(page, {
    id: 'TC_PSN_001', page: 'Registration', area: 'Registration – Individual sign-up', category: 'Positive', priority: 'Critical',
    journeyText: JOURNEY.reg, screenName: SCREEN.pop, persona: 'Individual (no persona yet)', testUser: id ? `${id} / ${u.email}` : u.email,
    title: 'Sign up ONE new Individual user (e-mail and mobile OTP) – the pop-up shows the new Startup India (BHASKAR) ID',
    pre: 'Browser on https://sit.bhaskardev.in/register, not logged in. E-mail and mobile not registered before.',
    data: `Individual; ${u.first} ${u.last}; ${u.email}; +91 ${u.mobile}; OTP ${L.OTP} (SIT static code) for e-mail and mobile; test password; terms ticked`,
    steps: ['Open https://sit.bhaskardev.in/register and click "Individual"', `Type First Name "${u.first}", Last Name "${u.last}" and e-mail ${u.email}`, `Click "Send OTP" next to the e-mail and type ${L.OTP}`,
      `Type mobile ${u.mobile}, click "Send OTP" and type ${L.OTP}`, 'Type the password twice and tick "I agree to the Terms & Conditions"', 'Click "Submit"'],
    expected: 'Both OTPs verified; Submit creates the Individual account (HTTP 2xx) and a pop-up shows the new ID (IN-<mmyy>-<nnnn><AA>) with "Update profile" and "Skip for now" (UJ-IDR-01 step 6).',
    actual: `E-mail OTP HTTP ${o1.status}, verified ${eOk}; mobile OTP HTTP ${o2.status}, verified ${mOk}. Registration API: ${resp ? 'HTTP ' + resp.status() : 'not seen'}. Pop-up: "${popText.slice(0, 220)}". Buttons: ${btns.join(' | ')}. ID "${id}".`,
    pass: created && !!id && eOk && mOk, severity: 'Critical', mark: [idText], markLabel: created ? `account created – ${id}` : 'no ID pop-up',
  });
  if (!created) throw new Error('account not created');
});

// ================================================================================================ ONBOARDING (Explorer)
const onbBase = (o) => ({ page: 'Persona Selection', area: 'Onboarding – Individual: Explorer', journeyText: JOURNEY.onb, persona: 'Individual – Explorer (onboarding persona)', ...o });
let onbDone = false;
async function skipIfOnboarded() {
  await ensureLogin();
  onbDone = (await held()).length > 0;
  test.skip(onbDone, 'onboarding already completed for the saved user – rows of the earlier run stand');
}

test('TC_PSN_002 no persona opens Choose your persona', async () => {
  test.skip(!USER(), 'PSN user not available');
  const dlg = page.locator('[role=dialog]').first();
  const upd = dlg.getByRole('button', { name: /Update profile|Complete Your Profile/i }).or(dlg.getByRole('link', { name: /Update profile|Complete Your Profile/i })).first();
  let path0 = '';
  if (await upd.isVisible().catch(() => false)) { await upd.click(); path0 = 'Sign-up pop-up → "Update profile"'; } else {
    await skipIfOnboarded();
    await page.goto(LINK.dash); path0 = 'Open https://sit.bhaskardev.in/profile/dashboard (logged in, no persona)';
  }
  await page.waitForURL(/account-type/, { timeout: 30000 }).catch(() => {});
  await settle(page, 2500);
  await ctx.storageState({ path: AUTH });
  const t = await bodyText(page);
  const cards = page.getByRole('radio');
  const names = (await cards.allInnerTexts()).map((s) => s.split('\n')[0].trim());
  const missing = PERSONAS.filter((n) => !names.includes(n));
  const save = page.getByRole('button', { name: /Save & Continue/ });
  const saveDis = await save.isDisabled().catch(() => false);
  const step = (t.match(/STEP \d OF \d/) || [''])[0];
  const shownId = (t.match(ID_RE) || [''])[0];
  const pass = /\/register\/account-type/.test(page.url()) && names.length === 7 && !missing.length && saveDis;
  await rec(page, onbBase({
    id: 'TC_PSN_002', area: 'Onboarding – Choose your persona', category: 'Positive', priority: 'Critical', screenName: SCREEN.persona, persona: 'Individual (no persona yet)',
    title: 'Logged-in Individual without a persona gets onboarding "Choose your persona" with the 7 Individual personas',
    pre: `PSN user ${WHO()} logged in (Keycloak e-mail, password, OTP ${L.OTP}); no persona and no Contact Card yet.`, data: '-',
    steps: [path0, 'Read the persona cards and the buttons'],
    expected: 'Home is blocked without a persona (RTM-0707) and "Choose your persona" (/register/account-type) opens with exactly the 7 Individual personas: ' + PERSONAS.join(', ') + ' (BR-07-02, RTM-0711); "Save & Continue" inactive until one is chosen.',
    actual: `URL ${page.url()}; ${step}; ID shown "${shownId}"; personas (${names.length}): ${names.join(', ')}${missing.length ? '; missing ' + missing.join(', ') : ''}; "Save & Continue" disabled before choosing: ${saveDis}.`,
    pass, severity: 'Critical', mark: [cards.first().locator('xpath=..')], markLabel: pass ? '7 Individual personas offered' : 'personas missing',
  }));
});

test('TC_PSN_003 choose Explorer', async () => {
  await skipIfOnboarded();
  if (!/account-type/.test(page.url())) { await page.goto(LINK.persona); await settle(page, 2500); }
  await page.getByRole('radio', { name: /^Explorer/ }).click(); await page.waitForTimeout(400);
  const checked = (await page.locator('[role=radio][aria-checked=true]').allInnerTexts()).map((s) => s.split('\n')[0].trim());
  const save = page.getByRole('button', { name: /Save & Continue/ });
  const en = await save.isEnabled();
  const w0 = W.length;
  await save.click();
  await page.waitForURL(/basic-information/, { timeout: 30000 }).catch(() => {});
  await settle(page, 3000);
  const t = await bodyText(page);
  const head = /Onboard as Explorer/.test(t);
  const pass = checked.length === 1 && checked[0] === 'Explorer' && en && /basic-information\?role=Explorer/.test(page.url()) && head;
  await rec(page, onbBase({
    id: 'TC_PSN_003', category: 'Positive', priority: 'Critical', screenName: SCREEN.cc('Explorer'),
    title: 'Choose "Explorer" and "Save & Continue" opens the Contact Card step headed "Onboard as Explorer"',
    pre: `PSN user ${WHO()} on "Choose your persona" (TC_PSN_002).`, data: 'Persona: Explorer',
    steps: ['Click the card "Explorer"', 'Click "Save & Continue"'],
    expected: 'Only Explorer is selected; "Save & Continue" becomes active and opens Step 3 "Basic user information" headed "Onboard as Explorer" (RTM-0709, RTM-0712, BR-07-01 fixed order).',
    actual: `Selected: ${checked.join(', ')}; "Save & Continue" enabled: ${en}. Opened ${page.url()}; heading "Onboard as Explorer": ${head}; ${(t.match(/STEP \d OF \d/) || [''])[0]}. Writes: ${wtext(W.slice(w0))}.`,
    pass, severity: 'Critical', mark: [page.getByText('Onboard as Explorer').first()], markLabel: pass ? 'Step 3 for Explorer' : 'Explorer not chosen',
  }));
});

test('TC_PSN_004 contact card empty save', async () => {
  await skipIfOnboarded();
  await page.goto(LINK.step3('Explorer')); await settle(page, 3000);
  await lab(C.yob).waitFor({ timeout: 20000 });
  const r = await blocked(async (calls) => {
    // a re-used account may already have a saved draft: empty the editable fields first
    for (const k of ['yob', 'gender', 'state']) await fld(C[k]).selectOption({ index: 0 }).catch(() => {});
    for (const k of ['pin', 'addr1', 'headline', 'intro']) await fld(C[k]).fill('').catch(() => {});
    await fld(C.primary).selectOption({ index: 0 }).catch(() => {});
    await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForTimeout(2000);
    const msgs = await fieldErrors();
    const per = {};
    for (const [k, n] of Object.entries(CC_REQUIRED)) per[n] = msgs.find((m) => COMMON_MSG[k].test(m)) || (await errAt(C[k])) || '';
    return { msgs, per, calls: [...calls], url: page.url() };
  });
  const missing = Object.entries(r.per).filter(([, m]) => !m).map(([n]) => n);
  const pass = !missing.length && !r.calls.length && /basic-information/.test(r.url);
  await page.evaluate(() => window.scrollTo(0, 0));
  await rec(page, onbBase({
    id: 'TC_PSN_004', category: 'Negative', priority: 'High', screenName: SCREEN.cc('Explorer'),
    title: 'Contact Card: "Save & Continue" with every field empty shows the mandatory messages and saves nothing',
    pre: `PSN user ${WHO()} on Step 3 "Onboard as Explorer" (TC_PSN_003); write calls blocked by the test.`, data: 'All editable Contact Card and common fields empty',
    steps: ['Open Step 3 for Explorer', 'Leave every field empty', 'Click "Save & Continue"'],
    expected: 'A required message under each mandatory field (Year of Birth, Gender, Pin Code, State, District, Address line 1, Professional Headline, Brief Introduction, Are you a professional?, Primary sector, stakeholder type); no save request; the step stays open.',
    actual: `Messages (${r.msgs.length}): ${r.msgs.join('; ')}. Mandatory fields without a message: ${missing.join(', ') || 'none'}. Save requests sent: ${r.calls.join(', ') || 'none'}. URL ${r.url}.`,
    pass, severity: 'Major', mark: [fbox(C.yob), fbox(C.gender), fbox(C.pin)], markLabel: pass ? 'mandatory messages, nothing saved' : 'mandatory field not validated',
  }));
});

test('TC_PSN_005 explorer contact card has no PAN', async () => {
  await skipIfOnboarded();
  if (!/basic-information\?role=Explorer/.test(page.url())) { await page.goto(LINK.step3('Explorer')); await settle(page, 3000); }
  await lab(C.yob).waitFor({ timeout: 20000 });
  const panCount = await page.locator('label', { hasText: /^PAN/ }).count();
  const secs = bySection(await sections());
  const card = secs['CONTACT CARD'] || [];
  await rec(page, onbBase({
    id: 'TC_PSN_005', category: 'Validation', priority: 'Medium', screenName: SCREEN.cc('Explorer'),
    title: 'Contact Card for Explorer does not ask for PAN (no PAN check for Explorer and Student, DEC-IDR-028)',
    pre: `PSN user ${WHO()} on Step 3 "Onboard as Explorer".`, data: '-',
    steps: ['Open Step 3 for Explorer', 'Read the CONTACT CARD section'],
    expected: 'No PAN field (PAN is checked for individuals except Student and Explorer – DEC-IDR-028, BR-08-06); Traditional Business Owner / Founder ask PAN.',
    actual: `PAN fields: ${panCount}. CONTACT CARD fields: ${card.join(' | ')}.`,
    pass: panCount === 0, severity: 'Minor', mark: [page.getByText('CONTACT CARD', { exact: true }).first().locator('xpath=..')], markLabel: panCount ? 'PAN asked for Explorer' : 'no PAN for Explorer',
  }));
});

test('TC_PSN_006 contact card saved', async () => {
  await skipIfOnboarded();
  await page.goto(LINK.step3('Explorer')); await settle(page, 3000);
  await lab(C.yob).waitFor({ timeout: 20000 });
  await page.waitForFunction(() => [...document.querySelectorAll('input[disabled]')].some((i) => i.value && i.value.includes('@')), null, { timeout: 15000 }).catch(() => {});
  await fillContactCard();
  const filled = { yob: await A.selText(page, C.yob), gender: await A.selText(page, C.gender), pin: await fld(C.pin).inputValue(), state: await A.selText(page, C.state), district: await A.selText(page, C.district) };
  const w0 = W.length;
  await page.getByRole('button', { name: /Save & Continue/ }).click();
  await page.waitForURL(/complete-profile/, { timeout: 30000 }).catch(() => {});
  await settle(page, 3000);
  const ws = W.slice(w0);
  const errs = /basic-information/.test(page.url()) ? await fieldErrors() : [];
  const ok = /complete-profile\?role=Explorer/.test(page.url()) && !wfail(ws).length;
  await rec(page, onbBase({
    id: 'TC_PSN_006', category: 'Positive', priority: 'Critical', screenName: SCREEN.cc('Explorer'),
    title: 'Valid Contact Card and common details are saved with "Save & Continue" and the Explorer persona step opens',
    pre: `PSN user ${WHO()} on Step 3 "Onboard as Explorer".`,
    data: `Year of Birth ${CCV.yob}, Gender ${CCV.gender}, Pin ${CCV.pin}, State ${CCV.state}, District ${CCV.district}, Address line 1 "${CCV.addr1}", primary e-mail Yes, headline "${CCV.headline}", introduction (${CCV.intro.length} chars), professional Yes (${CCV.years}), Primary sector ${CCV.primary}, stakeholder Startups`,
    steps: ['Choose Year of Birth and Gender', `Type Pin Code ${CCV.pin} and choose District ${CCV.district}`, 'Type Address line 1; primary e-mail Yes', 'Fill Professional Headline and Brief Introduction; professional Yes with years', 'Choose Primary sector and stakeholder "Startups"', 'Click "Save & Continue"'],
    expected: 'Contact Card saved (HTTP 2xx) and Step 4 "Onboard as Explorer" opens (BR-07-01, RTM-0709, RTM-0713).',
    actual: `Filled: ${JSON.stringify(filled)}. Writes: ${wtext(ws)}${wfail(ws).length ? ' – refused: ' + wfail(ws).map((e) => e.b).join(' | ') : ''}. Now on ${page.url()}.${errs.length ? ' Messages: ' + errs.join('; ') : ''}`,
    pass: ok, severity: 'Critical', mark: [page.locator('h1').first()], markLabel: ok ? 'Contact Card saved – Explorer details open' : 'Contact Card not saved',
  }));
  if (!ok) throw new Error('Contact Card not saved – onboarding cannot go on');
});

/** Open Step 4 of the onboarding persona and wait for its heading. */
async function openStep4(code, name) {
  if (!new RegExp('complete-profile\\?role=' + code).test(page.url())) { await page.goto(LINK.step4(code)); await settle(page, 3000); }
  await page.getByRole('heading', { name: 'Onboard as ' + name }).first().waitFor({ timeout: 20000 });
  await page.waitForTimeout(1500);
}
const secOf = (secs, re) => Object.entries(secs).filter(([k]) => re.test(k)).flatMap(([, v]) => v);

test('TC_PSN_007 explorer persona form', async () => {
  await skipIfOnboarded();
  await openStep4('Explorer', 'Explorer');
  const secs = bySection(await sections());
  const head = (await page.getByRole('heading', { name: 'Onboard as Explorer' }).count()) > 0;
  const profile = secOf(secs, /^profile$/i);
  const others = ['Name of business', 'Current Course', 'Actively investing since', 'Area of expertise', 'Current designation', 'PAN'].filter((n) => Object.values(secs).flat().some((l) => l.startsWith(n)));
  const collabOpts = (await has(C.collab)) ? await A.msOptions(page, C.collab).catch(() => []) : [];
  const mand = Object.values(secs).flat().filter((l) => / \*$/.test(l));
  const pass = head && profile.some((l) => /Possible roles for collaborations/.test(l)) && !others.length;
  await rec(page, onbBase({
    id: 'TC_PSN_007', category: 'Positive', priority: 'High', screenName: SCREEN.s4('Explorer'),
    title: '(a) Explorer persona step opens with the Explorer fields only ("Onboard as Explorer" – Profile: Possible roles for collaborations)',
    pre: `PSN user ${WHO()}: Contact Card saved (TC_PSN_006).`, data: '-',
    steps: ['After "Save & Continue" on the Contact Card read Step 4', 'Open the "Possible roles for collaborations" list'],
    expected: 'Step 4 "Onboard as Explorer" shows the Explorer template only (RTM-0714, RTM-0738; form IDR-F022 Individual: Explorer, 2 fields) – no field of another persona.',
    actual: `Heading "Onboard as Explorer": ${head}. Sections and fields (* = mandatory): ${fmtSections(secs) || 'none'}. Mandatory fields: ${mand.join(', ') || 'none'}. "Possible roles for collaborations" options: ${collabOpts.join(', ') || 'n/a'}.${others.length ? ' Fields of other personas: ' + others.join(', ') : ''}`,
    remarks: 'BRD chapter 7 lists 2 fields for IDR-F022 (field list not in the BRD); SIT shows one optional field – BA to confirm.',
    pass, severity: 'Major', mark: [page.getByRole('heading', { name: 'Onboard as Explorer' }).first(), fbox(C.collab)], markLabel: pass ? 'Explorer fields only' : 'wrong persona fields',
  }));
});

test('TC_PSN_008 explorer step does not ask common details again', async () => {
  await skipIfOnboarded();
  await openStep4('Explorer', 'Explorer');
  const v = await commonValues();
  const again = Object.entries(v).filter(([, x]) => emptyVal(x)).map(([k]) => k);
  const secs = Object.keys(bySection(await sections()));
  const pass = !again.length;
  await rec(page, onbBase({
    id: 'TC_PSN_008', category: 'Validation', priority: 'High', screenName: SCREEN.s4('Explorer'),
    title: 'Explorer persona step does not ask again the common details already saved on the Contact Card',
    pre: `PSN user ${WHO()}: Contact Card with headline, introduction, primary sector ${CCV.primary}, stakeholder Startups and address saved (TC_PSN_006).`, data: 'Values of TC_PSN_006',
    steps: ['Open Step 4 "Onboard as Explorer"', 'Look for Professional Headline, Brief Introduction, Primary sector, stakeholder type and Address line 1'],
    expected: 'Common details are given once (BR-07-01, RTM-0713, RTM-0714): not asked again, or shown filled with the saved values.',
    actual: `Sections on Step 4: ${secs.join(', ') || 'none'}. Common fields: ${Object.entries(v).map(([k, x]) => k + '=' + (x === 'not asked' ? 'not asked' : '"' + x + '"')).join(', ')}.${again.length ? ' Asked again EMPTY: ' + again.join(', ') + '.' : ''}`,
    remarks: pass ? 'Earlier defect TC_E2E_PER_005 (common details asked again empty on the Traditional Business Owner step) not seen for Explorer.' : '',
    pass, severity: 'Major', mark: again.length ? [fbox(C.headline), fbox(C.intro)] : [page.getByRole('region').first()], markLabel: pass ? 'only the Explorer section – common details not asked again' : 'asked again EMPTY – already saved on the Contact Card',
  }));
});

test('TC_PSN_009 explorer empty submit', async () => {
  await ensureLogin();
  const snap = async () => (await held()).map((x) => `${codeOf(x)}:${x.status}:${x.completionPct}`).join(', ');
  const before = await snap();
  const isHeld = /(^|, )Explorer:/.test(before);
  await page.goto(LINK.step4('Explorer')); await settle(page, 3000);
  await openStep4('Explorer', 'Explorer');
  const mand = Object.values(bySection(await sections())).flat().filter((l) => / \*$/.test(l));
  const r = await blocked(async (calls) => {
    const fixed = await clearCommon();
    if (await has(C.collab)) await A.unpickAll(page, C.collab).catch(() => {});
    await page.getByRole('button', { name: /^Submit$/ }).click(); await page.waitForTimeout(2500);
    const msgs = await fieldErrors();
    const per = {};
    for (const [k, n] of Object.entries(S4_COMMON)) per[n] = (await has(C[k])) ? msgs.find((m) => COMMON_MSG[k].test(m)) || (await errAt(C[k])) || '' : 'not asked';
    return { msgs, per, fixed, calls: [...calls], url: page.url(), prof: await yn(C.prof, 'Yes').getAttribute('aria-pressed').catch(() => '') };
  });
  const after = await snap();
  const missing = Object.entries(r.per).filter(([n, m]) => !m && !(n.startsWith('Are you') && r.prof === 'true') && !(n.startsWith('Primary sector') && r.fixed.length)).map(([n]) => n);
  const pass = !missing.length && !r.calls.length && /complete-profile/.test(r.url) && before === after;
  await rec(page, onbBase({
    id: 'TC_PSN_009', category: 'Negative', priority: 'High', screenName: SCREEN.s4('Explorer'),
    title: '(b) Explorer persona step: "Submit" with every mandatory field empty shows the required messages and saves nothing',
    pre: isHeld ? `PSN user ${WHO()}: Explorer already submitted (TC_PSN_010); Step 4 "Onboard as Explorer" re-opened by its URL shows the saved values. Write calls blocked by the test.`
      : `PSN user ${WHO()} on Step 4 "Onboard as Explorer" (opened by its URL). Write calls blocked by the test.`,
    data: 'Professional Headline, Brief Introduction, Primary sector, stakeholder type, Address line 1 and "Possible roles for collaborations" emptied',
    steps: ['Open https://sit.bhaskardev.in/register/complete-profile?role=Explorer', 'Empty every mandatory field (and the optional collaboration roles)', 'Click "Submit"', 'Check the personas held (GET /api/v1/me/personas)'],
    expected: 'A required message under each mandatory field (Professional headline, Brief introduction, Primary sector, stakeholder type, Address line 1; "Are you a professional?" if unanswered); no write request; the persona is not created / changed.',
    actual: `Mandatory fields on the form: ${mand.join(', ') || 'none'}. Messages (${r.msgs.length}): ${r.msgs.join('; ') || 'none'}. Fields without a message: ${missing.join(', ') || 'none'}. Cannot be emptied by the user: ${[...r.fixed, ...(r.prof === 'true' ? ['"Are you a professional?" (answered Yes; Total years of Experience stays chosen)'] : [])].join('; ') || 'none'}. Requests sent: ${r.calls.join(', ') || 'none'}. URL ${r.url}. Personas before / after: ${before || 'none'} / ${after || 'none'}.`,
    pass, severity: 'Major', mark: [fbox(C.headline), fbox(C.intro)], markLabel: pass ? 'required messages, nothing saved' : 'not validated',
  }));
});

test('TC_PSN_010 explorer submit', async () => {
  await skipIfOnboarded();
  await page.goto(LINK.step4('Explorer')); await settle(page, 3000);
  await openStep4('Explorer', 'Explorer');
  const before = await fillCommonIfEmpty();
  let collab = '';
  if (await has(C.collab)) {
    const opts = await A.msOptions(page, C.collab).catch(() => []);
    collab = opts.find((o) => !/^Select/.test(o)) || '';
    if (collab) await A.pick(page, C.collab, [collab]);
  }
  const w0 = W.length;
  await page.getByRole('button', { name: /^Submit$/ }).click();
  await page.waitForURL((u) => !/complete-profile/.test(String(u)), { timeout: 30000 }).catch(() => {});
  await settle(page, 3500);
  const toast = (await A.toasts(page)).filter(Boolean).join(' / ');
  const ws = W.slice(w0);
  const now = await held();
  const ok = !/complete-profile/.test(page.url()) && !wfail(ws).length && now.some((x) => codeOf(x) === 'Explorer');
  const errs = ok ? [] : await fieldErrors();
  await rec(page, onbBase({
    id: 'TC_PSN_010', category: 'Positive', priority: 'Critical', screenName: SCREEN.s4('Explorer'),
    title: '(c) Valid Explorer details are submitted and onboarding completes (first persona of the BHASKAR ID)',
    pre: `PSN user ${WHO()} on Step 4 "Onboard as Explorer".`,
    data: `Common details as saved / re-entered (${Object.entries(before).filter(([, x]) => emptyVal(x)).map(([k]) => k).join(', ') || 'none'} typed again); Possible roles for collaborations: ${collab || 'none'}`,
    steps: ['Check / fill the common details', `Choose "${collab}" in "Possible roles for collaborations"`, 'Click "Submit"'],
    expected: 'The persona is submitted together with Steps 1-3 (RTM-0717) with HTTP 2xx; onboarding ends and the user reaches Home (UJ-IDR-07 steps 6-7); Explorer is held.',
    actual: `Writes: ${wtext(ws)}${wfail(ws).length ? ' – refused: ' + wfail(ws).map((e) => e.b).join(' | ') : ''}. Toast: "${toast || 'none'}". Now on ${page.url()}. Personas held (API): ${now.map((x) => `${codeOf(x)} ${x.status || ''}`.trim()).join(', ') || 'none'}.${errs.length ? ' Messages: ' + errs.join('; ') : ''}`,
    pass: ok, severity: 'Critical', mark: [page.locator('main').first()], markLabel: ok ? 'onboarding submitted – Explorer' : 'Submit refused',
  }));
  if (!ok) throw new Error('Explorer onboarding not completed – the personas cannot be added');
});

// ================================================================================================ DASHBOARD / MANAGE PERSONAS helpers
const rx = (x) => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
/**
 * Find the row of a persona in the section that starts with the text `anchor` ("My personas" on the dashboard,
 * "You are onboarded as" in Manage Personas) and tag it (data-qa-row) and its section (data-qa-sec) for the evidence.
 */
async function tagPersonaRow(anchor, name) {
  return page.evaluate(({ anchor, name }) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    document.querySelectorAll('[data-qa-row],[data-qa-sec]').forEach((e) => { e.removeAttribute('data-qa-row'); e.removeAttribute('data-qa-sec'); });
    const head = [...document.querySelectorAll('main *')].find((e) => vis(e) && e.children.length === 0 && e.textContent.trim() === anchor);
    if (!head) return { found: false, lines: [], secLines: [] };
    let sec = head.parentElement;
    const txt = (e) => (e && (e.innerText || e.textContent)) || '';
    while (sec && sec !== document.body && !/Since \w{3} \d{4}/.test(txt(sec))) sec = sec.parentElement;
    if (!sec || sec === document.body) return { found: false, lines: [], secLines: [] };
    sec.setAttribute('data-qa-sec', '1');
    const has = (e) => e instanceof HTMLElement && txt(e).includes(name) && /Since \w{3} \d{4}/.test(txt(e));
    const row = [...sec.querySelectorAll('*')].filter((e) => vis(e) && has(e)).find((e) => ![...e.children].some((c) => has(c)));
    const secLines = sec.innerText.split('\n').map((x) => x.trim()).filter(Boolean);
    if (!row) return { found: false, lines: [], secLines };
    // widen to the whole row: the status badge and the buttons sit next to the name / since-date block
    let full = row;
    const sinces = (e) => (txt(e).match(/Since \w{3} \d{4}/g) || []).length;
    while (full.parentElement && full.parentElement !== sec && sinces(full.parentElement) === 1 && !txt(full.parentElement).includes(anchor)) full = full.parentElement;
    full.setAttribute('data-qa-row', '1');
    return { found: true, lines: txt(full).split('\n').map((x) => x.trim()).filter(Boolean), secLines };
  }, { anchor, name });
}
const statusOf = (lines, name) => (lines.find((l) => !l.includes(name) && !/^Since /.test(l) && !/^(Edit|Remove|View)$/i.test(l)) || '').trim();
const pctOf = (lines) => ((lines.join(' ').match(/(\d+)% complete/) || [])[1] || '');
/**
 * Viewport screenshot cut to the tagged section, with the tagged row boxed in red. The page scrolls in an inner
 * container, so the cut is taken from the viewport right after highlight() (an element screenshot would scroll again
 * and move the section away from the red box).
 */
async function sectionShot(label, pass) {
  const sec = page.locator('[data-qa-sec="1"]').first();
  const row = page.locator('[data-qa-row="1"]').first();
  const target = (await row.count()) ? row : sec;
  if (await target.count()) await L.highlight(page, [target], label, pass);
  await page.waitForTimeout(300);
  const vp = page.viewportSize() || { width: 1366, height: 900 };
  const b = (await sec.count()) ? await sec.boundingBox().catch(() => null) : null;
  let clip = null;
  if (b) {
    const x = Math.max(0, b.x - 24); const y = Math.max(0, b.y - 40);
    clip = { x, y, width: Math.min(vp.width - x, b.width + 48), height: Math.min(vp.height - y, b.height + 70) };
  }
  const buf = await page.screenshot(clip && clip.width > 80 && clip.height > 60 ? { clip } : {});
  await page.evaluate(() => document.querySelectorAll('.__qa_mark').forEach((e) => e.remove())).catch(() => {});
  return buf;
}
/** One evidence page holding several screenshots side by side (record() takes its screenshot of this page). */
async function composite(title, parts) {
  const ev = await ctx.newPage();
  const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  await ev.setContent(`<html><body style="margin:0;font-family:Arial;background:#fff">
    <div style="padding:10px 16px 4px;font:bold 16px Arial;color:#1F3864">${esc(title)}</div>
    <div style="display:flex;gap:18px;padding:0 16px;align-items:flex-start">${parts.map((p) => `<div style="flex:1;min-width:0">
      <div style="font:bold 13px Arial;margin:6px 0">${esc(p.caption)}</div>
      <img src="data:image/png;base64,${p.buf.toString('base64')}" style="max-width:100%;max-height:800px;border:1px solid #bbb"></div>`).join('')}</div></body></html>`);
  return ev;
}

/** (d) persona on the dashboard "My personas" and in Manage Personas "You are onboarded as", with its status. */
async function checkPersonaShown(o) {
  await ensureLogin();
  const api0 = (await held()).find((x) => codeOf(x) === o.code);
  await page.goto(LINK.dash); await settle(page, 3500); await A.closeToasts(page);
  const d = await tagPersonaRow('My personas', o.shown);
  const dStatus = statusOf(d.lines, o.shown); const pct = pctOf(d.lines);
  // a persona whose submit was refused stays "Draft" (0 % complete): listed, but not added
  const okRow = (found, s) => found && !!s && !/draft/i.test(s);
  const dBuf = await sectionShot(d.found ? `${o.shown} – ${dStatus}` : `${o.shown} not listed`, okRow(d.found, dStatus));
  await page.goto(LINK.manage); await settle(page, 3000); await A.closeToasts(page);
  const m = await tagPersonaRow('You are onboarded as', o.shown);
  const mStatus = statusOf(m.lines, o.shown);
  const mBuf = await sectionShot(m.found ? `${o.shown} – ${mStatus}` : `${o.shown} not listed`, okRow(m.found, mStatus));
  const pass = okRow(d.found, dStatus) && okRow(m.found, mStatus) && !(api0 && /DRAFT/i.test(api0.status || ''));
  const ev = await composite(`${o.id} · ${o.shown} on the dashboard and in Manage Personas – ${WHO()}`, [
    { caption: 'Dashboard  /profile/dashboard  –  "My personas"', buf: dBuf },
    { caption: 'Manage Personas  /profile/manage-personas  –  "You are onboarded as"', buf: mBuf },
  ]);
  await rec(ev, {
    id: o.id, page: 'Dashboard', area: 'Dashboard – My personas / Manage Personas', category: 'Positive', priority: 'High',
    journeyText: JOURNEY.dash, screenName: SCREEN.both, persona: `Individual – ${o.name}`,
    personaName: d.found ? d.lines[0] : o.shown, personaStatus: dStatus || mStatus || '(not shown)', addedVia: o.via,
    title: `(d) ${o.name} is listed on the dashboard "My personas" and in Manage Personas with its status`,
    pre: o.pre, data: `Persona ${o.name} (role ${o.code}); added via ${o.via}`,
    steps: ['Open https://sit.bhaskardev.in/profile/dashboard and read "My personas"', 'Open Manage Personas (/profile/manage-personas) and read "You are onboarded as"'],
    expected: 'The persona is listed in both places with the status of a submitted persona (not Draft) and its since-date, and Home shows its completeness (UJ-IDR-09 step 1, BR-09-06; RTM-0141 several personas per participant; RTM-0702 listed under "You are onboarded as").',
    actual: `Dashboard row: "${d.lines.join(' | ') || 'not listed'}" (status "${dStatus}", ${pct ? pct + '% complete' : 'no completeness'}). Manage Personas row: "${m.lines.join(' | ') || 'not listed'}" (status "${mStatus}"). API: ${api0 ? `${api0.roleCode} ${api0.status}, verification ${api0.verificationStatus}, ${api0.completionPct}% complete` : 'not held'}. Personas listed on the dashboard: ${(d.secLines || []).filter((x) => /^Since /.test(x)).length}.`,
    remarks: [STATUS_NOTE(dStatus || mStatus), o.remarks].filter(Boolean).join(' '),
    pass, severity: 'Major', mark: [],
  });
  await ev.close();
  return { found: d.found && m.found, status: dStatus || mStatus };
}

test('TC_PSN_011 explorer shown on dashboard and manage personas', async () => {
  await ensureLogin();
  test.skip(!(await holds('Explorer')), 'Explorer not held – onboarding did not complete');
  await checkPersonaShown({ id: 'TC_PSN_011', name: 'Explorer', code: 'Explorer', shown: 'Explorer', via: 'Onboarding',
    pre: `PSN user ${WHO()}: onboarding submitted with Explorer (TC_PSN_010).` });
});

// ================================================================================================ ADD PERSONAS
const ADD_HEAD = 'Add to your profile';
/** Open "Add to your profile": 'dash' = Dashboard → "Get a new persona"; 'menu' = account menu → Manage Personas → "Add". */
async function openAddPage(via) {
  await ensureLogin();
  await page.goto(LINK.dash); await settle(page, 3000); await A.closeToasts(page);
  const path0 = [];
  if (via === 'dash') {
    await page.getByRole('link', { name: /Get a new persona/ }).first().click(); path0.push('Dashboard', '"Get a new persona"');
  } else {
    await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(700);
    await page.getByRole('menuitem', { name: 'Manage Personas' }).or(page.getByRole('link', { name: 'Manage Personas' })).first().click();
    await page.waitForURL(/manage-personas$/, { timeout: 20000 }).catch(() => {}); await settle(page, 2500);
    await page.getByRole('link', { name: /^Add$/ }).first().click(); path0.push('Account menu', '"Manage Personas"', '"Add"');
  }
  await page.waitForURL(/manage-personas\/add/, { timeout: 20000 }).catch(() => {});
  await page.getByText(ADD_HEAD).first().waitFor({ timeout: 20000 });
  await settle(page, 1500);
  return path0;
}
/** Persona buttons offered on the Add page. */
const offered = async () => (await page.locator('main button').allInnerTexts()).map((x) => x.trim()).filter((x) => PERSONAS.includes(x));
/** Fields of the Basic information step: editable or locked, and their values. */
async function basicInfo() {
  return page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    return [...document.querySelectorAll('main label')].filter(vis).map((l) => {
      const first = [...l.childNodes].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find(Boolean) || '';
      let wrap = l.closest('div'); for (let i = 0; i < 3 && wrap && !wrap.querySelector('input,select,textarea,button'); i++) wrap = wrap.parentElement;
      const c = wrap && wrap.querySelector('input:not([type=hidden]),select,textarea');
      const yn = wrap ? [...wrap.querySelectorAll('button')].filter((x) => /^(Yes|No)$/.test(x.innerText.trim())) : [];
      const editable = yn.length ? yn.some((x) => !x.disabled) : c ? !c.disabled && !c.readOnly : false;
      const value = yn.length ? yn.filter((x) => x.getAttribute('aria-pressed') === 'true').map((x) => x.innerText.trim()).join('')
        : c ? (c.tagName === 'SELECT' ? (c.selectedOptions[0] ? c.selectedOptions[0].text.trim() : '') : c.value) : '';
      return { label: first, editable, value };
    }).filter((x) => x.label && !/^(Choose File|Yes|No)$/.test(x.label));
  });
}
const detailsHead = (p) => page.getByText(new RegExp('^\\s*' + rx(p.name) + '.*details\\s*$', 'i')).first();
const COMMON_SECS = /^(FUNCTIONAL DETAILS|CONTACT DETAILS|BASIC INFORMATION|Add to your profile|Edit .*)$/i;
/** Fields of the persona's own sections on the Details step (the shared FUNCTIONAL / CONTACT DETAILS excluded). */
async function personaFields(p) {
  const list = await page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const out = []; let cur = '';
    for (const n of (document.querySelector('main') || document.body).querySelectorAll('h1, h2, h3, label')) {
      if (!vis(n)) continue;
      if (n.tagName !== 'LABEL') { cur = n.innerText.replace(/\s+/g, ' ').trim(); continue; }
      const first = [...n.childNodes].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find(Boolean) || '';
      if (!first || /^(Choose File|Yes|No)$/.test(first)) continue;
      let wrap = n.closest('div'); for (let i = 0; i < 3 && wrap && !wrap.querySelector('input,select,textarea,button'); i++) wrap = wrap.parentElement;
      const c = wrap && wrap.querySelector('input:not([type=hidden]):not([type=file]),select,textarea,button[aria-haspopup]');
      const yn = wrap ? [...wrap.querySelectorAll('button')].filter((x) => /^(Yes|No)$/.test(x.innerText.trim())) : [];
      let empty = true; let kind = 'other';
      if (yn.length) { kind = 'yn'; empty = !yn.some((x) => x.getAttribute('aria-pressed') === 'true'); }
      else if (c && c.tagName === 'SELECT') { kind = 'select'; empty = !c.value; }
      else if (c && c.tagName === 'BUTTON') { kind = 'multi'; empty = /^Select/i.test(c.innerText.trim()); }
      else if (c && c.type === 'checkbox') { kind = 'check'; empty = !c.checked; }
      else if (c) { kind = c.tagName === 'TEXTAREA' ? 'textarea' : c.type || 'text'; empty = !c.value; }
      out.push({ sec: cur, label: first.replace(/\s*\*$/, ''), star: /\*/.test(n.innerText), kind, empty, disabled: !!(c && c.disabled) });
    }
    return out;
  });
  const own = new RegExp('^' + rx(p.name) + '.*details$', 'i');
  return list.filter((x) => !COMMON_SECS.test(x.sec) && !own.test(x.sec));
}
const fmtFields = (list) => { const m = {}; for (const f of list) (m[f.sec] = m[f.sec] || []).push(f.label + (f.star ? ' *' : '')); return Object.entries(m).map(([k, v]) => `${k}: ${v.join(' | ')}`).join(' || '); };
/** One field that only the given persona's form has. */
const SIGS = {
  StartupFounder: /^(Current Role|Correspondence address)$/, IndividualInvestor: /^Actively investing since$/, Mentor: /^Select range of hours/,
  Enabler: /^Number of startups supported/, Student: /^Current Course$/, TradBizOwner: /^Name of business$/, Explorer: /^Possible roles for collaborations$/,
};

/** Select a persona, Continue, handle Basic information (PAN where needed), "Save and continue" → Details. */
async function toDetails(p, state) {
  const opts = await offered();
  const cont = page.getByRole('button', { name: 'Continue' });
  const contDis0 = await cont.isDisabled().catch(() => null);
  await page.getByRole('button', { name: p.name, exact: true }).click(); await page.waitForTimeout(400);
  const contEn = await cont.isEnabled().catch(() => null);
  await cont.click(); await settle(page, 2500);
  await page.getByRole('button', { name: /Save and continue/ }).waitFor({ timeout: 20000 });
  await page.waitForFunction(() => [...document.querySelectorAll('main input[disabled]')].some((i) => i.value && i.value.includes('@')), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  const basic = await basicInfo();
  let pan = '';
  const panF = basic.find((x) => /^PAN/.test(x.label));
  if (panF && !panF.value && panF.editable) { pan = L.randPan(); await fld(/^PAN/).fill(pan); state.panTyped = pan; }
  const w0 = W.length;
  await page.getByRole('button', { name: /Save and continue/ }).click();
  await detailsHead(p).waitFor({ timeout: 25000 }).catch(() => {});
  await settle(page, 2500);
  const atDetails = await detailsHead(p).isVisible().catch(() => false);
  const basicErrs = atDetails ? [] : await fieldErrors();
  return { opts, contDis0, contEn, basic, pan, basicWrites: W.slice(w0), atDetails, basicErrs };
}

/** Fill one field spec of a persona form; returns "label = value" for the test data. */
async function setField(f) {
  const name = f.label || String(f.re);
  if (f.kind === 'radio') {
    const r0 = page.getByRole('radio', { name: f.v, exact: true }).first();
    if (!(await r0.count())) return `${name}: not shown`;
    await r0.check({ force: true }); return `${name} = ${f.v}`;
  }
  if (f.kind === 'check') {
    const c0 = page.getByRole('checkbox', { name: f.re }).first();
    if (!(await c0.count())) return `${name}: not shown`;
    await c0.check({ force: true }); return `${name} = ticked`;
  }
  if (!(await has(f.re))) return `${name}: not shown`;
  if (f.kind === 'text') { await fld(f.re).fill(f.v); return `${name} = "${f.v}"`; }
  if (f.kind === 'yn') { await yn(f.re, f.v).click(); await page.waitForTimeout(300); return `${name} = ${f.v}`; }
  if (f.kind === 'select') {
    if (f.wait) await waitSelectReady(f.wait);
    const s0 = fld(f.re);
    const opts = await s0.evaluate((e) => [...e.options].map((o) => o.text.trim()));
    // no wanted value (auto-fill) → the first real option, never the "Select …" placeholder
    const hit = (f.v && (opts.find((o) => o === f.v) || opts.find((o) => o.includes(f.v)))) || opts.find((o, i) => i > 0 && o && !/^Select/i.test(o));
    await s0.selectOption({ label: hit }); await page.waitForTimeout(500);
    return `${name} = ${hit}`;
  }
  if (f.kind === 'multi') {
    const opts = await A.msOptions(page, f.re).catch(() => []);
    const want = f.v.filter((x) => opts.includes(x));
    const use = want.length ? want : opts.slice(0, 1);
    await A.pick(page, f.re, use);
    return `${name} = ${use.join(', ')}`;
  }
  return '';
}
/** Fill every mandatory persona field that is still empty with the first allowed value (safety net, listed in the test data). */
async function autoFill(p) {
  const done = [];
  for (let n = 0; n < 3; n++) {
    const left = (await personaFields(p)).filter((x) => x.star && x.empty && !x.disabled);
    if (!left.length) break;
    for (const x of left) {
      const kind = { text: 'text', number: 'text', textarea: 'text', select: 'select', multi: 'multi', yn: 'yn' }[x.kind];
      if (!kind) continue;
      const v = kind === 'text' ? (x.kind === 'number' ? '5' : 'QA dummy value') : kind === 'yn' ? 'Yes' : kind === 'multi' ? [] : '';
      done.push('auto: ' + await setField({ re: new RegExp('^' + rx(x.label)), kind, v, label: x.label }).catch((e) => `${x.label}: ${e.message.slice(0, 60)}`));
    }
  }
  return done;
}

const ADD = [
  { key: 'FOU', name: 'Startup Founder / Entrepreneur', shown: 'Startup Founder / Entrepreneur', code: 'StartupFounder', via: 'dash', first: 14, form: 'IDR-F017 Individual: Startup Founder / Entrepreneur', panRule: true,
    fill: [
      { kind: 'radio', v: 'No', label: 'Is your startup incorporated?' },
      { re: /^Current Role/, kind: 'select', v: 'Founder', label: 'Current Role' },
      { re: /^Is the founding year the same/, kind: 'yn', v: 'Yes', label: 'Founding year same as year of incorporation' },
      { re: /^Correspondence address/, kind: 'text', v: '21, Residency Road, Connaught Place, New Delhi 110001', label: 'Correspondence address' },
      { re: /^Country$/, kind: 'select', v: 'India', label: 'Headquarters Country' },
      { re: /^State$/, kind: 'select', v: 'Delhi', label: 'Headquarters State', wait: '^State$' },
      { re: /^City$/, kind: 'text', v: 'New Delhi', label: 'Headquarters City' },
      { re: /^Name of founding team member/, kind: 'text', v: 'Aarav Kumar Mehta', label: 'Founding team member' },
      { re: /^Designation of the founding team member/, kind: 'text', v: 'Founder and CEO', label: 'Designation' },
      { re: /^Role of the founding team member/, kind: 'select', v: 'Founder', label: 'Role' },
      { re: /^Gender of the founding team member/, kind: 'select', v: 'Male', label: 'Gender' },
      { re: /^Direct \(under/, kind: 'text', v: '4', label: 'Direct employees' },
      { re: /^What type of business does your startup engage in/, kind: 'multi', v: ['B2B'], label: 'Type of business' },
      { re: /^What kind of products\/ services/, kind: 'multi', v: ['SaaS'], label: 'Products / services' },
      { re: /^What is the business model/, kind: 'multi', v: ['Subscription'], label: 'Business model' },
      { re: /^Who is the target audience/, kind: 'multi', v: ['MSMEs'], label: 'Target audience' },
      { re: /^Indicate the funding stage/, kind: 'select', v: 'Bootstrapped', label: 'Funding stage' },
      { re: /^Select the appropriate annual revenue range/, kind: 'select', v: 'Pre-revenue', label: 'Annual revenue' },
      { re: /^Is your currently startup profitable/, kind: 'yn', v: 'No', label: 'Profitable' },
      { re: /^Select the appropriate funding range raised/, kind: 'select', v: 'Not raised', label: 'Funding raised' },
      { re: /^Have you applied for\/registered any patents/, kind: 'yn', v: 'No', label: 'Patents' },
      { re: /^What type of engagement programs/, kind: 'multi', v: ['Mentorship'], label: 'Engagement programmes' },
      { kind: 'check', re: /I declare that the details given are true/, label: 'Declaration' },
    ] },
  { key: 'INV', name: 'Individual Investor', shown: 'Individual Investor', code: 'IndividualInvestor', via: 'menu', first: 18, form: 'IDR-F019 Individual: Individual Investor', panRule: true,
    fill: [
      { re: /^Actively investing since/, kind: 'select', v: '2018', label: 'Actively investing since' },
      { re: /^SEBI accreditation received/, kind: 'yn', v: 'No', label: 'SEBI accreditation received' },
      { re: /^Mode of investment/, kind: 'multi', v: ['Direct angel'], label: 'Mode of investment' },
      { re: /^Are you associated with any organisation/, kind: 'yn', v: 'No', label: 'Associated with an organisation' },
      { re: /^Preferred funding stage of startups/, kind: 'multi', v: ['Pre-seed'], label: 'Preferred funding stage' },
      { re: /^Average ticket range per transaction/, kind: 'select', v: '₹10–25 L', label: 'Average ticket range' },
      { re: /^Total number of startups invested in/, kind: 'select', v: '1–5', label: 'Startups invested in' },
      { re: /^If ownership of assets/, kind: 'yn', v: 'Yes', label: 'Assets > INR 2 Cr' },
    ] },
  { key: 'MEN', name: 'Mentor', shown: 'Mentor', code: 'Mentor', via: 'dash', first: 22, form: 'IDR-F020 Individual: Mentor', panRule: true,
    fill: [
      { re: /^Name of current organisation/, kind: 'text', v: 'Mehta Edtech Advisory', label: 'Name of current organisation' },
      // an organisation name makes "Start year of current organisation" and "Is this your current role?" mandatory
      { re: /^Start year of current organisation/, kind: 'select', v: '2019', label: 'Start year of current organisation' },
      { re: /^Is this your current role/, kind: 'yn', v: 'Yes', label: 'Is this your current role?' },
      { re: /^Current designation/, kind: 'text', v: 'Product Mentor', label: 'Current designation' },
      { re: /^Area of expertise/, kind: 'multi', v: ['Product'], label: 'Area of expertise' },
      { re: /^Are you sector agnostic/, kind: 'yn', v: 'Yes', label: 'Sector agnostic' },
      { re: /^Are you technologically - sector agnostic/, kind: 'yn', v: 'Yes', label: 'Technologically sector agnostic' },
      { re: /^Select range of hours/, kind: 'select', v: '5–10', label: 'Hours per month' },
    ] },
  { key: 'ENA', name: 'Enabler', shown: 'Enabler', code: 'Enabler', via: 'menu', first: 26, form: 'IDR-F021 Individual: Enabler', panRule: true,
    fill: [
      { re: /^Name of current organisation/, kind: 'text', v: 'Mehta Compliance Services', label: 'Name of current organisation' },
      { re: /^Area of expertise/, kind: 'multi', v: ['Compliance'], label: 'Area of expertise' },
      { re: /^Are you sector agnostic/, kind: 'yn', v: 'Yes', label: 'Sector agnostic' },
      { re: /^You are technologically sector agnostic/, kind: 'yn', v: 'Yes', label: 'Technologically sector agnostic' },
      { re: /^Number of startups supported till date/, kind: 'text', v: '12', label: 'Startups supported till date' },
      { re: /^Total number of startups that can be supported in a month/, kind: 'text', v: '3', label: 'Startups per month' },
    ] },
  { key: 'STU', name: 'Student', shown: 'Student', code: 'Student', via: 'dash', first: 30, form: 'IDR-F023 Individual: Student', panRule: false,
    fill: [{ re: /^Current Course/, kind: 'select', v: 'Post Graduate', label: 'Current Course' }] },
  { key: 'TBO', name: 'Traditional Business Owner', shown: 'Traditional Business Owner', code: 'TradBizOwner', via: 'menu', first: 34, form: 'IDR-F018 Individual: Traditional Business Owner', panRule: true,
    fill: [
      { re: /^Name of business/, kind: 'text', v: 'Mehta Traders', label: 'Name of business' },
      { re: /^Country of headquarter/, kind: 'select', v: 'India', label: 'Country of headquarter' },
      { re: /^State of the business/, kind: 'select', v: 'Delhi', label: 'State of the business' },
      { re: /^District of the business/, kind: 'select', v: 'New Delhi', label: 'District of the business', wait: '^District of the business' },
      { re: /^Current role/, kind: 'select', v: 'Proprietor', label: 'Current role' },
    ] },
];
const tc = (n) => 'TC_PSN_' + String(n).padStart(3, '0');
const addBase = (p, o) => ({ page: 'Manage Personas', area: `Add persona – ${p.name}`, journeyText: JOURNEY.add, screenName: SCREEN.add, persona: `Individual – ${p.name}`, ...o });
const viaText = (v) => (v === 'dash' ? 'Dashboard → "Get a new persona"' : 'Account menu → "Manage Personas" → "Add"');

// ---------------------------------------------------------------- first visit of the Add page: offered personas, Basic information
test('TC_PSN_012 add page offers only unheld personas', async () => {
  await ensureLogin();
  const heldNow = await held();
  test.skip(heldNow.length !== 1, 'checked on the first visit (only the onboarding persona held) – row of that run stands');
  const avail = await api('/api/v1/me/personas/available');
  const path0 = await openAddPage('dash');
  const opts = await offered();
  const cont = page.getByRole('button', { name: 'Continue' });
  const dis = await cont.isDisabled();
  const notHeld = PERSONAS.filter((x) => x !== 'Explorer');
  const pass = !opts.includes('Explorer') && notHeld.every((x) => opts.includes(x)) && dis;
  await rec(page, addBase({ name: 'Add persona' }, {
    id: 'TC_PSN_012', area: 'Add persona – Select', persona: 'Individual – Explorer (held)', category: 'Positive', priority: 'High',
    title: 'Add persona lists the six Individual personas not yet held; Explorer (held) is not offered; Continue inactive until one is chosen',
    pre: `PSN user ${WHO()} holds Explorer only (TC_PSN_010).`, data: '-',
    steps: ['Open the dashboard', 'Click "Get a new persona" in "My personas"', 'Read the persona buttons under "SELECT ONE"', 'Check "Continue"'],
    expected: 'Only unheld personas of the account type are offered (BR-08-02, RTM-0703): Startup Founder / Entrepreneur, Traditional Business Owner, Individual Investor, Mentor, Enabler, Student; Continue inactive until one is chosen.',
    actual: `Path: ${path0.join(' → ')}; opened ${page.url()} ("${ADD_HEAD}"). Offered (${opts.length}): ${opts.join(', ')}. Continue disabled: ${dis}. API /me/personas/available: ${(avail.j || []).map((x) => `${x.roleCode}${x.allowed ? '' : ' (not allowed)'}`).join(', ')}.`,
    remarks: 'Combination rules are "Not stated" in the BRD (UJ-IDR-08 open points; BR-SF12-11 persona master); SIT allows every combination.',
    pass, severity: 'Major', mark: [page.getByText('SELECT ONE').first().locator('xpath=..'), cont], markLabel: pass ? 'unheld personas offered' : 'wrong persona list',
  }));
});

test('TC_PSN_013 basic information read-only', async () => {
  await ensureLogin();
  test.skip(await holds('Student'), 'Student already added – checked on the first visit; row of that run stands');
  const path0 = await openAddPage('menu');
  await page.getByRole('button', { name: 'Student', exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click(); await settle(page, 2500);
  await page.getByRole('button', { name: /Save and continue/ }).waitFor({ timeout: 20000 });
  await page.waitForFunction(() => [...document.querySelectorAll('main input[disabled]')].some((i) => i.value && i.value.includes('@')), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  const basic = await basicInfo();
  const editable = basic.filter((x) => x.editable && !/^PAN/.test(x.label));
  const pass = !editable.length;
  const marks = editable.slice(0, 4).map((x) => fbox(new RegExp('^' + rx(x.label))));
  await rec(page, addBase({ name: 'Add persona' }, {
    id: 'TC_PSN_013', area: 'Add persona – Basic information', persona: 'Individual – Student (being added)', category: 'Validation', priority: 'Medium',
    title: 'Add persona: the "Basic information" step is read-only (changes only through Edit Profile)',
    pre: `PSN user ${WHO()} holds Explorer; Contact Card saved in onboarding (TC_PSN_006).`, data: 'Persona Student (no PAN needed – DEC-IDR-028)',
    steps: ['Open the account menu and click "Manage Personas"', 'Click "Add"', 'Select "Student" and click Continue', 'Read every field of "Basic information" (nothing is saved)'],
    expected: 'BR-08-04 / RTM-0704: basic information is shown read-only in the Add flow (changes via Edit Profile); only the persona\'s own verification (e.g. PAN where needed) may be asked.',
    actual: `Path: ${path0.join(' → ')}. Fields: ${basic.map((x) => `${x.label}${x.editable ? ' [EDITABLE]' : ' [locked]'}="${String(x.value).slice(0, 40)}"`).join(' | ')}. Editable: ${editable.map((x) => x.label).join(', ') || 'none'}. "Save and continue" re-saves the Contact Card (PUT /api/v1/me/contact-card, POST /api/v1/me/contact-card/submit).`,
    pass, severity: 'Minor', mark: marks.length ? marks : [page.locator('main').first()], markLabel: pass ? 'basic information read-only' : 'basic information editable in Add persona',
  }));
});

// ---------------------------------------------------------------- saved PAN on the Basic information step of Add persona
test('TC_PSN_042 saved PAN locked in add persona', async () => {
  await ensureLogin();
  const cc = await api('/api/v1/me/contact-card');
  const savedPan = (cc.j && cc.j.pan) || '';
  test.skip(!savedPan, 'no PAN saved on the Contact Card yet');
  const path0 = await openAddPage('menu');
  const opts = await offered();
  const pick0 = ['Mentor', 'Enabler', 'Traditional Business Owner', 'Individual Investor', 'Startup Founder / Entrepreneur'].find((x) => opts.includes(x));
  test.skip(!pick0, 'no unheld persona that needs PAN is left – row of the earlier run stands');
  await page.getByRole('button', { name: pick0, exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click(); await settle(page, 2500);
  await page.getByRole('button', { name: /Save and continue/ }).waitFor({ timeout: 20000 });
  await page.waitForFunction(() => [...document.querySelectorAll('main input[disabled]')].some((i) => i.value && i.value.includes('@')), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  const panBox = fbox(/^PAN/);
  const shown = await has(/^PAN/);
  const value = shown ? await fld(/^PAN/).inputValue() : '';
  const editable = shown ? await fld(/^PAN/).isEditable().catch(() => false) : false;
  const hint = shown ? (await panBox.innerText().catch(() => '')).replace(/\s+/g, ' ').trim() : '';
  const pass = shown && value === savedPan && !editable;
  await rec(page, addBase({ name: 'Add persona' }, {
    id: 'TC_PSN_042', area: 'Add persona – Basic information', persona: `Individual – ${pick0} (being added)`, category: 'Validation', priority: 'Medium',
    title: 'Add persona: the PAN already saved on the Contact Card is shown locked on "Basic information"',
    pre: `PSN user ${WHO()}: PAN ${savedPan} saved on the Contact Card when Startup Founder / Entrepreneur was added (TC_PSN_014).`, data: `Persona ${pick0}; saved PAN ${savedPan}`,
    steps: ['Open the account menu and click "Manage Personas"', 'Click "Add"', `Select "${pick0}" and click Continue`, 'Read the PAN field of "Basic information" (nothing is saved)'],
    expected: 'The saved PAN is shown and cannot be changed (BR-07-07 saved PAN cannot change; BR-08-04 basic information read-only); the Founder form itself says the PAN is "Saved to your contact card and locked once saved".',
    actual: `Path: ${path0.join(' → ')}. PAN shown: ${shown}; value "${value}" (saved ${savedPan}); editable: ${editable}. Field text: "${hint.slice(0, 160)}".`,
    pass, severity: 'Major', mark: [panBox], markLabel: pass ? 'saved PAN locked' : 'saved PAN editable',
  }));
});

// ---------------------------------------------------------------- (a) (b) (c) (d) for every persona added
for (const p of ADD) {
  const [ia, ib, ic, id] = [0, 1, 2, 3].map((k) => tc(p.first + k));
  const st = {};
  const pre0 = () => `PSN user ${WHO()} holds: ${st.heldBefore || 'see API'}; ${p.name} not held yet.`;
  const onDetails = async () => (/manage-personas\/add/.test(page.url()) && (await detailsHead(p).isVisible().catch(() => false)));

  test(`${ia} ${p.key} add form fields`, async () => {
    await ensureLogin();
    const h = await held();
    st.heldBefore = h.map((x) => x.roleName || codeOf(x)).join(', ');
    test.skip(h.some((x) => codeOf(x) === p.code), `${p.name} already held – rows of the earlier run stand`);
    const path0 = await openAddPage(p.via);
    const r = await toDetails(p, st);
    const fields = r.atDetails ? await personaFields(p) : [];
    const mand = fields.filter((x) => x.star).map((x) => x.label);
    const sig = fields.some((x) => SIGS[p.code].test(x.label));
    const foreign = Object.entries(SIGS).filter(([c]) => c !== p.code).filter(([, re]) => fields.some((x) => re.test(x.label))).map(([c]) => c);
    const heldOffered = r.opts.filter((x) => h.some((y) => (y.roleName || '').startsWith(x)));
    const pass = r.atDetails && sig && !foreign.length && !heldOffered.length && r.contDis0 === true && r.contEn === true && !wfail(r.basicWrites).length;
    await rec(page, addBase(p, {
      id: ia, category: 'Positive', priority: 'High',
      title: `(a) Add ${p.name}: the persona form opens (Select → Basic information → Details) and shows its own fields`,
      pre: pre0(), data: `Persona ${p.name}${r.pan ? `; PAN ${r.pan} typed on Basic information (4th letter P)` : ''}`,
      steps: [...(p.via === 'dash' ? ['Open the dashboard', 'Click "Get a new persona"'] : ['Open the account menu and click "Manage Personas"', 'Click "Add"']), `Select "${p.name}" and click Continue`, r.pan ? `Type PAN ${r.pan} in Basic information` : 'Read Basic information', 'Click "Save and continue"', 'Read the Details step'],
      expected: `Only unheld personas offered (BR-08-02); Continue active after choosing; Basic information pre-filled (BR-08-04); Details shows the ${p.name} template (RTM-0705 reuses the persona form; form ${p.form}).${p.panRule ? ' PAN asked when it is not on the Contact Card (BR-08-06).' : ' No PAN for Student (DEC-IDR-028).'}`,
      actual: `Path: ${path0.join(' → ')}. Offered: ${r.opts.join(', ')}${heldOffered.length ? ' (HELD persona offered: ' + heldOffered.join(', ') + ')' : ''}; Continue disabled before / enabled after choosing: ${r.contDis0} / ${r.contEn}. Basic information: ${r.basic.map((x) => x.label + (x.editable ? ' [editable]' : ' [locked]')).join(', ')}. "Save and continue": ${wtext(r.basicWrites)}${wfail(r.basicWrites).length ? ' – refused: ' + wfail(r.basicWrites).map((e) => e.b).join(' | ') : ''}${r.basicErrs.length ? '; messages: ' + r.basicErrs.join('; ') : ''}. Details step shown: ${r.atDetails}. ${p.name} fields (* = mandatory): ${fmtFields(fields) || 'none'}. Mandatory: ${mand.join(', ') || 'none'}.${foreign.length ? ' Fields of other personas: ' + foreign.join(', ') : ''}`,
      pass, severity: 'Major', mark: r.atDetails ? [detailsHead(p)] : [page.locator('main').first()], markLabel: pass ? `${p.name} form` : 'form not shown as expected',
    }));
  });

  test(`${ib} ${p.key} empty submit`, async () => {
    await ensureLogin();
    test.skip(await holds(p.code), `${p.name} already held`);
    if (!(await onDetails())) { await openAddPage(p.via); await toDetails(p, st); }
    test.skip(!(await onDetails()), 'Details step not reached');
    const before = (await held()).map(codeOf).join(', ');
    const fields0 = await personaFields(p);
    const expect0 = fields0.filter((x) => x.star && x.empty && !x.disabled).map((x) => x.label);
    const pre = fields0.filter((x) => x.star && !x.empty).map((x) => x.label);
    const r = await blocked(async (calls) => {
      await page.getByRole('button', { name: /^Submit$/ }).click(); await page.waitForTimeout(2500);
      const per = {};
      for (const l of expect0) per[l] = await errAt(new RegExp('^' + rx(l)));
      return { per, msgs: await fieldErrors(), calls: [...calls], url: page.url(), toast: (await A.toasts(page)).filter(Boolean).join(' / ') };
    });
    const after = (await held()).map(codeOf).join(', ');
    const missing = Object.entries(r.per).filter(([, m]) => !m).map(([l]) => l);
    const pass = expect0.length > 0 && !missing.length && !r.calls.length && before === after;
    const first = expect0[0] ? fbox(new RegExp('^' + rx(expect0[0]))) : page.locator('main').first();
    await rec(page, addBase(p, {
      id: ib, category: 'Negative', priority: 'High',
      title: `(b) Add ${p.name}: "Submit" with the persona fields empty shows the mandatory messages and saves nothing`,
      pre: `${pre0()} On the Details step (${ia}); shared details pre-filled from the profile; write calls blocked by the test.`,
      data: `All ${p.name} fields left empty`, steps: ['On the Details step leave every persona field empty', 'Click "Submit"', 'Check the personas held (GET /api/v1/me/personas)'],
      expected: `A required message under each mandatory ${p.name} field; no persona created (no write request); the Details step stays open.`,
      actual: `Mandatory fields checked: ${expect0.join(', ') || 'none'}${pre.length ? '; already filled: ' + pre.join(', ') : ''}. Messages: ${Object.entries(r.per).map(([l, m]) => `${l} → "${m || 'NONE'}"`).join('; ') || 'none'}. All messages on the page: ${r.msgs.join('; ') || 'none'}. Requests sent: ${r.calls.join(', ') || 'none'}. Toast: "${r.toast || 'none'}". Personas before / after: ${before} / ${after}.`,
      pass, severity: 'Major', mark: [first], markLabel: pass ? 'mandatory messages, nothing saved' : 'mandatory field not validated',
    }));
  });

  test(`${ic} ${p.key} valid submit`, async () => {
    await ensureLogin();
    // A persona left as Draft by an earlier refused Submit is reopened with its Edit link
    // (/profile/manage-personas/add?role=<code>: Basic information → Details) and submitted again.
    const draft = (await held()).some((x) => codeOf(x) === p.code && /DRAFT/i.test(x.status || ''));
    test.skip(!draft && (await holds(p.code)), `${p.name} already held – rows of the earlier run stand`);
    if (draft) {
      await page.goto(`${LINK.add}?role=${p.code}`);
      await page.getByRole('button', { name: /Save and continue/ }).waitFor({ timeout: 20000 });
      await page.waitForFunction(() => [...document.querySelectorAll('main input[disabled]')].some((i) => i.value && i.value.includes('@')), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(800);
      await page.getByRole('button', { name: /Save and continue/ }).click();
      await detailsHead(p).waitFor({ timeout: 25000 }).catch(() => {});
      await settle(page, 2500);
      // the reopened Draft does not keep the shared details that the Add flow pre-fills – fill the empty ones again
      const before = await fillCommonIfEmpty().catch(() => null);
      st.draftRefill = before ? Object.entries(before).filter(([, v]) => emptyVal(v)).map(([k]) => S4_COMMON[k] || k) : [];
    } else if (!(await onDetails())) { await openAddPage(p.via); await toDetails(p, st); }
    const filled = draft ? [`Draft reopened with its Edit link; empty shared details filled again: ${(st.draftRefill || []).join(', ') || 'none'}`] : [];
    for (const f of p.fill) filled.push(await setField(f).catch((e) => `${f.label}: NOT SET (${e.message.split('\n')[0].slice(0, 80)})`));
    filled.push(...(await autoFill(p)));
    const left = (await personaFields(p)).filter((x) => x.star && x.empty && !x.disabled).map((x) => x.label);
    const w0 = W.length;
    await page.getByRole('button', { name: /^Submit$/ }).click();
    // success: dialog "<persona> added successfully!" with "Go to Settings"; failure: the Details step stays open
    const dlg = page.getByRole('dialog').filter({ hasText: /added successfully/i }).first();
    await dlg.waitFor({ timeout: 30000 }).catch(() => {});
    await settle(page, 2500);
    const toast = (await A.toasts(page)).filter(Boolean).join(' / ');
    const dlgText = (await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    const ws = W.slice(w0);
    const now = await held();
    const mine = now.find((x) => codeOf(x) === p.code);
    const errs = await fieldErrors();
    const onScreen = [...new Set((await bodyText(page)).split('\n').map((x) => x.trim()).filter((x) => /error|could not|failed|not a field|try again|went wrong|invalid/i.test(x)))].slice(0, 4);
    const ok = !!mine && !/DRAFT/i.test(mine.status || '') && !wfail(ws).length;
    st.submitted = ok;
    // Evidence for a refused Submit: the page shows nothing, so the server reply the test captured is pinned on the
    // screenshot as a clearly labelled QA note (removed again after the screenshot).
    if (!ok && wfail(ws).length) {
      const reply = wfail(ws).map((e) => `${e.m} ${e.p} → ${e.s}\n${String(e.b).slice(0, 300)}`).join('\n');
      await page.evaluate((txt) => {
        const d = document.createElement('div');
        d.className = '__qa_note';
        Object.assign(d.style, { position: 'fixed', top: '92px', right: '24px', width: '560px', zIndex: '2147483646', background: '#1f1f1f', color: '#ffffff',
          font: '12px/1.45 Consolas, monospace', padding: '10px 12px', borderRadius: '6px', whiteSpace: 'pre-wrap', wordBreak: 'break-word', boxShadow: '0 4px 14px rgba(0,0,0,.35)' });
        d.textContent = `QA note – server reply to "Submit", captured by the test (nothing is shown to the user):\n${txt}`;
        document.body.appendChild(d);
      }, reply);
    }
    await rec(page, addBase(p, {
      id: ic, category: 'Positive', priority: 'Critical',
      title: `(c) Add ${p.name} with valid data and "Submit" – the persona is added to the same BHASKAR ID`,
      pre: `${pre0()} On the Details step; shared details pre-filled from the profile.`, data: filled.join('; '),
      steps: [...filled.map((x) => 'Set ' + x), 'Click "Submit"'],
      expected: 'HTTP 2xx for the persona save and submit; success message; the persona is attached to the same BHASKAR ID (RTM-0141, RTM-0145; UJ-IDR-08 steps 2-3) with its status (BR-08-08 / BR-08-09).',
      actual: `Writes: ${wtext(ws)}${wfail(ws).length ? ' – refused: ' + wfail(ws).map((e) => `${e.m} ${e.p} → ${e.s} ${e.b}`).join(' | ') : ''}. Dialog: "${dlgText || 'none'}". Toast: "${toast || 'none'}". Now on ${page.url()}. ${p.name} held: ${mine ? `${mine.status}, verification ${mine.verificationStatus}, ${mine.completionPct}% complete` : 'NO'}. Personas held: ${now.map((x) => codeOf(x)).join(', ')}.${left.length ? ' Mandatory fields still empty: ' + left.join(', ') + '.' : ''}${errs.length ? ' Messages: ' + errs.join('; ') + '.' : ''}${onScreen.length && !ok ? ' Error text on the page: ' + onScreen.join(' / ') + '.' : ''}`,
      pass: ok, severity: 'Critical',
      mark: dlgText ? [dlg] : [page.getByRole('button', { name: /^Submit$/ }).first(), ...(wfail(ws).length ? [page.locator('.__qa_note')] : [])],
      markLabel: ok ? `${p.name} added` : `Submit refused${wfail(ws).length ? ` (HTTP ${wfail(ws)[0].s})` : ''} – no message shown, ${p.name} not added`,
    }));
    await page.evaluate(() => document.querySelectorAll('.__qa_note').forEach((e) => e.remove())).catch(() => {});
  });

  test(`${id} ${p.key} shown on dashboard and manage personas`, async () => {
    await ensureLogin();
    await checkPersonaShown({ id, name: p.name, code: p.code, shown: p.shown, via: 'Manage Personas',
      pre: `PSN user ${WHO()}: ${p.name} submitted through ${viaText(p.via)} (${ic}).` });
  });
}

// ================================================================================================ FINAL CHECKS
const heldNames = (h) => h.map((x) => PERSONAS.find((n) => (x.roleName || '').startsWith(n)) || x.roleName || codeOf(x));
/** Rows of a persona section: [{name, status, lines}] from the section text. */
function rowsOf(secLines) {
  const out = [];
  secLines.forEach((l, i) => {
    const n = PERSONAS.find((x) => l.startsWith(x));
    if (!n || out.some((o) => o.name === n)) return;
    const next = secLines.slice(i + 1, i + 4);
    const status = next.find((x) => !/^Since /.test(x) && !PERSONAS.some((y) => x.startsWith(y))) || '';
    out.push({ name: n, status: status.replace(/^•\s*/, '') });
  });
  return out;
}
/** Make the viewport tall enough for the whole tagged section (all cards in one screenshot). */
async function fitSection() {
  const h = await page.locator('[data-qa-sec="1"]').first().evaluate((n) => { n.scrollIntoView({ block: 'start' }); const r = n.getBoundingClientRect(); return Math.ceil(r.top + r.height + 60); }).catch(() => 900);
  if (h > 900) await page.setViewportSize({ width: 1366, height: Math.min(h, 2600) });
  await page.waitForTimeout(500);
  await page.locator('[data-qa-sec="1"]').first().evaluate((n) => n.scrollIntoView({ block: 'start' })).catch(() => {});
  await page.waitForTimeout(300);
}
const resetViewport = () => page.setViewportSize({ width: 1366, height: 900 });

test('TC_PSN_038 all personas on the dashboard', async () => {
  await ensureLogin();
  const h = await held();
  await page.goto(LINK.dash); await settle(page, 3500); await A.closeToasts(page);
  const t = await tagPersonaRow('My personas', 'Explorer');
  const rows = rowsOf(t.secLines || []);
  const missing = PERSONAS.filter((n) => !rows.some((r) => r.name === n));
  const notListed = heldNames(h).filter((n) => !rows.some((r) => r.name === n));
  await page.evaluate(() => document.querySelectorAll('[data-qa-row]').forEach((e) => e.removeAttribute('data-qa-row')));
  await fitSection();
  const drafts = rows.filter((r) => /draft/i.test(r.status)).map((r) => r.name);
  const pass = !missing.length && !drafts.length;
  const apiLine = h.map((x) => `${heldNames([x])[0]} ${x.status} (${x.completionPct}%)`).join(', ');
  await rec(page, {
    id: 'TC_PSN_038', page: 'Dashboard', area: 'Dashboard – My personas', category: 'Positive', priority: 'Critical', journeyText: JOURNEY.dash, screenName: SCREEN.dash,
    persona: 'Individual – all seven personas', title: 'Dashboard "My personas" lists all seven Individual personas of the one BHASKAR ID, each submitted and with its status',
    pre: `PSN user ${WHO()}: Explorer from onboarding, the other personas added one by one (TC_PSN_014-037).`, data: '-',
    steps: ['Open https://sit.bhaskardev.in/profile/dashboard', 'Enlarge the window so the whole "My personas" card fits in one screenshot', 'Read every persona and its status'],
    expected: `All 7 personas (${PERSONAS.join(', ')}) listed on one Home, each submitted (not Draft) with its status and completeness (RTM-0141 several personas per participant; UJ-IDR-09 step 1; BR-09-06).`,
    actual: `Listed (${rows.length}): ${rows.map((r) => `${r.name} – ${r.status}`).join('; ')}. Missing: ${missing.join(', ') || 'none'}. Still Draft: ${drafts.join(', ') || 'none'}. Held (API): ${apiLine}${notListed.length ? '; held but not listed: ' + notListed.join(', ') : ''}.`,
    remarks: [STATUS_NOTE((rows.find((r) => !BRD_STATUS.test(r.status) && !/draft/i.test(r.status)) || {}).status || 'Verified'), 'Window enlarged to the height of the card (instead of zooming) so every card fits in one screenshot.'].filter(Boolean).join(' '),
    pass, severity: 'Critical', mark: [page.locator('[data-qa-sec="1"]').first()],
    markLabel: pass ? 'all seven personas' : missing.length ? `${rows.length} of 7 personas – missing ${missing.join(', ')}` : `7 listed – ${drafts.join(', ')} still Draft (submit refused)`,
  });
  await resetViewport();
});

test('TC_PSN_039 manage personas lists all personas', async () => {
  await ensureLogin();
  const h = await held();
  await page.goto(LINK.manage); await settle(page, 3000); await A.closeToasts(page);
  const t = await tagPersonaRow('You are onboarded as', 'Explorer');
  const rows = rowsOf(t.secLines || []);
  const missing = PERSONAS.filter((n) => !rows.some((r) => r.name === n));
  const sec = page.locator('[data-qa-sec="1"]').first();
  const btns = await sec.locator('button').evaluateAll((bs) => bs.map((b) => ({ dis: b.disabled, label: (b.getAttribute('aria-label') || b.title || b.innerText || '').trim() })));
  const removeBtns = btns.filter((b) => !/^\+?\s*Add$/.test(b.label));
  const enabledRemove = removeBtns.filter((b) => !b.dis).length;
  await page.evaluate(() => document.querySelectorAll('[data-qa-row]').forEach((e) => e.removeAttribute('data-qa-row')));
  await fitSection();
  const pass = !missing.length && (h.length < 2 || enabledRemove > 0);
  await rec(page, {
    id: 'TC_PSN_039', page: 'Dashboard', area: 'Manage Personas – You are onboarded as', category: 'Positive', priority: 'High', journeyText: JOURNEY.dash, screenName: SCREEN.manage,
    persona: 'Individual – all seven personas', title: 'Manage Personas lists all seven personas under "You are onboarded as" with status; "Remove" is available once more than one persona is held',
    pre: `PSN user ${WHO()}: all personas added (TC_PSN_010-037).`, data: '-',
    steps: ['Open the account menu and click "Manage Personas" (/profile/manage-personas)', 'Read "You are onboarded as"', 'Check the Remove (bin) buttons – nothing is removed'],
    expected: 'Every persona listed with since-date and status (RTM-0702); "Remove" enabled because more than one persona is held (BR-09-01: disabled only on the last persona).',
    actual: `Listed (${rows.length}): ${rows.map((r) => `${r.name} – ${r.status}`).join('; ')}. Missing: ${missing.join(', ') || 'none'}. Row buttons: ${removeBtns.length} (${enabledRemove} enabled): ${removeBtns.map((b) => `${b.label || 'icon'}${b.dis ? ' [disabled]' : ''}`).join(', ')}.`,
    pass, severity: 'Major', mark: [sec], markLabel: pass ? 'all personas, Remove available' : `missing: ${missing.join(', ') || 'Remove disabled'}`,
  });
  await resetViewport();
});

test('TC_PSN_040 held persona not offered again', async () => {
  await ensureLogin();
  const h = await held();
  const path0 = await openAddPage('menu');
  const opts = await offered();
  const names = heldNames(h);
  const again = opts.filter((x) => names.includes(x));
  const msg = (await bodyText(page)).split('\n').map((x) => x.trim()).find((x) => /No other persona/i.test(x)) || '';
  const pass = !again.length;
  await rec(page, addBase({ name: 'Add persona' }, {
    id: 'TC_PSN_040', area: 'Add persona – Select', persona: 'Individual – all personas held', category: 'Validation', priority: 'High',
    title: 'Add persona never offers a persona the BHASKAR ID already holds',
    pre: `PSN user ${WHO()} holds: ${names.join(', ')}.`, data: '-',
    steps: path0.map((x) => 'Click ' + x).slice(1).concat(['Read the persona buttons under "SELECT ONE"']),
    expected: 'Only unheld personas are offered (BR-08-02, RTM-0703); none of the held personas appears.',
    actual: `Path: ${path0.join(' → ')}. Held: ${names.join(', ')}. Offered: ${opts.join(', ') || 'none'}${msg ? ` – message "${msg}"` : ''}. Held persona offered again: ${again.join(', ') || 'none'}.`,
    pass, severity: 'Major', mark: [page.getByText('SELECT ONE').first().locator('xpath=..')], markLabel: pass ? 'held personas not offered' : 'held persona offered again',
  }));
});

test('TC_PSN_041 no persona left to add', async () => {
  await ensureLogin();
  const h = await held();
  const names = heldNames(h);
  const left = PERSONAS.filter((n) => !names.includes(n));
  await page.goto(LINK.manage); await settle(page, 3000); await A.closeToasts(page);
  const add = page.getByRole('link', { name: /^\+?\s*Add$/ }).or(page.getByRole('button', { name: /^\+?\s*Add$/ })).first();
  const addState = await add.evaluate((e) => ({ tag: e.tagName, disabled: !!e.disabled || e.getAttribute('aria-disabled') === 'true', href: e.getAttribute('href') || '' })).catch(() => ({ tag: 'none', disabled: null, href: '' }));
  await page.goto(LINK.add); await settle(page, 3000);
  const opts = await offered();
  const msgLine = (await bodyText(page)).split('\n').map((x) => x.trim()).find((x) => /No other persona is available/i.test(x)) || '';
  const pass = !left.length && !opts.length && /No other persona is available for your account/i.test(msgLine) && addState.disabled === true;
  await rec(page, addBase({ name: 'Add persona' }, {
    id: 'TC_PSN_041', area: 'Add persona – none left', persona: 'Individual – all personas held', category: 'Boundary', priority: 'High',
    title: 'When every Individual persona is held, Add says "No other persona is available for your account" and is disabled',
    pre: `PSN user ${WHO()} after adding every persona (TC_PSN_014-037). Held (API): ${h.map((x) => `${heldNames([x])[0]} ${x.status}`).join(', ')}.`, data: '-',
    steps: ['Open Manage Personas (/profile/manage-personas) and check "Add"', 'Open https://sit.bhaskardev.in/profile/manage-personas/add', 'Read the page'],
    expected: 'UJ-IDR-08 alternative flow / BR-08-02: with no persona left the page says "No other persona is available for your account" and "Add" is disabled.',
    actual: `${left.length ? `Not reached: ${left.join(', ')} still not held (could not be added – see TC_PSN_036). ` : ''}Held: ${h.map((x) => `${heldNames([x])[0]} ${x.status}`).join(', ')}. "Add" on Manage Personas: ${addState.tag} disabled=${addState.disabled}${addState.href ? ' href=' + addState.href : ''}. Add page offers: ${opts.join(', ') || 'none'}. Message: "${msgLine || 'none'}".`,
    pass, severity: 'Major', mark: msgLine ? [page.getByText(msgLine).first()] : [page.getByText('SELECT ONE').first().locator('xpath=..')],
    markLabel: pass ? 'no persona left – Add disabled' : (left.length ? `${left.join(', ')} still offered` : 'no "No other persona" message / Add active'),
  }));
});
