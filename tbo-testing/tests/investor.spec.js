// @ts-check
/**
 * BHASKAR SIT – add a second persona, Individual Investor, to the same login as the TBO user (IN-1126-1000CI).
 * Flow: Dashboard → Manage Personas → Add → Individual Investor → Basic information → Details → Submit.
 * Negative cases block write API calls; the real Submit runs once (TC_INV_030), then post-add checks run.
 *
 * Run (from project root):  npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/investor.spec.js
 */
const { test } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const L = require('./lib');
const { S4, record, bodyText, blockWrites, openTBO } = L;

const AUTH = path.join(L.OUT, '.dash-auth.json');
const ADD = L.BASE + '/profile/manage-personas/add';
const DASH = L.BASE + '/profile/dashboard';
const MANAGE = L.BASE + '/profile/manage-personas';
const ROLE_FILE = path.join(L.OUT, 'investor-role.json');
const U = L.currentUser();
const PRE = `Logged in as the Traditional Business Owner user ${U.id} (TBO published). Individual Investor not yet added.`;
const PRE_D = PRE + ' On Add → Individual Investor → Details step.';
const MOD = 'Add Persona – Individual: Individual Investor';
const PERSONA = 'Individual – Individual Investor (added to TBO login)';
const A_ADD = 'Investor – Add Persona', A_DET = 'Investor – Details', A_POST = 'Investor – After Submit';

const settle = async (p) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(2000); };
const closeToasts = (p) => p.evaluate(() => document.querySelectorAll('.Toastify__toast').forEach((e) => e.remove()));

async function ensureLogin(page, url) {
  await page.goto(url); await settle(page);
  if (!(await bodyText(page)).includes(U.id)) { await openTBO(page); await page.goto(url); await settle(page); }
  await closeToasts(page);
}

// ---- Investor field helpers (by label) ----
const lab = (p, re) => p.locator('label', { hasText: re }).first();
const box = (p, re) => lab(p, re).locator('xpath=ancestor::div[.//select or .//button or .//input][1]');
const yn = (p, re, v) => box(p, re).getByRole('button', { name: v, exact: true });
const multi = (p, re) => box(p, re).locator('button[aria-haspopup="listbox"]');
const sel = (p, re) => box(p, re).locator('select');
const inp = (p, re) => box(p, re).locator('input');
const F = {
  since: /Actively investing since/, sebi: /SEBI accreditation received/, sebiNo: /SEBI accreditation number/, mode: /Mode of investment/,
  org: /associated with any organisation/, orgName: /Name of the organization/, orgRole: /^Current role/, stage: /Preferred funding stage/,
  ticket: /Average ticket range/, count: /Total number of startups invested/, assets: /ownership of assets/,
};
async function pickIn(p, re, names) {
  const t = multi(p, re); await t.click();
  const lb = p.locator('ul[role="listbox"]:visible');
  // exact option text, so "Seed" does not match "Pre-seed"
  for (const n of names) await lb.locator('button').filter({ hasText: new RegExp('^\\s*' + n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\s*$') }).first().click();
  if (await lb.count()) await t.click();
}
// Stage "Pre-seed" is what TC_INV_030 actually saved on SIT (earlier test code matched "Seed" inside "Pre-seed").
const VALID = { since: '2015', mode: ['Direct angel'], stage: ['Pre-seed'], ticket: '₹10–25 L', count: '1–5' };
async function fillInvestor(p, skip = []) {
  const s = new Set(skip);
  if (!s.has('since')) await sel(p, F.since).selectOption(VALID.since);
  if (!s.has('sebi')) await yn(p, F.sebi, 'No').click();
  if (!s.has('mode')) await pickIn(p, F.mode, VALID.mode);
  if (!s.has('org')) await yn(p, F.org, 'No').click();
  if (!s.has('stage')) await pickIn(p, F.stage, VALID.stage);
  if (!s.has('ticket')) await sel(p, F.ticket).selectOption({ label: VALID.ticket });
  if (!s.has('count')) await sel(p, F.count).selectOption({ label: VALID.count });
  if (!s.has('assets')) await yn(p, F.assets, 'Yes').click();
}
/** Error lines shown inside the field box. */
const errIn = async (p, re) => ((await box(p, re).innerText().catch(() => '')).split('\n').filter((l) => /required|invalid|must|valid|allowed|characters|only/i.test(l)).join(' / '));
const submit = (p) => p.getByRole('button', { name: 'Submit', exact: true });

async function openInvestorDetails(page) {
  await ensureLogin(page, ADD);
  if (await page.getByRole('button', { name: 'Individual Investor', exact: true }).count()) {
    await page.getByRole('button', { name: 'Individual Investor', exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click(); await settle(page);
  } else {
    // Investor already added (after TC_INV_030): the same form opens through Edit
    await page.goto(ADD + '?role=IndividualInvestor'); await settle(page);
  }
  await page.getByRole('button', { name: /Save and continue/ }).click(); await settle(page);
  await lab(page, F.since).waitFor({ timeout: 20000 });
  await page.waitForTimeout(1000);
}
const rec = (page, r) => record(page, { module: MOD, persona: PERSONA, ...r });

async function negInv(page, o) {
  await openInvestorDetails(page);
  const calls = await blockWrites(page);
  await fillInvestor(page, o.skip || []);
  if (o.act) await o.act();
  await submit(page).click(); await page.waitForTimeout(1500);
  const re = o.fieldRe || F[o.skip && o.skip[0]];
  const msg = await errIn(page, re);
  const shown = (o.expectRe || /required/i).test(msg);
  await rec(page, {
    area: A_DET, type: 'Negative', pre: PRE_D, ...o,
    actual: (shown ? `Message under field: "${msg}".` : 'No message under the field.') + (calls.length ? ` Form was submitted (${calls[0]}) – blocked by test.` : ' Form not submitted.'),
    pass: shown && calls.length === 0, mark: [box(page, re)], markLabel: shown && !calls.length ? 'validation shown' : o.badLabel || 'not validated',
  });
}

test.describe('Add Individual Investor persona (same login)', () => {
  test.beforeAll(async ({ browser }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(AUTH) ? { storageState: AUTH } : {}) });
    const p = await ctx.newPage();
    await ensureLogin(p, DASH);
    await ctx.storageState({ path: AUTH }); await ctx.close();
  });
  test.use({ storageState: async ({}, use) => use(fs.existsSync(AUTH) ? AUTH : undefined) });
  test.afterEach(async ({ page }) => { await page.context().storageState({ path: AUTH }).catch(() => {}); });

  // ---------------- Add persona: selection ----------------
  test('TC_INV_001 add page options', async ({ page }) => {
    await ensureLogin(page, ADD);
    const opts = await page.locator('button').filter({ hasText: /^(Startup Founder \/ Entrepreneur|Traditional Business Owner|Individual Investor|Mentor|Enabler|Explorer|Student)$/ }).allInnerTexts();
    const cont = page.getByRole('button', { name: 'Continue' });
    const disabled = await cont.isDisabled();
    await rec(page, {
      id: 'TC_INV_001', area: A_ADD, title: 'Add persona lists Individual Investor and hides the persona already held (TBO)', type: 'Positive', priority: 'High', pre: PRE, data: '-',
      steps: ['Account menu → Manage Personas', 'Click "Add"'], expected: 'Persona list shows Individual Investor; Traditional Business Owner is not offered again; Continue is disabled until one is chosen.',
      actual: `Options: ${opts.join(', ')}; Continue disabled: ${disabled}.`, pass: opts.includes('Individual Investor') && !opts.includes('Traditional Business Owner') && disabled,
      mark: [page.getByRole('button', { name: 'Individual Investor', exact: true })], markLabel: 'Individual Investor option',
    });
  });

  test('TC_INV_002 select investor and basic info', async ({ page }) => {
    await ensureLogin(page, ADD);
    await page.getByRole('button', { name: 'Individual Investor', exact: true }).click();
    const en = await page.getByRole('button', { name: 'Continue' }).isEnabled();
    await page.getByRole('button', { name: 'Continue' }).click(); await settle(page);
    const t = await bodyText(page);
    const pan = await page.getByLabel(/^PAN/).first().inputValue().catch(() => '');
    const pin = await page.getByLabel(/Pin Code/).first().inputValue().catch(() => '');
    await rec(page, {
      id: 'TC_INV_002', area: A_ADD, title: 'Select Individual Investor → Continue opens Basic information pre-filled from the account', type: 'Positive', priority: 'Critical', pre: PRE, data: 'Persona: Individual Investor',
      steps: ['Manage Personas → Add', 'Select "Individual Investor"', 'Click Continue'], expected: 'Continue enabled; Basic information step opens with the saved Contact Card (PAN, Pin Code…).',
      actual: `Continue enabled: ${en}; Basic information shown: ${/BASIC INFORMATION/i.test(t)}; PAN "${pan}", Pin "${pin}".`, pass: en && /BASIC INFORMATION/i.test(t) && !!pan && !!pin,
      mark: [page.getByLabel(/^PAN/).first().locator('xpath=ancestor::div[1]'), page.getByLabel(/Pin Code/).first().locator('xpath=ancestor::div[1]')], markLabel: 'pre-filled basic info',
    });
  });

  test('TC_INV_003 details prefilled shared', async ({ page }) => {
    await openInvestorDetails(page);
    const t = await bodyText(page);
    const got = { headline: await S4.headline(page).inputValue(), addr1: await S4.addr1(page).inputValue(), primary: await S4.primary(page).locator('option:checked').innerText() };
    await rec(page, {
      id: 'TC_INV_003', area: A_DET, title: 'Investor Details: shared Functional/Contact details are pre-filled from the TBO profile', type: 'Positive', priority: 'High', pre: PRE + ' Basic information saved.', data: '-',
      steps: ['Add → Individual Investor → Continue', 'Click "Save and continue"'], expected: '"INDIVIDUAL INVESTOR DETAILS" opens; headline, primary sector, address already filled; PROFILE section has the investor questions.',
      actual: `Heading shown: ${/INDIVIDUAL INVESTOR DETAILS/i.test(t)}; headline "${got.headline}", primary "${got.primary}", address "${got.addr1}"; investor PROFILE shown: ${/Actively investing since/.test(t)}.`,
      pass: /INDIVIDUAL INVESTOR DETAILS/i.test(t) && !!got.headline && !!got.addr1 && /Actively investing since/.test(t),
      mark: [page.getByText(/INDIVIDUAL INVESTOR DETAILS/i).first(), S4.fieldBox(S4.headline(page))], markLabel: 'pre-filled shared details',
    });
  });

  test('TC_INV_004 investor dropdown options', async ({ page }) => {
    await openInvestorDetails(page);
    const years = (await sel(page, F.since).locator('option').allInnerTexts()).filter((x) => /^\d{4}$/.test(x)).map(Number);
    const ticket = (await sel(page, F.ticket).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    const count = (await sel(page, F.count).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    const lists = {};
    for (const [k, re] of [['mode', F.mode], ['stage', F.stage]]) {
      await multi(page, re).click();
      lists[k] = (await page.locator('ul[role="listbox"]:visible').innerText()).split('\n').map((s) => s.trim()).filter(Boolean);
      await multi(page, re).click();
    }
    const ok = Math.max(...years) === 2026 && ticket.length === 6 && count.length === 6 && lists.mode.includes('Direct angel') && lists.stage.includes('Seed');
    await rec(page, {
      id: 'TC_INV_004', area: A_DET, title: 'Investor PROFILE dropdowns show the expected options', type: 'Positive', priority: 'Medium', pre: PRE_D, data: '-',
      steps: ['Open each Investor dropdown'], expected: 'Investing since up to the current year; ticket ranges; startup counts; modes (Direct angel, network, AIF, crowdfunding, others); stages (Pre-seed … Series B+).',
      actual: `Years ${Math.min(...years)}–${Math.max(...years)}; Ticket: ${ticket.join(', ')}; Count: ${count.join(', ')}; Mode: ${lists.mode.join(', ')}; Stage: ${lists.stage.join(', ')}.`,
      pass: ok, mark: [box(page, F.since), box(page, F.ticket), box(page, F.count)], markLabel: 'investor options',
    });
  });

  test('TC_INV_005 SEBI yes shows number', async ({ page }) => {
    await openInvestorDetails(page);
    await yn(page, F.sebi, 'Yes').click(); await page.waitForTimeout(400);
    const shown = await lab(page, F.sebiNo).isVisible().catch(() => false);
    const max = shown ? await inp(page, F.sebiNo).getAttribute('maxlength') : null;
    await yn(page, F.sebi, 'No').click(); await page.waitForTimeout(400);
    const hidden = !(await lab(page, F.sebiNo).isVisible().catch(() => false));
    await yn(page, F.sebi, 'Yes').click(); await page.waitForTimeout(300);
    await rec(page, {
      id: 'TC_INV_005', area: A_DET, title: 'SEBI accreditation = Yes shows "SEBI accreditation number"; No hides it', type: 'Positive', priority: 'High', pre: PRE_D, data: 'Yes → No → Yes',
      steps: ['Click Yes for SEBI accreditation received', 'Click No', 'Click Yes'], expected: 'Mandatory "SEBI accreditation number" appears on Yes and hides on No.',
      actual: `Shown on Yes: ${shown} (maxlength ${max}); hidden on No: ${hidden}.`, pass: shown && hidden, mark: [box(page, F.sebi), box(page, F.sebiNo)], markLabel: 'SEBI number field',
    });
  });

  test('TC_INV_006 org yes shows fields', async ({ page }) => {
    await openInvestorDetails(page);
    await yn(page, F.org, 'Yes').click(); await page.waitForTimeout(400);
    const n = await lab(page, F.orgName).isVisible().catch(() => false), r = await lab(page, F.orgRole).isVisible().catch(() => false);
    await rec(page, {
      id: 'TC_INV_006', area: A_DET, title: 'Associated with an organisation = Yes shows Name of the organization and Current role', type: 'Positive', priority: 'High', pre: PRE_D, data: 'Yes',
      steps: ['Click Yes for "Are you associated with any organisation"'], expected: 'Mandatory "Name of the organization" and "Current role" appear.',
      actual: `Name shown: ${n}; Current role shown: ${r}.`, pass: n && r, mark: [box(page, F.orgName), box(page, F.orgRole)], markLabel: 'organisation fields',
    });
  });

  // ---------------- Negative ----------------
  test('TC_INV_010 empty investor profile', async ({ page }) => {
    await openInvestorDetails(page);
    const calls = await blockWrites(page);
    await submit(page).click(); await page.waitForTimeout(1500);
    const missing = [];
    for (const [k, re] of Object.entries(F)) { if (['sebiNo', 'orgName', 'orgRole'].includes(k)) continue; if (!/required/i.test(await errIn(page, re))) missing.push(k); }
    const generic = /This field is required/.test(await errIn(page, F.since));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await rec(page, {
      id: 'TC_INV_010', area: A_DET, title: 'Submit with the Investor PROFILE section empty', type: 'Negative', priority: 'Critical', pre: PRE_D, data: 'All 8 investor fields empty',
      steps: ['Leave all Investor PROFILE fields empty', 'Click Submit'], expected: 'Required message under each of the 8 investor fields; nothing submitted.',
      actual: `Fields without a message: ${missing.join(', ') || 'none'}; submitted: ${calls.length > 0}.${generic ? ' Messages are generic "This field is required".' : ''}`,
      pass: !missing.length && !calls.length, severity: 'Critical', mark: [box(page, F.since), box(page, F.ticket)], markLabel: 'required validation',
      remarks: generic ? 'Investor messages are generic ("This field is required") whereas shared fields name the field (e.g. "Professional headline is required").' : '',
    });
  });

  const neg = (id, key, title, prio = 'High', sev = 'Major') => test(`${id} ${key} missing`, async ({ page }) => {
    await negInv(page, { id, title, priority: prio, severity: sev, skip: [key], data: `${title.replace(/^Submit without /, '')} not answered`,
      steps: ['Fill all other Investor fields', `Leave "${title.replace(/^Submit without /, '')}" empty`, 'Click Submit'], expected: 'Required message under the field; nothing submitted.' });
  });
  neg('TC_INV_011', 'since', 'Submit without "Actively investing since"');
  neg('TC_INV_012', 'sebi', 'Submit without "SEBI accreditation received"');
  neg('TC_INV_013', 'mode', 'Submit without "Mode of investment"');
  neg('TC_INV_014', 'org', 'Submit without "Are you associated with any organisation"');
  neg('TC_INV_015', 'stage', 'Submit without "Preferred funding stage"');
  neg('TC_INV_016', 'ticket', 'Submit without "Average ticket range per transaction"');
  neg('TC_INV_017', 'count', 'Submit without "Total number of startups invested in"');
  neg('TC_INV_018', 'assets', 'Submit without "Ownership of assets > INR 2 Cr"', 'Medium');

  test('TC_INV_019 SEBI number empty', async ({ page }) => {
    await negInv(page, { id: 'TC_INV_019', title: 'SEBI accreditation = Yes but number left empty', priority: 'High', severity: 'Major', data: 'SEBI = Yes, number empty', fieldRe: F.sebiNo,
      steps: ['Fill all Investor fields', 'SEBI accreditation received = Yes', 'Leave SEBI accreditation number empty', 'Click Submit'], expected: 'Required message under SEBI accreditation number; nothing submitted.',
      skip: ['sebi'], act: () => yn(page, F.sebi, 'Yes').click() });
  });

  test('TC_INV_020 SEBI number special chars', async ({ page }) => {
    await negInv(page, { id: 'TC_INV_020', title: 'SEBI accreditation number with only special characters is rejected', priority: 'Medium', severity: 'Minor', data: '@@##$$%%', fieldRe: F.sebiNo,
      steps: ['Fill all Investor fields', 'SEBI = Yes', 'Enter "@@##$$%%" as SEBI accreditation number', 'Click Submit'], expected: 'Validation message for invalid SEBI number; nothing submitted.',
      expectRe: /invalid|valid|character|allowed|format|only/i, skip: ['sebi'], badLabel: 'special characters accepted as SEBI number',
      act: async () => { await yn(page, F.sebi, 'Yes').click(); await inp(page, F.sebiNo).fill('@@##$$%%'); }, remarks: 'SEBI number format rule to be confirmed against SRS.' });
  });

  test('TC_INV_021 SEBI number max length', async ({ page }) => {
    await openInvestorDetails(page);
    await yn(page, F.sebi, 'Yes').click();
    await inp(page, F.sebiNo).pressSequentially('INA' + '1'.repeat(40), { delay: 0 });
    const len = (await inp(page, F.sebiNo).inputValue()).length;
    await rec(page, {
      id: 'TC_INV_021', area: A_DET, title: 'SEBI accreditation number is limited to 30 characters', type: 'Negative', priority: 'Low', pre: PRE_D, data: '43 characters',
      steps: ['SEBI = Yes', 'Type 43 characters in SEBI accreditation number'], expected: 'Only 30 characters kept.', actual: `${len} characters kept.`, pass: len === 30,
      mark: [box(page, F.sebiNo)], markLabel: len === 30 ? 'limited to 30' : `${len} chars accepted`,
    });
  });

  test('TC_INV_022 org name empty', async ({ page }) => {
    await negInv(page, { id: 'TC_INV_022', title: 'Associated with organisation = Yes but Name of the organization empty', priority: 'High', severity: 'Major', data: 'Org = Yes; name empty; role "Partner"', fieldRe: F.orgName,
      steps: ['Fill all Investor fields', 'Associated with organisation = Yes', 'Enter Current role only', 'Click Submit'], expected: 'Required message under Name of the organization; nothing submitted.',
      skip: ['org'], act: async () => { await yn(page, F.org, 'Yes').click(); await inp(page, F.orgRole).fill('Partner'); } });
  });

  test('TC_INV_023 org role empty', async ({ page }) => {
    await negInv(page, { id: 'TC_INV_023', title: 'Associated with organisation = Yes but Current role empty', priority: 'Medium', severity: 'Major', data: 'Org = Yes; name "Ravi Angels"; role empty', fieldRe: F.orgRole,
      steps: ['Fill all Investor fields', 'Associated with organisation = Yes', 'Enter organisation name only', 'Click Submit'], expected: 'Required message under Current role; nothing submitted.',
      skip: ['org'], act: async () => { await yn(page, F.org, 'Yes').click(); await inp(page, F.orgName).fill('Ravi Angels'); } });
  });

  test('TC_INV_024 org name spaces', async ({ page }) => {
    await negInv(page, { id: 'TC_INV_024', title: 'Name of the organization with only spaces is treated as empty', priority: 'Medium', severity: 'Minor', data: '"     " (5 spaces)', fieldRe: F.orgName,
      steps: ['Fill all Investor fields', 'Org = Yes', 'Enter only spaces as organisation name, a valid role', 'Click Submit'], expected: 'Required message; nothing submitted.',
      skip: ['org'], badLabel: 'blank organisation accepted', act: async () => { await yn(page, F.org, 'Yes').click(); await inp(page, F.orgName).fill('     '); await inp(page, F.orgRole).fill('Partner'); } });
  });

  test('TC_INV_025 professional no student fields', async ({ page }) => {
    await openInvestorDetails(page);
    await S4.profNo(page).click(); await page.waitForTimeout(800);
    const c = await page.getByText('Current Course', { exact: true }).count();
    const e = await page.getByText(/^Educational Background$/i).count();
    const cBox = page.getByText('Current Course', { exact: true }).first().locator('xpath=ancestor::div[.//select][1]');
    if (c) await cBox.evaluate((n) => n.scrollIntoView({ block: 'center' }));
    await rec(page, {
      id: 'TC_INV_025', area: A_DET, title: 'Investor: Professional = "No" must not show Student fields (Current Course / Educational Background)', type: 'Negative', priority: 'High', pre: PRE_D, data: 'Are you a professional? = No',
      steps: ['On Investor Details click "No" for "Are you a professional?"'], expected: 'No Student fields; investor form unchanged.',
      actual: c || e ? `"Current Course *" (mandatory) ${e ? 'and "Educational Background" ' : ''}appear on the Individual Investor form.` : 'No student fields shown.',
      pass: !c && !e, severity: 'Major', mark: c ? [cBox] : [S4.fieldBox(S4.profNo(page))], markLabel: c ? 'Student field on Investor form' : 'ok',
      remarks: 'Same behaviour as BUG on the TBO form (shared "Are you a professional?" component).',
    });
  });

  test('TC_INV_026 headline cleared', async ({ page }) => {
    await openInvestorDetails(page);
    const calls = await blockWrites(page);
    await fillInvestor(page);
    await S4.headline(page).fill('');
    await submit(page).click(); await page.waitForTimeout(1500);
    const msg = (await S4.fieldBox(S4.headline(page)).innerText()).split('\n').filter((l) => /required/i.test(l)).join(' ');
    await rec(page, {
      id: 'TC_INV_026', area: A_DET, title: 'Investor: clearing the shared Professional Headline blocks Submit', type: 'Negative', priority: 'Medium', pre: PRE_D, data: 'Headline empty; investor fields valid',
      steps: ['Fill all Investor fields', 'Clear Professional Headline', 'Click Submit'], expected: '"Professional headline is required"; nothing submitted.',
      actual: `Message: "${msg || 'none'}"; submitted: ${calls.length > 0}.`, pass: !!msg && !calls.length, severity: 'Major',
      mark: [S4.fieldBox(S4.headline(page))], markLabel: msg ? 'required shown' : 'blank headline accepted',
    });
  });

  // ---------------- Real submit + after ----------------
  test('TC_INV_030 submit investor', async ({ page }) => {
    test.setTimeout(120_000);
    await openInvestorDetails(page);
    await fillInvestor(page, ['sebi', 'org']);
    await yn(page, F.sebi, 'Yes').click(); await inp(page, F.sebiNo).fill('INA000012345');
    await yn(page, F.org, 'Yes').click(); await inp(page, F.orgName).fill('Ravi Angels LLP'); await inp(page, F.orgRole).fill('Partner');
    const writes = []; let role = '';
    page.on('response', (r) => {
      if (r.request().method() === 'GET' || !r.url().includes('/api/')) return;
      const pth = new URL(r.url()).pathname; writes.push(`${r.request().method()} ${pth} → ${r.status()}`);
      const m = pth.match(/\/me\/personas\/([^/]+)/); if (m) role = m[1];
    });
    await submit(page).click(); await settle(page); await page.waitForTimeout(2000);
    const toast = (await page.locator('.Toastify__toast').allInnerTexts()).join(' ');
    if (role) fs.writeFileSync(ROLE_FILE, JSON.stringify({ role }, null, 2));
    const ok = writes.some((w) => /submit → 2\d\d/.test(w)) && !writes.some((w) => /→ [45]\d\d/.test(w));
    await rec(page, {
      id: 'TC_INV_030', area: A_DET, title: 'Add Individual Investor with all valid data and Submit (end-to-end)', type: 'Positive', priority: 'Critical', pre: PRE_D,
      data: 'Since 2015; SEBI Yes INA000012345; Direct angel; Org Yes "Ravi Angels LLP"/Partner; Pre-seed; ₹10–25 L; 1–5 startups; assets > 2 Cr Yes',
      steps: ['Fill all Investor PROFILE fields', 'Click Submit'], expected: 'Persona saved and submitted; success message.',
      actual: `API: ${writes.join(', ') || 'none'}; toast: "${toast}"; URL: ${page.url()}; role code: ${role || '?'}.`, pass: ok, severity: 'Critical',
      mark: [page.locator('.Toastify__toast').first(), page.locator('main').first()], markLabel: 'after Submit',
    });
  });

  test('TC_INV_031 dashboard shows both personas', async ({ page }) => {
    await ensureLogin(page, DASH);
    const t = await bodyText(page);
    const tbo = /Traditional Business Owner/.test(t), inv = /Individual Investor/.test(t);
    const card = page.getByText('Your personas').first().locator('xpath=ancestor::*[self::section or self::div][2]');
    await card.scrollIntoViewIfNeeded().catch(() => {});
    await rec(page, {
      id: 'TC_INV_031', area: A_POST, title: 'Dashboard "Your personas" shows both Traditional Business Owner and Individual Investor', type: 'Positive', priority: 'High', pre: 'TC_INV_030 passed.', data: '-',
      steps: ['Open Dashboard', 'Look at "Your personas"'], expected: 'Both personas listed with their status.',
      actual: `TBO listed: ${tbo}; Individual Investor listed: ${inv}.`, pass: tbo && inv, mark: [card], markLabel: 'two personas',
    });
  });

  test('TC_INV_032 manage personas and add list', async ({ page }) => {
    await ensureLogin(page, MANAGE);
    const t = await bodyText(page);
    const both = /Traditional Business Owner/.test(t) && /Individual Investor/.test(t);
    const shot = page.getByText('You are onboarded as').first().locator('xpath=..');
    await page.goto(ADD); await settle(page);
    const offered = await page.getByRole('button', { name: 'Individual Investor', exact: true }).count();
    await rec(page, {
      id: 'TC_INV_032', area: A_POST, title: 'Manage Personas lists both personas; Add no longer offers Individual Investor', type: 'Positive', priority: 'Medium', pre: 'TC_INV_030 passed.', data: '-',
      steps: ['Open Manage Personas', 'Click Add'], expected: 'Both personas listed; Individual Investor not offered again in Add.',
      actual: `Both listed: ${both}; Individual Investor still offered in Add: ${offered > 0}.`, pass: both && !offered,
      mark: [page.locator('main').first()], markLabel: 'add list after adding Investor',
    });
  });

  test('TC_INV_033 edit investor prefilled', async ({ page }) => {
    const role = fs.existsSync(ROLE_FILE) ? JSON.parse(fs.readFileSync(ROLE_FILE, 'utf8')).role : 'IndividualInvestor';
    await ensureLogin(page, `${ADD}?role=${role}`);
    await page.getByRole('button', { name: /Save and continue/ }).click(); await settle(page);
    await lab(page, F.since).waitFor({ timeout: 20000 }); await page.waitForTimeout(1500);
    const got = {
      since: await sel(page, F.since).locator('option:checked').innerText(), sebiNo: await inp(page, F.sebiNo).inputValue().catch(() => ''),
      orgName: await inp(page, F.orgName).inputValue().catch(() => ''), mode: await multi(page, F.mode).innerText(), stage: await multi(page, F.stage).innerText(),
      ticket: await sel(page, F.ticket).locator('option:checked').innerText(), count: await sel(page, F.count).locator('option:checked').innerText(),
    };
    const exp = { since: '2015', sebiNo: 'INA000012345', orgName: 'Ravi Angels LLP', mode: 'Direct angel', stage: 'Pre-seed', ticket: '₹10–25 L', count: '1–5' };
    const bad = Object.keys(exp).filter((k) => !String(got[k]).includes(exp[k]));
    await rec(page, {
      id: 'TC_INV_033', area: A_POST, title: 'Edit Individual Investor shows all saved investor values', type: 'Positive', priority: 'High', pre: 'TC_INV_030 passed.', data: Object.values(exp).join(' / '),
      steps: [`Open /profile/manage-personas/add?role=${role}`, 'Save and continue to Details'], expected: 'All saved investor values are pre-filled.',
      actual: bad.length ? 'Not as saved: ' + bad.map((k) => `${k}="${got[k]}"`).join(', ') : 'All saved values pre-filled.', pass: !bad.length, severity: 'Major',
      mark: [box(page, F.since), box(page, F.sebiNo), box(page, F.mode)], markLabel: bad.length ? 'saved values missing' : 'saved values',
    });
  });
});
