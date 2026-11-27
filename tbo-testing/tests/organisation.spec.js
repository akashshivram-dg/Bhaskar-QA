// @ts-check
/**
 * BHASKAR SIT – Register as an Organisation, end to end.
 *   Sign-up with account type Organisation → Choose persona (organisation list) → Contact Card (organisation) →
 *   Persona Details for the Startup persona incl. entity details → Save & Publish → entity verification documents →
 *   after-submit status and locks → duplicate PAN / CIN and "Ask to join" → read-only database checks.
 *
 * TC IDs TC_ORG_001 onward; rows go to results/results.jsonl with module "Registration – Organisation".
 * Accounts created here are listed in results/org-users.json (no passwords); sessions are kept in results/.auth-org-*.json
 * (git-ignored) so that each account logs in only once.
 * Negative cases call blockWrites() so invalid data never reaches the server. Real writes happen only for the positive
 * saves, the duplicate checks, the join request, the invitation check and the lock check – all on this spec's own accounts.
 * Requests to any host other than sit.bhaskardev.in / auth-sit.bhaskardev.in are aborted (e.g. the NSWS redirect).
 *
 * Run (from project root):
 *   npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/organisation.spec.js
 */
const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const L = require('./lib');
const { record, blockWrites } = L;
const { withDb } = require('../db-tools/db');

// ------------------------------------------------------------------ constants
const MOD = 'Registration – Organisation';
const P_SIGNUP = 'Organisation – sign-up (account type Organisation)';
const P_ADMIN = 'Organisation – Startup (Entity Administrator)';
const P_DUP = 'Organisation – Startup (second organisation user)';
const FIX = path.join(L.ROOT, 'fixtures');
const USERS = path.join(L.OUT, 'org-users.json');
const ACC = { A: path.join(L.OUT, 'org-a-user.json'), B: path.join(L.OUT, 'org-b-user.json'), C: path.join(L.OUT, 'org-c-user.json') };
const STATE = { A: path.join(L.OUT, '.auth-org-a.json'), B: path.join(L.OUT, '.auth-org-b.json'), C: path.join(L.OUT, '.auth-org-c.json') };
const U = {
  reg: L.BASE + '/register', persona: L.BASE + '/register/account-type',
  cc: L.BASE + '/register/basic-information?role=Startup', step4: L.BASE + '/register/complete-profile?role=Startup',
  dash: L.BASE + '/profile/dashboard', members: L.BASE + '/profile/entity-members', invites: L.BASE + '/profile/entity-members/invitations',
  joinReq: L.BASE + '/profile/entity-members/join-requests', verif: L.BASE + '/profile/entity-verification', manage: L.BASE + '/profile/manage-personas',
  edit: L.BASE + '/profile/manage-personas/add?role=Startup', apply: L.BASE + '/apply-for-recognition', join: L.BASE + '/profile/join-organisation',
};
const SCREEN = {
  reg: 'Web (Desktop) – Create Your BHASKAR Account (account type Organisation)  /register',
  persona: 'Web (Desktop) – Choose your persona (Step 2 of 4)  /register/account-type',
  cc: 'Web (Desktop) – Basic user information (Startup) = Contact Card (Step 3 of 4)  /register/basic-information?role=Startup',
  step4: 'Web (Desktop) – Public Profile Details, Startup: PROFILE section (Step 4 of 4)  /register/complete-profile?role=Startup',
  step4p: 'Web (Desktop) – Public Profile Details, Startup (Step 4 of 4)  /register/complete-profile?role=Startup',
  dash: 'Web (Desktop) – Dashboard  /profile/dashboard',
  members: 'Web (Desktop) – Users of your organisation  /profile/entity-members',
  verif: 'Web (Desktop) – Entity verification  /profile/entity-verification',
  edit: 'Web (Desktop) – Manage Personas > Edit Startup  /profile/manage-personas/add?role=Startup',
  apply: 'Web (Desktop) – Apply for DPIIT recognition  /apply-for-recognition',
  join: 'Web (Desktop) – Ask to join an organisation  /profile/join-organisation',
  db: 'SIT database bhaskar_app, schema application (read-only session)',
};
const J = {
  signup: 'UJ-IDR-01 · Register → Sign up as Organisation',
  persona: 'UJ-IDR-07 · Onboarding Step 1 → Choose persona (organisation)',
  cc: 'UJ-IDR-07 · Onboarding Step 2 → Contact Card (organisation)',
  entity: 'UJ-IDR-07 / UJ-IDR-11 · Onboarding Step 3 → Entity details (Startup)',
  p4: 'UJ-IDR-07 · Onboarding Step 3 → Persona details (Startup)',
  dup: 'UJ-IDR-07 / UJ-IDR-25 · Onboarding → duplicate CIN / PAN → Ask to join',
  after: 'UJ-IDR-07 / UJ-IDR-11 · Submit → Dashboard, entity verification and locks',
  db: 'UJ-IDR-01 / UJ-IDR-07 / UJ-IDR-11 · Data stored for the organisation (database)',
};
const A_SIGN = 'Sign-up – Organisation', A_PERS = 'Choose Persona – Organisation', A_CC = 'Contact Card – Organisation';
const A_ENT = 'Entity Details', A_P4 = 'Persona Details – Startup', A_AFTER = 'After Submit', A_DB = 'Database checks';

// ------------------------------------------------------------------ accounts and sessions
const rd = (f, d = null) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const acct = (k) => rd(ACC[k], {}) || {};
const saveAcct = (k, patch) => fs.writeFileSync(ACC[k], JSON.stringify({ ...acct(k), ...patch }, null, 2));
function listUser(u, label) {
  const list = rd(USERS, []).map(({ id, email, label: l }) => ({ id, email, label: l }));
  const i = list.findIndex((x) => x.email === u.email);
  if (i >= 0) list[i] = { id: u.id, email: u.email, label }; else list.push({ id: u.id, email: u.email, label });
  fs.writeFileSync(USERS, JSON.stringify(list, null, 2));
}
const who = (k) => (acct(k).id ? `${acct(k).id} / ${acct(k).email}` : `(account ${k} not created yet)`);

const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
async function guard(ctx) { const hits = []; await ctx.route(SIT_ONLY, (r) => { hits.push(r.request().url()); return r.abort(); }); return hits; }
let OFF = [];
test.beforeEach(async ({ context }) => { OFF = await guard(context); });

async function asUser(browser, k) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(STATE[k]) ? { storageState: STATE[k] } : {}) });
  const off = await guard(ctx);
  const page = await ctx.newPage();
  return { ctx, page, off, done: async () => { await ctx.storageState({ path: STATE[k] }).catch(() => {}); await ctx.close().catch(() => {}); } };
}
const settle = async (p, ms = 2000) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms); };
const loggedIn = (p) => p.evaluate(() => fetch('/api/v1/me').then((r) => r.status === 200).catch(() => false)).catch(() => false);
/** Open url as account k; logs in through Keycloak (e-mail, password, OTP) only if the saved session has expired. */
async function go(page, k, url) {
  await page.goto(url); await settle(page);
  if (await loggedIn(page)) return;
  const box = page.getByRole('textbox', { name: 'Email ID' });
  if (!(await box.isVisible().catch(() => false))) { await page.goto(U.persona); await settle(page); await box.waitFor({ timeout: 15000 }).catch(() => {}); }
  await L.loginIfNeeded(page, { ...acct(k), password: L.PW });
  await page.goto(url); await settle(page);
}
const closeToasts = (p) => p.evaluate(() => document.querySelectorAll('.Toastify__toast').forEach((e) => e.remove())).catch(() => {});
const toasts = (p) => p.locator('.Toastify__toast').allInnerTexts().catch(() => []);

// ------------------------------------------------------------------ data generators
const rnd = (n) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, '0');
const letter = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));
const orgPan = (t = 'C') => letter() + letter() + letter() + t + letter() + String(Math.floor(Math.random() * 9000) + 1000) + letter();
const newCin = () => 'U72900DL2021PTC' + String(Math.floor(Math.random() * 900000) + 100000);
const mobile = () => '9' + rnd(9);
function gstinFor(pan, state = '07') {
  const C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const body = state + pan + '1Z';
  let sum = 0; [...body].forEach((ch, i) => { const p = C.indexOf(ch) * ((i % 2) + 1); sum += Math.floor(p / 36) + (p % 36); });
  return body + C[(36 - (sum % 36)) % 36];
}

// ------------------------------------------------------------------ sign-up form
const R = {
  org: (p) => p.locator('#reg-entity-name'), email: (p) => p.locator('#reg-email'), phone: (p) => p.locator('#reg-mobile'),
  pw: (p) => p.locator('#reg-password'), cpw: (p) => p.locator('#reg-confirm-password'),
  eVerify: (p) => p.locator('form').getByRole('button', { name: 'Verify' }).first(),
  pVerify: (p) => p.locator('form').getByRole('button', { name: 'Verify' }).last(),
  otp: (p) => p.locator('form input[autocomplete="one-time-code"]'),
  terms: (p) => p.locator('form input[type="checkbox"]'),
  submit: (p) => p.getByRole('button', { name: /Create Your BHASKAR Account/ }),
  orgRadio: (p) => p.getByRole('radio', { name: /Organisation/ }), indRadio: (p) => p.getByRole('radio', { name: /Individual/ }),
  types: (p) => p.getByRole('radiogroup', { name: 'Account Type' }),
  box: (loc) => loc.locator('xpath=ancestor::div[.//label][1]'),
};
async function openOrg(page) { await page.goto(U.reg); await page.waitForLoadState('networkidle'); await R.orgRadio(page).click(); await page.waitForTimeout(400); }
const MSG_RE = /must|invalid|required|please|match|already|characters|digits|start|enter|belongs|different|exactly|not found|choose/i;
const msgIn = async (loc) => (await loc.innerText().catch(() => '')).split('\n').map((s) => s.trim()).filter((s) => MSG_RE.test(s) && s.length < 220);
async function enterOtp(page, code) {
  const d = R.otp(page); await d.first().waitFor({ timeout: 15000 });
  for (let i = 0; i < 6; i++) await d.nth(i).fill(code[i], { timeout: 5000 });
  await page.waitForTimeout(2500);
}
/** SIT refuses OTP requests that come too fast from one network (HTTP 429 "Wait before asking for another code."): keep 40 s between them. */
const OTP_STAMP = path.join(require('os').tmpdir(), 'bhaskar-org-otp-last.txt');
async function otpWait(page, gap = 40000) {
  const last = fs.existsSync(OTP_STAMP) ? Number(fs.readFileSync(OTP_STAMP, 'utf8')) || 0 : 0;
  const wait = last + gap - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
  fs.writeFileSync(OTP_STAMP, String(Date.now()));
}
const reg = (o) => ({ area: A_SIGN, persona: P_SIGNUP, journeyText: J.signup, screenName: SCREEN.reg, testUser: 'None – form validation only, no account created',
  pre: 'Browser on https://sit.bhaskardev.in/register (not logged in); account type "Organisation" selected.', ...o });

// ------------------------------------------------------------------ onboarding forms (by label)
const lab = (p, re) => p.locator('label', { hasText: re }).first();
const fbox = (p, re) => lab(p, re).locator('xpath=ancestor::div[.//select or .//input or .//textarea or .//button][1]');
const fld = (p, re) => fbox(p, re).locator('input, select, textarea').first();
const errOf = async (p, re) => (await msgIn(fbox(p, re))).filter((m) => !/^Please (write|input|add|select your year|provide)|Please select "Yes"|Please select up to 5|Please select the types/i.test(m)).join(' / ');
const CC = { entity: /^Entity Name/, year: /^Year of Incorporation/, country: /^Country of Registration/, pin: /^Pin \/ Zip code/, state: /^State/, district: /^District/,
  pan: /^PAN of the registered/, phone: /^Phone Number/, email: /^Email ID/, primary: /^Is this your primary Email ID/, secEmail: /^Secondary Email ID/, secPhone: /^Secondary Phone Number/ };
const ccSave = (p) => p.getByRole('button', { name: /Save & Continue/ });
const ST = {
  primary: /^Primary Sector of Expertise/, prof: /^Are you a professional/, stakeholder: /^What type of stakeholder/, roles: /^Possible roles for collaborations/,
  type: /^Type of entity/, cin: /^CIN of the registered/, other: /^Any Other/, legal: /^Legal name of organisation/, doi: /^Date of incorporation/, regAddr: /^Registered address/,
  gstin: /^GSTIN/, foundSame: /^Is the founding year the same/, foundDetails: /^Founding year is different/, corr: /^Correspondence address/,
  hqCountry: /^Country$/, hqState: /^State$/, hqCity: /^City$/, fName: /^Name of founding team member/, fDesig: /^Designation of the founding team member/,
  fRole: /^Role of the founding team member/, fGender: /^Gender of the founding team member/, direct: /^Direct/, indirect: /^Indirect/,
  biz: /^What type of business does your startup/, products: /^What kind of products/, tech: /^Does your startup utilise/, stage: /^Indicate the funding stage/,
  model: /^What is the business model/, audience: /^Who is the target audience/, patents: /^Have you applied for\/registered any patents/,
  awards: /^Awards & recognition/, revenue: /^Select the appropriate annual revenue range/, profitable: /^Is your currently startup profitable/, funding: /^Select the appropriate funding range/,
};
const headline = (p) => p.locator('input[placeholder^="Please add a brief professional headline"]');
const intro = (p) => p.locator('textarea').first();
const addr1 = (p) => p.locator('input[placeholder="House / building / street"]');
const publish = (p) => p.getByRole('button', { name: /Save & Publish/ });
const yn = (p, re, v) => fbox(p, re).getByRole('button', { name: v, exact: true });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
async function pick(p, re, names) {
  const t = fbox(p, re).locator('button[aria-haspopup="listbox"]'); await t.scrollIntoViewIfNeeded(); await t.click();
  const lb = p.locator('ul[role="listbox"]:visible');
  for (const n of names) await lb.locator('button').filter({ hasText: new RegExp('^\\s*' + esc(n) + '\\s*$') }).first().click();
  if (await lb.count()) await t.click();
}
async function msOptions(p, re) {
  const t = fbox(p, re).locator('button[aria-haspopup="listbox"]'); await t.scrollIntoViewIfNeeded(); await t.click(); await p.waitForTimeout(300);
  const opts = await p.locator('ul[role="listbox"]:visible').first().locator('button').allInnerTexts().catch(() => []);
  if (await p.locator('ul[role="listbox"]:visible').count()) await t.click();
  return [...new Set(opts.map((s) => s.trim()).filter(Boolean))];
}
const selOptions = (p, re) => fld(p, re).evaluate((s) => [...s.options].map((o) => o.text.trim()));

/** Valid Step 4 (Startup) data for account k. */
function step4Data(k) {
  const a = acct(k);
  return {
    headline: 'Cloud invoicing and GST compliance for Indian MSMEs', intro: 'We build a cloud invoicing and GST compliance platform for small businesses across India.',
    primary: 'Information Technology, SAAS, Software, Information Technology Enabled Services', stakeholder: ['Investors'], addr1: 'Plot 12, Okhla Industrial Area Phase 3',
    type: 'Private Limited Company', cin: a.cin, legal: a.legal, doi: '2021-04-15', regAddr: 'Plot 12, Okhla Industrial Area Phase 3, New Delhi 110020', gstin: a.gstin || '',
    corr: 'Plot 12, Okhla Industrial Area Phase 3, New Delhi 110020', hqState: 'Delhi', hqCity: 'New Delhi', fName: 'Asha Verma', fDesig: 'Director', fRole: 'Founder', fGender: 'Female',
    direct: '12', biz: ['B2B'], products: ['Software / SaaS'], stage: 'Bootstrapped', model: ['Subscription'], audience: ['MSMEs'], revenue: 'Pre-revenue', funding: 'Not raised',
  };
}
/** Fill all mandatory Step 4 fields with valid data except the keys in skip; over = {key: value} replaces values. */
async function fillStep4(p, k, skip = [], over = {}) {
  const s = new Set(skip); const v = { ...step4Data(k), ...over };
  if (!s.has('headline')) await headline(p).fill(v.headline);
  if (!s.has('intro')) await intro(p).fill(v.intro);
  if (!s.has('primary')) await fld(p, ST.primary).selectOption({ label: v.primary });
  if (!s.has('prof')) {
    await yn(p, ST.prof, 'Yes').click(); await p.waitForTimeout(300);
    const years = p.locator('select', { has: p.locator('option', { hasText: '0 Years' }) });
    if (await years.count()) await years.first().selectOption({ label: '5 Years' });
  }
  if (!s.has('stakeholder') && !(await fbox(p, ST.stakeholder).locator('button[aria-haspopup="listbox"]').innerText()).includes(v.stakeholder[0])) await pick(p, ST.stakeholder, v.stakeholder);
  if (!s.has('addr1')) await addr1(p).fill(v.addr1);
  if (!s.has('type')) { await fld(p, ST.type).selectOption({ label: v.type }); await p.waitForTimeout(400); }
  if (!s.has('cin') && (await lab(p, ST.cin).count())) await fld(p, ST.cin).fill(v.cin);
  if (!s.has('legal')) await fld(p, ST.legal).fill(v.legal);
  if (!s.has('doi')) await fld(p, ST.doi).fill(v.doi);
  if (!s.has('regAddr')) await fld(p, ST.regAddr).fill(v.regAddr);
  if (!s.has('gstin') && v.gstin) await fld(p, ST.gstin).fill(v.gstin);
  if (!s.has('foundSame')) await yn(p, ST.foundSame, 'Yes').click();
  if (!s.has('corr')) await fld(p, ST.corr).fill(v.corr);
  if (!s.has('hq')) {
    await fld(p, ST.hqCountry).selectOption({ label: 'India' }); await p.waitForTimeout(600);
    await fld(p, ST.hqState).selectOption({ label: v.hqState }); await p.waitForTimeout(400);
    if (await fld(p, ST.hqCity).isEnabled()) await fld(p, ST.hqCity).fill(v.hqCity);
  }
  if (!s.has('founder')) {
    await fld(p, ST.fName).fill(v.fName); await fld(p, ST.fDesig).fill(v.fDesig);
    await fld(p, ST.fRole).selectOption({ label: v.fRole }); await fld(p, ST.fGender).selectOption({ label: v.fGender });
  }
  if (!s.has('direct')) await fld(p, ST.direct).fill(v.direct);
  if (!s.has('biz')) await pick(p, ST.biz, v.biz);
  if (!s.has('products')) await pick(p, ST.products, v.products);
  if (!s.has('stage')) await fld(p, ST.stage).selectOption({ label: v.stage });
  if (!s.has('model')) await pick(p, ST.model, v.model);
  if (!s.has('audience')) await pick(p, ST.audience, v.audience);
  if (!s.has('revenue')) await fld(p, ST.revenue).selectOption({ label: v.revenue });
  if (!s.has('funding')) await fld(p, ST.funding).selectOption({ label: v.funding });
}
async function openStep4(page, k) {
  await go(page, k, U.step4);
  await headline(page).waitFor({ timeout: 25000 });
  await lab(page, ST.type).waitFor({ timeout: 15000 });
  await page.waitForTimeout(800);
}
async function openCC(page, k) {
  await go(page, k, U.cc);
  await lab(page, CC.year).waitFor({ timeout: 25000 });
  await page.waitForFunction(() => { const i = [...document.querySelectorAll('input[disabled]')].find((x) => x.value); return !!i; }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
}
const blockedText = (calls) => (calls.length ? ` Form was submitted to the server (${calls[0]}) – blocked by the test (the "Network error" toast in the screenshot comes from this block).` : ' Nothing was sent to the server.');

// ------------------------------------------------------------------ common texts for defects
const REG_STEPS = (name = 'QA Org Alpha <n>') => [
  'Open https://sit.bhaskardev.in/register',
  'Click the account type card "Organisation – Account for your organisation"',
  `Enter Organisation Name "${name}", a new e-mail (e.g. qa.org.<n>@example.com), click "Verify" and enter OTP 448844`,
  'Enter a new mobile number 9xxxxxxxxx, click "Verify" and enter OTP 448844',
  'Enter the same valid password (8-16 characters, upper, lower, digit, special; not containing the organisation name) in Password and Confirm Password, tick "I Agree to Terms & Conditions", click "Create Your BHASKAR Account →"',
  'In the pop-up "Your BHASKAR ID is Successfully Created!" click "Complete Your Profile"',
];
const ONB_STEPS = (pan = '<new PAN, 4th letter C, e.g. ABCCE1234F>') => [
  ...REG_STEPS(),
  'On "Choose your persona" select "Startup" and click "Save & Continue"',
  `On "Basic user information (Startup)": Year of Incorporation 2021, Pin code 110001, District "New Delhi", PAN of the registered / incorporated entity ${pan}, primary e-mail "Yes"; click "Save & Continue"`,
];
const STEP4_FILL = 'Fill every other mandatory field with valid data (Headline, Brief Introduction, Primary Sector, Professional = Yes, Stakeholder = Investors, Address 1, Legal name, Date of incorporation 15-04-2021, Registered and Correspondence address, HQ India / Delhi / New Delhi, one founding team member, Direct employees 12, business type B2B, product Software / SaaS, funding stage Bootstrapped, business model Subscription, audience MSMEs, revenue Pre-revenue, funding Not raised)';

/** Defect details per TC (added to the results row only when the case fails). */
const BUGS = {
  TC_ORG_009: () => ({ bugTitle: 'Organisation Name accepts a name with no letters (digits only "12345" or punctuation only "&&& ...")', severity: 'Minor',
    bugDescription: 'The Organisation Name field on the sign-up form accepts values that contain no letter at all, for example "12345" or "&&& ...". No message is shown and the value would be used as the entity name of the new organisation account.',
    impact: 'Meaningless organisation names can be registered; the name is shown on the BHASKAR ID pop-up, the dashboard and the onboarding screens and is hard to correct later.',
    reproSteps: ['Open https://sit.bhaskardev.in/register', 'Click "Organisation – Account for your organisation"', 'Type "12345" in Organisation Name and click outside the field', 'Observe: no validation message; repeat with "&&& ..." – also accepted'] }),
  TC_ORG_013: () => ({ bugTitle: 'Wrong e-mail OTP shows two different error messages at the same time', severity: 'Minor',
    bugDescription: 'After a wrong e-mail OTP is entered on the Organisation sign-up form, two messages with different wording are shown together: "Incorrect code. 2 attempts left." under the OTP boxes and "The code is not correct. 2 attempt(s) left." (same behaviour as on the Individual form, TC_REG_023).',
    impact: 'Confusing feedback; the user sees duplicate, inconsistently worded errors.',
    reproSteps: ['Open https://sit.bhaskardev.in/register', 'Click "Organisation – Account for your organisation"', 'Enter a new e-mail qa.org.otp.<n>@example.com and click "Verify"', 'Enter the wrong code 123456 in the six OTP boxes', 'Observe two different error messages'] }),
  TC_ORG_024: () => ({ bugTitle: '"Terms & Conditions" link opens the Privacy Policy in the same tab – the filled sign-up form is lost', severity: 'Major',
    bugDescription: 'On the Organisation sign-up form the link "Terms & Conditions" next to the mandatory tick box points to /privacy-policy and opens in the same tab. The user does not see the Terms & Conditions they are asked to accept, and all data typed in the form (organisation name, e-mail, OTP verification) is lost. Same defect as on the Individual form (TC_REG_009).',
    impact: 'Terms acceptance (BR-01-07) is not informed; users lose their verified e-mail / mobile and must restart.',
    reproSteps: ['Open https://sit.bhaskardev.in/register', 'Click "Organisation – Account for your organisation"', 'Type "QA Terms Check Pvt Ltd" in Organisation Name', 'Click the link "Terms & Conditions"', 'Observe: the Privacy Policy page opens in the same tab; going back shows an empty form'] }),
  TC_ORG_031: () => ({ bugTitle: 'Already-registered e-mail: no "Log in" / "Forgot password" links, only a toast that disappears', severity: 'Minor',
    bugDescription: 'When an e-mail that already has a BHASKAR account is entered on the Organisation sign-up form and "Verify" is clicked, the server correctly refuses it (HTTP 409) but the user only gets a toast "This e-mail already has an account. Log in or reset your password." that disappears after a few seconds. The BRD (UJ-IDR-01 exception flow) requires "Log in" and "Forgot password" links for this case; none is shown next to the field.',
    impact: 'The user is told to log in or reset the password but is given no way to do it from the message; after the toast disappears nothing explains why Verify did nothing.',
    reproSteps: ['Open https://sit.bhaskardev.in/register', 'Click "Organisation – Account for your organisation"', `Enter the already registered e-mail ${acct('A').email || '<e-mail of an existing account>'} and click "Verify"`, 'Observe: only a toast appears; no "Log in" or "Forgot password" link'] }),
  TC_ORG_038: () => ({ bugTitle: 'Onboarding screens are not headed "Onboard as …" (RTM-0712)', severity: 'Minor',
    bugDescription: 'The onboarding steps for an organisation are headed "Choose your persona", "Basic user information (Startup)" and "Public Profile Details". The BRD requirement RTM-0712 (UJ-IDR-07, Full in R1) says the onboarding screens are headed "Onboard as …" with the chosen persona.',
    impact: 'Wording differs from the approved requirement; users do not see which persona they are onboarding as on Step 4.',
    reproSteps: [...REG_STEPS(), 'Read the page headings of Choose persona, Contact Card and Persona Details'] }),
  TC_ORG_046: () => ({ bugTitle: 'Pin code not found (999999): no message is shown; State becomes selectable silently', severity: 'Minor',
    bugDescription: 'On the organisation Contact Card, a pin code that does not exist (999999) is accepted without any message. The server answers "Pin code not found. Choose the state and district." (HTTP 404) but the page does not show it; the State drop-down simply becomes selectable while its hint still says "Please add your Pincode for the state to be auto-populated".',
    impact: 'Users do not notice a mistyped pin code and save a wrong pin code with a state and district chosen by hand.',
    reproSteps: [...REG_STEPS(), 'Select persona "Startup", click "Save & Continue"', 'In "Pin / Zip code of the registered / incorporated entity" type 999999 and click outside', 'Observe: no message; State is now selectable (any state can be chosen)'] }),
  TC_ORG_057: () => ({ bugTitle: 'Saved Contact Card is shown empty when it is opened again during onboarding', severity: 'Minor',
    bugDescription: 'After the organisation Contact Card was saved ("Save & Continue", PUT /api/v1/me/contact-card 200), opening it again (/register/basic-information?role=Startup, e.g. through browser history or after logging in again) shows an empty form: Year "YYYY", empty Pin code, State / District not chosen and empty PAN, although GET /api/v1/me/contact-card returns the saved values. UJ-IDR-07 step 2: the draft is saved at each step and kept.',
    impact: 'The user thinks the Contact Card was lost and has to type it again; a second save can overwrite the saved values by mistake.',
    reproSteps: [...ONB_STEPS(), 'After Step 4 opens, open https://sit.bhaskardev.in/register/basic-information?role=Startup again (or use the browser Back button after logging in again)', 'Observe: all Contact Card fields are empty'] }),
  TC_ORG_050: () => ({ bugTitle: 'Entity PAN with an invalid 4th letter (e.g. "X") gets the wrong message "This PAN belongs to an individual"', severity: 'Minor',
    bugDescription: 'On the organisation Contact Card, PAN "ABCXE1234F" is rejected with "This PAN belongs to an individual; enter the organisation\'s PAN". The 4th letter X is not a valid PAN holder type at all (valid: P individual, C company, F firm/LLP, T trust, A AOP, B BOI, H HUF, G government, J artificial juridical person, L local authority), so the message is misleading.',
    impact: 'Users are told the PAN is an individual\'s when it is simply invalid.',
    reproSteps: [...REG_STEPS(), 'Select persona "Startup", click "Save & Continue"', 'In "PAN of the registered / incorporated entity" type ABCXE1234F and click outside the field', 'Observe the message under the field'] }),
  TC_ORG_058: () => ({ bugTitle: 'Type of entity offers only 7 options instead of the 14 legal forms (BR-07-04)', severity: 'Major',
    bugDescription: 'The "Type of entity" list on the Startup persona form offers only: Private Limited Company, LLP, Registered Partnership, Sole Proprietorship, One Person Company, Not yet registered, Others. BR-07-04 requires one list of 14 legal forms (decided 11 Nov 2026, IDR-OP-69). Forms such as Public Limited Company, Section 8 company, Trust, Society and Cooperative Society (DEC-IDR-106, needed for recognition BR-14-02) cannot be chosen.',
    impact: 'Organisations of the missing legal forms must choose "Others"; the CIN / LLPIN rule and the PAN-type rule cannot be applied, reports by entity type are wrong.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" open the "Type of entity" drop-down', 'Count the options'] }),
  TC_ORG_060: () => ({ bugTitle: 'Type of entity "LLP" asks for a CIN instead of an LLPIN and accepts any value', severity: 'Major',
    bugDescription: 'When "LLP" is selected as Type of entity, the identifier field stays labelled "CIN of the registered/ incorporated entity *" and accepts any text, including a company CIN (U72900DL2021PTC123456) or "AAB1234". BR-07-04 says CIN for a company and LLPIN (format AAA-1234) for an LLP. The form was submitted with a CIN-format value for an LLP.',
    impact: 'LLPs cannot enter an LLPIN under the right label; wrong identifiers are stored for LLPs, so MCA checks and duplicate checks on LLPIN cannot work.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" select Type of entity "LLP"', 'Observe the label "CIN of the registered/ incorporated entity"', 'Type U72900DL2021PTC123456 in it', STEP4_FILL, 'Click "Save & Publish": the form is sent with no message'] }),
  TC_ORG_061: () => ({ bugTitle: 'CIN format is not validated on the Startup persona form (any text is accepted and submitted)', severity: 'Major',
    bugDescription: 'The field "CIN of the registered/ incorporated entity" accepts values that are not a CIN – lower case "u72900dl2021ptc123456", 20 or 22 characters, "AAB-1234", "U72900DL2021PTC@23456" – with no message, and "Save & Publish" sends the form. A CIN has 21 characters (L/U + 5 digits + 2-letter state + 4-digit year + 3-letter type + 6 digits). The "Ask to join an organisation" page of the same application does validate it ("A CIN has 21 characters, for example U72900KA2021PTC123456.").',
    impact: 'Invalid CINs are stored as the identity of the organisation; MCA validation, the CIN uniqueness rule (BR-07-06) and "Request to join" by CIN cannot work reliably.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" select Type of entity "Private Limited Company"', 'Type "AAB-1234" (or "U72900DL2021PTC12345") in "CIN of the registered/ incorporated entity" and click outside', STEP4_FILL, 'Click "Save & Publish": no message, the form is sent'] }),
  TC_ORG_063: () => ({ bugTitle: 'Legal name of organisation has no maximum length (400 characters accepted)', severity: 'Minor',
    bugDescription: 'The field "Legal name of organisation/ institution" has no maximum length; 400 characters were accepted and the form was sent. The sign-up Organisation Name is limited to 150 characters.',
    impact: 'Very long legal names can be stored and break the dashboard / certificate layouts.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" type 400 characters in "Legal name of organisation/ institution"', STEP4_FILL, 'Click "Save & Publish": no message'] }),
  TC_ORG_064: () => ({ bugTitle: 'Date of incorporation in the future (01-01-2030) is accepted', severity: 'Major',
    bugDescription: 'The "Date of incorporation" date picker has no maximum date and no validation; 01-01-2030 is accepted and "Save & Publish" sends the form.',
    impact: 'Wrong incorporation dates are stored; recognition eligibility (age since incorporation, BR-14-03) and certificate validity (BR-15-03) are calculated from this date.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" select Type of entity "Private Limited Company", enter a CIN, set Date of incorporation 01-01-2030', STEP4_FILL, 'Click "Save & Publish": no message, the form is sent'] }),
  TC_ORG_065: () => ({ bugTitle: 'Date of incorporation is not checked against the Year of Incorporation given on the Contact Card', severity: 'Minor',
    bugDescription: 'The Contact Card asks "Year of Incorporation / Registration / Establishment" (2021) and the Startup form asks "Date of incorporation". A date in another year (10-05-2019) is accepted without any warning, so the two values contradict each other.',
    impact: 'Inconsistent incorporation data for the same organisation; DPIIT reviewers cannot tell which value is right.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" set Date of incorporation 10-05-2019', STEP4_FILL, 'Click "Save & Publish": no warning'] }),
  TC_ORG_066: () => ({ bugTitle: 'GSTIN is not validated (format and PAN match) on the Startup persona form', severity: 'Major',
    bugDescription: 'The optional GSTIN field accepts any text – "ABCDEFGHIJKLMNO", a 14-character value, lower case, or a GSTIN whose characters 3-12 are not the entity PAN – with no message, and the form is sent. BR-SF03-08 requires the format check (15 characters; characters 3 to 12 equal the entity PAN).',
    impact: 'Invalid GSTINs are stored and sent to the entity record; the GSTN check (SF-IDR-03) and DPIIT review rely on it.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" type ABCDEFGHIJKLMNO in GSTIN', STEP4_FILL, 'Click "Save & Publish": no message, the form is sent'] }),
  TC_ORG_070: () => ({ bugTitle: 'Direct employees accepts negative and decimal numbers (-5, 1.5)', severity: 'Minor',
    bugDescription: 'The mandatory field "Direct (How many employees does your business currently have?)" accepts -5 and 1.5 with no message and the form is sent.',
    impact: 'Impossible employee counts are stored on the organisation profile and in reports.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" type -5 in "Direct" employees', STEP4_FILL.replace('Direct employees 12, ', ''), 'Click "Save & Publish": no message, the form is sent'] }),
  TC_ORG_074: () => ({ bugTitle: 'Organisation (Startup) form asks individual questions such as "Are you a professional?" and "Personal Vlog / Blog"', severity: 'Minor',
    bugDescription: 'The Startup persona form of an organisation account shows questions written for a person: "Are you a professional? *" (with "Please select Yes if you have / had a full time working experience" and a mandatory years-of-experience answer), "Possible roles for collaborations" (Co-founder, Intern, Employee …), "Personal Vlog/ Blog/ Website" and a headline / introduction about "your work experience". RTM-0738 requires one template per persona and RTM-0714 shows only the chosen persona.',
    impact: 'Organisations must answer personal questions to submit; the data stored for the organisation is meaningless.',
    reproSteps: [...ONB_STEPS(), 'Read the FUNCTIONAL DETAILS and CONTACT DETAILS sections of "Public Profile Details"'] }),
  TC_ORG_078: () => ({ bugTitle: 'Organisation persona is "Published" right after submit – it does not go to DPIIT review', severity: 'Major',
    bugDescription: 'After "Save & Publish" of the Startup persona of an organisation account, the persona status is "Published" on the dashboard and on Manage Personas, and the API returns verificationStatus NOT_REQUIRED. BR-07-10 / BR-08-08 / RTM-0150 require that every organisation persona goes to DPIIT review ("Under DPIIT review") and stays a draft until verified (RTM-0718). In the database role_master.verification_required is false for all 10 organisation personas.',
    impact: 'Unverified organisations (dummy CIN, no documents) are published at once; anyone can register as any company and appear as a published Startup.',
    reproSteps: [...ONB_STEPS(), 'On "Public Profile Details" select Type of entity "Private Limited Company", CIN U72900DL2021PTC<6 digits>', STEP4_FILL, 'Click "Save & Publish"', 'On the dashboard read the status under "Your personas": "Published" (expected "Under DPIIT review")'] }),
  TC_ORG_080: () => ({ bugTitle: 'Manage Users (invite users) is open before the organisation is verified', severity: 'Major',
    bugDescription: 'While the organisation shows "Verification: Waiting for DPIIT verification", the Entity Administrator can open Users of your organisation > Invitations, fill "Invite someone" (e-mail, role incl. Co-administrator) and "Send invitation"; the server accepted the invitation. BR-07-11 / BR-12-01 / RTM-0729: Manage Users stays locked until the organisation is verified.',
    impact: 'Unverified organisations can bring other users into the entity before DPIIT has checked it.',
    reproSteps: [...ONB_STEPS(), STEP4_FILL + ' and click "Save & Publish"', 'Account icon > "Manage Users" > tab "Invitations"', 'Enter e-mail qa.org.invitee.<n>@example.com, Role "Viewer", click "Send invitation"', 'Observe: the invitation is sent although Verification shows "Waiting for DPIIT verification"'] }),
  TC_ORG_081: () => ({ bugTitle: 'Apply for recognition and directory publishing are not locked before the organisation is verified', severity: 'Major',
    bugDescription: 'For an organisation whose verification is pending, the dashboard offers "Apply for recognition"; on /apply-for-recognition the "Apply Now" button is active and sends the user on to NSWS (www.nsws.gov.in). Manage Personas also offers "Show in directory". BR-07-11 / RTM-0718 / RTM-0729: until the organisation is verified, service applications and publishing stay locked.',
    impact: 'Unverified organisations can start a DPIIT recognition application and publish themselves in the directory.',
    reproSteps: [...ONB_STEPS(), STEP4_FILL + ' and click "Save & Publish"', 'On the dashboard click "Apply for recognition"', 'Click "Apply Now": the browser goes to www.nsws.gov.in', 'Account icon > Manage Personas: "Show in directory" is offered'] }),
  TC_ORG_082: () => ({ bugTitle: 'Entity type, CIN, legal name, date of incorporation and entity PAN stay editable after submit', severity: 'Major',
    bugDescription: 'After the Startup persona of the organisation is submitted, Account icon > Manage Personas > "Edit Startup" opens the form with "PAN of the registered / incorporated entity", "Type of entity", "CIN of the registered/ incorporated entity", "Legal name of organisation/ institution" and "Date of incorporation" all enabled. BR-07-07 / BR-26-01: saved entity type, CIN / LLPIN, legal name, incorporation date, PAN and MCA address cannot be changed.',
    impact: 'The identity of a submitted organisation can be changed by the user without DPIIT review.',
    reproSteps: [...ONB_STEPS(), STEP4_FILL + ' and click "Save & Publish"', 'Account icon > "Manage Personas" > "Edit Startup"', 'Observe that PAN is editable; click "Save and continue"', 'Observe that Type of entity, CIN, Legal name and Date of incorporation are editable'] }),
  TC_ORG_092: () => ({ bugTitle: 'Duplicate entity PAN on the Contact Card: no "Request to join", only "already used by another BHASKAR ID"', severity: 'Major',
    bugDescription: 'A second organisation account enters the PAN of an organisation that is already registered. Save & Continue is refused (HTTP 409) with "This PAN is already used by another BHASKAR ID." but no "Request to join" / "Ask to join the organisation" option is offered and the user cannot go on. BR-07-06 / BR-25-01 / RTM-0723: a duplicate CIN, LLPIN or PAN is blocked and "Request to join" is offered.',
    impact: 'A colleague of a registered organisation is stuck on the Contact Card with the organisation\'s real PAN and is not told how to join it.',
    reproSteps: [...REG_STEPS('QA Dup Organisation <n>'), 'Select persona "Startup", click "Save & Continue"', `Contact Card: Year 2021, Pin code 110001, District New Delhi, PAN ${acct('A').pan || '<PAN of an existing organisation>'} (already used by ${acct('A').id || 'another organisation'}), primary e-mail Yes`, 'Click "Save & Continue"', 'Observe the message; no "Request to join" option'] }),
  TC_ORG_094: () => ({ bugTitle: 'Duplicate CIN is not blocked: the second organisation\'s Startup profile is saved and published before the duplicate is reported', severity: 'Major',
    bugDescription: 'A second organisation account submits the Startup form with the CIN of an organisation that is already registered. The persona is created, saved and published (PUT /me/personas/Startup and /submit succeed) and only afterwards the entity update fails with the duplicate; the page shows "Your profile is saved, but this organisation\'s CIN, LLPIN or PAN is already registered on BHASKAR. Ask to join that organisation instead". BR-07-06 / BR-25-03 / RTM-0723: a duplicate CIN is blocked – nothing is saved and "Request to join" is offered.',
    impact: 'Duplicate organisation profiles are published under a CIN that belongs to another organisation; the requester also no longer has a "draft ID with no persona", which the join flow requires (BR-25-02).',
    reproSteps: [...REG_STEPS('QA Dup Organisation <n>'), 'Select persona "Startup", click "Save & Continue"', 'Contact Card: Year 2021, Pin code 110001, District New Delhi, a NEW PAN with 4th letter C, primary e-mail Yes; click "Save & Continue"', `On "Public Profile Details" select "Private Limited Company" and enter the CIN of an existing organisation: ${acct('A').cin || '<existing CIN>'} (${acct('A').id || ''})`, STEP4_FILL, 'Click "Save & Publish"', 'Observe the notice "Your profile is saved, but …" and the dashboard status "Published"'] }),
  TC_ORG_097: () => ({ bugTitle: '"Ask to join the organisation" after a duplicate CIN is refused – the second user is stuck with a duplicate published profile', severity: 'Critical',
    bugDescription: 'After the duplicate-CIN notice (TC_ORG_094) the page offers "Ask to join the organisation". Sending the join request with the CIN of the existing organisation is refused with HTTP 409 "You already belong to an organisation that has other users, personas or a recognition; a person belongs to one entity only." (toast "This person already belongs to an organisation."), because the Startup persona was already saved and published under the user\'s own new entity. A new organisation account without a persona can send the same request (TC_ORG_109), so the dead end comes from saving the profile before the duplicate check; the user cannot remove the last persona either (BR-09-01).',
    impact: 'The "Request to join" journey (UJ-IDR-25) is blocked for every user who meets the duplicate at onboarding Step 3; a duplicate organisation profile stays published.',
    reproSteps: [...REG_STEPS('QA Dup Organisation <n>'), 'Select persona "Startup", click "Save & Continue"; save the Contact Card with a new PAN', `On "Public Profile Details" use the CIN of an existing organisation (${acct('A').cin || '<existing CIN>'}), fill the other fields validly, click "Save & Publish"`,
      'In the notice click "Ask to join the organisation"', `Choose CIN, type ${acct('A').cin || '<existing CIN>'}, click "Ask to join"`, 'Observe: "This person already belongs to an organisation." – no request is created'] }),
  TC_ORG_107: () => ({ bugTitle: 'Server accepts a change of the CIN after the organisation was submitted (lock not enforced)', severity: 'Major',
    bugDescription: 'After submit, the CIN of the organisation was changed through Manage Personas > Edit Startup and "Submit"; the server accepted the change (HTTP 2xx) and the new CIN was stored. BR-07-07 says saved entity type, CIN / LLPIN, legal name, date, PAN and MCA address cannot change and the server enforces it.',
    impact: 'The identifier that makes an organisation unique (and is checked with MCA) can be replaced by the user at any time without DPIIT review.',
    reproSteps: [...ONB_STEPS(), STEP4_FILL + ' and click "Save & Publish"', 'Account icon > "Manage Personas" > "Edit Startup" > "Save and continue"', 'Change "CIN of the registered/ incorporated entity" to another CIN, click "Submit"', 'Observe: the change is saved'] }),
};
const rec = (page, r) => {
  const b = !r.pass && BUGS[r.id] ? BUGS[r.id]() : {};
  return record(page, { module: MOD, ...r, ...b, ...(r.bugExtra || {}) });
};

/** Show database rows as an HTML table in the page (evidence screenshot); highlights the given column names. */
async function showDb(page, title, sql, rows, hi = []) {
  const esc2 = (s) => String(s ?? 'NULL').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const html = `<html><body style="font-family:Arial;font-size:13px;padding:16px"><h2 style="margin:0 0 6px">${esc2(title)}</h2>
    <pre style="background:#f4f4f4;padding:8px;white-space:pre-wrap">${esc2(sql)}</pre>
    <table border="1" cellspacing="0" cellpadding="5" style="border-collapse:collapse">
    <tr>${cols.map((c) => `<th style="background:#1F3864;color:#fff">${esc2(c)}</th>`).join('')}</tr>
    ${rows.map((r) => `<tr>${cols.map((c) => `<td data-col="${esc2(c)}" style="max-width:420px;word-break:break-all">${esc2(typeof r[c] === 'object' && r[c] !== null ? JSON.stringify(r[c]) : r[c])}</td>`).join('')}</tr>`).join('')}
    </table><p style="color:#555">Read-only session (default_transaction_read_only = on), tenant bhaskar, ${new Date().toISOString()}</p></body></html>`;
  await page.setContent(html);
  return hi.map((c) => page.locator(`td[data-col="${c}"]`).first());
}
/** Read-only snapshot of one organisation user (by e-mail). */
async function dbSnapshot(email) {
  return withDb(async (db) => {
    const [u] = await db.q(`SELECT user_id, bhaskar_id, account_type, entity_name, length(entity_name) AS entity_name_len, email, mobile_number, mobile_verified, nationality, status,
      to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS created_utc FROM uam_user WHERE lower(email) = lower($1)`, [email]);
    if (!u) return { user: null };
    const members = await db.q(`SELECT entity_id, member_role, status, role_codes FROM entity_member WHERE user_id = $1`, [u.user_id]);
    const ids = members.map((m) => m.entity_id);
    const entities = ids.length ? await db.q(`SELECT entity_id, bhaskar_id, legal_name, entity_type, cin_llpin, pan, gstin, to_char(date_of_incorporation, 'YYYY-MM-DD') AS date_of_incorporation,
      verification_status, mca_source, show_in_directory, status FROM entity WHERE entity_id = ANY($1)`, [ids]) : [];
    const personas = await db.q(`SELECT r.role_code, r.role_group, r.verification_required, up.entity_id, up.status, up.verification_status, up.completion_pct,
      to_char(up.published_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS published_utc, up.show_in_directory FROM user_persona up JOIN role_master r ON r.role_id = up.role_id WHERE up.user_id = $1`, [u.user_id]);
    const [cc] = await db.q(`SELECT year_of_incorporation, country_of_residence_id, pincode, pin_found, district_code, pan, pan_status, is_primary, status,
      to_char(submitted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS submitted_utc FROM contact_card WHERE user_id = $1`, [u.user_id]);
    const docs = await db.q(`SELECT document_id, owner_type, owner_id, document_type, audience, current_version, to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS created_utc
      FROM doc_document WHERE uploaded_by = $1 OR owner_id = ANY($2) ORDER BY created_at`, [u.user_id, [String(u.user_id), ...ids.map(String)]]);
    const consents = await db.q(`SELECT purpose, notice_version, action, to_char(recorded_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS recorded_utc FROM idr_consent WHERE user_id = $1 ORDER BY recorded_at`, [u.user_id]);
    const profiles = await db.q(`SELECT r.role_code, pp.data->'roleDetails'->>'cin' AS profile_cin, pp.data->'roleDetails'->>'legalName' AS profile_legal_name FROM persona_profile pp
      JOIN user_persona up ON up.user_persona_id = pp.user_persona_id JOIN role_master r ON r.role_id = up.role_id WHERE up.user_id = $1`, [u.user_id]);
    const orgRoles = await db.q(`SELECT role_code, verification_required FROM role_master WHERE role_group = 'Organization' ORDER BY display_order`);
    return { user: u, members, entities, personas, cc: cc || null, docs, consents, profiles, orgRoles };
  });
}
const cinCount = (cin) => withDb((db) => db.q(`SELECT count(*)::int AS n FROM entity WHERE cin_llpin = $1`, [cin]).then((r) => r[0].n));

// ==================================================================================================
test.describe.configure({ mode: 'default' });

test.describe('Sign-up – account type Organisation (form rules, no account created)', () => {
  test('TC_ORG_001 account type Organisation', async ({ page }) => {
    await page.goto(U.reg); await page.waitForLoadState('networkidle');
    const before = await R.indRadio(page).getAttribute('aria-checked');
    await R.orgRadio(page).click(); await page.waitForTimeout(400);
    const labels = (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').replace(/\s*\*\s*$/, '').trim());
    const org = await R.orgRadio(page).getAttribute('aria-checked'); const ind = await R.indRadio(page).getAttribute('aria-checked');
    const need = ['Organisation Name', 'Email ID', 'Phone Number', 'Password', 'Confirm Password', 'I Agree to Terms & Conditions'];
    const missing = need.filter((n) => !labels.some((l) => l.startsWith(n)));
    const extra = ['First Name', 'Middle Name', 'Last Name'].filter((n) => labels.some((l) => l.startsWith(n)));
    const pass = before === 'true' && org === 'true' && ind === 'false' && !missing.length && !extra.length;
    await rec(page, reg({ id: 'TC_ORG_001', title: 'Account type "Organisation" shows the organisation sign-up fields', type: 'Positive', priority: 'High',
      pre: 'Browser on https://sit.bhaskardev.in/register (not logged in).', data: 'Account Type: Organisation',
      steps: ['Open https://sit.bhaskardev.in/register', 'Note the default account type', 'Click the card "Organisation – Account for your organisation"'],
      expected: 'Individual is selected by default. After clicking Organisation only Organisation is selected and the form shows Organisation Name, Email ID, Phone Number, Password, Confirm Password and the Terms & Conditions tick box; First / Middle / Last Name are hidden (BR-01-01).',
      actual: `Default Individual selected: ${before === 'true'}. After click Organisation aria-checked=${org}, Individual=${ind}. Fields: ${labels.join(' | ')}.${missing.length ? ' Missing: ' + missing.join(', ') + '.' : ''}${extra.length ? ' Still shown: ' + extra.join(', ') + '.' : ''}`,
      pass, severity: 'Major', mark: [R.types(page), R.org(page)], markLabel: pass ? 'Organisation selected – organisation fields shown' : 'wrong fields for Organisation' }));
  });

  test('TC_ORG_002 switching account type keeps typed data', async ({ page }) => {
    await openOrg(page);
    await R.org(page).fill('Acme Robotics Private Limited'); await R.email(page).fill('keep.me@example.com');
    await R.indRadio(page).click(); await page.waitForTimeout(400);
    const indLabels = (await page.locator('form label').allInnerTexts()).join(' | ');
    const namesShown = /First Name/.test(indLabels) && /Last Name/.test(indLabels) && !/Organisation Name/.test(indLabels);
    await R.orgRadio(page).click(); await page.waitForTimeout(400);
    const orgVal = await R.org(page).inputValue(); const emailVal = await R.email(page).inputValue();
    const pass = namesShown && orgVal === 'Acme Robotics Private Limited' && emailVal === 'keep.me@example.com';
    await rec(page, reg({ id: 'TC_ORG_002', title: 'Switching Organisation → Individual → Organisation keeps the typed Organisation Name and e-mail', type: 'Positive', priority: 'Medium',
      data: 'Organisation Name "Acme Robotics Private Limited", e-mail keep.me@example.com',
      steps: ['Select Organisation and type the data', 'Click "Individual"', 'Click "Organisation" again'],
      expected: 'Individual shows First / Middle / Last Name instead of Organisation Name; back on Organisation the typed Organisation Name and e-mail are still there.',
      actual: `Individual shows name fields: ${namesShown}. Back on Organisation: Organisation Name "${orgVal}", e-mail "${emailVal}".`,
      pass, severity: 'Minor', mark: [R.org(page), R.email(page)], markLabel: pass ? 'typed data kept after switching' : 'typed data lost' }));
  });

  test('TC_ORG_003 submit disabled on empty form', async ({ page }) => {
    await openOrg(page);
    for (const f of [R.org, R.email, R.phone, R.pw, R.cpw]) { await f(page).click(); await f(page).blur(); }
    const disabled = await R.submit(page).isDisabled();
    const calls = await blockWrites(page);
    await page.keyboard.press('Enter'); await page.waitForTimeout(800); // try to submit with Enter from the last field
    const pass = disabled && !calls.some((c) => /registration$/.test(c));
    await rec(page, reg({ id: 'TC_ORG_003', title: 'Empty Organisation form cannot be submitted', type: 'Negative', priority: 'High', data: 'All fields empty',
      steps: ['Select Organisation', 'Click into each field and leave it empty', 'Try to click "Create Your BHASKAR Account →"'],
      expected: '"Create Your BHASKAR Account" stays disabled until all mandatory fields are valid and both OTPs are verified (BR-01-06); no registration request is sent.',
      actual: `Submit disabled: ${disabled}. Registration request sent: ${calls.some((c) => /registration$/.test(c))}. (No inline "required" message is shown for an empty field that was only touched.)`,
      pass, severity: 'Major', mark: [R.submit(page)], markLabel: pass ? 'submit disabled on empty form' : 'submit possible on empty form' }));
  });

  test('TC_ORG_004 organisation name valid values', async ({ page }) => {
    const vals = ['AB', "O'Neil & Sons (India) Pvt. Ltd.", 'Tech-Labs 2.0, India', 'Z'.repeat(150)];
    const out = [];
    for (const v of vals) {
      await openOrg(page); await R.org(page).fill(v); await R.org(page).blur(); await page.waitForTimeout(300);
      const got = await R.org(page).inputValue(); const m = await msgIn(R.box(R.org(page)));
      out.push({ v, ok: got === v && !m.length, got, m });
    }
    const pass = out.every((o) => o.ok);
    await rec(page, reg({ id: 'TC_ORG_004', title: 'Organisation Name accepts 2 to 150 characters with letters, digits and . , & \' ( ) -', type: 'Positive', priority: 'High',
      data: vals.map((v) => (v.length > 40 ? `"Z" x ${v.length}` : `"${v}"`)).join('; '),
      steps: ['Select Organisation', 'Type each value in Organisation Name', 'Click outside the field'],
      expected: 'Each value is kept exactly as typed and no message is shown (boundaries 2 and 150 characters included).',
      actual: out.map((o) => `${o.v.length > 40 ? 'Z x ' + o.v.length : '"' + o.v + '"'} → ${o.ok ? 'kept, no message' : `value "${o.got.slice(0, 40)}" (${o.got.length}), message "${o.m.join(' / ')}"`}`).join('; '),
      pass, severity: 'Major', mark: [R.org(page)], markLabel: pass ? 'valid organisation names accepted' : 'valid name rejected' }));
  });

  test('TC_ORG_005 organisation name too short', async ({ page }) => {
    await openOrg(page); await R.org(page).fill('A'); await R.org(page).blur(); await page.waitForTimeout(300);
    const m = (await msgIn(R.box(R.org(page)))).join(' / ');
    const pass = /must be 2-150 characters/.test(m) && await R.submit(page).isDisabled();
    await rec(page, reg({ id: 'TC_ORG_005', title: 'Organisation Name with 1 character is rejected', type: 'Negative', priority: 'High', data: 'Organisation Name "A"',
      steps: ['Select Organisation', 'Type "A" in Organisation Name', 'Click outside the field'],
      expected: 'Message "Organisation name must be 2-150 characters." under the field; submit stays disabled.',
      actual: m ? `Message: "${m}".` : 'No message shown.', pass, severity: 'Minor', mark: [R.box(R.org(page))], markLabel: pass ? 'minimum length enforced' : 'no minimum length check' }));
  });

  test('TC_ORG_006 organisation name over 150 characters', async ({ page }) => {
    await openOrg(page); await R.org(page).fill('Q'.repeat(160)); await R.org(page).blur(); await page.waitForTimeout(300);
    const len = (await R.org(page).inputValue()).length;
    await R.org(page).pressSequentially('XYZ'); const len2 = (await R.org(page).inputValue()).length;
    const pass = len <= 150 && len2 <= 150;
    await rec(page, reg({ id: 'TC_ORG_006', title: 'Organisation Name longer than 150 characters is cut at 150', type: 'Negative', priority: 'Medium', data: '"Q" x 160, then type "XYZ"',
      steps: ['Select Organisation', 'Paste 160 characters in Organisation Name', 'Type 3 more characters'],
      expected: 'The field keeps at most 150 characters.', actual: `Field kept ${len} characters after paste and ${len2} after typing more.`,
      pass, severity: 'Minor', mark: [R.org(page)], markLabel: pass ? 'limited to 150 characters' : 'no maximum length' }));
  });

  test('TC_ORG_007 organisation name spaces only', async ({ page }) => {
    await openOrg(page); await R.org(page).fill('     '); await R.org(page).blur(); await page.waitForTimeout(300);
    const m = (await msgIn(R.box(R.org(page)))).join(' / ');
    const pass = /Please enter your organisation name/.test(m);
    await rec(page, reg({ id: 'TC_ORG_007', title: 'Organisation Name with spaces only is rejected', type: 'Negative', priority: 'High', data: '5 spaces',
      steps: ['Select Organisation', 'Type 5 spaces in Organisation Name', 'Click outside the field'],
      expected: 'Message "Please enter your organisation name." and submit stays disabled.', actual: m ? `Message: "${m}".` : 'No message shown.',
      pass, severity: 'Major', mark: [R.box(R.org(page))], markLabel: pass ? 'spaces-only name rejected' : 'spaces-only name accepted' }));
  });

  test('TC_ORG_008 organisation name special characters and script', async ({ page }) => {
    let alerted = false; page.on('dialog', async (d) => { alerted = true; await d.dismiss(); });
    await openOrg(page); await R.org(page).pressSequentially('Acme@#$%Labs!'); const v1 = await R.org(page).inputValue();
    await R.org(page).fill(''); await R.org(page).pressSequentially('<script>alert(1)</script>'); await R.org(page).blur(); const v2 = await R.org(page).inputValue();
    const pass = !/[@#$%!]/.test(v1) && !/[<>]/.test(v2) && !alerted;
    await rec(page, reg({ id: 'TC_ORG_008', title: 'Organisation Name blocks special characters and script tags', type: 'Negative', priority: 'High', data: '"Acme@#$%Labs!" and "<script>alert(1)</script>"',
      steps: ['Select Organisation', 'Type "Acme@#$%Labs!" in Organisation Name', 'Clear it and type "<script>alert(1)</script>"'],
      expected: 'Characters @ # $ % ! < > are not accepted; no script runs.', actual: `Kept "${v1}" and "${v2}"; alert fired: ${alerted}.`,
      pass, severity: 'Critical', mark: [R.org(page)], markLabel: pass ? 'special characters blocked' : 'special characters / tags accepted' }));
  });

  test('TC_ORG_009 organisation name without letters', async ({ page }) => {
    const out = [];
    for (const v of ['12345', '&&& ...']) {
      await openOrg(page); await R.org(page).fill(v); await R.org(page).blur(); await page.waitForTimeout(300);
      out.push({ v, got: await R.org(page).inputValue(), m: (await msgIn(R.box(R.org(page)))).join(' / ') });
    }
    const pass = out.every((o) => o.m || !o.got.trim());
    await rec(page, reg({ id: 'TC_ORG_009', title: 'Organisation Name made only of digits or punctuation is rejected', type: 'Negative', priority: 'Medium', data: '"12345"; "&&& ..."',
      steps: ['Select Organisation', 'Type "12345" in Organisation Name and click outside', 'Repeat with "&&& ..."'],
      expected: 'A name must contain at least one letter: a validation message is shown and the value cannot be submitted.',
      actual: out.map((o) => `"${o.v}" → kept "${o.got}", ${o.m ? 'message "' + o.m + '"' : 'no message'}`).join('; '),
      pass, severity: 'Minor', mark: [R.org(page)], markLabel: pass ? 'name without letters rejected' : 'name without letters accepted ("&&& ...")' }));
  });

  test('TC_ORG_010 organisation name in non-Latin script', async ({ page }) => {
    await openOrg(page); await R.org(page).pressSequentially('अक्मे लैब्स'); await R.org(page).blur(); await page.waitForTimeout(300);
    const got = await R.org(page).inputValue(); const m = (await msgIn(R.box(R.org(page)))).join(' / ');
    const pass = !/[ऀ-ॿ]/.test(got) && !!m;
    await rec(page, reg({ id: 'TC_ORG_010', title: 'Organisation Name in Devanagari script is not accepted (English letters only)', type: 'Negative', priority: 'Low', data: '"अक्मे लैब्स"',
      steps: ['Select Organisation', 'Type "अक्मे लैब्स" in Organisation Name', 'Click outside the field'],
      expected: 'Only English letters, digits and . , & \' ( ) - are accepted; the user gets a message instead of an empty value being submitted.',
      actual: `Devanagari characters removed while typing; value "${got}"; message "${m || 'none'}".`,
      remarks: 'BRD does not state the allowed character set for the organisation / entity name – BA to confirm whether Hindi or regional-script names (trusts, societies) must be allowed.',
      pass, severity: 'Minor', mark: [R.box(R.org(page))], markLabel: pass ? 'non-Latin script blocked with message' : 'non-Latin input not handled' }));
  });

  test('TC_ORG_011 invalid e-mail formats', async ({ page }) => {
    const bad = ['abc', 'abc@', 'abc@com', 'abc@@x.com', '@example.com', 'abc@example'];
    const out = [];
    for (const e of bad) {
      await openOrg(page); await R.email(page).fill(e); await R.email(page).blur(); await page.waitForTimeout(300);
      out.push({ e, en: await R.eVerify(page).isEnabled(), m: (await msgIn(R.box(R.email(page)))).join(' / ') });
    }
    const pass = out.every((o) => !o.en && /Email address is invalid/.test(o.m));
    await rec(page, reg({ id: 'TC_ORG_011', title: 'Invalid e-mail formats show "Email address is invalid." and cannot be verified', type: 'Negative', priority: 'High', data: bad.join(', '),
      steps: ['Select Organisation', 'Type each invalid e-mail in Email ID', 'Click outside; check the "Verify" button'],
      expected: '"Email address is invalid." under the field and "Verify" stays disabled for every value.',
      actual: out.map((o) => `${o.e}: Verify ${o.en ? 'ENABLED' : 'disabled'}, "${o.m || 'no message'}"`).join('; '),
      pass, severity: 'Major', mark: [R.box(R.email(page))], markLabel: pass ? 'invalid e-mail rejected' : 'invalid e-mail accepted' }));
  });

  test('TC_ORG_012 e-mail OTP sent for a new e-mail', async ({ page }) => {
    await openOrg(page); const email = `qa.org.otp.${Date.now()}@example.com`;
    await R.email(page).fill(email);
    await otpWait(page);
    const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/email/otp')), R.eVerify(page).click()]);
    await page.waitForTimeout(1200);
    const boxes = await R.otp(page).count(); const txt = await page.locator('form').innerText();
    const pass = resp.status() === 202 && boxes === 6 && /Code sent/.test(txt) && /Resend Code/.test(txt);
    await rec(page, reg({ id: 'TC_ORG_012', title: 'Verify sends a 6-digit e-mail OTP for a new e-mail', type: 'Positive', priority: 'High', data: email,
      steps: ['Select Organisation', 'Enter a new e-mail', 'Click "Verify"'],
      expected: 'OTP request accepted (HTTP 202), six OTP boxes, "Code sent" and a resend timer (BR-01-03: 6 digits, resend after 30 s).',
      actual: `HTTP ${resp.status()} ${(await resp.text()).slice(0, 80)}; ${boxes} OTP boxes; "Code sent": ${/Code sent/.test(txt)}; resend timer: ${/Resend Code/.test(txt)}.`,
      pass, severity: 'Critical', mark: [R.box(R.email(page))], markLabel: pass ? 'OTP sent, 6 boxes shown' : 'OTP not sent' }));
  });

  test('TC_ORG_013 wrong e-mail OTP', async ({ page }) => {
    await openOrg(page); const email = `qa.org.otp.${Date.now()}@example.com`;
    await R.email(page).fill(email); await otpWait(page); await R.eVerify(page).click();
    await enterOtp(page, '123456');
    const body = await page.locator('body').innerText();
    const msgs = [...new Set(body.split('\n').map((s) => s.trim()).filter((l) => /not correct|incorrect/i.test(l)))];
    const verified = /Email verified successfully/.test(body);
    const pass = !verified && msgs.length === 1;
    await rec(page, reg({ id: 'TC_ORG_013', title: 'Wrong e-mail OTP is refused with one clear message showing attempts left', type: 'Negative', priority: 'Medium', data: `${email}; OTP 123456`,
      steps: ['Select Organisation', 'Enter a new e-mail and click "Verify"', 'Enter 123456 in the OTP boxes'],
      expected: 'E-mail not verified; one message with the attempts left (UJ-IDR-01: "Wrong OTP shows attempts left").',
      actual: `Verified: ${verified}. Messages shown (${msgs.length}): ${msgs.map((m) => '"' + m + '"').join(' and ')}.`,
      pass, severity: 'Minor', mark: msgs.map((m) => page.getByText(m, { exact: true }).first()), markLabel: pass ? 'wrong OTP refused' : 'two different messages for one wrong OTP',
      remarks: 'Same behaviour on the Individual sign-up form (TC_REG_023).' }));
  });

  test('TC_ORG_014 e-mail maximum length', async ({ page }) => {
    await openOrg(page); const long = 'a'.repeat(110) + '@example.com';
    await R.email(page).fill(long); await R.email(page).blur(); await page.waitForTimeout(300);
    const got = await R.email(page).inputValue(); const m = (await msgIn(R.box(R.email(page)))).join(' / ');
    const pass = got.length <= 100 && !(await R.eVerify(page).isEnabled());
    await rec(page, reg({ id: 'TC_ORG_014', title: 'E-mail longer than 100 characters is not accepted', type: 'Negative', priority: 'Low', data: `"a" x 110 + "@example.com" (${long.length} characters)`,
      steps: ['Select Organisation', 'Paste the 122-character e-mail in Email ID', 'Click outside'],
      expected: 'The field keeps at most 100 characters and the value cannot be verified.', actual: `Field kept ${got.length} characters; message "${m || 'none'}"; Verify enabled: ${await R.eVerify(page).isEnabled()}.`,
      pass, severity: 'Minor', mark: [R.box(R.email(page))], markLabel: pass ? 'e-mail limited to 100 characters' : 'no e-mail length limit' }));
  });

  test('TC_ORG_015 invalid mobile numbers', async ({ page }) => {
    const bad = [['12345', /must be 10 digits long/], ['987654321', /must be 10 digits long/], ['0123456789', /must start with 6, 7, 8 or 9/], ['5123456789', /must start with 6, 7, 8 or 9/]];
    const out = [];
    for (const [v, re] of bad) {
      await openOrg(page); await R.phone(page).pressSequentially(v); await R.phone(page).blur(); await page.waitForTimeout(300);
      const m = (await msgIn(R.box(R.phone(page)))).join(' / ');
      out.push({ v, en: await R.pVerify(page).isEnabled(), m, ok: re.test(m) });
    }
    const pass = out.every((o) => !o.en && o.ok);
    await rec(page, reg({ id: 'TC_ORG_015', title: 'Mobile number shorter than 10 digits or starting with 0-5 is rejected', type: 'Negative', priority: 'High', data: bad.map((b) => b[0]).join(', '),
      steps: ['Select Organisation', 'Type each number in Phone Number', 'Click outside; check "Verify"'],
      expected: '"Mobile number must be 10 digits long." for short numbers, "Mobile number must start with 6, 7, 8 or 9." for 0-5; "Verify" disabled.',
      actual: out.map((o) => `${o.v}: Verify ${o.en ? 'ENABLED' : 'disabled'}, "${o.m || 'no message'}"`).join('; '),
      pass, severity: 'Major', mark: [R.box(R.phone(page))], markLabel: pass ? 'invalid mobile rejected' : 'invalid mobile accepted' }));
  });

  test('TC_ORG_016 mobile letters, symbols and 11 digits', async ({ page }) => {
    await openOrg(page); await R.phone(page).pressSequentially('98ab@#76c5'); const v1 = await R.phone(page).inputValue();
    await R.phone(page).fill(''); await R.phone(page).pressSequentially('98765432101'); const v2 = await R.phone(page).inputValue();
    const pass = /^\d*$/.test(v1) && v2.length === 10;
    await rec(page, reg({ id: 'TC_ORG_016', title: 'Mobile number keeps digits only and at most 10 digits', type: 'Negative', priority: 'Medium', data: '"98ab@#76c5"; "98765432101"',
      steps: ['Select Organisation', 'Type "98ab@#76c5" in Phone Number', 'Clear it and type "98765432101"'],
      expected: 'Letters and symbols are not accepted; the 11th digit is not accepted.', actual: `Kept "${v1}" and "${v2}".`,
      pass, severity: 'Minor', mark: [R.phone(page)], markLabel: pass ? 'digits only, max 10' : 'non-digits or 11 digits kept' }));
  });

  test('TC_ORG_017 valid mobile numbers enable Verify', async ({ page }) => {
    const out = [];
    for (const v of ['6123456789', '7012345678', '8123456789', '9876543210']) {
      await openOrg(page); await R.phone(page).pressSequentially(v); await R.phone(page).blur(); await page.waitForTimeout(300);
      out.push({ v, en: await R.pVerify(page).isEnabled(), m: (await msgIn(R.box(R.phone(page)))).join(' / ') });
    }
    const pass = out.every((o) => o.en && !o.m);
    await rec(page, reg({ id: 'TC_ORG_017', title: 'Valid 10-digit mobile numbers starting with 6, 7, 8 or 9 are accepted', type: 'Positive', priority: 'Medium', data: out.map((o) => o.v).join(', '),
      steps: ['Select Organisation', 'Type each number in Phone Number', 'Check "Verify"'],
      expected: 'No message; "Verify" becomes active for each number.', actual: out.map((o) => `${o.v}: Verify ${o.en ? 'enabled' : 'DISABLED'}${o.m ? ', "' + o.m + '"' : ''}`).join('; '),
      pass, severity: 'Major', mark: [R.box(R.phone(page))], markLabel: pass ? 'valid mobile accepted' : 'valid mobile rejected' }));
  });

  test('TC_ORG_018 weak passwords', async ({ page }) => {
    const weak = ['abc', 'abcdefgh', 'ABCDEFGH1', 'Abcdefgh1', 'Abc@1', 'abcdefg@1'];
    const out = [];
    for (const v of weak) {
      await openOrg(page); await R.pw(page).fill(v); await R.pw(page).blur(); await page.waitForTimeout(300);
      out.push({ v, m: (await msgIn(R.box(R.pw(page)))).join(' / ') });
    }
    const pass = out.every((o) => /Password must be 8-16 characters long/.test(o.m));
    await rec(page, reg({ id: 'TC_ORG_018', title: 'Weak passwords show the password rule', type: 'Negative', priority: 'High', data: weak.join(', '),
      steps: ['Select Organisation', 'Type each weak password in Password', 'Click outside'],
      expected: '"Password must be 8-16 characters long, with at least one uppercase letter, one lowercase letter, one digit and one special character, and must not contain spaces." for each value.',
      actual: out.map((o) => `${o.v}: ${o.m ? 'rule shown' : 'NO message'}`).join('; '),
      pass, severity: 'Major', mark: [R.box(R.pw(page))], markLabel: pass ? 'password rule shown' : 'weak password accepted' }));
  });

  test('TC_ORG_019 password with space and over 16 characters', async ({ page }) => {
    await openOrg(page); await R.pw(page).pressSequentially('Qa@Test 2026'); await R.pw(page).blur();
    const v1 = await R.pw(page).inputValue(); const m1 = (await msgIn(R.box(R.pw(page)))).join(' / ');
    await R.pw(page).fill(''); await R.pw(page).pressSequentially('Qa@Test2026abcdefXYZ'); const v2 = await R.pw(page).inputValue();
    const pass = (!v1.includes(' ') || /must not contain spaces/.test(m1)) && v2.length <= 16;
    await rec(page, reg({ id: 'TC_ORG_019', title: 'Password cannot contain a space and is limited to 16 characters', type: 'Negative', priority: 'Medium', data: '"Qa@Test 2026"; 20-character password',
      steps: ['Select Organisation', 'Type "Qa@Test 2026" in Password', 'Clear it and type a 20-character password'],
      expected: 'The space is not accepted (or the rule message is shown); the field keeps at most 16 characters.',
      actual: `"Qa@Test 2026" → value has a space: ${v1.includes(' ')} (length ${v1.length}), message "${m1 || 'none'}"; 20 characters → kept ${v2.length}.`,
      pass, severity: 'Major', mark: [R.box(R.pw(page))], markLabel: pass ? 'space blocked, max 16' : 'password rule not enforced' }));
  });

  test('TC_ORG_020 strong password and matching confirmation', async ({ page }) => {
    await openOrg(page); await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const m = [...(await msgIn(R.box(R.pw(page)))), ...(await msgIn(R.box(R.cpw(page))))].join(' / ');
    const pass = !m;
    await rec(page, reg({ id: 'TC_ORG_020', title: 'Strong password with matching Confirm Password is accepted', type: 'Positive', priority: 'High', data: '12-character password with upper, lower, digit and special character (test password, not shown)',
      steps: ['Select Organisation', 'Type the password in Password and Confirm Password', 'Click outside'],
      expected: 'No message under Password or Confirm Password.', actual: m ? `Messages: ${m}` : 'No message shown.',
      pass, severity: 'Major', mark: [R.box(R.pw(page)), R.box(R.cpw(page))], markLabel: pass ? 'strong password accepted' : 'valid password rejected' }));
  });

  test('TC_ORG_021 confirm password mismatch', async ({ page }) => {
    await openOrg(page); await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW + 'z'); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const m = (await msgIn(R.box(R.cpw(page)))).join(' / ');
    const pass = /Passwords do not match/.test(m) && await R.submit(page).isDisabled();
    await rec(page, reg({ id: 'TC_ORG_021', title: 'Confirm Password different from Password is rejected', type: 'Negative', priority: 'High', data: 'Confirm Password = Password + "z"',
      steps: ['Select Organisation', 'Type a valid password', 'Type a different value in Confirm Password', 'Click outside'],
      expected: '"Passwords do not match." under Confirm Password; submit disabled.', actual: `Message "${m || 'none'}"; submit disabled: ${await R.submit(page).isDisabled()}.`,
      pass, severity: 'Major', mark: [R.box(R.cpw(page))], markLabel: pass ? 'mismatch detected' : 'no mismatch message' }));
  });

  test('TC_ORG_108 password containing the organisation name', async ({ page }) => {
    await openOrg(page); await R.org(page).fill('Sunrise Robotics'); await R.email(page).fill('ops.team@example.com');
    const out = [];
    for (const v of ['Sunrise@2026', 'Robotics#2026', 'OpsTeam@2026x']) {
      await R.pw(page).fill(v); await R.cpw(page).fill(v); await R.cpw(page).blur(); await page.waitForTimeout(300);
      out.push({ v, m: (await R.box(R.pw(page)).innerText()).split('\n').map((x) => x.trim()).filter((x) => /must not contain/i.test(x)).join(' / ') });
    }
    await R.pw(page).fill('Kx@Mobile2026'); await R.cpw(page).fill('Kx@Mobile2026'); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const okMsg = (await R.box(R.pw(page)).innerText()).split('\n').filter((x) => /must not contain/i.test(x)).join(' / ');
    const pass = /must not contain your name/i.test(out[0].m) && /must not contain your name/i.test(out[1].m) && !okMsg;
    await rec(page, reg({ id: 'TC_ORG_108', title: 'Password that contains a word of the organisation name is rejected', type: 'Negative', priority: 'Medium',
      data: 'Organisation Name "Sunrise Robotics", e-mail ops.team@example.com; passwords Sunrise@2026, Robotics#2026, OpsTeam@2026x, then Kx@Mobile2026',
      steps: ['Select Organisation', 'Type the Organisation Name and e-mail', 'Type each password in Password and Confirm Password'],
      expected: '"Password must not contain your name, e-mail or mobile number." for a password with "Sunrise" or "Robotics"; no message for a password without them.',
      actual: out.map((o) => `${o.v}: "${o.m || 'no message'}"`).join('; ') + `; Kx@Mobile2026: "${okMsg || 'no message'}".`,
      remarks: 'Rule not written in the BRD (BR-01-06 only says valid fields); SIT enforces it after both password fields are filled.',
      pass, severity: 'Major', mark: [R.box(R.pw(page))], markLabel: pass ? 'password with the name rejected' : 'password with the name accepted' }));
  });

  test('TC_ORG_022 show and hide password', async ({ page }) => {
    await openOrg(page); await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW);
    const eyes = page.locator('form').getByRole('button', { name: 'Show password' });
    await eyes.nth(0).click(); await eyes.nth(0).click().catch(() => {});
    await page.waitForTimeout(200);
    const t1 = await R.pw(page).getAttribute('type'); const t2 = await R.cpw(page).getAttribute('type');
    const hide = await page.locator('form').getByRole('button', { name: 'Hide password' }).count();
    await page.locator('form').getByRole('button', { name: 'Hide password' }).first().click();
    const t3 = await R.pw(page).getAttribute('type');
    const pass = t1 === 'text' && t2 === 'text' && hide === 2 && t3 === 'password';
    await rec(page, reg({ id: 'TC_ORG_022', title: 'Eye icon shows and hides Password and Confirm Password', type: 'Positive', priority: 'Low', data: 'Test password',
      steps: ['Select Organisation', 'Type a password in both fields', 'Click both eye icons', 'Click the Password eye icon again'],
      expected: 'Both fields switch to plain text and the icons read "Hide password"; clicking again masks the password.',
      actual: `After showing: Password type=${t1}, Confirm type=${t2}, "Hide password" buttons=${hide}; after hiding Password type=${t3}.`,
      pass, severity: 'Minor', mark: [R.box(R.pw(page)), R.box(R.cpw(page))], markLabel: pass ? 'show / hide works' : 'eye icon does not work' }));
  });

  test('TC_ORG_023 terms not accepted blocks submit', async ({ page }) => {
    await openOrg(page);
    const disabledUnticked = await R.submit(page).isDisabled();
    const box = R.terms(page);
    const required = await box.evaluate((e) => e.required || e.getAttribute('aria-required') === 'true');
    await box.check({ force: true }); const checked = await box.isChecked(); await box.uncheck({ force: true });
    const pass = disabledUnticked && checked && !(await box.isChecked()) && await R.submit(page).isDisabled();
    await rec(page, reg({ id: 'TC_ORG_023', title: '"I Agree to Terms & Conditions" can be ticked and unticked; unticked keeps submit disabled', type: 'Negative', priority: 'High', data: 'Tick box ticked, then unticked',
      steps: ['Select Organisation', 'Tick "I Agree to Terms & Conditions"', 'Untick it', 'Check "Create Your BHASKAR Account"'],
      expected: 'The tick box works; with the box unticked the submit button stays disabled (BR-01-07 terms acceptance is mandatory). The full check with verified e-mail and mobile is TC_ORG_028.',
      actual: `Box ticked: ${checked}; unticked again; submit disabled: ${await R.submit(page).isDisabled()}; required attribute: ${required}.`,
      pass, severity: 'Major', mark: [R.terms(page).locator('xpath=..'), R.submit(page)], markLabel: pass ? 'terms tick box works' : 'terms not enforced' }));
  });

  test('TC_ORG_024 terms and conditions link', async ({ page }) => {
    await openOrg(page); await R.org(page).fill('QA Terms Check Pvt Ltd');
    const link = page.getByRole('link', { name: 'Terms & Conditions' });
    const href = await link.getAttribute('href'); const target = await link.getAttribute('target');
    const [popup] = await Promise.all([page.context().waitForEvent('page', { timeout: 4000 }).catch(() => null), link.click()]);
    const tgt = popup || page; await tgt.waitForLoadState('load').catch(() => {}); await tgt.waitForTimeout(1500);
    await tgt.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
    const title = await tgt.title(); const hLoc = tgt.locator('h1, h2').filter({ hasText: /privacy|term/i }).first();
    const heading = (await hLoc.innerText({ timeout: 3000 }).catch(() => tgt.locator('h1').first().innerText({ timeout: 3000 }).catch(() => ''))).trim();
    const isTerms = /term/i.test(title + ' ' + heading);
    const ppText = (await tgt.getByText(/This Privacy Policy is/).first().innerText().catch(() => '')).slice(0, 90);
    const pass = isTerms && !!popup;
    await rec(tgt, reg({ id: 'TC_ORG_024', title: '"Terms & Conditions" link opens the Terms & Conditions in a new tab', type: 'Positive', priority: 'High', data: 'Organisation Name "QA Terms Check Pvt Ltd" typed first',
      steps: ['Select Organisation', 'Type an Organisation Name', 'Click the link "Terms & Conditions"'],
      expected: 'The Terms & Conditions open in a new tab, so the half-filled form is not lost.',
      actual: `Link href="${href}", target="${target || 'none'}". Opened "${title}" (first section: "${ppText}…") ${popup ? 'in a new tab' : 'in the SAME tab – the typed form data is lost'}.${isTerms ? '' : ' The page is the Privacy Policy, not Terms & Conditions.'}`,
      pass, severity: 'Major', remarks: 'Same defect on the Individual sign-up form (TC_REG_009).',
      mark: [tgt.getByText(/This Privacy Policy is/).first().locator('xpath=..'), tgt.getByText('Purpose', { exact: true }).first()], markLabel: isTerms ? 'opened in the same tab' : 'T&C link opened the Privacy Policy in the same tab' }));
  });

  test('TC_ORG_025 log in link', async ({ page }) => {
    await openOrg(page);
    await page.getByRole('button', { name: 'Log in' }).click(); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1000);
    const host = new URL(page.url()).host; const title = await page.title();
    const pass = host === 'auth-sit.bhaskardev.in' && await page.locator('#kc-login').count() > 0;
    await rec(page, reg({ id: 'TC_ORG_025', title: '"Already have a BHASKAR ID? Log in" opens the BHASKAR log-in page', type: 'Positive', priority: 'Medium', data: 'N/A',
      steps: ['Select Organisation', 'Click "Log in" under the form'], expected: 'The Keycloak log-in page of SIT opens (auth-sit.bhaskardev.in).',
      actual: `Opened "${title}" on ${host}; log-in button present: ${await page.locator('#kc-login').count() > 0}.`,
      pass, severity: 'Minor', mark: [page.locator('#kc-login')], markLabel: pass ? 'log-in page opened' : 'wrong page' }));
  });
});

// ==================================================================================================
test.describe('Sign-up end to end – account A (Organisation)', () => {
  test('TC_ORG_026-030 register organisation account A', async ({ page }) => {
    test.setTimeout(180_000);
    const ts = Date.now(); const name = `QA Org Alpha ${String(ts).slice(-6)}`; const email = `qa.org.a.${ts}@example.com`;
    const pan = orgPan('C'); const cin = newCin();
    // fresh account A: forget the previous run's account file and session
    for (const f of [ACC.A, STATE.A]) if (fs.existsSync(f)) fs.unlinkSync(f);
    saveAcct('A', { name, email, pan, cin, gstin: gstinFor(pan), legal: `${name} Private Limited` });
    const pre = 'Browser on https://sit.bhaskardev.in/register (not logged in).';
    const base = (o) => ({ area: A_SIGN, persona: P_SIGNUP, journeyText: J.signup, screenName: SCREEN.reg, pre, ...o });
    await openOrg(page);
    await R.org(page).fill(name); await R.email(page).fill(email);
    await otpWait(page); await R.eVerify(page).click(); await enterOtp(page, L.OTP);
    const body1 = await page.locator('body').innerText();
    const emailVerifyLeft = await R.box(R.email(page)).getByRole('button', { name: 'Verify' }).count();
    const emailOk = /Email verified successfully/.test(body1) || emailVerifyLeft === 0;
    await rec(page, base({ id: 'TC_ORG_026', title: 'E-mail is verified with the 6-digit OTP', type: 'Positive', priority: 'Critical', testUser: `New account A: ${email}`,
      data: `Organisation Name "${name}", e-mail ${email}, OTP ${L.OTP}`, steps: ['Select Organisation', 'Enter Organisation Name and a new e-mail', 'Click "Verify"', `Enter OTP ${L.OTP}`],
      expected: '"Email verified successfully." and the e-mail field shows as verified ("Verify" no longer offered).',
      actual: `Verified message: ${/Email verified successfully/.test(body1)}; Verify button left next to the e-mail: ${emailVerifyLeft}.`,
      pass: emailOk, severity: 'Critical', mark: [R.box(R.email(page))], markLabel: emailOk ? 'e-mail verified' : 'e-mail not verified' }));
    let phone = mobile(); let resp;
    for (let i = 0; i < 3; i++) {
      await R.phone(page).fill(phone);
      await otpWait(page);
      resp = await Promise.all([page.waitForResponse((x) => x.url().includes('/registration/mobile/otp')), R.pVerify(page).click()]).then((a) => a[0]);
      if (resp.status() !== 409) break; phone = mobile();
    }
    await enterOtp(page, L.OTP);
    const body2 = await page.locator('body').innerText();
    const phoneOk = /Mobile number verified successfully/.test(body2) || (await page.locator('form').getByRole('button', { name: 'Verify' }).count()) === 0;
    saveAcct('A', { phone });
    await rec(page, base({ id: 'TC_ORG_027', title: 'Mobile number is verified with the 6-digit OTP', type: 'Positive', priority: 'Critical', testUser: `New account A: ${email}`,
      data: `Mobile +91 ${phone}, OTP ${L.OTP}`, steps: ['Enter a new mobile number', 'Click "Verify"', `Enter OTP ${L.OTP}`],
      expected: '"Mobile number verified successfully." and the mobile field shows as verified.',
      actual: `OTP request HTTP ${resp.status()}; verified message: ${/Mobile number verified successfully/.test(body2)}; Verify buttons left: ${await page.locator('form').getByRole('button', { name: 'Verify' }).count()}.`,
      pass: phoneOk, severity: 'Critical', mark: [R.box(R.phone(page))], markLabel: phoneOk ? 'mobile verified' : 'mobile not verified' }));
    await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.cpw(page).blur();
    const disabledNoTerms = await R.submit(page).isDisabled();
    await rec(page, base({ id: 'TC_ORG_028', title: 'All fields valid and verified but Terms & Conditions not ticked – submit stays disabled', type: 'Negative', priority: 'High', testUser: `New account A: ${email}`,
      data: 'Verified e-mail and mobile, valid password, T&C unticked', steps: ['Complete all fields and both OTPs', 'Leave "I Agree to Terms & Conditions" unticked'],
      expected: '"Create Your BHASKAR Account" stays disabled (BR-01-06, BR-01-07).', actual: `Submit disabled: ${disabledNoTerms}.`,
      pass: disabledNoTerms, severity: 'Major', mark: [R.terms(page).locator('xpath=..'), R.submit(page)], markLabel: disabledNoTerms ? 'submit disabled without terms' : 'submit enabled without terms' }));
    await R.terms(page).check({ force: true });
    const enabled = await R.submit(page).isEnabled();
    const [regResp] = await Promise.all([page.waitForResponse((x) => /\/api\/v1\/registration$/.test(x.url()), { timeout: 30000 }).catch(() => null), R.submit(page).click()]);
    const regBody = regResp ? await regResp.json().catch(() => ({})) : {};
    const idText = page.getByText(/BHASKAR ID\s*:/).first();
    const created = await idText.waitFor({ timeout: 25000 }).then(() => true).catch(() => false);
    const id = created ? (await idText.innerText()).replace(/.*:\s*/, '').trim() : '';
    await page.waitForTimeout(1200);
    const popupTxt = (await page.locator('[role="dialog"]').first().innerText().catch(() => page.locator('body').innerText())).replace(/\n+/g, ' | ');
    const idOk = /^OI-\d{4}-\d{4}[A-Z]{2}$/.test(id);
    const mm = String(new Date().getMonth() + 1).padStart(2, '0') + String(new Date().getFullYear()).slice(-2);
    saveAcct('A', { id, userId: regBody.userId }); listUser({ id, email }, 'Account A – main organisation (Startup persona submitted, entity verification documents submitted)');
    await page.context().storageState({ path: STATE.A });
    const pass29 = created && idOk && regBody.accountType === 'Organization' && enabled;
    await rec(page, base({ id: 'TC_ORG_029', title: 'Create Your BHASKAR Account – organisation account created and BHASKAR ID "OI-…" shown in the pop-up', type: 'Positive', priority: 'Critical', testUser: `${id} / ${email}`,
      data: `${name}; ${email}; +91 ${phone}; T&C ticked`, steps: ['Tick "I Agree to Terms & Conditions"', 'Click "Create Your BHASKAR Account →"'],
      expected: 'Account created as Organisation; pop-up "Your BHASKAR ID is Successfully Created!" with a BHASKAR ID in the format OI-<month><year>-<number><two letters> (BR-01-09), e.g. OI-' + mm + '-1000AB.',
      actual: `Submit enabled after tick: ${enabled}. API ${regResp ? regResp.status() : 'no response'} accountType=${regBody.accountType}. Pop-up: "${popupTxt.slice(0, 160)}". BHASKAR ID ${id} (format ok: ${idOk}).`,
      pass: pass29, severity: 'Critical', mark: [idText], markLabel: pass29 ? 'organisation BHASKAR ID ' + id : 'account not created / wrong ID' }));
    const btns = await page.locator('[role="dialog"] button').allInnerTexts().catch(() => []);
    await page.getByRole('button', { name: /Complete Your Profile/ }).click();
    await page.waitForURL('**/register/account-type', { timeout: 20000 }).catch(() => {}); await settle(page);
    const onPersona = /\/register\/account-type/.test(page.url()) && await page.getByText('Choose your persona').count() > 0;
    await page.context().storageState({ path: STATE.A });
    await rec(page, base({ id: 'TC_ORG_030', title: 'Pop-up "Complete Your Profile" opens onboarding (Choose persona) logged in', type: 'Positive', priority: 'High', testUser: `${id} / ${email}`,
      screenName: SCREEN.persona, data: 'Pop-up after sign-up', steps: ['In the BHASKAR ID pop-up click "Complete Your Profile"'],
      expected: 'The onboarding wizard opens at Choose persona with the user logged in and the BHASKAR ID shown (UJ-IDR-01 step 6 "Update profile" opens onboarding).',
      actual: `Pop-up buttons: ${btns.join(', ')}. After click: ${page.url().replace(L.BASE, '')}; "Choose your persona" shown: ${onPersona}; BHASKAR ID on page: ${(await page.locator('body').innerText()).includes(id)}.`,
      remarks: 'BRD button labels are "Update profile" and "Skip for now"; SIT shows "Complete Your Profile" and "Skip to Dashboard".',
      pass: onPersona, severity: 'Major', mark: [page.getByText('Choose your persona').first()], markLabel: onPersona ? 'onboarding opened' : 'onboarding not opened' }));
  });
});

test.describe('Sign-up – duplicates against account A', () => {
  test('TC_ORG_031 already registered e-mail', async ({ page }) => {
    const a = acct('A'); await openOrg(page);
    await R.email(page).fill(a.email);
    await otpWait(page);
    const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/email/otp')), R.eVerify(page).click()]);
    await page.waitForTimeout(500); const t = await toasts(page);
    const links = await R.box(R.email(page)).locator('a, button').allInnerTexts();
    const hasLinks = links.some((l) => /Log in/i.test(l)) && links.some((l) => /Forgot|reset/i.test(l));
    const blocked = resp.status() === 409 && (await R.otp(page).count()) === 0;
    const pass = blocked && hasLinks;
    await rec(page, reg({ id: 'TC_ORG_031', title: 'Already-registered e-mail is refused and "Log in" / "Forgot password" links are offered', type: 'Negative', priority: 'Critical', data: a.email,
      testUser: `Existing account A: ${who('A')}`, pre: `Account A (${a.id}) already registered with this e-mail; browser not logged in, Organisation selected.`,
      steps: ['Select Organisation', `Enter ${a.email}`, 'Click "Verify"'],
      expected: 'No OTP is sent; the user is told the e-mail is registered and gets "Log in" and "Forgot password" links (UJ-IDR-01 exception flow, BR-01-08).',
      actual: `HTTP ${resp.status()}; OTP boxes: ${await R.otp(page).count()}; toast: "${t.join(' | ') || 'none (already gone)'}"; links next to the field: ${links.filter((l) => l !== 'Verify').join(', ') || 'none'}.`,
      pass, severity: 'Minor', mark: [R.box(R.email(page)), page.locator('.Toastify__toast').first()], markLabel: pass ? 'duplicate e-mail refused with links' : 'no Log in / Forgot password links' }));
  });

  test('TC_ORG_032 already registered e-mail in capitals', async ({ page }) => {
    const a = acct('A'); await openOrg(page);
    await R.email(page).fill(a.email.toUpperCase());
    await otpWait(page);
    const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/email/otp')), R.eVerify(page).click()]);
    const t = await toasts(page);
    const pass = resp.status() === 409 && (await R.otp(page).count()) === 0;
    await rec(page, reg({ id: 'TC_ORG_032', title: 'Already-registered e-mail typed in capital letters is also refused', type: 'Negative', priority: 'High', data: a.email.toUpperCase(),
      testUser: `Existing account A: ${who('A')}`, pre: `Account A (${a.id}) already registered; browser not logged in, Organisation selected.`,
      steps: ['Select Organisation', `Enter ${a.email.toUpperCase()}`, 'Click "Verify"'],
      expected: 'E-mail comparison ignores case: no OTP is sent and the duplicate message is shown (one account per e-mail, BR-01-08).',
      actual: `HTTP ${resp.status()}; OTP boxes: ${await R.otp(page).count()}; toast: "${t.join(' | ') || 'none'}".`,
      pass, severity: 'Critical', mark: [R.box(R.email(page))], markLabel: pass ? 'case-insensitive duplicate refused' : 'duplicate e-mail accepted in capitals' }));
  });

  test('TC_ORG_033 already registered mobile', async ({ page }) => {
    const a = acct('A'); await openOrg(page);
    await R.phone(page).fill(a.phone);
    await otpWait(page);
    const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/mobile/otp')), R.pVerify(page).click()]);
    const t = await toasts(page);
    const pass = resp.status() === 409 && (await R.otp(page).count()) === 0 && t.some((x) => /mobile number already/i.test(x));
    await rec(page, reg({ id: 'TC_ORG_033', title: 'Already-registered mobile number is refused', type: 'Negative', priority: 'Critical', data: `+91 ${a.phone}`,
      testUser: `Existing account A: ${who('A')}`, pre: `Account A (${a.id}) already registered with this mobile; browser not logged in, Organisation selected.`,
      steps: ['Select Organisation', `Enter mobile ${a.phone}`, 'Click "Verify"'],
      expected: 'No OTP is sent and the user is told the mobile number is already registered (BR-01-08 one mobile per user).',
      actual: `HTTP ${resp.status()}; OTP boxes: ${await R.otp(page).count()}; toast: "${t.join(' | ') || 'none'}".`,
      remarks: 'BRD wording: "This mobile number is already registered with BHASKAR"; SIT: "This mobile number already has an account. Log in or reset your password."',
      pass, severity: 'Critical', mark: [R.box(R.phone(page)), page.locator('.Toastify__toast').first()], markLabel: pass ? 'duplicate mobile refused' : 'duplicate mobile accepted' }));
  });
});

// ==================================================================================================
const onb = (k, o) => ({ persona: P_ADMIN, testUser: who(k), ...o });

test.describe('Choose persona – organisation (account A)', () => {
  const PRE = () => `Logged in as organisation account A (${who('A')}) right after sign-up; no persona chosen yet.`;
  const base = (o) => onb('A', { area: A_PERS, journeyText: J.persona, screenName: SCREEN.persona, pre: PRE(), ...o });
  const EXPECTED10 = ['Startup', 'Traditional Businesses', 'Incubator', 'Accelerator', 'Corporates', 'Industry Association', 'Government Bodies', 'Service Enabler', 'Institutional Investor', 'Academic Institution'];

  test('TC_ORG_034 organisation persona list', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page;
    await go(page, 'A', U.persona);
    const names = await page.getByRole('radio').evaluateAll((a) => a.map((x) => (x.innerText || '').split('\n')[0].trim()));
    const indiv = names.filter((n) => /Founder|Business Owner|Individual Investor|Mentor|^Enabler|Explorer|Student/.test(n));
    const pass = names.length === 10 && EXPECTED10.every((n) => names.includes(n)) && !indiv.length;
    await rec(page, base({ id: 'TC_ORG_034', title: 'Choose persona lists exactly the 10 organisation personas', type: 'Positive', priority: 'Critical', data: 'Account type Organisation',
      steps: ['Log in as the new organisation account (or click "Complete Your Profile")', 'Read the persona cards on "Choose your persona"'],
      expected: `Exactly 10 organisation personas (BR-07-02, RTM-0711; forms IDR-F024 to IDR-F033): ${EXPECTED10.join(', ')}; no individual persona.`,
      actual: `${names.length} cards: ${names.join(', ')}.${indiv.length ? ' Individual personas shown: ' + indiv.join(', ') : ''}`,
      remarks: '"Government Bodies" is offered for self-service sign-up, while BR-21-01 says only the Super Admin creates Government Body accounts – BA to confirm.',
      pass, severity: 'Major', mark: [page.locator('main').getByRole('radio').first(), page.locator('main').getByRole('radio').last()], markLabel: pass ? '10 organisation personas' : 'persona list differs' }));
    await s.done();
  });

  test('TC_ORG_035 persona card tooltip', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page;
    await go(page, 'A', U.persona);
    const card = page.getByRole('radio', { name: /^Startup/ }).first();
    const tip = page.locator('[role="tooltip"]').filter({ hasText: /Any business activity that is currently engaged/ }).first();
    const op = () => tip.evaluate((e) => Number(getComputedStyle(e).opacity)).catch(() => -1);
    const before = (await op()) > 0.5;
    await card.hover(); await page.waitForTimeout(700);
    const after = (await op()) > 0.5;
    const pass = !before && after;
    await rec(page, base({ id: 'TC_ORG_035', title: 'Hovering a persona card shows what the persona is', type: 'Positive', priority: 'Low', data: 'Hover "Startup"',
      steps: ['Open Choose persona', 'Move the mouse over the "Startup" card'],
      expected: 'A tooltip with the persona definition appears ("Hover a card to see what it unlocks").', actual: `Tooltip visible before hover: ${before}; after hover: ${after}.`,
      pass, severity: 'Minor', mark: [tip, card], markLabel: pass ? 'tooltip shown on hover' : 'no tooltip' }));
    await s.done();
  });

  test('TC_ORG_036 save without persona', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page;
    await go(page, 'A', U.persona);
    const save = page.getByRole('button', { name: /Save & Continue/ });
    const dis = await save.isDisabled(); await save.click({ force: true, timeout: 3000 }).catch(() => {}); await page.waitForTimeout(800);
    const pass = dis && /\/register\/account-type/.test(page.url());
    await rec(page, base({ id: 'TC_ORG_036', title: 'Save & Continue is disabled until a persona is chosen', type: 'Negative', priority: 'High', data: 'No persona selected',
      steps: ['Open Choose persona', 'Do not select a card', 'Try "Save & Continue"'],
      expected: '"Save & Continue" is disabled; the user stays on Choose persona (exactly one persona must be chosen, BR-07-02).', actual: `Disabled: ${dis}; URL after click: ${page.url().replace(L.BASE, '')}.`,
      pass, severity: 'Major', mark: [save], markLabel: pass ? 'disabled without persona' : 'can continue without persona' }));
    await s.done();
  });

  test('TC_ORG_037 only one persona', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page;
    await go(page, 'A', U.persona);
    await page.getByRole('radio', { name: /^Incubator/ }).first().click(); await page.getByRole('radio', { name: /^Corporates/ }).first().click();
    await page.getByRole('radio', { name: /^Startup/ }).first().click(); await page.waitForTimeout(300);
    const checked = await page.getByRole('radio').evaluateAll((a) => a.filter((x) => x.getAttribute('aria-checked') === 'true').map((x) => x.innerText.split('\n')[0].trim()));
    const pass = checked.length === 1 && checked[0] === 'Startup';
    await rec(page, base({ id: 'TC_ORG_037', title: 'Only one persona can be selected at a time', type: 'Negative', priority: 'High', data: 'Click Incubator, Corporates, then Startup',
      steps: ['Open Choose persona', 'Click "Incubator", then "Corporates", then "Startup"'],
      expected: 'Each click replaces the previous choice; only "Startup" is selected (BR-07-02 exactly one persona; more via Manage Personas).', actual: `Selected: ${checked.join(', ') || 'none'}.`,
      pass, severity: 'Major', mark: [page.getByRole('radio', { name: /^Startup/ }).first()], markLabel: pass ? 'single selection' : 'several personas selected' }));
    await s.done();
  });

  test('TC_ORG_038 onboard-as heading', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page;
    await go(page, 'A', U.persona);
    const h1 = (await page.locator('main h1, main h2').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
    await go(page, 'A', U.cc); const h2 = (await page.locator('main h1, main h2').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
    const all = [...h1, ...h2];
    const pass = all.some((x) => /Onboard as/i.test(x));
    await rec(page, base({ id: 'TC_ORG_038', title: 'Onboarding screens are headed "Onboard as …"', type: 'Positive', priority: 'Low', screenName: SCREEN.persona + '; ' + SCREEN.cc,
      data: 'Persona Startup', steps: ['Open Choose persona and read the heading', 'Open the Contact Card for Startup and read the heading'],
      expected: 'Onboarding screens are headed "Onboard as …" (RTM-0712).', actual: `Headings: ${all.join(' | ')}.`,
      pass, severity: 'Minor', mark: [page.locator('main h1, main h2').first()], markLabel: pass ? 'heading as required' : 'heading is not "Onboard as …"' }));
    await s.done();
  });

  test('TC_ORG_039 do it later on choose persona', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page;
    await go(page, 'A', U.persona);
    await page.getByRole('button', { name: 'Do it later' }).click(); await settle(page, 2500);
    const url = page.url(); const li = await loggedIn(page);
    const body = await page.locator('body').innerText();
    const pass = !/\/register\//.test(url) && li;
    await rec(page, base({ id: 'TC_ORG_039', title: '"Do it later" on Choose persona leaves onboarding and keeps the user logged in', type: 'Positive', priority: 'Medium', data: 'No persona selected',
      steps: ['Open Choose persona', 'Click "Do it later"'],
      expected: 'Landing page opens with the user still logged in; onboarding can be resumed later (UJ-IDR-07 alternative flow, RTM-0720).',
      actual: `URL after click: ${url.replace(L.BASE, '') || '/'}; still logged in (GET /api/v1/me 200): ${li}; BHASKAR ID shown: ${body.includes(acct('A').id)}.`,
      pass, severity: 'Minor', mark: [page.locator('header').first()], markLabel: pass ? 'left onboarding, logged in' : 'Do it later failed' }));
    await s.done();
  });

  test('TC_ORG_040 choose Startup and continue', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page;
    await go(page, 'A', U.persona);
    await page.getByRole('radio', { name: /^Startup/ }).first().click();
    await page.getByRole('button', { name: /Save & Continue/ }).click();
    await page.waitForURL('**/basic-information?role=Startup', { timeout: 20000 }).catch(() => {}); await settle(page);
    const heading = (await page.locator('main h1, main h2').first().innerText().catch(() => '')).trim();
    const pass = /basic-information\?role=Startup/.test(page.url()) && /Startup/.test(heading);
    await rec(page, base({ id: 'TC_ORG_040', title: 'Select "Startup" and Save & Continue opens the Contact Card for Startup', type: 'Positive', priority: 'Critical', data: 'Persona: Startup',
      steps: ['Open Choose persona', 'Click "Startup"', 'Click "Save & Continue"'],
      expected: 'Step 3 of 4 "Basic user information (Startup)" (Contact Card) opens (fixed order persona → Contact Card → persona form, BR-07-01).',
      actual: `URL: ${page.url().replace(L.BASE, '')}; heading "${heading}".`,
      pass, severity: 'Critical', mark: [page.locator('main h1, main h2').first()], markLabel: pass ? 'Contact Card for Startup opened' : 'wrong next step' }));
    await s.done();
  });
});

// ==================================================================================================
test.describe('Contact Card – organisation (account A)', () => {
  const PRE = () => `Logged in as organisation account A (${who('A')}); persona "Startup" chosen; on "Basic user information (Startup)".`;
  const base = (o) => onb('A', { area: A_CC, journeyText: J.cc, screenName: SCREEN.cc, pre: PRE(), ...o });

  test('TC_ORG_041 contact card fields for an organisation', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    const a = acct('A');
    const st = async (re) => fld(page, re).evaluate((e) => ({ v: e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).text : e.value, dis: e.disabled }));
    const entity = await st(CC.entity), country = await st(CC.country), phone = await st(CC.phone), email = await st(CC.email), pan = await st(CC.pan), year = await st(CC.year);
    const labels = (await page.locator('main label').allInnerTexts()).map((x) => x.split('\n')[0].trim());
    const indiv = labels.filter((l) => /Year of Birth|Gender|First Name|Last Name/.test(l));
    const pass = entity.dis && entity.v === a.name && country.dis && /India/.test(country.v) && phone.dis && phone.v === a.phone && email.dis && email.v === a.email && !pan.dis && !year.dis && !indiv.length;
    await rec(page, base({ id: 'TC_ORG_041', title: 'Contact Card shows the organisation fields; sign-up data is pre-filled and locked', type: 'Positive', priority: 'High', data: `Account A: ${a.name}, ${a.email}, +91 ${a.phone}`,
      steps: ['Open the Contact Card for Startup', 'Read the fields and their state'],
      expected: 'Entity Name, Phone Number and Email ID pre-filled from sign-up and locked; Country of Registration = India; Year of Incorporation, Pin code, State, District, entity PAN, primary-e-mail question and secondary contacts editable; no individual fields (Year of Birth, Gender) (Form IDR-F015, RTM-0713).',
      actual: `Entity Name "${entity.v}" locked=${entity.dis}; Country "${country.v}" locked=${country.dis}; Phone "${phone.v}" locked=${phone.dis}; Email "${email.v}" locked=${email.dis}; PAN editable=${!pan.dis}; Year editable=${!year.dis}. Individual fields: ${indiv.join(', ') || 'none'}. Labels: ${[...new Set(labels)].join(' | ')}.`,
      remarks: 'BR-07-03 says "Nationality" is asked and there is no "Country of incorporation"; SIT asks "Country of Registration / Incorporation" (locked to India) – BA to confirm.',
      pass, severity: 'Major', mark: [fbox(page, CC.entity), fbox(page, CC.country), fbox(page, CC.pan)], markLabel: pass ? 'organisation Contact Card' : 'wrong Contact Card fields' }));
    await s.done();
  });

  test('TC_ORG_042 empty contact card', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    const calls = await blockWrites(page);
    await ccSave(page).click(); await page.waitForTimeout(1500);
    const want = { year: /Year of Incorporation is required/, pin: /Pin code is required/, state: /State is required/, district: /District is required/, pan: /PAN is required/ };
    const got = {}; for (const k of Object.keys(want)) got[k] = await errOf(page, CC[k]);
    const pass = Object.keys(want).every((k) => want[k].test(got[k])) && !calls.length;
    await rec(page, base({ id: 'TC_ORG_042', title: 'Save & Continue with empty Contact Card shows a required message under each mandatory field', type: 'Negative', priority: 'High', data: 'All editable fields empty',
      steps: ['Open the Contact Card for Startup', 'Leave all fields empty', 'Click "Save & Continue"'],
      expected: '"Year of Incorporation is required", "Pin code is required", "State is required", "District is required", "PAN is required"; nothing is saved.',
      actual: Object.keys(want).map((k) => `${k}: "${got[k] || 'no message'}"`).join('; ') + '.' + blockedText(calls),
      pass, severity: 'Major', mark: [fbox(page, CC.year), fbox(page, CC.pan)], markLabel: pass ? 'required messages shown' : 'mandatory field not validated' }));
    await s.done();
  });

  test('TC_ORG_043 year of incorporation options', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    const opts = await selOptions(page, CC.year);
    const yrs = opts.slice(1).map(Number); const now = new Date().getFullYear();
    const desc = yrs.every((y, i) => i === 0 || yrs[i - 1] - y === 1);
    await ccSave(page).click(); await page.waitForTimeout(800); const before = await errOf(page, CC.year);
    await fld(page, CC.year).selectOption('2021'); await page.waitForTimeout(400); const after = await errOf(page, CC.year);
    const pass = opts[0] === 'YYYY' && yrs[0] === now && yrs[yrs.length - 1] === 1900 && desc && !yrs.some((y) => y > now) && /required/.test(before) && !after;
    await rec(page, base({ id: 'TC_ORG_043', title: 'Year of Incorporation lists the current year down to 1900; choosing a year clears the message', type: 'Positive', priority: 'Medium', data: 'Year 2021',
      steps: ['Open the Contact Card', 'Open "Year of Incorporation / Registration / Establishment"', 'Click Save & Continue with it empty, then choose 2021'],
      expected: 'Placeholder YYYY, then every year from the current year down to 1900, no future year; after choosing 2021 the required message disappears.',
      actual: `Options: ${opts[0]}, ${yrs[0]} … ${yrs[yrs.length - 1]} (${yrs.length} years, descending without gaps: ${desc}). Message before: "${before}"; after choosing 2021: "${after || 'none'}".`,
      pass, severity: 'Minor', mark: [fbox(page, CC.year)], markLabel: pass ? 'year list correct' : 'year list wrong' }));
    await s.done();
  });

  test('TC_ORG_044 invalid pin codes', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    const out = [];
    for (const v of ['12345', '012345', '000000', 'abcdef', '1100a1']) {
      await fld(page, CC.pin).fill(''); await fld(page, CC.pin).pressSequentially(v); await fld(page, CC.pin).blur(); await page.waitForTimeout(1500);
      out.push({ v, got: await fld(page, CC.pin).inputValue(), m: await errOf(page, CC.pin), st: await fld(page, CC.state).evaluate((e) => (e.options[e.selectedIndex] || {}).text) });
    }
    const pass = out.filter((o) => /^\d+$/.test(o.v)).every((o) => /must be exactly 6 digits and cannot start with 0/.test(o.m)) && out.filter((o) => !/^\d+$/.test(o.v)).every((o) => /^\d*$/.test(o.got)) && out.every((o) => /Select State/.test(o.st));
    await rec(page, base({ id: 'TC_ORG_044', title: 'Pin code must be 6 digits not starting with 0; letters are blocked', type: 'Negative', priority: 'High', data: out.map((o) => o.v).join(', '),
      steps: ['Open the Contact Card', 'Type each value in "Pin / Zip code of the registered / incorporated entity"', 'Click outside'],
      expected: '"Pin code must be exactly 6 digits and cannot start with 0" for 12345, 012345, 000000; letters not accepted; State and District stay empty.',
      actual: out.map((o) => `${o.v} → "${o.got}", "${o.m || 'no message'}", State "${o.st}"`).join('; '),
      pass, severity: 'Major', mark: [fbox(page, CC.pin)], markLabel: pass ? 'invalid pin code rejected' : 'invalid pin code accepted' }));
    await s.done();
  });

  test('TC_ORG_045 valid pin codes fill state and district', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    const read = async () => ({ st: await fld(page, CC.state).evaluate((e) => ({ t: (e.options[e.selectedIndex] || {}).text, dis: e.disabled })),
      di: await fld(page, CC.district).evaluate((e) => ({ t: (e.options[e.selectedIndex] || {}).text, opts: [...e.options].map((o) => o.text).slice(1), dis: e.disabled })) });
    await fld(page, CC.pin).fill('110001'); await fld(page, CC.pin).blur(); await page.waitForTimeout(3000); const d1 = await read();
    await fld(page, CC.pin).fill('560001'); await fld(page, CC.pin).blur(); await page.waitForTimeout(3000); const d2 = await read();
    const pass = d1.st.t === 'Delhi' && d1.st.dis && d1.di.opts.includes('New Delhi') && !d1.di.dis && d2.st.t === 'Karnataka' && d2.di.t === 'Bangalore';
    await rec(page, base({ id: 'TC_ORG_045', title: 'Valid pin code fills State (locked) and the District list', type: 'Positive', priority: 'High', data: '110001; 560001',
      steps: ['Open the Contact Card', 'Type 110001 in Pin code and click outside', 'Type 560001 and click outside'],
      expected: '110001 → State "Delhi" (locked), District list with Central Delhi / New Delhi to choose from; 560001 → State "Karnataka", District "Bangalore" (only district, selected).',
      actual: `110001 → State "${d1.st.t}" locked=${d1.st.dis}, District options ${d1.di.opts.join(', ')} (selected "${d1.di.t}"); 560001 → State "${d2.st.t}", District "${d2.di.t}".`,
      pass, severity: 'Major', mark: [fbox(page, CC.state), fbox(page, CC.district)], markLabel: pass ? 'state / district filled from pin code' : 'state / district not filled' }));
    await s.done();
  });

  test('TC_ORG_046 pin code not found', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    await closeToasts(page);
    const respP = page.waitForResponse((r) => r.url().includes('/reference/pincodes/999999'), { timeout: 10000 }).catch(() => null);
    await fld(page, CC.pin).fill('999999'); await fld(page, CC.pin).blur();
    const resp = await respP; await page.waitForTimeout(600); const t = await toasts(page); await page.waitForTimeout(1500);
    const st = await fld(page, CC.state).evaluate((e) => ({ dis: e.disabled, n: e.options.length }));
    let di = { dis: true, n: 0 };
    if (!st.dis) { await fld(page, CC.state).selectOption({ label: 'Delhi' }); await page.waitForTimeout(1500); di = await fld(page, CC.district).evaluate((e) => ({ dis: e.disabled, n: e.options.length })); }
    const inline = await errOf(page, CC.pin);
    const msg = [...t, inline].filter(Boolean).join(' | ');
    const pass = !st.dis && st.n > 30 && !di.dis && di.n > 1 && /not found|choose the state/i.test(msg);
    await rec(page, base({ id: 'TC_ORG_046', title: 'Pin code not found lets the user choose State and District', type: 'Negative', priority: 'Medium', data: 'Pin code 999999',
      steps: ['Open the Contact Card', 'Type 999999 in Pin code and click outside', 'Choose State "Delhi"'],
      expected: 'User is told the pin code was not found and can pick the State and then the District by hand (UJ-IDR-07 exception "PIN not found: type state and district").',
      actual: `API HTTP ${resp ? resp.status() : 'n/a'}; message: "${msg || 'none'}"; State selectable=${!st.dis} (${st.n - 1} states); District selectable after State=${!di.dis} (${Math.max(0, di.n - 1)} districts).`,
      pass, severity: 'Minor', mark: [fbox(page, CC.pin), fbox(page, CC.state)], markLabel: pass ? 'manual State / District allowed' : 'no "pin code not found" message' }));
    await s.done();
  });

  test('TC_ORG_047 individual PAN refused', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    await fld(page, CC.pan).fill(''); await fld(page, CC.pan).pressSequentially('ABCPE1234F'); await fld(page, CC.pan).blur(); await page.waitForTimeout(500);
    const m = await errOf(page, CC.pan);
    const pass = /belongs to an individual/.test(m);
    await rec(page, base({ id: 'TC_ORG_047', title: 'Entity PAN of an individual (4th letter P) is refused', type: 'Negative', priority: 'High', data: 'PAN ABCPE1234F',
      steps: ['Open the Contact Card', 'Type ABCPE1234F in "PAN of the registered / incorporated entity"', 'Click outside'],
      expected: '"This PAN belongs to an individual; enter the organisation\'s PAN" – the 4th character must suit the entity type (BR-SF03-04).', actual: `Message: "${m || 'none'}".`,
      pass, severity: 'Major', mark: [fbox(page, CC.pan)], markLabel: pass ? 'individual PAN refused' : 'individual PAN accepted' }));
    await s.done();
  });

  test('TC_ORG_048 organisation PAN types accepted', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    const vals = ['AAACA1234A', 'ABCFE1234F', 'ABCTE1234F', 'ABCAE1234F', 'ABCHE1234F', 'ABCGE1234F', 'ABCLE1234F', 'ABCJE1234F', 'ABCBE1234F', 'abcce1234f'];
    const out = [];
    for (const v of vals) {
      await fld(page, CC.pan).fill(''); await fld(page, CC.pan).pressSequentially(v); await fld(page, CC.pan).blur(); await page.waitForTimeout(400);
      out.push({ v, got: await fld(page, CC.pan).inputValue(), m: await errOf(page, CC.pan) });
    }
    const pass = out.every((o) => !o.m && o.got === o.v.toUpperCase());
    await rec(page, base({ id: 'TC_ORG_048', title: 'Entity PAN of a company, firm, trust, AOP, HUF, government, local authority, AJP or BOI is accepted; lower case becomes upper case', type: 'Positive', priority: 'High',
      data: vals.join(', '), steps: ['Open the Contact Card', 'Type each PAN in "PAN of the registered / incorporated entity"', 'Click outside'],
      expected: 'No message for 4th letter C, F, T, A, H, G, L, J, B; "abcce1234f" is shown as "ABCCE1234F".',
      actual: out.map((o) => `${o.v} → "${o.got}"${o.m ? ' "' + o.m + '"' : ''}`).join('; '),
      pass, severity: 'Major', mark: [fbox(page, CC.pan)], markLabel: pass ? 'organisation PAN accepted' : 'valid organisation PAN refused' }));
    await s.done();
  });

  test('TC_ORG_049 invalid PAN formats', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    const vals = ['ABCD1234F', 'ABCDE12345', '12345ABCDE', 'ABC E1234F', 'ABCC@1234F'];
    const out = [];
    for (const v of vals) {
      await fld(page, CC.pan).fill(''); await fld(page, CC.pan).pressSequentially(v); await fld(page, CC.pan).blur(); await page.waitForTimeout(400);
      out.push({ v, m: await errOf(page, CC.pan) });
    }
    await fld(page, CC.pan).fill(''); await fld(page, CC.pan).pressSequentially('ABCCE1234FGH'); const long = await fld(page, CC.pan).inputValue();
    const pass = out.every((o) => /PAN is invalid/.test(o.m)) && long.length === 10;
    await rec(page, base({ id: 'TC_ORG_049', title: 'Entity PAN in a wrong format is rejected; more than 10 characters cannot be typed', type: 'Negative', priority: 'High', data: vals.join(', ') + '; ABCCE1234FGH',
      steps: ['Open the Contact Card', 'Type each value in the PAN field and click outside', 'Type 12 characters'],
      expected: '"PAN is invalid. It should be 10 characters long with 5 letters, 4 digits, and 1 letter (e.g., ABCDE1234F)." for each; the field keeps 10 characters.',
      actual: out.map((o) => `${o.v}: "${o.m || 'no message'}"`).join('; ') + `; 12 characters typed → "${long}" (${long.length}).`,
      pass, severity: 'Major', mark: [fbox(page, CC.pan)], markLabel: pass ? 'invalid PAN rejected' : 'invalid PAN accepted' }));
    await s.done();
  });

  test('TC_ORG_050 PAN with invalid holder type', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    await fld(page, CC.pan).fill(''); await fld(page, CC.pan).pressSequentially('ABCXE1234F'); await fld(page, CC.pan).blur(); await page.waitForTimeout(500);
    const m = await errOf(page, CC.pan);
    const pass = /invalid/i.test(m) && !/individual/i.test(m);
    await rec(page, base({ id: 'TC_ORG_050', title: 'Entity PAN with a 4th letter that is no PAN holder type (X) gets the "invalid PAN" message', type: 'Negative', priority: 'Low', data: 'PAN ABCXE1234F',
      steps: ['Open the Contact Card', 'Type ABCXE1234F in the PAN field', 'Click outside'],
      expected: 'Rejected as an invalid PAN (X is not a PAN holder type) – not described as an individual\'s PAN.', actual: `Message: "${m || 'none'}".`,
      pass, severity: 'Minor', mark: [fbox(page, CC.pan)], markLabel: pass ? 'invalid holder type rejected' : 'misleading message for PAN type X' }));
    await s.done();
  });

  test('TC_ORG_051 primary e-mail No makes secondary e-mail mandatory', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    const calls = await blockWrites(page);
    const starBefore = (await lab(page, CC.secEmail).innerText()).includes('*');
    await fbox(page, CC.primary).getByRole('button', { name: 'No', exact: true }).click(); await page.waitForTimeout(400);
    const starAfter = (await lab(page, CC.secEmail).innerText()).includes('*');
    await ccSave(page).click(); await page.waitForTimeout(1200);
    const m = await errOf(page, CC.secEmail);
    const pass = !starBefore && starAfter && /Secondary Email ID is required/.test(m);
    await rec(page, base({ id: 'TC_ORG_051', title: 'Answering "No" to "Is this your primary Email ID" makes Secondary Email ID mandatory', type: 'Negative', priority: 'Medium', data: 'Primary e-mail: No; Secondary Email ID empty',
      steps: ['Open the Contact Card', 'Click "No" for "Is this your primary Email ID for all communication?"', 'Leave Secondary Email ID empty', 'Click "Save & Continue"'],
      expected: 'Secondary Email ID becomes mandatory (*) and "Secondary Email ID is required" is shown.', actual: `Mandatory before: ${starBefore}; after "No": ${starAfter}; message "${m || 'none'}".` + blockedText(calls.filter((c) => /contact-card/.test(c))),
      pass, severity: 'Major', mark: [fbox(page, CC.primary), fbox(page, CC.secEmail)], markLabel: pass ? 'secondary e-mail required' : 'secondary e-mail not required' }));
    await s.done();
  });

  test('TC_ORG_052 secondary e-mail rules', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    const out = [];
    for (const v of ['abc', 'abc@x', acct('A').email]) {
      await fld(page, CC.secEmail).fill(v); await fld(page, CC.secEmail).blur(); await page.waitForTimeout(500);
      out.push({ v, m: await errOf(page, CC.secEmail), en: await fbox(page, CC.secEmail).getByRole('button', { name: 'Verify' }).isEnabled() });
    }
    const pass = /Email is invalid/.test(out[0].m) && /Email is invalid/.test(out[1].m) && /must be different from your primary Email ID/.test(out[2].m) && out.every((o) => !o.en);
    await rec(page, base({ id: 'TC_ORG_052', title: 'Secondary Email ID must be a valid e-mail and different from the primary e-mail', type: 'Negative', priority: 'Medium', data: out.map((o) => o.v).join('; '),
      steps: ['Open the Contact Card', 'Type each value in Secondary Email ID', 'Click outside; check "Verify"'],
      expected: '"Email is invalid" for abc and abc@x; "Secondary Email ID must be different from your primary Email ID" for the login e-mail; "Verify" disabled.',
      actual: out.map((o) => `${o.v}: "${o.m || 'no message'}", Verify ${o.en ? 'ENABLED' : 'disabled'}`).join('; '),
      pass, severity: 'Minor', mark: [fbox(page, CC.secEmail)], markLabel: pass ? 'secondary e-mail validated' : 'secondary e-mail not validated' }));
    await s.done();
  });

  test('TC_ORG_053 secondary phone rules', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page);
    const out = [];
    for (const v of ['12345', '0123456789', '5123456789', 'ab98@', acct('A').phone]) {
      await fld(page, CC.secPhone).fill(''); await fld(page, CC.secPhone).pressSequentially(v); await fld(page, CC.secPhone).blur(); await page.waitForTimeout(400);
      out.push({ v, got: await fld(page, CC.secPhone).inputValue(), m: await errOf(page, CC.secPhone), en: await fbox(page, CC.secPhone).getByRole('button', { name: 'Verify' }).isEnabled() });
    }
    const pass = out.slice(0, 4).every((o) => /10 digits starting with 6, 7, 8 or 9/.test(o.m)) && /must be different from your primary Phone Number/.test(out[4].m) && /^\d*$/.test(out[3].got) && out.every((o) => !o.en);
    await rec(page, base({ id: 'TC_ORG_053', title: 'Secondary Phone Number must be 10 digits starting 6-9 and different from the primary mobile', type: 'Negative', priority: 'Medium', data: out.map((o) => o.v).join('; '),
      steps: ['Open the Contact Card', 'Type each value in Secondary Phone Number', 'Click outside; check "Verify"'],
      expected: '"Phone number must be 10 digits starting with 6, 7, 8 or 9" for the invalid values, letters not accepted, "Secondary Phone Number must be different from your primary Phone Number" for the login mobile; "Verify" disabled.',
      actual: out.map((o) => `${o.v} → "${o.got}": "${o.m || 'no message'}", Verify ${o.en ? 'ENABLED' : 'disabled'}`).join('; '),
      pass, severity: 'Minor', mark: [fbox(page, CC.secPhone)], markLabel: pass ? 'secondary phone validated' : 'secondary phone not validated' }));
    await s.done();
  });

  test('TC_ORG_054 secondary e-mail verified with OTP', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await blockWrites(page); // OTP calls are let through by blockWrites
    const sec = `qa.org.sec.${Date.now()}@example.com`;
    await fld(page, CC.secEmail).fill(sec); await fld(page, CC.secEmail).blur(); await page.waitForTimeout(400);
    const v = fbox(page, CC.secEmail).getByRole('button', { name: 'Verify' });
    const en = await v.isEnabled();
    const respP = page.waitForResponse((r) => /otp/i.test(r.url()) && r.request().method() === 'POST', { timeout: 10000 }).catch(() => null);
    await otpWait(page); await v.click(); const resp = await respP; await page.waitForTimeout(1200);
    const boxes = fbox(page, CC.secEmail).locator('input[autocomplete="one-time-code"]').or(page.locator('input[autocomplete="one-time-code"]'));
    const n = await boxes.count();
    let verifyResp = null;
    if (n >= 6) {
      const vr = page.waitForResponse((r) => /otp\/verify|verify/i.test(r.url()) && r.request().method() === 'POST', { timeout: 10000 }).catch(() => null);
      for (let i = 0; i < 6; i++) await boxes.nth(i).fill(L.OTP[i]);
      verifyResp = await vr; await page.waitForTimeout(1500);
    }
    const txt = (await fbox(page, CC.secEmail).innerText()).replace(/\n+/g, ' | ');
    const t = await toasts(page);
    const verified = /verified/i.test(txt + ' ' + t.join(' ')) || (verifyResp && verifyResp.status() < 300);
    const pass = en && !!resp && resp.status() < 300 && n >= 6 && verified;
    await rec(page, base({ id: 'TC_ORG_054', title: 'Secondary Email ID is verified with an e-mail OTP', type: 'Positive', priority: 'Medium', data: `${sec}; OTP ${L.OTP}`,
      steps: ['Open the Contact Card', 'Type a new e-mail in Secondary Email ID', 'Click "Verify"', `Enter OTP ${L.OTP}`],
      expected: 'An OTP is sent, six OTP boxes appear and the SIT code marks the secondary e-mail as verified ("Confirm this address with an OTP before you continue").',
      actual: `Verify enabled: ${en}; send-OTP ${resp ? resp.request().method() + ' ' + new URL(resp.url()).pathname + ' → ' + resp.status() : 'no call'}; OTP boxes: ${n}; verify call ${verifyResp ? new URL(verifyResp.url()).pathname + ' → ' + verifyResp.status() : 'none'}; field: "${txt}"; toast: "${t.join(' | ')}".`,
      pass, severity: 'Major', mark: [fbox(page, CC.secEmail)], markLabel: pass ? 'secondary e-mail verified' : 'secondary e-mail could not be verified' }));
    await s.done();
  });

  test('TC_ORG_055 back to choose persona', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await page.getByRole('button', { name: 'Back', exact: true }).click(); await settle(page);
    const url = page.url();
    const checked = await page.getByRole('radio').evaluateAll((a) => a.filter((x) => x.getAttribute('aria-checked') === 'true').map((x) => x.innerText.split('\n')[0].trim())).catch(() => []);
    const pass = /\/register\/account-type/.test(url) && checked.includes('Startup');
    await rec(page, base({ id: 'TC_ORG_055', title: '"Back" on the Contact Card returns to Choose persona with Startup still selected', type: 'Positive', priority: 'Medium', screenName: SCREEN.cc + ' → ' + SCREEN.persona,
      data: 'Persona Startup', steps: ['Open the Contact Card for Startup', 'Click "Back"'],
      expected: 'Choose persona opens again and "Startup" is still selected.', actual: `URL ${url.replace(L.BASE, '')}; selected: ${checked.join(', ') || 'none'}.`,
      pass, severity: 'Minor', mark: [page.getByRole('radio', { name: /^Startup/ }).first()], markLabel: pass ? 'Startup still selected' : 'selection lost on Back' }));
    await s.done();
  });

  test('TC_ORG_056 save contact card', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    const a = acct('A');
    await fld(page, CC.year).selectOption('2021');
    await fld(page, CC.pin).fill('110001'); await fld(page, CC.pin).blur(); await page.waitForTimeout(3000);
    await fld(page, CC.district).selectOption({ label: 'New Delhi' });
    await fld(page, CC.pan).fill(a.pan);
    await fbox(page, CC.primary).getByRole('button', { name: 'Yes', exact: true }).click();
    await fld(page, CC.secEmail).fill('').catch(() => {});
    const [resp] = await Promise.all([page.waitForResponse((r) => /\/me\/contact-card$/.test(r.url()) && r.request().method() !== 'GET', { timeout: 20000 }).catch(() => null), ccSave(page).click()]);
    await page.waitForURL('**/complete-profile?role=Startup', { timeout: 20000 }).catch(() => {}); await settle(page);
    const ok = resp && resp.status() < 300 && /complete-profile\?role=Startup/.test(page.url());
    await rec(page, base({ id: 'TC_ORG_056', title: 'Save & Continue with valid Contact Card data saves it and opens the Startup persona form', type: 'Positive', priority: 'Critical',
      data: `Year 2021; Pin 110001; District New Delhi; PAN ${a.pan}; primary e-mail Yes`,
      steps: ['Open the Contact Card', 'Choose Year of Incorporation 2021', 'Type Pin code 110001, choose District New Delhi', `Type PAN ${a.pan}`, 'Answer "Yes" to the primary e-mail question', 'Click "Save & Continue"'],
      expected: 'Contact Card saved (draft kept at each step, UJ-IDR-07 step 2) and Step 4 of 4 "Public Profile Details" for Startup opens.',
      actual: `${resp ? resp.request().method() + ' /api/v1/me/contact-card → ' + resp.status() : 'no save call'}; URL now ${page.url().replace(L.BASE, '')}.`,
      pass: !!ok, severity: 'Critical', mark: [page.locator('main h1, main h2').first()], markLabel: ok ? 'Contact Card saved, Step 4 opened' : 'Contact Card not saved' }));
    await s.done();
  });

  test('TC_ORG_057 contact card keeps saved values', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openCC(page, 'A');
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some((i) => i.value === '110001'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const a = acct('A');
    const v = { year: await fld(page, CC.year).inputValue(), pin: await fld(page, CC.pin).inputValue(), pan: await fld(page, CC.pan).inputValue(),
      state: await fld(page, CC.state).evaluate((e) => (e.options[e.selectedIndex] || {}).text), district: await fld(page, CC.district).evaluate((e) => (e.options[e.selectedIndex] || {}).text) };
    const saved = await page.evaluate(() => fetch('/api/v1/me/contact-card').then((r) => r.json()).catch(() => ({})));
    const pass = v.year === '2021' && v.pin === '110001' && v.pan === a.pan && v.state === 'Delhi' && v.district === 'New Delhi';
    await rec(page, base({ id: 'TC_ORG_057', title: 'Reopening the Contact Card shows the saved values', type: 'Positive', priority: 'High', pre: `Contact Card of account A saved in TC_ORG_056.`,
      data: `Expected: 2021, 110001, Delhi, New Delhi, ${a.pan}`, steps: ['Open https://sit.bhaskardev.in/register/basic-information?role=Startup again'],
      expected: 'Year 2021, Pin 110001, State Delhi, District New Delhi and the entity PAN are shown as saved.',
      actual: `Form shows Year "${v.year}", Pin "${v.pin}", State "${v.state}", District "${v.district}", PAN "${v.pan}". Saved on the server (GET /api/v1/me/contact-card): year ${saved.yearOfIncorporation}, pin ${saved.pincode}, PAN ${saved.pan}, status ${saved.status}.`,
      pass, severity: 'Major', mark: [fbox(page, CC.year), fbox(page, CC.pan)], markLabel: pass ? 'saved values kept' : 'saved values lost' }));
    await s.done();
  });
});

// ==================================================================================================
test.describe('Entity details on the Startup form (account A, writes blocked)', () => {
  const PRE = () => `Logged in as organisation account A (${who('A')}); Contact Card saved; on Step 4 "Public Profile Details" for Startup (not yet submitted).`;
  const base = (o) => onb('A', { area: A_ENT, journeyText: J.entity, screenName: SCREEN.step4, pre: PRE(), ...o });
  const LEGAL_FORMS = 14;

  test('TC_ORG_058 type of entity options', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A'); await blockWrites(page);
    const opts = (await selOptions(page, ST.type)).slice(1);
    const missing = ['Public Limited Company', 'Cooperative Society', 'Trust', 'Society', 'Section 8 Company'].filter((n) => !opts.some((o) => o.toLowerCase().includes(n.toLowerCase().replace(' company', ''))));
    const pass = opts.length >= LEGAL_FORMS;
    await rec(page, base({ id: 'TC_ORG_058', title: 'Type of entity offers the 14 legal forms', type: 'Positive', priority: 'High', data: 'Type of entity drop-down',
      steps: ['Open Step 4 for Startup', 'Open "Type of entity"'],
      expected: 'One list of 14 legal forms (BR-07-04; decided 11 Nov 2026, IDR-OP-69), incl. company forms, LLP, partnership, trust, society and Cooperative Society (DEC-IDR-106).',
      actual: `${opts.length} options: ${opts.join(', ')}. Not offered e.g.: ${missing.join(', ')}.`,
      pass, severity: 'Major', mark: [fbox(page, ST.type)], markLabel: pass ? '14 legal forms' : `only ${opts.length} entity types (14 required)` }));
    await s.done();
  });

  test('TC_ORG_059 identifier field by entity type', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A'); await blockWrites(page);
    const out = [];
    for (const t of ['Private Limited Company', 'One Person Company', 'Registered Partnership', 'Sole Proprietorship', 'Not yet registered', 'Others']) {
      await fld(page, ST.type).selectOption({ label: t }); await page.waitForTimeout(500);
      const cin = await lab(page, ST.cin).count() ? (await lab(page, ST.cin).innerText()).replace(/\s+/g, ' ').trim() : '';
      const other = await lab(page, ST.other).count() ? (await lab(page, ST.other).innerText()).replace(/\s+/g, ' ').trim() : '';
      out.push({ t, cin, other });
    }
    const exp = { 'Private Limited Company': 'cin', 'One Person Company': 'cin', 'Registered Partnership': '', 'Sole Proprietorship': '', 'Not yet registered': '', Others: 'other' };
    const pass = out.every((o) => (exp[o.t] === 'cin' ? /\*/.test(o.cin) && !o.other : exp[o.t] === 'other' ? /\*/.test(o.other) && !o.cin : !o.cin && !o.other));
    await rec(page, base({ id: 'TC_ORG_059', title: 'Company types ask for a mandatory CIN; partnership / proprietorship / not registered do not; "Others" asks "Any Other"', type: 'Positive', priority: 'High',
      data: out.map((o) => o.t).join(', '), steps: ['Open Step 4 for Startup', 'Select each Type of entity in turn', 'Look below the drop-down'],
      expected: 'Private Limited Company and One Person Company → "CIN of the registered/ incorporated entity *"; Registered Partnership, Sole Proprietorship, Not yet registered → no CIN; Others → "Any Other *" (BR-07-04 CIN for company).',
      actual: out.map((o) => `${o.t}: ${o.cin ? '"' + o.cin + '"' : o.other ? '"' + o.other + '"' : 'no identifier field'}`).join('; '),
      pass, severity: 'Major', mark: [fbox(page, ST.type), fbox(page, ST.other)], markLabel: pass ? 'identifier field follows entity type' : 'wrong identifier field' }));
    await s.done();
  });

  test('TC_ORG_060 LLP asks for LLPIN', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', ['type', 'cin']);
    await fld(page, ST.type).selectOption({ label: 'LLP' }); await page.waitForTimeout(500);
    const labels = (await page.locator('main label').allInnerTexts()).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => /CIN|LLPIN/i.test(l));
    const idf = page.locator('label').filter({ hasText: /CIN|LLPIN/ }).first().locator('xpath=ancestor::div[.//input][1]').locator('input');
    const out = [];
    for (const v of ['AAB1234', 'U72900DL2021PTC123456']) { await idf.fill(v); await idf.blur(); await page.waitForTimeout(400); out.push({ v, m: (await msgIn(idf.locator('xpath=ancestor::div[.//label][1]'))).join(' / ') }); }
    await publish(page).click(); await page.waitForTimeout(2000);
    const pass = labels.some((l) => /LLPIN/.test(l)) && out.every((o) => o.m) && !calls.length;
    await rec(page, base({ id: 'TC_ORG_060', title: 'Type of entity "LLP" asks for an LLPIN in the format AAA-1234', type: 'Negative', priority: 'High', data: 'LLP; identifier "AAB1234", then a company CIN "U72900DL2021PTC123456"',
      steps: ['Open Step 4 for Startup and fill all other fields validly', 'Select Type of entity "LLP"', 'Type "AAB1234" and then "U72900DL2021PTC123456" in the identifier field', 'Click "Save & Publish"'],
      expected: 'The field is labelled LLPIN and only accepts the LLPIN format AAA-1234; a CIN or a value without the hyphen is rejected and nothing is sent (BR-07-04, RTM-0579).',
      actual: `Identifier label: "${labels.join(' / ') || 'none'}". ${out.map((o) => `"${o.v}": ${o.m ? 'message "' + o.m + '"' : 'no message'}`).join('; ')}.` + blockedText(calls),
      pass, severity: 'Major', mark: [page.locator('label').filter({ hasText: /CIN|LLPIN/ }).first().locator('xpath=ancestor::div[.//input][1]')], markLabel: pass ? 'LLPIN asked' : 'LLP asks for "CIN", any value accepted' }));
    await s.done();
  });

  test('TC_ORG_061 CIN format', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', ['cin']);
    const bad = ['u72900dl2021ptc123456', 'U72900DL2021PTC12345', 'U72900DL2021PTC1234567', '172900DL2021PTC123456', 'U72900DL2021XYZ123456', 'U72900DL2021PTC@23456', 'AAB-1234'];
    const out = [];
    for (const v of bad) { await fld(page, ST.cin).fill(v); await fld(page, ST.cin).blur(); await page.waitForTimeout(400); out.push({ v, got: await fld(page, ST.cin).inputValue(), m: await errOf(page, ST.cin) }); }
    const maxlength = await fld(page, ST.cin).getAttribute('maxlength');
    await publish(page).click(); await page.waitForTimeout(2000);
    const pass = out.every((o) => o.m) && !calls.length;
    await rec(page, base({ id: 'TC_ORG_061', title: 'CIN in a wrong format is rejected', type: 'Negative', priority: 'High', data: bad.join('; '),
      steps: ['Open Step 4 for Startup and fill all other fields validly (Private Limited Company)', 'Type each invalid value in "CIN of the registered/ incorporated entity" and click outside', 'Click "Save & Publish" with the last value'],
      expected: 'A CIN has 21 characters: L/U + 5 digits + 2-letter state + 4-digit year + 3-letter type + 6 digits. Each wrong value shows a message (e.g. "A CIN has 21 characters, for example U72900KA2021PTC123456.") and nothing is sent.',
      actual: out.map((o) => `${o.v}: ${o.m ? '"' + o.m + '"' : 'no message'}`).join('; ') + `. maxlength: ${maxlength || 'none'}.` + blockedText(calls),
      pass, severity: 'Major', mark: [fbox(page, ST.cin)], markLabel: pass ? 'CIN format validated' : 'invalid CIN "AAB-1234" accepted and submitted' }));
    await s.done();
  });

  test('TC_ORG_062 entity mandatory fields', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', ['cin', 'legal', 'doi', 'regAddr', 'corr']);
    await yn(page, ST.foundSame, 'Yes').click();
    await publish(page).click(); await page.waitForTimeout(1500);
    const keys = { cin: ST.cin, legal: ST.legal, doi: ST.doi, regAddr: ST.regAddr, corr: ST.corr };
    const got = {}; for (const [k, re] of Object.entries(keys)) got[k] = await errOf(page, re);
    // second submit on a fresh form without Type of entity (the write block above stays active after reload)
    const typeMsg = await (async () => { await page.reload(); await settle(page); await headline(page).waitFor(); await fillStep4(page, 'A', ['type', 'cin']); await publish(page).click(); await page.waitForTimeout(1500); return errOf(page, ST.type); })();
    const pass = Object.values(got).every((m) => /required/i.test(m)) && /required/i.test(typeMsg) && !calls.length;
    await rec(page, base({ id: 'TC_ORG_062', title: 'Entity details are mandatory: Type of entity, CIN, legal name, date of incorporation, registered and correspondence address', type: 'Negative', priority: 'High',
      data: 'Each mandatory entity field left empty', steps: ['Open Step 4 and fill everything except CIN, Legal name, Date of incorporation, Registered address, Correspondence address', 'Click "Save & Publish"', 'Reload, fill everything except Type of entity, click "Save & Publish"'],
      expected: '"This field is required" under each empty mandatory entity field; nothing is sent (RTM-0104 registration captures entity details).',
      actual: Object.entries(got).map(([k, m]) => `${k}: "${m || 'no message'}"`).join('; ') + `; Type of entity: "${typeMsg || 'no message'}".` + blockedText(calls),
      pass, severity: 'Major', mark: [fbox(page, ST.type)], markLabel: pass ? 'required messages shown' : 'mandatory entity field not validated' }));
    await s.done();
  });

  test('TC_ORG_063 legal name length', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', [], { legal: 'L'.repeat(400) });
    const len = (await fld(page, ST.legal).inputValue()).length; const m = await errOf(page, ST.legal);
    await publish(page).click(); await page.waitForTimeout(2000);
    const pass = len <= 150 || (!!m && !calls.length);
    await rec(page, base({ id: 'TC_ORG_063', title: 'Legal name of organisation is limited in length', type: 'Negative', priority: 'Low', data: '"L" x 400',
      steps: ['Open Step 4 and fill all fields validly', 'Paste 400 characters in "Legal name of organisation/ institution"', 'Click "Save & Publish"'],
      expected: 'The field is limited (e.g. 150 characters like the Organisation Name at sign-up) or a message is shown; nothing is sent.',
      actual: `Field kept ${len} characters; message "${m || 'none'}".` + blockedText(calls),
      pass, severity: 'Minor', mark: [fbox(page, ST.legal)], markLabel: pass ? 'length limited' : `no limit – ${len} characters accepted` }));
    await s.done();
  });

  test('TC_ORG_064 future date of incorporation', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', [], { doi: '2030-01-01' });
    const max = await fld(page, ST.doi).getAttribute('max');
    await publish(page).click(); await page.waitForTimeout(2000);
    const m = await errOf(page, ST.doi);
    const pass = !!m && !calls.length;
    await rec(page, base({ id: 'TC_ORG_064', title: 'Date of incorporation in the future is rejected', type: 'Negative', priority: 'High', data: 'Date of incorporation 01-01-2030',
      steps: ['Open Step 4 and fill all fields validly', 'Set Date of incorporation to 01-01-2030', 'Click "Save & Publish"'],
      expected: 'A future date cannot be chosen or shows a message; nothing is sent.', actual: `Date picker max: ${max || 'none'}; message "${m || 'none'}".` + blockedText(calls),
      pass, severity: 'Major', mark: [fbox(page, ST.doi)], markLabel: pass ? 'future date rejected' : 'future date 2030 accepted' }));
    await s.done();
  });

  test('TC_ORG_065 date of incorporation vs year of incorporation', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', [], { doi: '2019-05-10' });
    await publish(page).click(); await page.waitForTimeout(2000);
    const m = await errOf(page, ST.doi);
    const pass = !!m && !calls.length;
    await rec(page, base({ id: 'TC_ORG_065', title: 'Date of incorporation must match the Year of Incorporation given on the Contact Card', type: 'Negative', priority: 'Medium', data: 'Contact Card year 2021; Date of incorporation 10-05-2019',
      steps: ['Open Step 4 (Contact Card year is 2021) and fill all fields validly', 'Set Date of incorporation to 10-05-2019', 'Click "Save & Publish"'],
      expected: 'The two values must agree: a message (or a pre-filled, consistent date) prevents storing 2019 against a year of incorporation 2021.', actual: `Message "${m || 'none'}".` + blockedText(calls),
      pass, severity: 'Minor', mark: [fbox(page, ST.doi)], markLabel: pass ? 'mismatch detected' : 'date 2019 accepted with year 2021' }));
    await s.done();
  });

  test('TC_ORG_066 GSTIN format', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', ['gstin']);
    const a = acct('A');
    const bad = ['ABCDEFGHIJKLMNO', '07AAACA1234A1Z', gstinFor('AAACZ9999Z'), (a.gstin || '').toLowerCase(), (a.gstin || '') + '5'];
    const out = [];
    for (const v of bad) { await fld(page, ST.gstin).fill(v); await fld(page, ST.gstin).blur(); await page.waitForTimeout(400); out.push({ v, got: await fld(page, ST.gstin).inputValue(), m: await errOf(page, ST.gstin) }); }
    await fld(page, ST.gstin).fill('ABCDEFGHIJKLMNO');
    await publish(page).click(); await page.waitForTimeout(2000);
    const pass = out.slice(0, 3).every((o) => o.m) && !calls.length;
    await rec(page, base({ id: 'TC_ORG_066', title: 'GSTIN in a wrong format or not matching the entity PAN is rejected', type: 'Negative', priority: 'High',
      data: `${bad.join('; ')} (entity PAN ${a.pan})`, steps: ['Open Step 4 and fill all fields validly', 'Type each value in GSTIN and click outside', 'Click "Save & Publish" with "ABCDEFGHIJKLMNO"'],
      expected: 'GSTIN must have 15 characters with characters 3 to 12 equal to the entity PAN (BR-SF03-08); otherwise a message is shown and nothing is sent.',
      actual: out.map((o) => `${o.v} → "${o.got}": ${o.m ? '"' + o.m + '"' : 'no message'}`).join('; ') + '.' + blockedText(calls),
      pass, severity: 'Major', mark: [fbox(page, ST.gstin)], markLabel: pass ? 'GSTIN validated' : 'invalid GSTIN accepted and submitted' }));
    await s.done();
  });

  test('TC_ORG_067 founding year question', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    const defNo = await yn(page, ST.foundSame, 'No').getAttribute('aria-pressed');
    const shownNo = await lab(page, ST.foundDetails).isVisible().catch(() => false);
    await yn(page, ST.foundSame, 'Yes').click(); await page.waitForTimeout(300);
    const shownYes = await lab(page, ST.foundDetails).isVisible().catch(() => false);
    await fillStep4(page, 'A', ['foundSame']);
    await yn(page, ST.foundSame, 'No').click(); await page.waitForTimeout(300);
    await publish(page).click(); await page.waitForTimeout(1500);
    const m = await errOf(page, ST.foundDetails);
    const pass = shownNo && !shownYes && /required/i.test(m) && !calls.length;
    await rec(page, base({ id: 'TC_ORG_067', title: 'Founding year question: "No" shows a mandatory details field, "Yes" hides it', type: 'Positive', priority: 'Medium', data: 'No → details empty; Yes',
      steps: ['Open Step 4', 'Look at "Is the founding year the same as the year of incorporation of your entity?"', 'Click "Yes", then "No"', 'Leave the details empty and click "Save & Publish"'],
      expected: '"No" shows "Founding year is different from the year of incorporation. Please provide details *" which is mandatory; "Yes" hides it.',
      actual: `Default "No" pressed: ${defNo}; details shown with No: ${shownNo}; with Yes: ${shownYes}; message when empty: "${m || 'none'}".` + blockedText(calls),
      pass, severity: 'Minor', mark: [fbox(page, ST.foundSame), fbox(page, ST.foundDetails)], markLabel: pass ? 'conditional field works' : 'conditional field wrong' }));
    await s.done();
  });

  test('TC_ORG_068 headquarters country state city', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A'); await blockWrites(page);
    const st0 = await fld(page, ST.hqState).isDisabled(), c0 = await fld(page, ST.hqCity).isDisabled();
    const countries = (await selOptions(page, ST.hqCountry)).slice(1);
    await fld(page, ST.hqCountry).selectOption({ label: 'India' }); await page.waitForTimeout(800);
    const st1 = await fld(page, ST.hqState).isDisabled(); const states = (await selOptions(page, ST.hqState)).length - 1;
    await fld(page, ST.hqState).selectOption({ label: 'Delhi' }); await page.waitForTimeout(500);
    const c1 = await fld(page, ST.hqCity).isDisabled(); await fld(page, ST.hqCity).fill('New Delhi');
    const pass = st0 && c0 && !st1 && states >= 36 && !c1;
    await rec(page, base({ id: 'TC_ORG_068', title: 'Headquarters: State is enabled after Country, City after State', type: 'Positive', priority: 'Medium', data: 'India / Delhi / New Delhi',
      steps: ['Open Step 4', 'Look at "Where is the startup headquartered?"', 'Choose Country India, State Delhi, type City New Delhi'],
      expected: 'State and City are disabled until the parent value is chosen; India lists all states / UTs.',
      actual: `Countries: ${countries.join(', ')}; before: State disabled=${st0}, City disabled=${c0}; after India: State disabled=${st1} (${states} states); after Delhi: City disabled=${c1}.`,
      pass, severity: 'Minor', mark: [fbox(page, ST.hqCountry), fbox(page, ST.hqState), fbox(page, ST.hqCity)], markLabel: pass ? 'dependent lists work' : 'dependent lists wrong' }));
    await s.done();
  });

  test('TC_ORG_069 founding team members', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A');
    const n0 = await page.locator('label', { hasText: ST.fName }).count();
    await page.getByRole('button', { name: /Add another founding team member/ }).click(); await page.waitForTimeout(500);
    const n1 = await page.locator('label', { hasText: ST.fName }).count();
    await publish(page).click(); await page.waitForTimeout(1500);
    const second = page.locator('label', { hasText: ST.fName }).nth(1).locator('xpath=ancestor::div[.//input][1]');
    const m2 = (await msgIn(second)).join(' / ');
    const roles = await selOptions(page, ST.fRole); const genders = await selOptions(page, ST.fGender);
    // remove the second member: a button without text (icon) inside the block that holds member 2's four fields
    const removeBtn = page.getByRole('button', { name: /Remove founding team member 2/ });
    let n2 = n1; const rc = await removeBtn.count();
    if (rc === 1) { await removeBtn.click().catch(() => {}); await page.waitForTimeout(500); n2 = await page.locator('label', { hasText: ST.fName }).count(); }
    const pass = n0 === 1 && n1 === 2 && /required/i.test(m2) && !calls.length && roles.slice(1).join(',') === 'Founder,Co-founder,Others' && genders.slice(1).join(',') === 'Male,Female,Others' && rc === 1 && n2 === 1;
    await rec(page, base({ id: 'TC_ORG_069', title: 'Founding team: a second member can be added and its fields are mandatory', type: 'Positive', priority: 'Medium', data: 'Member 1 Asha Verma; member 2 left empty',
      steps: ['Open Step 4 and fill all fields validly', 'Click "Add another founding team member"', 'Leave member 2 empty and click "Save & Publish"', 'Remove member 2'],
      expected: 'A second block (name, designation, role, gender) is added; its empty mandatory fields show "This field is required"; role options Founder / Co-founder / Others, gender Male / Female / Others; the block can be removed.',
      actual: `Members before: ${n0}; after Add: ${n1}; member 2 message "${m2 || 'none'}"; roles ${roles.slice(1).join(' / ')}; genders ${genders.slice(1).join(' / ')}; "Remove founding team member 2" buttons: ${rc}; members after remove: ${n2}.` + blockedText(calls),
      pass, severity: 'Minor', mark: [page.getByRole('button', { name: /Add another founding team member/ })], markLabel: pass ? 'founding team members work' : 'founding team member rules wrong' }));
    await s.done();
  });

  test('TC_ORG_070 employees must be a whole number', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await fillStep4(page, 'A', [], { direct: '-5' });
    await fld(page, ST.indirect).fill('1.5');
    const min = await fld(page, ST.direct).getAttribute('min');
    await publish(page).click(); await page.waitForTimeout(2000);
    const m1 = await errOf(page, ST.direct), m2 = await errOf(page, ST.indirect);
    const pass = !!m1 && !!m2 && !calls.length;
    await rec(page, base({ id: 'TC_ORG_070', title: 'Employee numbers must be whole numbers of 0 or more', type: 'Negative', priority: 'Medium', area: A_P4, journeyText: J.p4, screenName: SCREEN.step4p,
      data: 'Direct -5; Indirect 1.5', steps: ['Open Step 4 and fill all fields validly', 'Type -5 in "Direct" and 1.5 in "Indirect" employees', 'Click "Save & Publish"'],
      expected: 'Negative and decimal numbers are rejected with a message; nothing is sent.', actual: `min attribute: ${min || 'none'}; Direct message "${m1 || 'none'}"; Indirect message "${m2 || 'none'}".` + blockedText(calls),
      pass, severity: 'Minor', mark: [fbox(page, ST.direct), fbox(page, ST.indirect)], markLabel: pass ? 'employee numbers validated' : 'negative / decimal employees accepted' }));
    await s.done();
  });
});

// ==================================================================================================
test.describe('Persona details – Startup (account A)', () => {
  const PRE = () => `Logged in as organisation account A (${who('A')}); Contact Card saved; on Step 4 "Public Profile Details" for Startup.`;
  const base = (o) => onb('A', { area: A_P4, journeyText: J.p4, screenName: SCREEN.step4p, pre: PRE(), ...o });

  test('TC_ORG_071 empty save and publish', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const calls = await blockWrites(page);
    await publish(page).click(); await page.waitForTimeout(2000);
    const lines = [...new Set((await page.locator('main').innerText()).split('\n').map((x) => x.trim()).filter((l) => /is required|This field is required|Select at least one|Please select Yes or No/.test(l)))];
    const reqCount = (await page.locator('main').innerText()).split('\n').filter((l) => /This field is required/.test(l)).length;
    const pass = lines.some((l) => /Professional headline is required/.test(l)) && lines.some((l) => /Address 1 is required/.test(l)) && reqCount >= 10 && !calls.length;
    await rec(page, base({ id: 'TC_ORG_071', title: 'Save & Publish with an empty Startup form shows required messages and saves nothing', type: 'Negative', priority: 'High', data: 'All fields empty',
      steps: ['Open Step 4 for Startup', 'Click "Save & Publish" without filling anything'],
      expected: 'A required message under every mandatory field (common fields and Startup fields); nothing is sent.',
      actual: `Messages: ${lines.join(' | ')}; "This field is required" shown ${reqCount} times.` + blockedText(calls),
      pass, severity: 'Major', mark: [headline(page), fbox(page, ST.type)], markLabel: pass ? 'required messages shown' : 'empty form not validated' }));
    await s.done();
  });

  test('TC_ORG_072 startup multi-select options', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A'); await blockWrites(page);
    const exp = { biz: ['B2B', 'B2C', 'B2B2C', 'B2G', 'D2C'], products: ['Product', 'Service', 'Platform / Marketplace', 'Hardware', 'Software / SaaS'],
      model: ['Subscription', 'Commission / Transaction fee', 'Freemium', 'Advertising', 'Licensing', 'Direct sales', 'Others'], audience: ['Consumers', 'MSMEs', 'Large Enterprises', 'Government', 'NGOs', 'Rural', 'Urban'] };
    const got = {}; for (const k of Object.keys(exp)) got[k] = await msOptions(page, ST[k]);
    const tech = await msOptions(page, ST.tech);
    await pick(page, ST.biz, ['B2B', 'B2C']); const sel = (await fbox(page, ST.biz).locator('button[aria-haspopup="listbox"]').innerText()).trim();
    const pass = Object.keys(exp).every((k) => JSON.stringify(got[k]) === JSON.stringify(exp[k])) && tech.length >= 20 && /B2B/.test(sel) && /B2C/.test(sel);
    await rec(page, base({ id: 'TC_ORG_072', title: 'Startup multi-selects offer the expected options and keep several choices', type: 'Positive', priority: 'Medium', data: 'Business type B2B + B2C',
      steps: ['Open Step 4', 'Open each multi-select (type of business, products / services, technology, business model, target audience)', 'Choose B2B and B2C'],
      expected: `Type of business: ${exp.biz.join(', ')}; products: ${exp.products.join(', ')}; business model: ${exp.model.join(', ')}; target audience: ${exp.audience.join(', ')}; technologies list; several choices kept.`,
      actual: Object.keys(exp).map((k) => `${k}: ${got[k].join(', ')}`).join('; ') + `; technology: ${tech.length} options; business type shows "${sel}".`,
      pass, severity: 'Minor', mark: [fbox(page, ST.biz)], markLabel: pass ? 'options as expected' : 'options differ' }));
    await s.done();
  });

  test('TC_ORG_073 startup drop-down options', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A'); await blockWrites(page);
    const exp = { stage: ['Bootstrapped', 'Pre-seed', 'Seed', 'Pre-Series A', 'Series A', 'Series B and above'], revenue: ['Pre-revenue', '< ₹10 L', '₹10 L–1 Cr', '₹1–10 Cr', '₹10–50 Cr', '₹50–100 Cr', '> ₹100 Cr'],
      funding: ['Not raised', '< ₹50 L', '₹50 L–2 Cr', '₹2–10 Cr', '₹10–50 Cr', '> ₹50 Cr'] };
    const got = {}; for (const k of Object.keys(exp)) got[k] = (await selOptions(page, ST[k])).slice(1);
    const pat = await yn(page, ST.patents, 'No').getAttribute('aria-pressed'); const prof = await yn(page, ST.profitable, 'No').getAttribute('aria-pressed');
    const pass = Object.keys(exp).every((k) => JSON.stringify(got[k]) === JSON.stringify(exp[k]));
    await rec(page, base({ id: 'TC_ORG_073', title: 'Funding stage, annual revenue and funding raised offer the expected ranges', type: 'Positive', priority: 'Low', data: 'Drop-downs on Step 4',
      steps: ['Open Step 4', 'Open "Indicate the funding stage", "annual revenue range" and "funding range raised"'],
      expected: Object.keys(exp).map((k) => `${k}: ${exp[k].join(', ')}`).join('; ') + '.', actual: Object.keys(exp).map((k) => `${k}: ${got[k].join(', ')}`).join('; ') + `. Patents default "No": ${pat}; profitable default "No": ${prof}.`,
      pass, severity: 'Minor', mark: [fbox(page, ST.stage), fbox(page, ST.revenue), fbox(page, ST.funding)], markLabel: pass ? 'ranges as expected' : 'ranges differ' }));
    await s.done();
  });

  test('TC_ORG_074 individual questions on organisation form', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A'); await blockWrites(page);
    const txt = await page.locator('main').innerText();
    const ph = (await intro(page).getAttribute('placeholder')) || '';
    const found = ['Are you a professional?', 'full time working experience', 'Possible roles for collaborations', 'Personal Vlog', 'your work experience'].filter((t) => txt.includes(t) || (t === 'your work experience' && /your work experience/.test(ph)));
    const pass = !found.length;
    await rec(page, base({ id: 'TC_ORG_074', title: 'Organisation persona form asks only organisation questions', type: 'Negative', priority: 'Low', data: 'Startup form of an organisation account',
      steps: ['Open Step 4 for Startup', 'Read the FUNCTIONAL DETAILS and CONTACT DETAILS sections'],
      expected: 'Only questions that apply to an organisation (one template per persona RTM-0738; Step 3 shows the chosen persona only RTM-0714); no personal questions.',
      actual: found.length ? `Personal questions shown: ${found.map((f) => '"' + f + '"').join(', ')}; "Are you a professional?" is mandatory.` : 'No personal questions.',
      pass, severity: 'Minor', mark: [lab(page, ST.prof), lab(page, ST.roles), lab(page, /^Personal Vlog/)], markLabel: pass ? 'organisation questions only' : 'personal questions on an organisation form' }));
    await s.done();
  });

  test('TC_ORG_075 headline and introduction limits', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A'); await blockWrites(page);
    await headline(page).fill('H'.repeat(120)); await intro(page).fill('I'.repeat(230));
    const h = (await headline(page).inputValue()).length, i = (await intro(page).inputValue()).length;
    const counter = (await page.locator('main').innerText()).match(/(\d+)\/200/);
    const pass = h === 100 && i === 200 && counter && counter[1] === '200';
    await rec(page, base({ id: 'TC_ORG_075', title: 'Professional Headline is limited to 100 and Brief Introduction to 200 characters', type: 'Negative', priority: 'Low', data: '120 and 230 characters',
      steps: ['Open Step 4', 'Paste 120 characters in Professional Headline and 230 in Brief Introduction'],
      expected: 'Headline keeps 100 characters, introduction 200 with the counter "200/200".', actual: `Headline ${h}, introduction ${i}, counter "${counter ? counter[0] : 'none'}".`,
      pass, severity: 'Minor', mark: [headline(page), intro(page)], markLabel: pass ? 'limits enforced' : 'limits not enforced' }));
    await s.done();
  });

  test('TC_ORG_076 do it later on persona details', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    await page.getByRole('button', { name: 'Do it later' }).click(); await settle(page, 2500);
    const url = page.url(); const li = await loggedIn(page);
    const me = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.json()).catch(() => ({})));
    const cc = await page.evaluate(() => fetch('/api/v1/me/contact-card').then((r) => r.json()).catch(() => ({})));
    const pass = !/\/register\//.test(url) && li && !(me.personas || []).some((p) => /PUBLISHED/i.test(p.status)) && cc.pan === acct('A').pan;
    await rec(page, base({ id: 'TC_ORG_076', title: '"Do it later" on Persona Details leaves onboarding; Contact Card draft kept, nothing published', type: 'Positive', priority: 'Medium', data: 'Step 4 not filled',
      steps: ['Open Step 4 for Startup', 'Click "Do it later"'],
      expected: 'Landing page opens logged in; the saved Contact Card is kept; no persona is published (UJ-IDR-07 "Do it later: landing page logged in; draft kept").',
      actual: `URL ${url.replace(L.BASE, '') || '/'}; logged in: ${li}; personas: ${JSON.stringify(me.personas || [])}; onboarding next step: ${(me.onboarding || {}).nextStep}; Contact Card PAN kept: ${cc.pan === acct('A').pan}.`,
      pass, severity: 'Minor', mark: [page.locator('header').first()], markLabel: pass ? 'left onboarding, draft kept' : 'Do it later failed' }));
    await s.done();
  });
});

// ==================================================================================================
test.describe('Submit and after submit (account A)', () => {
  const PRE = () => `Logged in as organisation account A (${who('A')}); Contact Card saved.`;
  const base = (o) => onb('A', { area: A_AFTER, journeyText: J.after, pre: PRE(), ...o });

  test('TC_ORG_077 save and publish startup', async ({ browser }) => {
    test.setTimeout(150_000);
    const s = await asUser(browser, 'A'); const page = s.page; await openStep4(page, 'A');
    const writes = [];
    page.on('response', async (r) => { if (r.url().includes('/api/v1/') && r.request().method() !== 'GET') writes.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
    await fillStep4(page, 'A');
    const ent = page.waitForResponse((r) => /\/api\/v1\/entities$/.test(r.url()) && r.request().method() === 'POST', { timeout: 30000 }).catch(() => null);
    await publish(page).click();
    await page.waitForTimeout(1200); const t = await toasts(page);
    const er = await ent; const entBody = er ? await er.json().catch(() => ({})) : {};
    await page.waitForURL('**/profile/dashboard', { timeout: 30000 }).catch(() => {}); await settle(page, 3000);
    saveAcct('A', { entityBhaskarId: entBody.bhaskarId, entityId: entBody.entityId });
    const pass = t.some((x) => /profile has been saved/i.test(x)) && /\/profile\/dashboard/.test(page.url()) && er && er.status() < 300 && entBody.memberRole === 'administrator';
    await rec(page, base({ id: 'TC_ORG_077', title: 'Save & Publish with valid Startup and entity details submits the onboarding', type: 'Positive', priority: 'Critical', area: A_ENT, journeyText: J.entity, screenName: SCREEN.step4,
      pre: PRE() + ' On Step 4 for Startup.', data: `Private Limited Company; CIN ${acct('A').cin}; legal name "${acct('A').legal}"; date 15-04-2021; GSTIN ${acct('A').gstin}; founder Asha Verma (Director, Founder, Female); 12 employees; B2B; Software / SaaS; Bootstrapped; Subscription; MSMEs; Pre-revenue; Not raised`,
      steps: ['Open Step 4 for Startup', 'Fill all mandatory fields with the data', 'Click "Save & Publish"'],
      expected: 'Profile saved; the organisation entity is created with the user as Entity Administrator (BR-11-01); the dashboard opens.',
      actual: `Toast: "${t.join(' | ')}"; write calls: ${writes.join('; ')}; entity: ${entBody.bhaskarId || '-'} type ${entBody.entityType}, CIN ${entBody.cinLlpin}, PAN ${entBody.pan}, role ${entBody.memberRole}, verification ${entBody.verificationStatus}, MCA checked ${entBody.mcaChecked}; now on ${page.url().replace(L.BASE, '')}.`,
      pass: !!pass, severity: 'Critical', mark: [page.getByText('Your personas').first()], markLabel: pass ? 'onboarding submitted' : 'submit failed' }));
    await s.done();
  });

  test('TC_ORG_078 organisation goes to DPIIT review', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.dash);
    const home = await page.evaluate(() => fetch('/api/v1/me/home').then((r) => r.json()).catch(() => ({})));
    const p = (home.personas || [])[0] || {};
    const card = page.locator('main').getByText(/^(Published|Under DPIIT review|Verification pending|Verified|Draft)$/).first();
    const shown = (await card.innerText().catch(() => '')).trim();
    const pass = /Under DPIIT review|Verification pending/i.test(shown) && /UNDER_REVIEW|PENDING|IN_REVIEW/i.test(p.verificationStatus || '');
    await rec(page, base({ id: 'TC_ORG_078', title: 'After submit the organisation persona is "Under DPIIT review" (not published until verified)', type: 'Positive', priority: 'Critical', screenName: SCREEN.dash,
      data: 'Startup persona just submitted', steps: ['Submit the Startup persona (TC_ORG_077)', 'Read the persona status on the dashboard under "Your personas"'],
      expected: 'Status "Under DPIIT review" (BR-07-10, BR-08-08, RTM-0150: organisations always go to DPIIT review; profile stays a draft until verified, RTM-0718).',
      actual: `Dashboard status: "${shown}"; API /me/home: status ${p.status}, verificationStatus ${p.verificationStatus}, completion ${p.completionPct}%.`,
      remarks: 'Database: role_master.verification_required = false for all 10 organisation personas (see TC_ORG_101).',
      pass, severity: 'Major', mark: [card], markLabel: pass ? 'under DPIIT review' : `status "${shown}" – not sent to DPIIT review` }));
    await s.done();
  });

  test('TC_ORG_079 dashboard organisation card', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.dash);
    const a = acct('A'); const txt = await page.locator('main').innerText();
    const has = { legal: txt.includes(a.legal), admin: /Administrator/.test(txt), entityId: !!a.entityBhaskarId && txt.includes(a.entityBhaskarId), userId: txt.includes(a.id), persona: /Your personas[\s\S]*Startup/.test(txt), account: /Account\s*\n?\s*Organisation/.test(txt) };
    const pass = Object.values(has).every(Boolean);
    await rec(page, base({ id: 'TC_ORG_079', title: 'Dashboard shows the organisation, the Administrator role and the Startup persona', type: 'Positive', priority: 'High', screenName: SCREEN.dash,
      data: `Legal name "${a.legal}"`, steps: ['Log in as account A after submit', 'Open the dashboard'],
      expected: '"Your organisation" shows the legal name, role Administrator (BR-11-01) and account type Organisation; "Your personas" shows Startup.',
      actual: Object.entries(has).map(([k, v]) => `${k}: ${v}`).join(', ') + `. User BHASKAR ID ${a.id}; entity BHASKAR ID ${a.entityBhaskarId}.`,
      remarks: 'Two BHASKAR IDs are shown for one organisation account (user and entity); RTM-0136 / IDR-OP-147 – BA to confirm which one the organisation should see.',
      pass, severity: 'Major', mark: [page.getByText('Your organisation').first(), page.getByText(a.legal).first()], markLabel: pass ? 'organisation card correct' : 'organisation card incomplete' }));
    await s.done();
  });

  test('TC_ORG_080 manage users locked before verification', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.members);
    const verif = ((await page.locator('main').innerText()).match(/Verification\s*\n?\s*([^\n]+)/) || [])[1] || '';
    await go(page, 'A', U.invites);
    const form = await page.getByRole('button', { name: 'Send invitation' }).count();
    let result = 'no invite form';
    if (form) {
      const inv = `qa.org.invitee.${Date.now()}@example.com`;
      await page.getByLabel(/^E-mail/).fill(inv);
      const roles = await page.getByLabel(/^Role/).evaluate((s2) => [...s2.options].map((o) => o.text).slice(1));
      await page.getByLabel(/^Role/).selectOption({ label: 'Viewer' });
      const [r] = await Promise.all([page.waitForResponse((x) => /invitation/i.test(x.url()) && x.request().method() === 'POST', { timeout: 15000 }).catch(() => null), page.getByRole('button', { name: 'Send invitation' }).click()]);
      await page.waitForTimeout(1500);
      result = `invite form open (roles: ${roles.join(', ')}); "Send invitation" for ${inv} → ${r ? 'HTTP ' + r.status() + ' ' + (await r.text()).slice(0, 120) : 'no request'}; toast "${(await toasts(page)).join(' | ')}"`;
      saveAcct('A', { invitee: inv, inviteStatus: r ? r.status() : 0 });
    }
    const st = acct('A').inviteStatus || 0;
    const pass = !form || st >= 400;
    await rec(page, base({ id: 'TC_ORG_080', title: 'Manage Users (inviting users) is locked until the organisation is verified', type: 'Negative', priority: 'High', screenName: SCREEN.members + ' > Invitations',
      data: 'Invite e-mail qa.org.invitee.<n>@example.com, role Viewer', steps: ['Account icon > Manage Users', 'Read "Verification"', 'Open tab "Invitations", enter the e-mail, role Viewer, click "Send invitation"'],
      expected: 'While verification is pending, Manage Users is locked: no invitation can be sent (BR-07-11, BR-12-01, RTM-0729).',
      actual: `Verification shown: "${verif.trim()}". ${result}.`, remarks: 'Role list contains "Co-administrator", which IDR-OP-04 says was dropped (DEC-IDR-066).',
      pass, severity: 'Major', mark: [page.getByRole('button', { name: 'Send invitation' }), page.getByLabel(/^E-mail/)], markLabel: pass ? 'Manage Users locked' : 'invitation sent before verification' }));
    // clean-up: revoke the test invitation if it was created
    if (st && st < 300) {
      await page.reload(); await settle(page);
      const rev = page.getByRole('button', { name: /Revoke/ }).first();
      if (await rev.count()) { await rev.click().catch(() => {}); await page.waitForTimeout(800); const c = page.getByRole('button', { name: /^(Revoke|Confirm|Yes)/ }).last(); if (await c.count()) await c.click().catch(() => {}); await page.waitForTimeout(1000); }
    }
    await s.done();
  });

  test('TC_ORG_081 apply and publish locked before verification', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.dash);
    const applyLink = await page.getByRole('link', { name: /Apply for recognition/ }).count();
    await go(page, 'A', U.apply);
    const btn = page.getByRole('button', { name: 'Apply Now' }).or(page.getByRole('link', { name: 'Apply Now' })).first();
    const dis = await btn.isDisabled().catch(() => false);
    const before = s.off.length;
    const apiP = page.waitForResponse((r) => /recognition\/apply-now/.test(r.url()), { timeout: 10000 }).catch(() => null);
    await btn.click().catch(() => {}); const api = await apiP; await page.waitForTimeout(3000);
    const offsite = s.off.slice(before).filter((u) => /nsws/i.test(u));
    const nowUrl = page.url();
    await go(page, 'A', U.manage);
    const dirBtn = page.getByRole('button', { name: 'Show in directory' });
    const dirEnabled = (await dirBtn.count()) ? await dirBtn.isEnabled() : false;
    await go(page, 'A', U.apply);
    const pass = !applyLink && (dis || (!offsite.length && !(api && api.status() < 300))) && !dirEnabled;
    await rec(page, base({ id: 'TC_ORG_081', title: 'Service applications (Apply for recognition) and directory publishing are locked until the organisation is verified', type: 'Negative', priority: 'High', screenName: SCREEN.apply + '; ' + SCREEN.dash,
      data: 'Organisation not verified', steps: ['Open the dashboard', 'Click "Apply for recognition"', 'Click "Apply Now"', 'Account icon > Manage Personas: look at "Show in directory"'],
      expected: 'Until DPIIT verifies the organisation, applying for services and publishing are locked (BR-07-11, RTM-0718, RTM-0729).',
      actual: `Dashboard "Apply for recognition" link: ${applyLink ? 'shown' : 'not shown'}; "Apply Now" disabled: ${dis}; GET /me/recognition/apply-now → ${api ? api.status() : 'no call'}; browser then went to: ${offsite[0] || nowUrl} (navigation to NSWS blocked by the test); "Show in directory" enabled: ${dirEnabled}.`,
      pass, severity: 'Major', mark: [btn], markLabel: pass ? 'locked before verification' : 'Apply Now open for unverified organisation' }));
    await s.done();
  });

  test('TC_ORG_082 entity fields locked after submit', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.edit);
    await lab(page, CC.pan).waitFor({ timeout: 20000 });
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some((i) => /^[A-Z]{5}\d{4}[A-Z]$/.test(i.value)), null, { timeout: 15000 }).catch(() => {});
    const panDis = await fld(page, CC.pan).isDisabled(); const panVal = await fld(page, CC.pan).inputValue();
    // step 1 saved unchanged (same data) to reach the entity fields; every other write is blocked
    const blocked = [];
    await page.route('**/api/**', (route) => { const r = route.request(); if (r.method() !== 'GET' && !/contact-card/.test(r.url())) { blocked.push(r.method() + ' ' + new URL(r.url()).pathname); return route.abort(); } return route.continue(); });
    await page.getByRole('button', { name: /Save and continue/ }).click(); await settle(page, 2500);
    await lab(page, ST.type).waitFor({ timeout: 20000 }).catch(() => {});
    const state = {};
    for (const [k, re] of Object.entries({ type: ST.type, cin: ST.cin, legal: ST.legal, doi: ST.doi, regAddr: ST.regAddr })) state[k] = await fld(page, re).evaluate((e) => ({ dis: !!(e.disabled || e.readOnly), v: e.value })).catch(() => ({ dis: null, v: '' }));
    const editable = Object.entries(state).filter(([, v]) => v.dis === false).map(([k]) => k);
    const pass = panDis && !editable.length;
    await rec(page, base({ id: 'TC_ORG_082', title: 'Entity type, CIN, legal name, date of incorporation and entity PAN are read-only after submit', type: 'Negative', priority: 'High', screenName: SCREEN.edit,
      data: `PAN ${panVal}; CIN ${state.cin.v}`, steps: ['Account icon > Manage Personas > "Edit Startup"', 'Check the PAN field', 'Click "Save and continue" (no change)', 'Check Type of entity, CIN, Legal name, Date of incorporation, Registered address'],
      expected: 'Saved entity type, CIN / LLPIN, legal name, incorporation date, PAN and MCA address cannot be changed (BR-07-07, BR-26-01).',
      actual: `PAN editable: ${!panDis}. ` + Object.entries(state).map(([k, v]) => `${k}: ${v.dis === false ? 'EDITABLE' : 'read-only'} ("${String(v.v).slice(0, 30)}")`).join('; ') + `.${blocked.length ? ' Blocked: ' + blocked.join(', ') : ''}`,
      pass, severity: 'Major', mark: [fbox(page, ST.type), fbox(page, ST.cin), fbox(page, ST.legal), fbox(page, ST.doi)], markLabel: pass ? 'identity fields locked' : 'identity fields editable after submit' }));
    await s.done();
  });

  test('TC_ORG_083 government checks status', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.verif);
    const txt = await page.locator('main').innerText();
    const cin = acct('A').cin;
    const m = txt.match(/Government checks([\s\S]*?)(Upload documents|Verification status|$)/);
    const block = (m ? m[1] : '').replace(/\n+/g, ' | ').trim();
    const pass = txt.includes(cin) && /Waiting for the source|Verified|Not verified|Checked by DPIIT/.test(block) && /asked again|checked/i.test(block);
    await rec(page, base({ id: 'TC_ORG_083', title: 'Entity verification shows the CIN check; an unavailable MCA source stays "pending" and is retried', type: 'Positive', priority: 'Medium', screenName: SCREEN.verif,
      data: `CIN ${cin}`, steps: ['Account icon > Manage Personas > Entity verification "View status"', 'Read "Government checks"'],
      expected: 'The CIN check and its result are shown; when MCA does not answer the check stays pending and is retried, never failed (BR-SF03-02, BR-SF03-03).',
      actual: `Government checks: "${block.slice(0, 300)}".`,
      remarks: 'BLOCKER for BR-07-05 / BR-11-02 / RTM-0581: on SIT the MCA source is "none (interim, until IDR-B4-03)", so pre-filling and locking of legal name, incorporation date and address from MCA cannot be tested. SIT MCA test data / integration is needed.',
      pass, severity: 'Major', mark: [page.getByText('Government checks').first().locator('xpath=..')], markLabel: pass ? 'CIN check pending, retried' : 'CIN check not shown' }));
    await s.done();
  });

  test('TC_ORG_084 verification needs a document', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.verif);
    const btn = page.getByRole('button', { name: /Submit for verification/ });
    const dis = await btn.isDisabled(); const lead = (await page.getByText(/At least one document is needed/).count()) > 0;
    const inputs = await page.locator('main input[type="file"]').evaluateAll((a) => a.map((i) => (document.querySelector(`label[for="${i.id}"]`) || {}).innerText + ' [' + i.accept + ']'));
    const pass = dis && lead && inputs.length === 4;
    await rec(page, base({ id: 'TC_ORG_084', title: '"Submit for verification" is disabled until at least one document is chosen', type: 'Negative', priority: 'High', screenName: SCREEN.verif,
      data: 'No document chosen', steps: ['Open Entity verification', 'Do not choose any file', 'Look at "Submit for verification"'],
      expected: 'Upload fields for the verification documents incl. the authorisation letter (form IDR-F034, UJ-IDR-07 step 3); the button is disabled until a document is chosen ("At least one document is needed").',
      actual: `Upload fields: ${inputs.join('; ')}; hint shown: ${lead}; button disabled: ${dis}.`,
      remarks: 'BRD: documents / authorisation letter belong to onboarding Step 3 (RTM-0151); SIT asks for them after onboarding on a separate page and the persona is published without them – BA to confirm.',
      pass, severity: 'Major', mark: [btn], markLabel: pass ? 'disabled without a document' : 'can submit without document' }));
    await s.done();
  });

  test('TC_ORG_085 document over 5 MB', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.verif); await blockWrites(page);
    const f = page.getByLabel('Certificate of incorporation', { exact: true });
    await f.setInputFiles(path.join(FIX, 'org-oversize-5_2MB.pdf')); await page.waitForTimeout(800);
    const box = f.locator('xpath=ancestor::div[contains(@class,"idr-page__field")][1]');
    const m = (await box.innerText()).replace(/\n+/g, ' | ');
    const dis = await page.getByRole('button', { name: /Submit for verification/ }).isDisabled();
    const pass = /larger than 5 MB/.test(m) && dis;
    await rec(page, base({ id: 'TC_ORG_085', title: 'A document larger than 5 MB is refused', type: 'Negative', priority: 'Medium', screenName: SCREEN.verif, data: 'org-oversize-5_2MB.pdf (5.2 MB)',
      steps: ['Open Entity verification', 'Choose a 5.2 MB PDF for "Certificate of incorporation"'],
      expected: '"This file is larger than 5 MB. Please choose a file of 5 MB or less." and the file is not kept (BR-11-04 prescribed formats).', actual: `Field: "${m}"; Submit disabled: ${dis}.`,
      pass, severity: 'Minor', mark: [box], markLabel: pass ? 'oversize file refused' : 'oversize file accepted' }));
    await s.done();
  });

  test('TC_ORG_086 document of a wrong type', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.verif);
    // only the document upload may reach the server; the verification submit is blocked
    const blocked = [];
    await page.route('**/api/**', (route) => { const r = route.request(); if (r.method() !== 'GET' && !/\/me\/documents$/.test(new URL(r.url()).pathname)) { blocked.push(r.method() + ' ' + new URL(r.url()).pathname); return route.abort(); } return route.continue(); });
    const f = page.getByLabel('PAN card', { exact: true });
    const accept = await f.getAttribute('accept');
    await f.setInputFiles(path.join(FIX, 'org-wrong-type.txt')); await page.waitForTimeout(500);
    const [r] = await Promise.all([page.waitForResponse((x) => /\/me\/documents$/.test(x.url()), { timeout: 15000 }).catch(() => null), page.getByRole('button', { name: /Submit for verification/ }).click()]);
    await page.waitForTimeout(600); const t = await toasts(page);
    const body = r ? await r.text() : '';
    const pass = !!r && r.status() === 415 && t.some((x) => /Only PDF, PNG and JPEG/.test(x)) && !blocked.some((b) => /verification/.test(b));
    await rec(page, base({ id: 'TC_ORG_086', title: 'A document that is not PDF, PNG or JPEG is refused', type: 'Negative', priority: 'Medium', screenName: SCREEN.verif, data: 'org-wrong-type.txt (plain text)',
      steps: ['Open Entity verification', 'Choose a .txt file for "PAN card"', 'Click "Submit for verification"'],
      expected: 'The file is refused with "Only PDF, PNG and JPEG files are accepted." and no verification is submitted.',
      actual: `accept="${accept}"; upload → ${r ? 'HTTP ' + r.status() + ' ' + body.slice(0, 110) : 'no request'}; toast "${t.join(' | ')}"; verification submit attempted: ${blocked.some((b) => /verification/.test(b))}.`,
      pass, severity: 'Major', mark: [page.locator('.Toastify__toast').first(), f.locator('xpath=ancestor::div[contains(@class,"idr-page__field")][1]')], markLabel: pass ? 'wrong file type refused' : 'wrong file type accepted' }));
    await s.done();
  });

  test('TC_ORG_087 upload documents and submit for verification', async ({ browser }) => {
    test.setTimeout(150_000);
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.verif);
    const writes = [];
    page.on('response', async (r) => { if (r.url().includes('/api/v1/') && r.request().method() !== 'GET') writes.push(`${r.request().method()} ${new URL(r.url()).pathname.replace(/[0-9a-f-]{36}/, '{id}')} → ${r.status()}`); });
    await page.getByLabel('Certificate of incorporation', { exact: true }).setInputFiles(path.join(FIX, 'org-certificate.pdf'));
    await page.getByLabel('PAN card', { exact: true }).setInputFiles(path.join(FIX, 'org-pan-card.png'));
    await page.getByLabel('Authorisation letter', { exact: true }).setInputFiles(path.join(FIX, 'org-authorisation.pdf'));
    await page.getByLabel('Note', { exact: true }).fill('QA SIT test – dummy documents, please ignore.');
    const vr = page.waitForResponse((r) => /\/entities\/[^/]+\/verification$/.test(r.url()) && r.request().method() === 'POST', { timeout: 40000 }).catch(() => null);
    await page.getByRole('button', { name: /Submit for verification/ }).click();
    const v = await vr; const vb = v ? await v.json().catch(() => ({})) : {};
    await settle(page, 2500);
    const txt = await page.locator('main').innerText();
    const status = (txt.match(/Verification status\s*\n?\s*([^\n]+)/) || [])[1] || '';
    const level = (txt.match(/Level \d[^\n]*/) || [])[0] || '';
    saveAcct('A', { verifCase: vb.caseId, docIds: (vb.data || {}).documentIds });
    const pass = !!v && v.status() < 300 && /Waiting for review|Under DPIIT review|Submitted/i.test(status + ' ' + level) && writes.filter((w) => /documents → 201/.test(w)).length === 3;
    await rec(page, base({ id: 'TC_ORG_087', title: 'Upload the verification documents and submit the organisation for DPIIT verification', type: 'Positive', priority: 'Critical', screenName: SCREEN.verif,
      data: 'Certificate of incorporation: org-certificate.pdf; PAN card: org-pan-card.png; Authorisation letter: org-authorisation.pdf; Note "QA SIT test – dummy documents, please ignore."',
      steps: ['Open Entity verification', 'Choose the three files', 'Type the note', 'Click "Submit for verification"'],
      expected: 'The documents are uploaded and the organisation goes to DPIIT review: status "Waiting for review" / "Under DPIIT review" (BR-07-10, RTM-0105, RTM-0159).',
      actual: `Calls: ${writes.join('; ')}. Case ${vb.caseId ? 'created' : 'not created'} (status ${vb.status}, level ${vb.currentLevel} of ${vb.levels}). Page: "${status.trim()}" ${level}.`,
      pass, severity: 'Critical', mark: [page.getByText(/Verification status/).first().locator('xpath=..')], markLabel: pass ? 'submitted for DPIIT verification' : 'verification not submitted' }));
    await s.done();
  });

  test('TC_ORG_088 status after verification submit', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.verif);
    const formGone = (await page.getByRole('button', { name: /Submit for verification/ }).count()) === 0;
    await go(page, 'A', U.members);
    const verif = ((await page.locator('main').innerText()).match(/Verification\s*\n?\s*([^\n]+)/) || [])[1] || '';
    const pass = formGone && /Waiting for DPIIT verification|Under DPIIT review/i.test(verif);
    await rec(page, base({ id: 'TC_ORG_088', title: 'After submitting for verification the documents cannot be submitted twice and the organisation shows "Waiting for DPIIT verification"', type: 'Positive', priority: 'Medium',
      screenName: SCREEN.verif + '; ' + SCREEN.members, data: 'Verification case submitted in TC_ORG_087',
      steps: ['Open Entity verification again', 'Open Users of your organisation and read "Verification"'],
      expected: 'No second upload / submit form while the case is open; the organisation is shown as waiting for DPIIT verification.',
      actual: `Upload form gone: ${formGone}; Users page Verification: "${verif.trim()}".`,
      pass, severity: 'Minor', mark: [page.getByText(/Waiting for DPIIT verification|Verification/).first()], markLabel: pass ? 'waiting for DPIIT verification' : 'status wrong' }));
    await s.done();
  });
});

// ==================================================================================================
test.describe('Second organisation – duplicate PAN / CIN and Ask to join (account B)', () => {
  const PRE = () => `Account A (${who('A')}) is registered with PAN ${acct('A').pan} and CIN ${acct('A').cin}. Second organisation account B (${who('B')}).`;
  const base = (o) => ({ persona: P_DUP, testUser: who('B'), pre: PRE(), ...o });

  test('TC_ORG_089-090 register account B and skip to dashboard', async ({ browser }) => {
    test.setTimeout(150_000);
    for (const f of [ACC.B, STATE.B]) if (fs.existsSync(f)) fs.unlinkSync(f);
    const s = await asUser(browser, 'B'); const page = s.page;
    const ts = Date.now(); const name = `QA Dup Organisation ${String(ts).slice(-6)}`; const email = `qa.org.b.${ts}@example.com`;
    saveAcct('B', { name, typedName: `  ${name}  `, email, pan: orgPan('C'), legal: `${name} Private Limited` });
    await openOrg(page);
    await R.org(page).fill(`  ${name}  `); await R.email(page).fill(email);
    await otpWait(page); await R.eVerify(page).click(); await enterOtp(page, L.OTP);
    let phone = mobile();
    for (let i = 0; i < 3; i++) { await R.phone(page).fill(phone); await otpWait(page); const r = await Promise.all([page.waitForResponse((x) => x.url().includes('/registration/mobile/otp')), R.pVerify(page).click()]).then((a) => a[0]); if (r.status() !== 409) break; phone = mobile(); }
    await enterOtp(page, L.OTP);
    await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.terms(page).check({ force: true });
    const [regResp] = await Promise.all([page.waitForResponse((x) => /\/api\/v1\/registration$/.test(x.url()), { timeout: 30000 }).catch(() => null), R.submit(page).click()]);
    const reqName = regResp ? JSON.parse(regResp.request().postData() || '{}').entityName : '';
    const idText = page.getByText(/BHASKAR ID\s*:/).first();
    const created = await idText.waitFor({ timeout: 25000 }).then(() => true).catch(() => false);
    const id = created ? (await idText.innerText()).replace(/.*:\s*/, '').trim() : '';
    saveAcct('B', { id, phone }); listUser({ id, email }, 'Account B – second organisation: duplicate PAN / CIN of account A, Ask to join');
    await page.context().storageState({ path: STATE.B });
    await rec(page, base({ id: 'TC_ORG_089', title: 'Second organisation account registered; Organisation Name typed with leading / trailing spaces', type: 'Positive', priority: 'High', area: A_SIGN, journeyText: J.signup, screenName: SCREEN.reg,
      pre: 'Browser on https://sit.bhaskardev.in/register (not logged in).', testUser: `${id} / ${email}`,
      data: `Organisation Name "  ${name}  " (2 spaces before and after); ${email}; +91 ${phone}; OTP ${L.OTP}`,
      steps: ['Select Organisation', 'Type the name with spaces, verify e-mail and mobile with OTP', 'Enter password twice, tick T&C, click "Create Your BHASKAR Account →"'],
      expected: 'Account created and BHASKAR ID shown; the name is stored without the leading / trailing spaces (checked in the database, TC_ORG_105).',
      actual: `Created: ${created}; BHASKAR ID ${id}; name sent to the server: "${reqName}".`,
      pass: created && /^OI-/.test(id), severity: 'Critical', mark: [idText], markLabel: created ? 'second organisation created ' + id : 'not created' }));
    const btn = page.getByRole('button', { name: /Skip to Dashboard/ });
    const hasBtn = await btn.count();
    if (hasBtn) await btn.click(); await settle(page, 3000);
    const url = page.url(); const li = await loggedIn(page);
    const txt = (await page.locator('body').innerText()).slice(0, 4000);
    const me = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.json()).catch(() => ({})));
    const homeShown = /\/profile\/dashboard/.test(url) && /Your personas|Home,/.test(txt);
    const pass = li && !homeShown;
    await rec(page, base({ id: 'TC_ORG_090', title: '"Skip to Dashboard" without a persona keeps the user logged in but does not open Home', type: 'Negative', priority: 'Medium', area: A_PERS, journeyText: 'UJ-IDR-01 / UJ-IDR-07 · BHASKAR ID pop-up → skip onboarding',
      screenName: 'Web (Desktop) – BHASKAR ID pop-up → ' + url.replace(L.BASE, ''), pre: 'Account B just created; BHASKAR ID pop-up open; no persona yet.',
      data: 'No persona', steps: ['In the BHASKAR ID pop-up click "Skip to Dashboard"'],
      expected: 'The landing page opens logged in (UJ-IDR-01 step 6 "Skip for now opens landing page logged in"); without a persona Home is blocked and onboarding is offered (RTM-0707, RTM-0710).',
      actual: `Button present: ${!!hasBtn}; URL ${url.replace(L.BASE, '') || '/'}; logged in: ${li}; Home dashboard shown: ${homeShown}; personas ${JSON.stringify(me.personas || [])}, next step ${(me.onboarding || {}).nextStep}.`,
      pass, severity: 'Minor', mark: [page.locator('main').first()], markLabel: pass ? 'no Home without persona' : 'Home shown without persona' }));
    await s.done();
  });

  test('TC_ORG_091 B chooses Startup', async ({ browser }) => {
    const s = await asUser(browser, 'B'); const page = s.page;
    await go(page, 'B', U.persona);
    await page.getByRole('radio', { name: /^Startup/ }).first().click();
    await page.getByRole('button', { name: /Save & Continue/ }).click();
    await page.waitForURL('**/basic-information?role=Startup', { timeout: 20000 }).catch(() => {}); await settle(page);
    const entity = await fld(page, CC.entity).inputValue().catch(() => '');
    const pass = /basic-information\?role=Startup/.test(page.url());
    await rec(page, base({ id: 'TC_ORG_091', title: 'Second organisation chooses Startup and reaches the Contact Card', type: 'Positive', priority: 'Medium', area: A_PERS, journeyText: J.persona, screenName: SCREEN.persona,
      data: 'Persona Startup', steps: ['Log in as account B', 'Choose "Startup"', 'Click "Save & Continue"'],
      expected: 'Contact Card for Startup opens; Entity Name shows the stored organisation name.', actual: `URL ${page.url().replace(L.BASE, '')}; Entity Name "${entity}".`,
      pass, severity: 'Major', mark: [fbox(page, CC.entity)], markLabel: pass ? 'Contact Card opened' : 'Contact Card not opened' }));
    await s.done();
  });

  test('TC_ORG_092 duplicate entity PAN on contact card', async ({ browser }) => {
    const s = await asUser(browser, 'B'); const page = s.page; await openCC(page, 'B');
    const a = acct('A');
    await fld(page, CC.year).selectOption('2021');
    await fld(page, CC.pin).fill('110001'); await fld(page, CC.pin).blur(); await page.waitForTimeout(3000);
    await fld(page, CC.district).selectOption({ label: 'New Delhi' });
    await fld(page, CC.pan).fill(a.pan);
    await fbox(page, CC.primary).getByRole('button', { name: 'Yes', exact: true }).click();
    const [resp] = await Promise.all([page.waitForResponse((r) => /\/me\/contact-card$/.test(r.url()) && r.request().method() !== 'GET', { timeout: 20000 }).catch(() => null), ccSave(page).click()]);
    await page.waitForTimeout(700); const t = await toasts(page); await page.waitForTimeout(1200);
    const body = resp ? await resp.text() : '';
    const join = page.getByRole('button', { name: /Request to join|Ask to join/ }).or(page.getByRole('link', { name: /Request to join|Ask to join/ }));
    const joinCount = await join.count();
    const blocked = !!resp && resp.status() === 409 && /basic-information/.test(page.url());
    const pass = blocked && joinCount > 0;
    await rec(page, base({ id: 'TC_ORG_092', title: 'Entity PAN already registered by another organisation is blocked and "Request to join" is offered', type: 'Negative', priority: 'Critical', area: A_CC, journeyText: J.dup, screenName: SCREEN.cc,
      data: `PAN ${a.pan} (already used by ${a.id})`, steps: ['Log in as account B, persona Startup', `Contact Card: Year 2021, Pin 110001, District New Delhi, PAN ${a.pan}, primary e-mail Yes`, 'Click "Save & Continue"'],
      expected: 'Blocked: "This organisation is already on BHASKAR" with a "Request to join" button (BR-07-06, BR-25-01, RTM-0723; UJ-IDR-25).',
      actual: `${resp ? 'PUT /me/contact-card → ' + resp.status() + ' ' + body.slice(0, 140) : 'no call'}; toast "${t.join(' | ') || 'none'}"; still on Contact Card: ${/basic-information/.test(page.url())}; "Request to join" / "Ask to join" options: ${joinCount}.`,
      pass, severity: 'Major', mark: [fbox(page, CC.pan), ccSave(page)], markLabel: pass ? 'duplicate PAN blocked, join offered' : 'duplicate PAN blocked but no "Request to join"' }));
    await s.done();
  });

  test('TC_ORG_093 log out from onboarding and resume', async ({ browser }) => {
    test.setTimeout(120_000);
    const s = await asUser(browser, 'B'); const page = s.page; await openCC(page, 'B');
    await page.getByRole('button', { name: /^Logout$|^Log out$/ }).first().click(); await settle(page, 2500);
    const afterUrl = page.url(); const outNow = !(await loggedIn(page));
    await go(page, 'B', U.cc);
    const back = /basic-information/.test(page.url()) && await loggedIn(page);
    const pass = outNow && back;
    await rec(page, base({ id: 'TC_ORG_093', title: '"Logout" on the onboarding screens logs out; logging in again resumes onboarding', type: 'Positive', priority: 'Medium', area: A_CC, journeyText: J.cc, screenName: SCREEN.cc,
      data: 'Account B e-mail, password, log-in OTP 448844', steps: ['On the Contact Card click "Logout"', 'Log in again (e-mail, password, OTP)', 'Open the onboarding'],
      expected: 'The session ends (UJ-IDR-07 step 1 "Log out"); after logging in again the user is back in onboarding.',
      actual: `After Logout: ${afterUrl.replace(L.BASE, '')}; logged out: ${outNow}. After log-in: ${page.url().replace(L.BASE, '')}; onboarding resumed: ${back}.`,
      pass, severity: 'Major', mark: [page.locator('main h1, main h2').first()], markLabel: pass ? 'logout / resume works' : 'logout failed' }));
    await s.done();
  });

  test('TC_ORG_094 duplicate CIN on startup form', async ({ browser }) => {
    test.setTimeout(180_000);
    const s = await asUser(browser, 'B'); const page = s.page; await openCC(page, 'B');
    const b = acct('B'); const a = acct('A');
    await fld(page, CC.year).selectOption('2021');
    await fld(page, CC.pin).fill('110001'); await fld(page, CC.pin).blur(); await page.waitForTimeout(3000);
    await fld(page, CC.district).selectOption({ label: 'New Delhi' });
    await fld(page, CC.pan).fill(b.pan);
    await fbox(page, CC.primary).getByRole('button', { name: 'Yes', exact: true }).click();
    await Promise.all([page.waitForResponse((r) => /\/me\/contact-card$/.test(r.url()) && r.request().method() !== 'GET', { timeout: 20000 }).catch(() => null), ccSave(page).click()]);
    await page.waitForURL('**/complete-profile?role=Startup', { timeout: 20000 }).catch(() => {});
    await openStep4(page, 'B');
    const writes = [];
    page.on('response', async (r) => { if (r.url().includes('/api/v1/') && r.request().method() !== 'GET') writes.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
    saveAcct('B', { cinTried: a.cin });
    await fillStep4(page, 'B', ['gstin'], { cin: a.cin, legal: b.legal });
    const ent = page.waitForResponse((r) => /\/api\/v1\/entities$/.test(r.url()) && r.request().method() === 'POST', { timeout: 30000 }).catch(() => null);
    await publish(page).click();
    const er = await ent; const entTxt = er ? await er.text() : '';
    await page.waitForTimeout(2500);
    const notice = (await page.locator('[role="status"]').filter({ hasText: /already registered/ }).first().innerText().catch(() => '')).replace(/\n+/g, ' | ');
    const me = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.json()).catch(() => ({})));
    const st = (me.personas || []).map((p) => `${p.roleCode} ${p.status}`).join(', ');
    const joinBtn = page.getByRole('link', { name: /Ask to join|Request to join/ }).or(page.getByRole('button', { name: /Ask to join|Request to join/ })).first();
    const joinShown = await joinBtn.count();
    const saved = writes.some((w) => /PUT \/api\/v1\/me\/personas\/Startup → 2/.test(w));
    const pass = !saved && !/PUBLISHED/i.test(st) && joinShown > 0;
    await rec(page, base({ id: 'TC_ORG_094', title: 'CIN already registered by another organisation blocks the submit (nothing saved) and offers "Request to join"', type: 'Negative', priority: 'Critical', area: A_ENT, journeyText: J.dup, screenName: SCREEN.step4,
      data: `Account B: own PAN ${b.pan}; CIN ${a.cin} (belongs to ${a.id})`, steps: ['Account B: save the Contact Card with a new PAN', 'On Step 4 select Private Limited Company and type the CIN of account A', 'Fill the other fields validly', 'Click "Save & Publish"'],
      expected: 'Submit is blocked before anything is saved: "This organisation is already on BHASKAR" with "Request to join" (BR-07-06, BR-25-03, RTM-0723; IDR-OP-128 duplicate check at onboarding Step 3).',
      actual: `Calls: ${writes.join('; ')}. POST /entities → ${er ? er.status() + ' ' + entTxt.slice(0, 120) : 'none'}. Notice: "${notice || 'none'}". Persona now: ${st || 'none'}. Join option shown: ${joinShown > 0}.`,
      pass, severity: 'Major', mark: [page.locator('[role="status"]').filter({ hasText: /already registered/ }).first()], markLabel: pass ? 'duplicate CIN blocked' : 'profile saved & published despite duplicate CIN' }));
    saveAcct('B', { dupNotice: notice, personaAfterDup: st });
    // TC_ORG_095: follow the "Ask to join the organisation" link of the notice (or open its target if the notice is gone)
    const href = joinShown ? await joinBtn.getAttribute('href').catch(() => null) : null;
    if (joinShown) { await joinBtn.click(); await settle(page, 2500); } else { await go(page, 'B', U.join); }
    await recJoinPage(page, joinShown ? `Link "Ask to join the organisation" (href ${href}) clicked from the duplicate notice.` : 'No join link on the page – join page opened by its URL.');
    await s.done();
  });

  async function recJoinPage(page, how) {
    const h = (await page.locator('main h1, main h2').first().innerText().catch(() => '')).trim();
    const kinds = await page.locator('main input[type="radio"]').evaluateAll((a) => a.map((i) => (i.closest('label') || i.parentElement).innerText.trim()));
    const inputLabel = (await page.locator('main label').filter({ hasText: /^(CIN|LLPIN|PAN)/ }).last().innerText().catch(() => '')).replace(/\s+/g, ' ');
    const pass = /join-organisation/.test(page.url()) && /Ask to join an organisation/.test(h) && kinds.join(',').includes('CIN') && (await page.getByRole('button', { name: 'Ask to join' }).count()) > 0;
    await rec(page, base({ id: 'TC_ORG_095', title: '"Ask to join the organisation" opens the join page with CIN / LLPIN / PAN and a message', type: 'Positive', priority: 'High', area: A_AFTER, journeyText: J.dup, screenName: SCREEN.join,
      data: 'Account B right after the duplicate CIN notice', steps: ['After the duplicate notice click "Ask to join the organisation"'],
      expected: 'The join request form opens: find the organisation by CIN, LLPIN or PAN, optional message, "Ask to join" (UJ-IDR-25 step 1, form IDR-F049).',
      actual: `${how} URL ${page.url().replace(L.BASE, '')}; heading "${h}"; identifier options: ${kinds.join(', ')}; input "${inputLabel}"; buttons: ${(await page.locator('main button').allInnerTexts()).join(', ')}.`,
      remarks: 'BRD label "Request to join"; SIT label "Ask to join the organisation" / "Ask to join".',
      pass, severity: 'Major', mark: [page.locator('main h1, main h2').first()], markLabel: pass ? 'join page opened' : 'join page missing' }));
  }

  test('TC_ORG_096 join page identifier formats', async ({ browser }) => {
    const s = await asUser(browser, 'B'); const page = s.page; await go(page, 'B', U.join);
    const calls = await blockWrites(page);
    const kind = (k) => page.locator('main input[type="radio"]').nth(['CIN', 'LLPIN', 'PAN'].indexOf(k));
    const input = () => page.locator('main input[type="text"]').first();
    const out = [];
    for (const [k, v] of [['CIN', ''], ['CIN', 'U72900DL2021PTC12345'], ['LLPIN', 'AAB1234'], ['PAN', 'ABC12']]) {
      await kind(k).check({ force: true }); await page.waitForTimeout(200); await input().fill(v);
      await page.getByRole('button', { name: 'Ask to join' }).click(); await page.waitForTimeout(700);
      out.push({ k, v, m: (await page.locator('main [role="alert"], main .idr-page__error').allInnerTexts()).join(' / ') });
    }
    const pass = /Enter the CIN/.test(out[0].m) && /21 characters/.test(out[1].m) && /AAB-1234/.test(out[2].m) && /5 letters, 4 digits/.test(out[3].m) && !calls.length;
    await rec(page, base({ id: 'TC_ORG_096', title: 'Join request: empty or wrongly formatted CIN, LLPIN or PAN is rejected', type: 'Negative', priority: 'Medium', area: A_AFTER, journeyText: J.dup, screenName: SCREEN.join,
      data: out.map((o) => `${o.k} "${o.v}"`).join('; '), steps: ['Open Ask to join an organisation', 'Try each identifier kind with the wrong value and click "Ask to join"'],
      expected: '"Enter the CIN." for empty; "A CIN has 21 characters…"; "An LLPIN looks like AAB-1234."; "A PAN has 5 letters, 4 digits and 1 letter…"; nothing sent.',
      actual: out.map((o) => `${o.k} "${o.v}": "${o.m || 'no message'}"`).join('; ') + '.' + blockedText(calls),
      pass, severity: 'Minor', mark: [input()], markLabel: pass ? 'identifier formats validated' : 'identifier not validated' }));
    await s.done();
  });

  test('TC_ORG_097 send join request', async ({ browser }) => {
    const s = await asUser(browser, 'B'); const page = s.page; await go(page, 'B', U.join);
    const a = acct('A');
    await page.locator('main input[type="radio"]').nth(0).check({ force: true });
    await page.locator('main input[type="text"]').first().fill(a.cin);
    await page.locator('main textarea').first().fill('QA SIT test – second user of the same organisation, please ignore.');
    const [r] = await Promise.all([page.waitForResponse((x) => /\/me\/join-requests$/.test(x.url()) && x.request().method() === 'POST', { timeout: 15000 }).catch(() => null), page.getByRole('button', { name: 'Ask to join' }).click()]);
    await page.waitForTimeout(700); const t = await toasts(page); // read the toast before it disappears
    const body = r ? await r.text() : ''; const txt = (await page.locator('main').innerText()).replace(/\n+/g, ' | ');
    const pending = /Your request is waiting|request is sent/i.test(txt);
    saveAcct('B', { joinStatus: r ? r.status() : 0 });
    const pass = !!r && r.status() < 300 && pending && /Withdraw|Cancel request/i.test(txt);
    await rec(page, base({ id: 'TC_ORG_097', title: 'Send a join request to the organisation that owns the CIN', type: 'Positive', priority: 'High', area: A_AFTER, journeyText: J.dup, screenName: SCREEN.join,
      data: `CIN ${a.cin}; message "QA SIT test – second user of the same organisation, please ignore."`, steps: ['Open Ask to join an organisation', 'Choose CIN, type the CIN of account A, type a message', 'Click "Ask to join"'],
      expected: 'Request sent; the page shows the request as pending with a way to cancel / withdraw it (UJ-IDR-25 step 1; BR-25-02 only a draft ID without persona may ask).',
      actual: `POST /me/join-requests → ${r ? r.status() + ' ' + body.slice(0, 160) : 'no call'}; toast "${t.join(' | ')}"; page: "${txt.slice(0, 260)}".`,
      remarks: `Account B already has a published Startup persona because of TC_ORG_094 (${acct('B').personaAfterDup || 'see TC_ORG_094'}).`,
      pass, severity: 'Critical', mark: [page.locator('.Toastify__toast').first(), page.getByRole('button', { name: 'Ask to join' })], markLabel: pass ? 'join request pending' : 'join request refused – user is stuck' }));
    await s.done();
  });

  test('TC_ORG_109 draft organisation account asks to join', async ({ browser }) => {
    test.setTimeout(180_000);
    for (const f2 of [ACC.C, STATE.C]) if (fs.existsSync(f2)) fs.unlinkSync(f2);
    const s2 = await asUser(browser, 'C'); const page = s2.page;
    const ts = Date.now(); const name = `QA Join Requester ${String(ts).slice(-6)}`; const email = `qa.org.c.${ts}@example.com`;
    saveAcct('C', { name, email });
    await openOrg(page); await R.org(page).fill(name); await R.email(page).fill(email);
    await otpWait(page); await R.eVerify(page).click(); await enterOtp(page, L.OTP);
    let phone = mobile();
    for (let i = 0; i < 3; i++) { await R.phone(page).fill(phone); await otpWait(page); const r = await Promise.all([page.waitForResponse((x) => x.url().includes('/registration/mobile/otp')), R.pVerify(page).click()]).then((a) => a[0]); if (r.status() !== 409) break; phone = mobile(); }
    await enterOtp(page, L.OTP);
    await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.terms(page).check({ force: true });
    await R.submit(page).click();
    const idText = page.getByText(/BHASKAR ID\s*:/).first();
    const created = await idText.waitFor({ timeout: 25000 }).then(() => true).catch(() => false);
    const id = created ? (await idText.innerText()).replace(/.*:\s*/, '').trim() : '';
    saveAcct('C', { id, phone }); listUser({ id, email }, 'Account C – organisation account without persona: asks to join account A, then withdraws');
    await page.context().storageState({ path: STATE.C });
    await go(page, 'C', U.join);
    const a = acct('A');
    await page.locator('main input[type="radio"]').nth(0).check({ force: true });
    await page.locator('main input[type="text"]').first().fill(a.cin);
    await page.locator('main textarea').first().fill('QA SIT test – colleague of the same organisation, please ignore.');
    const [r] = await Promise.all([page.waitForResponse((x) => /\/me\/join-requests$/.test(x.url()) && x.request().method() === 'POST', { timeout: 15000 }).catch(() => null), page.getByRole('button', { name: 'Ask to join' }).click()]);
    await settle(page, 2000);
    const body = r ? await r.text() : ''; const txt = (await page.locator('main').innerText()).replace(/\n+/g, ' | ');
    saveAcct('C', { joinStatus: r ? r.status() : 0 });
    const pass = created && !!r && r.status() < 300 && /Your request is waiting|request is sent/i.test(txt);
    await rec(page, base({ id: 'TC_ORG_109', title: 'A new organisation account without a persona asks to join the organisation that owns the CIN', type: 'Positive', priority: 'High', area: A_AFTER, journeyText: J.dup, screenName: SCREEN.join,
      testUser: `${id} / ${email}`, persona: 'Organisation – join requester (draft ID, no persona)', pre: `Account A (${who('A')}) owns CIN ${a.cin}. New organisation account C, no persona.`,
      data: `Account C "${name}", ${email}; CIN ${a.cin}; message "QA SIT test – colleague of the same organisation, please ignore."`,
      steps: ['Register a new organisation account (e-mail and mobile OTP 448844)', 'Open Ask to join an organisation (/profile/join-organisation)', 'Choose CIN, type the CIN of account A and a message', 'Click "Ask to join"'],
      expected: 'The request is sent and shown as waiting; the administrators of the organisation are told (UJ-IDR-25 step 1; BR-25-02 a draft ID without persona may request).',
      actual: `Account C created: ${created} (${id}). POST /me/join-requests → ${r ? r.status() + ' ' + body.slice(0, 140) : 'no call'}; page: "${txt.slice(0, 260)}".`,
      pass, severity: 'Critical', mark: [page.locator('main section').first()], markLabel: pass ? 'join request waiting' : 'join request not sent' }));
    await s2.done();
  });

  test('TC_ORG_098 administrator sees the join request', async ({ browser }) => {
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.joinReq);
    const txt = await page.locator('main').innerText();
    const c = acct('C');
    const listed = !!c.id && (txt.includes(c.id) || txt.includes(c.name) || txt.includes(c.email));
    const actions = (await page.locator('main button').allInnerTexts()).map((x) => x.trim()).filter((x) => /Approve|Reject|Decide/i.test(x));
    const pass = listed && actions.length > 0;
    await rec(page, base({ id: 'TC_ORG_098', title: 'Entity Administrator of account A sees the join request under Manage Users > Join requests', type: 'Positive', priority: 'High', area: A_AFTER, journeyText: J.dup,
      screenName: 'Web (Desktop) – Users of your organisation > Join requests  /profile/entity-members/join-requests', testUser: who('A'),
      pre: `Account C (${who('C')}) asked to join with A's CIN (TC_ORG_109); account B's request was refused (TC_ORG_097). Logged in as account A (administrator).`,
      data: `Requester ${who('C')}`, steps: ['Log in as account A', 'Account icon > Manage Users > tab "Join requests"'],
      expected: 'The request of account C is listed with approve / reject actions (UJ-IDR-25 step 2, RTM-0724).',
      actual: `Request listed: ${listed}; actions: ${actions.join(', ') || 'none'}; page: "${txt.replace(/\n+/g, ' | ').slice(0, 260)}".`,
      pass, severity: 'Major', mark: [page.locator('main').getByText(c.name || 'Waiting for a decision').first().locator('xpath=ancestor::*[self::li or self::tr or self::article or self::div][1]')], markLabel: pass ? 'join request listed with actions' : 'join request not listed' }));
    await s.done();
  });

  test('TC_ORG_110 requester withdraws the join request', async ({ browser }) => {
    const s = await asUser(browser, 'C'); const page = s.page; await go(page, 'C', U.join);
    const btn = page.locator('main').getByRole('button', { name: /Withdraw|Cancel request/i }).first();
    const label = (await btn.innerText().catch(() => '')).trim();
    const [r] = await Promise.all([page.waitForResponse((x) => /join-requests\/[^/]+\/withdraw$/.test(x.url()), { timeout: 15000 }).catch(() => null), btn.click().catch(() => {})]);
    await settle(page, 1500);
    const txt = (await page.locator('main').innerText()).replace(/\n+/g, ' | ');
    const pass = !!label && !!r && r.status() < 300 && /withdrawn/i.test(txt);
    await rec(page, base({ id: 'TC_ORG_110', title: 'The requester can cancel (withdraw) a pending join request', type: 'Positive', priority: 'Medium', area: A_AFTER, journeyText: J.dup, screenName: SCREEN.join,
      testUser: who('C'), persona: 'Organisation – join requester (draft ID, no persona)', pre: `Account C has a pending join request to account A (TC_ORG_109).`,
      data: 'Pending request of account C', steps: ['Log in as account C', 'Open Ask to join an organisation', `Click "${label || 'Withdraw / Cancel request'}"`],
      expected: 'The pending request can be cancelled; the page confirms it (UJ-IDR-25 step 1: pending request with "Cancel request").',
      actual: `Button "${label || 'none'}"; POST …/withdraw → ${r ? r.status() : 'no call'}; page: "${txt.slice(0, 220)}".`,
      remarks: 'BRD button label "Cancel request".', pass, severity: 'Minor', mark: [page.locator('main [role="status"], main section').first()], markLabel: pass ? 'request withdrawn' : 'request could not be withdrawn' }));
    await s.done();
  });
});

// ==================================================================================================
test.describe('Database checks (read-only)', () => {
  const SNAP = {};
  const snap = async (k) => { if (!SNAP[k]) SNAP[k] = await dbSnapshot(acct(k).email); return SNAP[k]; };
  const base = (k, o) => ({ area: A_DB, persona: k === 'A' ? P_ADMIN : P_DUP, journeyText: J.db, screenName: SCREEN.db, testUser: who(k),
    pre: `Read-only database session through the SIT bastion (default_transaction_read_only = on, tenant bhaskar). Account ${k} (${who(k)}) created by this suite.`, ...o });

  test('TC_ORG_099 uam_user of the organisation account', async ({ page }) => {
    const d = await snap('A'); const a = acct('A'); const u = d.user || {};
    const sql = `SELECT bhaskar_id, account_type, entity_name, email, mobile_number, mobile_verified, nationality, status, created_at FROM uam_user WHERE lower(email) = '${a.email}'`;
    const mark = await showDb(page, 'uam_user – account A', sql, d.user ? [{ bhaskar_id: u.bhaskar_id, account_type: u.account_type, entity_name: u.entity_name, email: u.email, mobile_number: u.mobile_number, mobile_verified: u.mobile_verified, nationality: u.nationality, status: u.status, created_utc: u.created_utc }] : [], ['account_type', 'entity_name', 'bhaskar_id']);
    const pass = u.account_type === 'Organization' && u.entity_name === a.name && u.bhaskar_id === a.id && u.mobile_number === a.phone && u.mobile_verified === true && u.status === 'active';
    await rec(page, base('A', { id: 'TC_ORG_099', title: 'uam_user stores the account as an Organisation with the organisation name and verified mobile', type: 'Positive', priority: 'High', data: `${a.email}`,
      steps: ['Query uam_user by the e-mail of account A'], expected: `account_type = Organization, entity_name = "${a.name}", bhaskar_id = ${a.id}, mobile ${a.phone} verified, status active (BR-01-01, BR-01-09).`,
      actual: d.user ? `account_type=${u.account_type}, entity_name="${u.entity_name}", bhaskar_id=${u.bhaskar_id}, mobile=${u.mobile_number} verified=${u.mobile_verified}, nationality=${u.nationality}, status=${u.status}.` : 'No row found.',
      pass, severity: 'Major', mark, markLabel: pass ? 'stored as Organisation' : 'wrong user data' }));
  });

  test('TC_ORG_100 entity of the organisation', async ({ page }) => {
    const d = await snap('A'); const a = acct('A'); const e = (d.entities || [])[0] || {};
    const sql = `SELECT bhaskar_id, legal_name, entity_type, cin_llpin, pan, gstin, date_of_incorporation, verification_status, mca_source FROM entity WHERE entity_id IN (SELECT entity_id FROM entity_member WHERE user_id = <user of A>)`;
    const mark = await showDb(page, 'entity – account A', sql, d.entities || [], ['legal_name', 'entity_type', 'cin_llpin', 'pan', 'verification_status']);
    const pass = e.legal_name === a.legal && e.entity_type === 'private-limited-company' && e.cin_llpin === a.cin && e.pan === a.pan && e.gstin === a.gstin && e.date_of_incorporation === '2021-04-15' && e.verification_status !== 'verified';
    await rec(page, base('A', { id: 'TC_ORG_100', title: 'entity stores the legal name, entity type, CIN, PAN, GSTIN and date; not yet verified', type: 'Positive', priority: 'High', data: `CIN ${a.cin}; PAN ${a.pan}`,
      steps: ['Query entity for the entity of account A'], expected: `legal_name "${a.legal}", entity_type private-limited-company, cin_llpin ${a.cin}, pan ${a.pan}, gstin ${a.gstin}, date 2021-04-15, verification_status not "verified" (RTM-0104, BR-11-07).`,
      actual: e.entity_id ? `bhaskar_id=${e.bhaskar_id}, legal_name="${e.legal_name}", entity_type=${e.entity_type}, cin_llpin=${e.cin_llpin}, pan=${e.pan}, gstin=${e.gstin}, date=${e.date_of_incorporation}, verification_status=${e.verification_status}, mca_source="${e.mca_source}".` : 'No entity row.',
      pass, severity: 'Major', mark, markLabel: pass ? 'entity stored as entered' : 'entity data differs' }));
  });

  test('TC_ORG_101 entity member and persona rows', async ({ page }) => {
    const d = await snap('A'); const e = (d.entities || [])[0] || {}; const m = (d.members || [])[0] || {}; const p = (d.personas || [])[0] || {};
    const rows = [{ table: 'entity_member', member_role: m.member_role, status: m.status, entity_id: m.entity_id }, { table: 'user_persona', role_code: p.role_code, status: p.status, verification_status: p.verification_status, entity_id: p.entity_id, published_utc: p.published_utc },
      ...(d.orgRoles || []).map((r) => ({ table: 'role_master', role_code: r.role_code, verification_required: r.verification_required }))];
    const mark = await showDb(page, 'entity_member, user_persona and role_master – account A', 'SELECT member_role, status FROM entity_member …; SELECT r.role_code, up.status, up.verification_status FROM user_persona up JOIN role_master r …; SELECT role_code, verification_required FROM role_master WHERE role_group = \'Organization\'', rows, ['member_role', 'verification_status']);
    const pass = m.member_role === 'administrator' && m.status === 'active' && p.role_code === 'Startup' && p.entity_id === e.entity_id;
    await rec(page, base('A', { id: 'TC_ORG_101', title: 'entity_member makes the registering user the active Administrator; user_persona links the Startup persona to the entity', type: 'Positive', priority: 'High', data: 'Account A',
      steps: ['Query entity_member and user_persona of account A', 'Query role_master for the organisation personas'],
      expected: 'member_role administrator, status active (BR-11-01, RTM-0106); one user_persona Startup linked to the same entity.',
      actual: `entity_member: role=${m.member_role}, status=${m.status}. user_persona: ${p.role_code}, status=${p.status}, verification_status=${p.verification_status}, published ${p.published_utc || '-'}, same entity: ${p.entity_id === e.entity_id}. role_master.verification_required for organisation personas: ${[...new Set((d.orgRoles || []).map((r) => r.verification_required))].join(', ')}.`,
      remarks: 'Root cause of TC_ORG_078: status "published" / verification_status "not_required" because role_master.verification_required = false for all organisation personas.',
      pass, severity: 'Major', mark, markLabel: pass ? 'administrator and persona stored' : 'membership / persona wrong' }));
  });

  test('TC_ORG_102 contact card row', async ({ page }) => {
    const d = await snap('A'); const a = acct('A'); const c = d.cc || {}; const e = (d.entities || [])[0] || {};
    const mark = await showDb(page, 'contact_card – account A', 'SELECT year_of_incorporation, country_of_residence_id, pincode, district_code, pan, pan_status, is_primary, status, submitted_at FROM contact_card WHERE user_id = <user of A>', d.cc ? [c] : [], ['year_of_incorporation', 'pincode', 'pan', 'pan_status']);
    const pass = c.year_of_incorporation === 2021 && c.pincode === '110001' && c.pan === a.pan && c.pan === e.pan && c.status === 'submitted' && c.is_primary === true;
    await rec(page, base('A', { id: 'TC_ORG_102', title: 'contact_card stores the year of incorporation, pin code and the same PAN as the entity', type: 'Positive', priority: 'High', data: `PAN ${a.pan}`,
      steps: ['Query contact_card of account A'], expected: 'year_of_incorporation 2021, pincode 110001, pan = entity PAN, status submitted, is_primary true (Form IDR-F015).',
      actual: d.cc ? `year=${c.year_of_incorporation}, country=${c.country_of_residence_id}, pincode=${c.pincode}, district_code=${c.district_code}, pan=${c.pan} (entity pan ${e.pan}), pan_status=${c.pan_status}, is_primary=${c.is_primary}, status=${c.status}, submitted ${c.submitted_utc}.` : 'No row.',
      remarks: 'pan_status "pending": no Income Tax PAN check on SIT (IDR-OP-160).',
      pass, severity: 'Major', mark, markLabel: pass ? 'Contact Card stored' : 'Contact Card data differs' }));
  });

  test('TC_ORG_103 uploaded documents rows', async ({ page }) => {
    const d = await snap('A'); const a = acct('A');
    const docs = (d.docs || []).filter((x) => x.owner_type === 'idr.entity-verification');
    const mark = await showDb(page, 'doc_document – account A', 'SELECT document_id, owner_type, owner_id, document_type, audience, current_version, created_at FROM doc_document WHERE uploaded_by = <user of A> OR owner_id IN (<user>, <entity>)', d.docs || [], ['owner_type', 'document_type']);
    const types = docs.map((x) => x.document_type).sort();
    const pass = docs.length === 3 && JSON.stringify(types) === JSON.stringify(['authorisation-letter', 'incorporation-certificate', 'pan-card']) && (!a.docIds || a.docIds.every((id) => docs.some((x) => x.document_id === id)));
    await rec(page, base('A', { id: 'TC_ORG_103', title: 'doc_document has one row per uploaded verification document', type: 'Positive', priority: 'High', data: 'Uploads of TC_ORG_087',
      steps: ['Query doc_document for account A'], expected: 'Three rows with owner_type idr.entity-verification: incorporation-certificate, pan-card, authorisation-letter (RTM-0105); the rejected .txt file is not stored.',
      actual: `${(d.docs || []).length} row(s): ${(d.docs || []).map((x) => `${x.document_type} (${x.owner_type}, v${x.current_version})`).join('; ') || 'none'}.`,
      pass, severity: 'Major', mark, markLabel: pass ? '3 verification documents stored' : 'document rows differ' }));
  });

  test('TC_ORG_104 consent row', async ({ page }) => {
    const d = await snap('A'); const c = (d.consents || [])[0] || {};
    const mark = await showDb(page, 'idr_consent – account A', 'SELECT purpose, notice_version, action, recorded_at FROM idr_consent WHERE user_id = <user of A>', d.consents || [], ['purpose', 'notice_version', 'action']);
    const pass = (d.consents || []).length >= 1 && c.purpose === 'REGISTRATION' && c.action === 'given' && !!c.notice_version && (c.recorded_utc || '').slice(0, 16) === ((d.user || {}).created_utc || '').slice(0, 16);
    await rec(page, base('A', { id: 'TC_ORG_104', title: 'idr_consent records the terms / privacy acceptance with version and time', type: 'Positive', priority: 'High', data: 'Account A',
      steps: ['Query idr_consent of account A'], expected: 'One REGISTRATION consent, action given, notice version and time of sign-up (BR-01-07 terms and privacy acceptance stored with time and version).',
      actual: `${(d.consents || []).map((x) => `${x.purpose} / ${x.action} / ${x.notice_version} / ${x.recorded_utc}`).join('; ') || 'none'}; user created ${(d.user || {}).created_utc}.`,
      pass, severity: 'Major', mark, markLabel: pass ? 'consent stored' : 'consent missing' }));
  });

  test('TC_ORG_105 organisation name stored trimmed', async ({ page }) => {
    const d = await snap('B'); const b = acct('B'); const u = d.user || {};
    const mark = await showDb(page, 'uam_user – account B (name typed with spaces)', `SELECT bhaskar_id, entity_name, length(entity_name) FROM uam_user WHERE lower(email) = '${b.email}'`, d.user ? [{ bhaskar_id: u.bhaskar_id, entity_name: `[${u.entity_name}]`, entity_name_len: u.entity_name_len }] : [], ['entity_name', 'entity_name_len']);
    const pass = u.entity_name === b.name;
    await rec(page, base('B', { id: 'TC_ORG_105', title: 'Organisation name typed with leading / trailing spaces is stored without them', type: 'Negative', priority: 'Low', data: `Typed "${b.typedName}"`,
      steps: ['Register account B with 2 spaces before and after the name (TC_ORG_089)', 'Query uam_user.entity_name'], expected: `entity_name = "${b.name}" (${(b.name || '').length} characters).`,
      actual: d.user ? `entity_name = "${u.entity_name}" (${u.entity_name_len} characters).` : 'No row.',
      pass, severity: 'Minor', mark, markLabel: pass ? 'name trimmed' : 'spaces stored in the name',
      bugExtra: pass ? {} : { bugTitle: 'Organisation name is stored with the leading / trailing spaces typed at sign-up', severity: 'Minor',
        bugDescription: 'The Organisation Name typed with spaces before and after ("  QA Dup Organisation …  ") is stored with a leading and a trailing space in uam_user.entity_name; the form only collapses repeated spaces.',
        impact: 'Names with stray spaces appear on the profile and break exact-match searches and duplicate checks by name.',
        reproSteps: ['Open https://sit.bhaskardev.in/register', 'Click "Organisation – Account for your organisation"', 'Type "  QA Space Test Org  " (2 spaces before and after) in Organisation Name', 'Verify a new e-mail and mobile with OTP 448844, enter a valid password twice, tick T&C, click "Create Your BHASKAR Account →"', 'Check the stored name (database uam_user.entity_name, or the Entity Name field on the Contact Card)'] } }));
  });

  test('TC_ORG_106 duplicate CIN not stored twice', async ({ page }) => {
    const d = await snap('B'); const a = acct('A'); const e = (d.entities || [])[0] || {}; const p = (d.personas || [])[0] || {};
    const n = await cinCount(a.cin);
    const rows = [{ check: 'entities with CIN ' + a.cin, value: n }, { check: 'account B entity cin_llpin', value: e.cin_llpin }, { check: 'account B entity pan', value: e.pan }, { check: 'account B user_persona', value: `${p.role_code} ${p.status} / ${p.verification_status}` }];
    const mark = await showDb(page, 'entity uniqueness – CIN of account A', `SELECT count(*) FROM entity WHERE cin_llpin = '${a.cin}'; SELECT cin_llpin, pan FROM entity (account B); SELECT status FROM user_persona (account B)`, rows, ['value']);
    const pass = n === 1 && e.cin_llpin !== a.cin;
    await rec(page, base('B', { id: 'TC_ORG_106', title: 'The CIN of account A exists on one entity only (CIN unique across entities)', type: 'Negative', priority: 'High', data: `CIN ${a.cin}`,
      steps: ['Count entities with the CIN of account A', 'Read the entity and persona of account B'], expected: 'Exactly one entity has the CIN (BR-07-06, BR-11-03, RTM-0723); account B\'s entity does not get it.',
      actual: `Entities with CIN ${a.cin}: ${n}. Account B entity: cin_llpin=${e.cin_llpin || 'NULL'}, pan=${e.pan || 'NULL'}, legal_name="${e.legal_name || ''}". Account B persona: ${p.role_code} ${p.status} / ${p.verification_status}.`,
      remarks: 'The database keeps the CIN unique, but account B\'s Startup persona was saved and published anyway (TC_ORG_094).',
      pass, severity: 'Critical', mark, markLabel: pass ? 'CIN stored once' : 'duplicate CIN stored' }));
  });
});

// ==================================================================================================
test.describe('Lock check after submit (account A, real change attempt)', () => {
  test('TC_ORG_107 server refuses a CIN change after submit', async ({ browser }) => {
    test.setTimeout(150_000);
    const s = await asUser(browser, 'A'); const page = s.page; await go(page, 'A', U.edit);
    await lab(page, CC.pan).waitFor({ timeout: 20000 });
    await page.waitForFunction(() => [...document.querySelectorAll('input')].some((i) => /^[A-Z]{5}\d{4}[A-Z]$/.test(i.value)), null, { timeout: 15000 }).catch(() => {});
    await page.getByRole('button', { name: /Save and continue/ }).click(); await settle(page, 2500);
    await lab(page, ST.cin).waitFor({ timeout: 20000 });
    const oldCin = await fld(page, ST.cin).inputValue(); const newC = newCin();
    const writes = [];
    page.on('response', async (r) => { if (r.url().includes('/api/v1/') && r.request().method() !== 'GET') writes.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
    const sent = [];
    page.on('request', (q) => { if (/\/me\/personas\/Startup$|\/entities$/.test(q.url()) && q.method() !== 'GET') sent.push(`${q.method()} ${new URL(q.url()).pathname} cin=${((q.postData() || '').match(/"(?:cin|cinLlpin)":"([^"]*)"/) || [])[1] || '-'}`); });
    let editable = await fld(page, ST.cin).isEnabled();
    if (editable) {
      await fld(page, ST.cin).fill(newC);
      await page.getByRole('button', { name: /^Submit$|Save & Publish/ }).last().click();
      await page.waitForTimeout(3000); await settle(page);
    }
    const t = await toasts(page);
    const d = await dbSnapshot(acct('A').email); const e = (d.entities || [])[0] || {}; const pr = (d.profiles || [])[0] || {};
    const changed = e.cin_llpin === newC || pr.profile_cin === newC;
    saveAcct('A', { cinAfterLockTest: e.cin_llpin, profileCinAfterLockTest: pr.profile_cin, cinTriedInLockTest: newC });
    const pass = !editable || !changed;
    await rec(page, onb('A', { id: 'TC_ORG_107', title: 'Server refuses a change of the CIN after the organisation was submitted', type: 'Negative', priority: 'High', area: A_AFTER, journeyText: J.after, screenName: SCREEN.edit,
      pre: `Logged in as account A (${who('A')}); Startup submitted and entity sent for verification.`, data: `CIN ${oldCin} → ${newC}`,
      steps: ['Account icon > Manage Personas > "Edit Startup"', 'Click "Save and continue"', `Change the CIN to ${newC}`, 'Click "Submit"', 'Read entity.cin_llpin and the persona profile in the database'],
      expected: 'The change is refused (field locked and the server rejects it); the entity keeps its CIN (BR-07-07 "server enforces").',
      actual: `CIN field editable: ${editable}. Sent: ${sent.join('; ') || 'nothing'}. Responses: ${writes.join('; ') || 'none'}. Toast "${t.join(' | ')}". Database after: entity.cin_llpin=${e.cin_llpin}, persona profile CIN=${pr.profile_cin}.`,
      remarks: 'The CIN change is refused by the server, but the page shows two contradicting toasts ("This person already belongs to an organisation." and "Your profile has been saved."); the editable field itself is TC_ORG_082.',
      pass, severity: 'Major', mark: [fbox(page, ST.cin)], markLabel: pass ? 'CIN change refused' : 'CIN changed after submit' }));
    await s.done();
  });
});
