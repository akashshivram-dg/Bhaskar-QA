// Shared helpers for the Traditional Business Owner (TBO) suite.
const { expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sit.bhaskardev.in';
const OTP = process.env.SIT_OTP || '448844'; // SIT static OTP
const PW = 'Qa@Test2026x';
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'results');
const SHOTS = path.join(OUT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

const randPan = () => { const A = () => String.fromCharCode(65 + Math.floor(Math.random() * 26)); return A() + A() + A() + 'P' + A() + String(Math.floor(Math.random() * 9000) + 1000) + A(); };
const URL_PERSONA = BASE + '/register/account-type';
const URL_CONTACT = BASE + '/register/basic-information?role=TradBizOwner';
const URL_TBO = BASE + '/register/complete-profile?role=TradBizOwner';

/** Register a brand-new Individual user, return {email, phone, id}. Leaves page on the BHASKAR ID popup. */
async function registerUser(page, first = 'Ravi', last = 'TBOTest') {
  const ts = Date.now();
  const email = `qa.tbo.${ts}@example.com`;
  let phone = '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
  await page.goto(BASE + '/register');
  await page.waitForLoadState('networkidle');
  const f = page.locator('form');
  const otp = async () => {
    const d = f.locator('input[autocomplete="one-time-code"]');
    await d.first().waitFor();
    for (let i = 0; i < 6; i++) await d.nth(i).fill(OTP[i]);
    await page.waitForTimeout(2500);
  };
  await f.locator('input').nth(0).fill(first);
  await f.locator('input[autocomplete="family-name"]').fill(last);
  await f.locator('input[type="email"]').fill(email);
  await f.getByRole('button', { name: 'Verify' }).first().click();
  await otp();
  await f.locator('input[type="tel"]').fill(phone);
  const r = await Promise.all([
    page.waitForResponse((x) => x.url().includes('/registration/mobile/otp')),
    f.getByRole('button', { name: 'Verify' }).last().click(),
  ]).then((a) => a[0]);
  if (r.status() === 409) {
    phone = '8' + phone.slice(1);
    await f.locator('input[type="tel"]').fill(phone);
    await f.getByRole('button', { name: 'Verify' }).last().click();
  }
  await otp();
  await f.locator('input[autocomplete="new-password"]').nth(0).fill(PW);
  await f.locator('input[autocomplete="new-password"]').nth(1).fill(PW);
  await f.locator('input[type="checkbox"]').check({ force: true });
  await page.getByRole('button', { name: /Create Your BHASKAR Account/ }).click();
  const idText = page.getByText(/BHASKAR ID\s*:/).first();
  await idText.waitFor({ timeout: 20000 });
  const id = (await idText.innerText()).replace(/.*:\s*/, '').trim();
  return { email, phone, id };
}

/** Abort every non-GET /api/ call; returns the list of blocked calls (non-empty = validation let it through). */
async function blockWrites(page) {
  const calls = [];
  await page.route('**/api/**', (route) => {
    const req = route.request();
    if (req.method() !== 'GET' && !/otp|pincode/i.test(req.url())) {
      calls.push(req.method() + ' ' + new URL(req.url()).pathname);
      return route.abort();
    }
    return route.continue();
  });
  return calls;
}

const bodyText = (page) => page.locator('body').innerText();
/** Lines that appeared in `after` but not in `before`. */
const newLines = (before, after) => {
  const b = new Set(before.split('\n').map((s) => s.trim()));
  return after.split('\n').map((s) => s.trim()).filter((s) => s && !b.has(s));
};

/** Draw red highlight boxes on the page (for evidence screenshots). */
async function highlight(page, locators, label, pass) {
  let first = true;
  for (const loc of locators) {
    const el = loc.first();
    if (first) { await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {}); first = false; }
    await el.evaluate((n) => n.scrollIntoView({ block: 'center' })).catch(() => {});
    await page.waitForTimeout(200);
    const box = await el.boundingBox({ timeout: 3000 }).catch(() => null);
    if (!box) continue;
    await page.evaluate(({ box, label, pass }) => {
      const pad = 6;
      const d = document.createElement('div');
      d.className = '__qa_mark';
      Object.assign(d.style, {
        position: 'absolute', zIndex: '2147483647', pointerEvents: 'none',
        left: box.x + window.scrollX - pad + 'px', top: box.y + window.scrollY - pad + 'px',
        width: box.width + pad * 2 + 'px', height: box.height + pad * 2 + 'px',
        border: '4px solid #FF0000', borderRadius: '6px', boxShadow: '0 0 0 3px rgba(255,0,0,.25)',
      });
      if (label) {
        const t = document.createElement('div');
        Object.assign(t.style, {
          position: 'absolute', left: '-4px', bottom: '100%', marginBottom: '4px',
          background: '#FF0000', color: '#fff', font: 'bold 13px Arial', padding: '3px 8px',
          borderRadius: '4px', whiteSpace: 'nowrap',
        });
        t.textContent = (pass ? 'VERIFIED: ' : 'DEFECT: ') + label;
        d.appendChild(t);
      }
      document.body.appendChild(d);
      // keep the label inside the window: move it left when it would run past the right edge
      const lab = d.firstChild;
      if (lab) {
        const over = lab.getBoundingClientRect().right - (document.documentElement.clientWidth - 6);
        if (over > 0) lab.style.left = `${-4 - over}px`;
      }
    }, { box, label, pass });
    label = ''; // label only the first box
  }
}

/**
 * Record a result row + red-highlighted screenshot.
 * r: {id, area, title, type, priority, pre, data, steps[], expected, actual, pass, severity?, mark?: Locator[], markLabel?, remarks?}
 */
async function record(page, r) {
  // remove red boxes left by earlier record() calls on the same page, so each screenshot shows only this case's mark
  await page.evaluate(() => document.querySelectorAll('.__qa_mark').forEach((e) => e.remove())).catch(() => {});
  if (r.mark && r.mark.length) await highlight(page, r.mark, r.markLabel || r.title, r.pass);
  const file = `${r.id}_${r.pass ? 'PASS' : 'FAIL'}.png`;
  await page.screenshot({ path: path.join(SHOTS, file), fullPage: false, timeout: 20000 }).catch(() => {});
  const { mark, markLabel, pass, ...rest } = r;
  const row = {
    ...rest, status: pass ? 'Pass' : 'Fail', severity: pass ? '' : r.severity || 'Minor',
    screenshot: 'screenshots/' + file, url: page.url(), executedAt: new Date().toISOString(),
  };
  fs.appendFileSync(path.join(OUT, 'results.jsonl'), JSON.stringify(row) + '\n');
  // status is recorded in results.jsonl; the Playwright test itself is not failed so the worker (and login session) is kept.
}

// ---------- Step 4 (TBO persona details) locators ----------
const S4 = {
  headline: (p) => p.locator('input[placeholder^="Please add a brief professional headline"]'),
  intro: (p) => p.locator('textarea').first(),
  primary: (p) => p.locator('select', { has: p.locator('option', { hasText: 'Select Primary Sector' }) }),
  ms: (p, i) => p.locator('button[aria-haspopup="listbox"]').nth(i), // 0 sector of interest, 1 roles, 2 stakeholder, 3 stage
  profYes: (p) => p.getByRole('button', { name: 'Yes', exact: true }).nth(0),
  profNo: (p) => p.getByRole('button', { name: 'No', exact: true }).nth(0),
  years: (p) => p.locator('select', { has: p.locator('option', { hasText: '0 Years' }) }),
  secPhone: (p) => p.locator('input[placeholder="1234567890"]'),
  addr1: (p) => p.locator('input[placeholder="House / building / street"]'),
  addr2: (p) => p.locator('input[placeholder="Area / locality"]'),
  addr3: (p) => p.locator('input[placeholder="Landmark"]'),
  website: (p) => p.getByLabel(/Personal Vlog/),
  linkedin: (p) => p.getByLabel(/LinkedIn/),
  x: (p) => p.locator('input[placeholder^="https://x.com"]'),
  facebook: (p) => p.getByLabel(/Facebook/),
  instagram: (p) => p.getByLabel(/Instagram/),
  youtube: (p) => p.getByLabel(/YouTube/),
  file: (p) => p.locator('input[type="file"]'),
  org: (p) => p.getByLabel(/Name of organisation/),
  hq: (p) => p.getByLabel(/Country of headquarter/),
  role: (p) => p.getByLabel(/Current role/),
  submit: (p) => p.getByRole('button', { name: /Save & Publish/ }),
  fieldBox: (loc) => loc.locator('xpath=ancestor::div[.//label][1]'),
};

const MAIN_USER = JSON.parse(fs.readFileSync(path.join(ROOT, 'explore', 'user.json'), 'utf8'));

/** Log in through the Keycloak login page if it is shown. */
async function loginIfNeeded(page, user = MAIN_USER) {
  const email = page.getByRole('textbox', { name: 'Email ID' });
  if (!(await email.isVisible().catch(() => false))) return;
  await email.fill(user.email);
  await page.getByRole('textbox', { name: 'Password' }).fill(user.password || PW);
  await page.locator('#kc-login').click();
  const otp = page.locator('input#otp');
  if (await otp.waitFor({ timeout: 10000 }).then(() => true).catch(() => false)) {
    await otp.fill(OTP);
    await page.locator('#kc-login').click();
  }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);
}

const S4_USER_FILE = path.join(OUT, 's4-user.json');
const currentUser = () => (fs.existsSync(S4_USER_FILE) ? JSON.parse(fs.readFileSync(S4_USER_FILE, 'utf8')) : MAIN_USER);

/** Register a new user and walk Choose Persona (TBO) + Contact Card, ending on Step 4. */
async function newUserToStep4(page) {
  const u = await registerUser(page, 'Ravi', 'TBOOwner');
  await page.getByRole('button', { name: /Complete Your Profile/ }).click();
  await page.waitForURL('**/register/account-type'); await page.waitForLoadState('networkidle');
  await page.getByRole('radio', { name: /Traditional Business Owner/ }).click();
  await page.getByRole('button', { name: /Save & Continue/ }).click();
  await page.waitForURL('**/basic-information?role=TradBizOwner'); await page.waitForLoadState('networkidle');
  const G = (re) => page.getByLabel(re).first();
  await G(/Year of Birth/).selectOption('1990');
  await G(/Gender/).selectOption({ label: 'Male' });
  await G(/Pin Code/).fill('110001'); await page.waitForTimeout(3000);
  await G(/^District/).selectOption({ label: 'New Delhi' });
  await G(/^PAN/).fill(randPan());
  await page.getByRole('button', { name: 'Yes', exact: true }).first().click();
  await page.getByRole('button', { name: /Save & Continue/ }).click();
  await page.waitForURL('**/complete-profile?role=TradBizOwner', { timeout: 20000 });
  u.password = PW;
  fs.writeFileSync(S4_USER_FILE, JSON.stringify(u, null, 2));
  return u;
}

async function openTBO(page) {
  await page.goto(URL_TBO);
  await page.waitForLoadState('networkidle');
  const h = S4.headline(page);
  if (!(await h.isVisible().catch(() => false))) {
    await page.getByRole('textbox', { name: 'Email ID' }).waitFor({ timeout: 8000 }).catch(() => {});
    await loginIfNeeded(page, currentUser());
    if (!page.url().includes('/complete-profile')) { await page.goto(URL_TBO); await page.waitForLoadState('networkidle'); }
  }
  await h.waitFor({ timeout: 20000 });
}

/** Open multi-select i, click each option, close it again. */
async function pickMulti(page, i, names) {
  const t = S4.ms(page, i);
  await t.click();
  const lb = page.locator('ul[role="listbox"]:visible');
  for (const n of names) await lb.locator('button', { hasText: n }).first().click();
  if (await lb.count()) await t.click();
}

const VALID = {
  headline: 'Owner of a family-run retail business in Delhi',
  intro: 'I run an MSME-registered retail and trading business with 12 years of experience in FMCG distribution.',
  primary: 'Retail',
  stakeholder: ['Startups'],
  addr1: '12, Connaught Place',
  org: 'Ravi Traders',
  hq: 'India',
  role: 'Proprietor',
};

/** Fill all mandatory Step 4 fields with valid data, except keys listed in `skip`. */
async function fillValidTBO(page, skip = []) {
  const s = new Set(skip);
  if (!s.has('headline')) await S4.headline(page).fill(VALID.headline);
  if (!s.has('intro')) await S4.intro(page).fill(VALID.intro);
  if (!s.has('primary')) await S4.primary(page).selectOption({ label: VALID.primary });
  if (!s.has('professional')) { await S4.profYes(page).click(); await S4.years(page).selectOption({ label: '12 Years' }); }
  if (!s.has('stakeholder')) {
    const lbl = await S4.ms(page, 2).innerText();
    if (!lbl.includes('Startups')) await pickMulti(page, 2, VALID.stakeholder);
  }
  if (!s.has('addr1')) await S4.addr1(page).fill(VALID.addr1);
  if (!s.has('org')) await S4.org(page).fill(VALID.org);
  if (!s.has('hq')) await S4.hq(page).selectOption({ label: VALID.hq });
  if (!s.has('role')) await S4.role(page).selectOption({ label: VALID.role });
}

module.exports = {
  randPan,
  BASE, OTP, PW, ROOT, OUT, SHOTS, URL_PERSONA, URL_CONTACT, URL_TBO, S4, VALID,
  registerUser, newUserToStep4, currentUser, loginIfNeeded, MAIN_USER, blockWrites, bodyText, newLines, highlight, record, openTBO, pickMulti, fillValidTBO,
};
