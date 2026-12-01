// Helpers for e2e-persona.spec.js (Persona Selection page, Individual > Traditional Business Owner).
// The onboarding screens were redesigned after tbo.spec.js was written (labels, sections, limits), so the
// locators here are label based and independent of lib.js S4.
const fs = require('fs');
const path = require('path');
const L = require('./lib');

const DRY = !!process.env.E2E_DRY;
const MODULE = 'E2E Functional – Individual (Traditional Business Owner)';
const PERSONA = 'Individual – Traditional Business Owner';
const PAGE_NAME = 'Persona Selection';

/** Reusable throw-away accounts (SIT sign-up is blocked by "Too many codes from this network", HTTP 429). */
const USERS = {
  A: { key: 'A', file: 'results/e2eb-explore-state.json', email: 'qa.tbo.1795603990585@example.com', label: 'Steps 2-3-4 and end-to-end publish' },
  B: { key: 'B', file: 'results/e2eb-state-s4.json', email: 'qa.tbo.1795603007239@example.com', label: 'Step 4 field cases' },
  C: { key: 'C', file: 'results/e2eb-state-s4run1.json', email: 'qa.tbo.1795602429369@example.com', label: 'Step 4 Back / Do it later / Logout' },
};
for (const u of Object.values(USERS)) u.abs = path.join(L.ROOT, u.file);

const SEEN_IDS = {};
const idOf = async (page, u) => {
  if (SEEN_IDS[u.key]) return SEEN_IDS[u.key];
  const t = await page.locator('body').innerText().catch(() => '');
  const m = t.match(/Startup India ID\s*:\s*(IN-[A-Z0-9-]+)/);
  if (m) SEEN_IDS[u.key] = m[1];
  return SEEN_IDS[u.key] || '';
};

/** Open a URL; log in through Keycloak when the session has expired; wait for the page body to settle. */
async function open(page, url, user) {
  await page.goto(url);
  await page.waitForLoadState('networkidle').catch(() => {});
  const email = page.getByRole('textbox', { name: 'Email ID' });
  if (await email.isVisible().catch(() => false)) {
    await L.loginIfNeeded(page, { email: user.email, password: L.PW });
    await page.goto(url);
    await page.waitForLoadState('networkidle').catch(() => {});
  }
  await page.waitForTimeout(1500);
}

/** Validation messages (class field-error) inside the scope. */
async function redTexts(scope) {
  const t = await scope.locator('.field-error').allInnerTexts().catch(() => []);
  return [...new Set(t.map((x) => x.trim()).filter(Boolean))];
}
const pageErrors = (page) => redTexts(page.locator('body'));
const box = (loc) => loc.first().locator('xpath=ancestor::div[.//label][1]');
const errOf = async (loc) => (await redTexts(box(loc))).join(' / ');

const G = (page, re) => page.getByLabel(re).first();
const ms = (page, i) => page.locator('button[aria-haspopup="listbox"]').nth(i);
const yes = (page, i = 0) => page.getByRole('button', { name: 'Yes', exact: true }).nth(i);
const no = (page, i = 0) => page.getByRole('button', { name: 'No', exact: true }).nth(i);
const toastText = (page) => page.locator('[data-sonner-toast], [role="status"], [role="alert"], [class*="toast" i]').allInnerTexts().then((a) => a.join(' | ')).catch(() => '');

/** Open the multi-select i, click exact option names, close it again. */
async function pick(page, i, names) {
  const t = ms(page, i);
  await t.click();
  const lb = page.locator('ul[role="listbox"]:visible');
  for (const n of names) await lb.locator('button', { hasText: new RegExp('^\\s*' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$') }).first().click();
  if (await lb.count()) await t.click();
}
/** Deselect everything in multi-select i. */
async function clearMulti(page, i) {
  const t = ms(page, i);
  await t.click();
  const lb = page.locator('ul[role="listbox"]:visible');
  const items = lb.locator('button');
  const n = await items.count();
  for (let k = 0; k < n; k++) {
    const b = items.nth(k);
    const sel = (await b.getAttribute('aria-selected')) === 'true' || (await b.getAttribute('aria-checked')) === 'true' || (await b.locator('svg').count()) > 0;
    if (sel) await b.click().catch(() => {});
  }
  if (await lb.count()) await t.click();
}

const rand = (n) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, '0');

// ---------------- Step 3 (Contact Card) ----------------
async function fillValidS3(page, skip = []) {
  const s = new Set(skip);
  if (!s.has('yob')) await G(page, /Year of Birth/).selectOption('1985');
  if (!s.has('gender')) await G(page, /Gender/).selectOption({ label: 'Female' });
  if (!s.has('pan')) await G(page, /^PAN/).fill(L.randPan());
  if (!s.has('pin')) {
    await G(page, /Pin Code/).fill('400001');
    await page.waitForFunction(() => { const s = [...document.querySelectorAll('select')].find((x) => /District/.test(x.closest('div')?.parentElement?.innerText || '') && x.options.length > 1); return !!s; }, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(800);
    await G(page, /^District/).selectOption({ label: 'Mumbai' }).catch(() => {});
  }
  if (!s.has('addr1')) await G(page, /Address line 1/).fill('12, Connaught Place');
  if (!s.has('primaryEmail')) await yes(page, 0).click();
  if (!s.has('headline')) await G(page, /Professional Headline/).fill('Owner of a family-run retail business in Delhi');
  if (!s.has('intro')) await page.locator('textarea').first().fill('I run an MSME-registered retail and trading business with 12 years of experience in FMCG distribution.');
  if (!s.has('prof')) { await yes(page, 1).click(); await G(page, /Total years of Experience/).selectOption({ label: '12 Years' }); }
  if (!s.has('primary')) await G(page, /^Primary sector/).selectOption({ label: 'Retail' });
  if (!s.has('stakeholder')) await pick(page, 1, ['Startups']);
}

// ---------------- Step 4 (Persona Details) ----------------
const S4 = {
  headline: (p) => G(p, /Professional Headline/),
  intro: (p) => p.locator('textarea').first(),
  primary: (p) => G(p, /^Primary sector/),
  years: (p) => G(p, /Total years of Experience/),
  addr1: (p) => G(p, /Address line 1/),
  addr2: (p) => G(p, /Address line 2/),
  addr3: (p) => G(p, /Address line 3/),
  website: (p) => G(p, /Website \/ blog/),
  linkedin: (p) => G(p, /LinkedIn/),
  x: (p) => G(p, /^X \(in https/),
  facebook: (p) => G(p, /Facebook/),
  instagram: (p) => G(p, /Instagram/),
  youtube: (p) => G(p, /YouTube/),
  file: (p) => p.locator('input[type="file"]'),
  org: (p) => G(p, /Name of business/),
  hq: (p) => G(p, /Country of headquarter/),
  bizPin: (p) => G(p, /Pin code of the business/),
  bizState: (p) => G(p, /State of the business/),
  bizDistrict: (p) => G(p, /District of the business/),
  role: (p) => G(p, /Current role/),
  submit: (p) => p.getByRole('button', { name: /^Submit$/ }),
};

async function fillValidS4(page, skip = []) {
  const s = new Set(skip);
  if (!s.has('headline')) await S4.headline(page).fill('Owner of a family-run retail business in Delhi');
  if (!s.has('intro')) await S4.intro(page).fill('I run an MSME-registered retail and trading business with 12 years of experience in FMCG distribution.');
  if (!s.has('primary')) await S4.primary(page).selectOption({ label: 'Retail' });
  if (!s.has('prof')) { await yes(page, 0).click(); await S4.years(page).selectOption({ label: '12 Years' }); }
  if (!s.has('stakeholder')) {
    const lbl = await ms(page, 1).innerText();
    if (!/Startups/.test(lbl)) await pick(page, 1, ['Startups']);
  }
  if (!s.has('addr1')) await S4.addr1(page).fill('12, Connaught Place');
  if (!s.has('org')) await S4.org(page).fill('Ravi Traders');
  if (!s.has('hq')) await S4.hq(page).selectOption({ label: 'India' });
  if (!s.has('biz')) {
    await S4.bizPin(page).fill('110001');
    await page.waitForTimeout(2500);
    await S4.bizDistrict(page).selectOption({ label: 'New Delhi' }).catch(() => {});
  }
  if (!s.has('role')) await S4.role(page).selectOption({ label: 'Proprietor' });
}

/** Empty every Step-4 field (the saved draft of a re-used account is loaded into the form). */
async function clearS4(page) {
  await S4.headline(page).fill('');
  await S4.intro(page).fill('');
  await S4.primary(page).selectOption('');
  await clearMulti(page, 0); await clearMulti(page, 1); await clearMulti(page, 2);
  await S4.addr1(page).fill(''); await S4.addr2(page).fill(''); await S4.addr3(page).fill('');
  for (const k of ['website', 'linkedin', 'x', 'facebook', 'instagram', 'youtube']) await S4[k](page).fill('');
  await S4.org(page).fill('');
  await S4.hq(page).selectOption('').catch(() => {});
  await S4.bizPin(page).fill('');
  await S4.bizState(page).selectOption('').catch(() => {});
  await S4.role(page).selectOption('').catch(() => {});
}

// ---------------- recording ----------------
const CATS = { Positive: 'Positive', Negative: 'Negative', Boundary: 'Negative', Validation: 'Negative' };
const results = [];
/**
 * r: {id, cat, area, title, prio, pre, data, steps[], expected, actual, pass, sev, mark[], label, remarks, user, screen, journey}
 */
async function rec(page, r, user) {
  const id = r.user ? r.user : user;
  const row = {
    id: r.id, title: r.title, area: r.area, type: CATS[r.cat], category: r.cat, priority: r.prio || 'Medium',
    pre: r.pre, data: r.data, steps: r.steps, expected: r.expected, actual: r.actual, pass: !!r.pass,
    severity: r.sev || 'Minor', mark: r.mark || [], markLabel: r.label || r.title, remarks: r.remarks || '',
    page: PAGE_NAME, module: MODULE, persona: PERSONA, journeyText: r.journey || 'UJ-IDR-07 Onboarding (J-IDR-012)',
    screenName: r.screen || r.area, testUser: id ? `${id.email} / ${SEEN_IDS[id.key] || ''}` : '',
  };
  results.push({ id: r.id, pass: !!r.pass });
  if (process.env.E2E_ONLY && !process.env.E2E_ONLY.split(',').includes(r.id)) return;
  if (DRY) { console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.id} [${r.cat}] ${r.title}\n     actual: ${String(r.actual).slice(0, 400)}`); return; }
  await L.record(page, row);
}

module.exports = { DRY, MODULE, PERSONA, PAGE_NAME, USERS, idOf, open, redTexts, pageErrors, box, errOf, G, ms, yes, no, toastText, pick, clearMulti, rand, fillValidS3, S4, fillValidS4, clearS4, rec, results, L };
