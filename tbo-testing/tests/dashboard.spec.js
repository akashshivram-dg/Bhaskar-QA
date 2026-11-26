// @ts-check
/**
 * BHASKAR SIT – Traditional Business Owner: Dashboard, Edit Profile and Manage Personas (after publish).
 * Uses the published TBO user from results/s4-user.json. Rows go to results/results.jsonl like tbo.spec.js.
 *
 * Run (from project root):  npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/dashboard.spec.js
 */
const { test } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const L = require('./lib');
const { S4, record, bodyText, newLines, blockWrites, openTBO, pickMulti } = L;

const AUTH = path.join(L.OUT, '.dash-auth.json');
const DASH = L.BASE + '/profile/dashboard';
const VIEW = L.BASE + '/profile/sih-profile';
const MANAGE = L.BASE + '/profile/manage-personas';
const EDIT = L.BASE + '/profile/manage-personas/add?role=TradBizOwner';
const U = L.currentUser();
const ORIG_HEADLINE_NOTE = 'Headline before this test = value saved earlier';
const PRE = `Published Traditional Business Owner user ${U.id} logged in (password + login OTP 448844).`;
const A_DASH = 'Dashboard', A_EDIT = 'Dashboard – Edit Profile', A_MANAGE = 'Dashboard – Manage Personas';

const closeToasts = (p) => p.evaluate(() => document.querySelectorAll('.Toastify__toast').forEach((e) => e.remove()));
const settle = async (p) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(2500); };

async function openDash(page) {
  await page.goto(DASH); await settle(page);
  const t = await bodyText(page);
  if (/session has ended/i.test(t) || !t.includes(U.id)) {
    await openTBO(page); // Keycloak login with password + OTP
    await page.goto(DASH); await settle(page);
  }
  await closeToasts(page);
}

/** Open Edit Traditional Business Owner and move to step 2 (Details). */
async function openEditDetails(page) {
  await openDash(page);
  await page.goto(EDIT); await settle(page);
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await S4.headline(page).waitFor({ timeout: 20000 });
  // wait until the saved data is loaded into the form
  await page.waitForFunction(() => { const e = document.querySelector('input[placeholder^="Please add a brief professional headline"]'); return e && e.value; }, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
}
const SELECTED = 'ul[role="listbox"]:visible [aria-selected="true"], ul[role="listbox"]:visible [aria-checked="true"], ul[role="listbox"]:visible input:checked';
/** Unselect everything in multi-select i. */
async function clearMulti(page, i) {
  await S4.ms(page, i).click(); await page.waitForTimeout(300);
  for (let n = 0; n < 10 && (await page.locator(SELECTED).count()); n++) await page.locator(SELECTED).first().click();
  if (await page.locator('ul[role="listbox"]:visible').count()) await S4.ms(page, i).click();
}
const submitBtn = (p) => p.getByRole('button', { name: 'Submit', exact: true });

test.describe('TBO Dashboard (after publish)', () => {
  test.beforeAll(async ({ browser }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(AUTH) ? { storageState: AUTH } : {}) });
    const p = await ctx.newPage();
    await openDash(p);
    await ctx.storageState({ path: AUTH });
    await ctx.close();
  });
  test.use({ storageState: async ({}, use) => use(fs.existsSync(AUTH) ? AUTH : undefined) });
  test.afterEach(async ({ page }) => { await page.context().storageState({ path: AUTH }).catch(() => {}); });

  test('TC_TBO_064 dashboard home', async ({ page }) => {
    await openDash(page);
    const t = await bodyText(page);
    const checks = { name: t.includes('Ravi TBOOwner'), id: t.includes(U.id), persona: /Traditional Business Owner/.test(t), published: /Published/.test(t) };
    const card = page.getByText('Your personas').locator('xpath=ancestor::*[self::section or self::div][2]');
    await record(page, {
      id: 'TC_TBO_064', area: A_DASH, title: 'Dashboard shows the user name, BHASKAR ID and the published Traditional Business Owner persona',
      type: 'Positive', priority: 'Critical', pre: PRE, data: `${U.email} / ${U.id}`,
      steps: ['Log in', 'Open /profile/dashboard'], expected: 'Greeting with user name, BHASKAR ID, and "Your personas" card showing Traditional Business Owner – Published.',
      actual: Object.entries(checks).map(([k, v]) => `${k}: ${v}`).join('; '), pass: Object.values(checks).every(Boolean),
      mark: [page.getByText(/All the ways you take part/).first(), card], markLabel: 'dashboard header & persona card',
    });
  });

  test('TC_TBO_065 what is missing', async ({ page }) => {
    await openDash(page);
    const pct = (await bodyText(page)).match(/(\d+)%/);
    const btn = page.getByRole('button', { name: /What is missing/ });
    const before = await bodyText(page);
    await btn.click(); await page.waitForTimeout(1200);
    const nl = newLines(before, await bodyText(page)).join(' ');
    const student = ['Undergraduate', 'Postgraduate', 'Doctorate', 'Name of school', 'School year of graduation'].filter((s) => nl.includes(s));
    await record(page, {
      id: 'TC_TBO_065', area: A_DASH, title: 'Profile completion "What is missing?" lists only Traditional Business Owner fields',
      type: 'Negative', priority: 'High', pre: PRE + ' All mandatory TBO fields filled and published.', data: `Profile completion ${pct ? pct[1] + '%' : '?'}`,
      steps: ['Open Dashboard', 'In "Your personas", click "What is missing?"'],
      expected: 'Only optional TBO fields are listed; no Student fields (education, school), so a TBO user can reach 100%.',
      actual: `${nl || 'No list shown'}. Student fields listed: ${student.join(', ') || 'none'}.`, pass: student.length === 0, severity: 'Major',
      mark: [page.getByText(/Missing:/).first(), btn], markLabel: student.length ? 'Student education fields counted for TBO' : 'TBO fields only',
      remarks: 'Linked to BUG for "Current Course"/"Educational Background" on the TBO form.',
    });
  });

  test('TC_TBO_066 notifications', async ({ page }) => {
    await openDash(page);
    const [resp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/v1/me/notifications'), { timeout: 10000 }).catch(() => null),
      page.getByRole('button', { name: 'Notifications' }).click(),
    ]);
    await page.waitForTimeout(1500);
    const t = await bodyText(page);
    const err = /could not be loaded|session has ended/i.test(t);
    const panel = page.getByText(/Your notifications could not be loaded|Notifications/).first();
    await record(page, {
      id: 'TC_TBO_066', area: A_DASH, title: 'Notifications (bell icon) open for a logged-in user',
      type: 'Positive', priority: 'Medium', pre: PRE, data: '-', steps: ['Open Dashboard', 'Click the bell (Notifications) icon'],
      expected: 'Notifications panel loads (list or "no notifications"); no session error while the user is logged in.',
      actual: `API /me/notifications → ${resp ? resp.status() : 'not called'}. Panel: ${err ? '"Your notifications could not be loaded just now." + toast "Your session has ended. Please log in again." although the rest of the dashboard is loaded' : 'loaded'}.`,
      pass: !err && (!resp || resp.status() < 400), severity: 'Major',
      mark: [panel, page.locator('.Toastify__toast').first()], markLabel: err ? 'notifications fail (API 401) while logged in' : 'loaded',
    });
  });

  test('TC_TBO_067 dead navigation links', async ({ page }) => {
    await openDash(page);
    const names = ['Worklist', 'Recommended For You', 'Services', 'Collaboration', 'Raise a Query'];
    const dead = [];
    for (const n of names) {
      const a = page.getByRole('link', { name: n, exact: true }).first();
      const href = await a.getAttribute('href').catch(() => null);
      if (!href || href === '#') dead.push(n);
    }
    await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(600);
    const acc = page.locator('a', { hasText: 'Account settings' }).first();
    if (((await acc.getAttribute('href').catch(() => '#')) || '#') === '#') dead.push('Account settings (account menu)');
    await page.keyboard.press('Escape');
    const u0 = page.url();
    await page.getByRole('link', { name: 'Worklist', exact: true }).first().click(); await page.waitForTimeout(1500);
    const moved = page.url() !== u0;
    await record(page, {
      id: 'TC_TBO_067', area: A_DASH, title: 'Left menu and account-menu items open their pages',
      type: 'Negative', priority: 'Medium', pre: PRE, data: names.join(', ') + ', Account settings',
      steps: ['Open Dashboard', 'Click each left-menu item', 'Open account menu and click "Account settings"'],
      expected: 'Each item opens its page, or is hidden/disabled with a "coming soon" note if not available.',
      actual: dead.length ? `No destination (href="#", nothing happens on click): ${dead.join(', ')}. Clicking Worklist changed page: ${moved}.` : 'All items open a page.',
      pass: dead.length === 0, severity: 'Minor',
      mark: names.map((n) => page.getByRole('link', { name: n, exact: true }).first()), markLabel: 'menu items with href="#"',
      remarks: 'May be features not yet released in SIT – confirm scope.',
    });
  });

  test('TC_TBO_068 account menu', async ({ page }) => {
    await openDash(page);
    await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(800);
    const t = await bodyText(page);
    const need = [U.id, 'Edit Profile', 'Manage Personas', 'Change Password', 'Account settings', 'Log out'];
    const miss = need.filter((n) => !t.includes(n));
    await record(page, {
      id: 'TC_TBO_068', area: A_DASH, title: 'Account menu shows BHASKAR ID and account options',
      type: 'Positive', priority: 'Medium', pre: PRE, data: '-', steps: ['Open Dashboard', 'Click the account avatar (Open account menu)'],
      expected: 'Menu shows BHASKAR ID, Edit Profile, Manage Personas, Change Password, Account settings, Log out.',
      actual: miss.length ? 'Missing: ' + miss.join(', ') : 'All items shown.', pass: !miss.length,
      mark: [page.locator('a', { hasText: 'Edit Profile' }).first().locator('xpath=ancestor::*[2]')], markLabel: 'account menu',
    });
  });

  test('TC_TBO_069 dashboard without login', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(DASH); await settle(page);
    const t = await bodyText(page);
    const onLogin = /auth-sit|\/login/.test(page.url()) || /Login To Your Startup India Account/.test(t);
    const shell = /BHASKAR workspace/.test(t);
    await record(page, {
      id: 'TC_TBO_069', area: A_DASH, title: 'Opening the dashboard URL without logging in redirects to Login',
      type: 'Negative', priority: 'High', pre: 'No active session (new browser, not logged in).', data: DASH,
      steps: ['Open a new browser (not logged in)', 'Go to /profile/dashboard'],
      expected: 'User is redirected to the Login page.',
      actual: onLogin ? `Redirected to login (${page.url().slice(0, 60)}…).` : `Stays on ${page.url()}; dashboard shell shown (menu: ${shell}) with "Your details could not be loaded" and "Your session has ended. Please log in again." – no redirect to login.`,
      pass: onLogin, severity: 'Minor', mark: [page.getByText(/could not be loaded/).first(), page.locator('.Toastify__toast').first()],
      markLabel: onLogin ? 'redirected' : 'no redirect to login',
    });
    await ctx.close();
  });

  test('TC_TBO_070 edit profile view values', async ({ page }) => {
    await openDash(page);
    await page.goto(VIEW); await settle(page); await closeToasts(page);
    const val = async (label) => {
      const lab = page.getByText(label, { exact: true }).first();
      return (await lab.locator('xpath=following-sibling::*[1]').innerText().catch(() => '')).trim();
    };
    const fields = { 'First Name': 'Ravi', 'Account Type': 'Individual', 'Country of Residence': 'India', 'Primary Sector of Expertise/Investment': 'Retail',
      'Are you a professional?': 'Yes', 'What type of stakeholder do you want to engage with on the BHASKAR platform?': 'Startups', 'Country of headquarter': 'India', 'Current role': 'Proprietor' };
    const blank = [];
    for (const [k, exp] of Object.entries(fields)) { const v = await val(k); if (!v.includes(exp)) blank.push(`${k} (expected "${exp}", shown "${v || 'blank'}")`); }
    await page.getByText('Primary Sector of Expertise/Investment', { exact: true }).first().scrollIntoViewIfNeeded().catch(() => {});
    await record(page, {
      id: 'TC_TBO_070', area: A_EDIT, title: 'Edit Profile page shows all saved TBO values',
      type: 'Positive', priority: 'High', pre: PRE, data: 'Saved: Ravi, Individual, India, Retail, professional Yes, Startups, India, Proprietor',
      steps: ['Account menu → Edit Profile (/profile/sih-profile)', 'Check each saved value'],
      expected: 'Every saved value is shown (names, account type, dropdown and Yes/No answers).',
      actual: blank.length ? 'Not shown: ' + blank.join('; ') + '.' : 'All values shown.', pass: !blank.length, severity: 'Major',
      mark: ['Primary Sector of Expertise/Investment', 'Current role', 'First Name'].map((k) => page.getByText(k, { exact: true }).first().locator('xpath=..')),
      markLabel: blank.length ? 'saved values shown blank' : 'values shown',
      remarks: 'API /me/personas/TradBizOwner does return these values (stored as codes, e.g. currentRole "proprietor"); the view does not render them.',
    });
  });

  test('TC_TBO_071 visibility sections', async ({ page }) => {
    await openDash(page);
    await page.goto(VIEW); await settle(page); await closeToasts(page);
    const sections = (await page.locator('select[aria-label^="Visibility of"]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').replace('Visibility of ', ''))));
    const wrong = sections.filter((s) => /Startup|Service Enabler/i.test(s));
    await record(page, {
      id: 'TC_TBO_071', area: A_EDIT, title: 'Profile visibility table lists only sections that a TBO user has',
      type: 'Negative', priority: 'Low', pre: PRE, data: '-', steps: ['Open Edit Profile', 'Look at the "Section / Visibility" table'],
      expected: 'Sections relevant to Traditional Business Owner only (General, Contact, TBO profile, documents).',
      actual: `Sections: ${sections.join(', ')}.${wrong.length ? ' Not applicable to TBO: ' + wrong.join(', ') + '.' : ''}`, pass: !wrong.length, severity: 'Minor',
      mark: wrong.map((w) => page.locator(`select[aria-label="Visibility of ${w}"]`).locator('xpath=ancestor::tr[1]')), markLabel: 'Startup / Service Enabler sections for TBO',
    });
  });

  test('TC_TBO_072 manage personas', async ({ page }) => {
    await openDash(page);
    await page.goto(MANAGE); await settle(page); await closeToasts(page);
    const t = await bodyText(page);
    const ok = /You are onboarded as/.test(t) && /Traditional Business Owner/.test(t);
    const btns = ['Show in directory', 'Hide from directory', 'Change Password'].filter((n) => !t.includes(n));
    await record(page, {
      id: 'TC_TBO_072', area: A_MANAGE, title: 'Manage Personas shows the TBO persona and account options',
      type: 'Positive', priority: 'Medium', pre: PRE, data: '-', steps: ['Account menu → Manage Personas'],
      expected: '"You are onboarded as Traditional Business Owner", directory show/hide, Change Password, contact and data options.',
      actual: `Onboarded as TBO shown: ${ok}; missing items: ${btns.join(', ') || 'none'}.`, pass: ok && !btns.length,
      mark: [page.getByText('You are onboarded as').first().locator('xpath=..')], markLabel: 'TBO persona',
    });
  });

  test('TC_TBO_073 edit prefilled', async ({ page }) => {
    await openEditDetails(page);
    const got = {
      headline: await S4.headline(page).inputValue(), primary: await S4.primary(page).locator('option:checked').innerText(),
      years: await S4.years(page).locator('option:checked').innerText().catch(() => ''), stakeholder: await S4.ms(page, 2).innerText(),
      addr1: await S4.addr1(page).inputValue(), org: await S4.org(page).inputValue(), role: await S4.role(page).locator('option:checked').innerText(),
    };
    const exp = { headline: '(saved headline)', primary: 'Retail', years: '12 Years', stakeholder: 'Startups', addr1: '12, Connaught Place', org: 'Ravi Traders', role: 'Proprietor' };
    // the headline may have been changed by TC_TBO_077 on an earlier run – any saved value is accepted
    const bad = Object.keys(exp).filter((k) => (k === 'headline' ? !got.headline : !String(got[k]).includes(exp[k])));
    const heading = await page.getByText(/Choose another way you take part/).count();
    await record(page, {
      id: 'TC_TBO_073', area: A_EDIT, title: 'Edit Traditional Business Owner opens with the saved values pre-filled',
      type: 'Positive', priority: 'High', pre: PRE, data: Object.values(exp).join(' / '),
      steps: ['Manage Personas → edit Traditional Business Owner (/profile/manage-personas/add?role=TradBizOwner)', 'Click "Save and continue" on Basic information'],
      expected: 'Details step shows all saved values.', actual: bad.length ? 'Wrong: ' + bad.map((k) => `${k}="${got[k]}"`).join(', ') : 'All saved values pre-filled.',
      pass: !bad.length, mark: [S4.fieldBox(S4.headline(page)), S4.fieldBox(S4.primary(page))], markLabel: 'pre-filled values',
      remarks: heading ? 'Edit page subtitle reads "Choose another way you take part in the ecosystem…" (text for adding a persona, not editing).' : '',
    });
  });

  test('TC_TBO_074 edit empty headline', async ({ page }) => {
    await openEditDetails(page);
    const calls = await blockWrites(page);
    await S4.headline(page).fill('');
    await submitBtn(page).click(); await page.waitForTimeout(1500);
    const nl = [await S4.fieldBox(S4.headline(page)).innerText()].map((x) => x.split('\n').filter((l) => /required|invalid/i.test(l)).join(' ')).filter(Boolean);
    const shown = nl.some((l) => /headline/i.test(l));
    await record(page, {
      id: 'TC_TBO_074', area: A_EDIT, title: 'Edit: clearing Professional Headline blocks Submit', type: 'Negative', priority: 'High', pre: PRE, data: 'Headline = empty',
      steps: ['Open Edit Traditional Business Owner → Details', 'Clear Professional Headline', 'Click Submit'],
      expected: '"Professional headline is required"; nothing saved.', actual: `Messages: ${nl.join('; ') || 'none'}; save call made: ${calls.length > 0}.`,
      pass: shown && calls.length === 0, severity: 'Major', mark: [S4.fieldBox(S4.headline(page))], markLabel: shown ? 'required shown' : 'empty headline accepted',
    });
  });

  test('TC_TBO_075 edit invalid linkedin', async ({ page }) => {
    await openEditDetails(page);
    const calls = await blockWrites(page);
    await S4.linkedin(page).fill('https://www.facebook.com/ravi.tbo');
    await submitBtn(page).click(); await page.waitForTimeout(1500);
    const nl = [await S4.fieldBox(S4.linkedin(page)).innerText()].map((x) => x.split('\n').filter((l) => /must|invalid|link/i.test(l) && !/in https format/i.test(l)).join(' ')).filter(Boolean);
    const shown = nl.some((l) => /linkedin|https|link/i.test(l));
    await record(page, {
      id: 'TC_TBO_075', area: A_EDIT, title: 'Edit: wrong LinkedIn URL blocks Submit', type: 'Negative', priority: 'Medium', pre: PRE, data: 'LinkedIn = https://www.facebook.com/ravi.tbo',
      steps: ['Open Edit → Details', 'Enter a Facebook URL in LinkedIn', 'Click Submit'], expected: '"Link must be a linkedin.com address"; nothing saved.',
      actual: `Messages: ${nl.join('; ') || 'none'}; save call made: ${calls.length > 0}.`, pass: shown && calls.length === 0, severity: 'Minor',
      mark: [S4.fieldBox(S4.linkedin(page))], markLabel: shown ? 'URL rejected' : 'wrong URL accepted',
    });
  });

  test('TC_TBO_076 edit back discards', async ({ page }) => {
    await openEditDetails(page);
    const calls = await blockWrites(page);
    await S4.headline(page).fill('Temporary headline that must not be saved');
    await page.getByRole('button', { name: 'Back', exact: true }).last().click(); await page.waitForTimeout(1500);
    await page.unroute('**/api/**');
    await page.goto(EDIT); await settle(page);
    await page.getByRole('button', { name: 'Save and continue' }).click();
    await S4.headline(page).waitFor({ timeout: 20000 });
    await page.waitForFunction(() => { const e = document.querySelector('input[placeholder^="Please add a brief professional headline"]'); return e && e.value; }, null, { timeout: 15000 }).catch(() => {});
    const v = await S4.headline(page).inputValue();
    await record(page, {
      id: 'TC_TBO_076', area: A_EDIT, title: 'Edit: leaving with Back does not save changes', type: 'Negative', priority: 'Medium', pre: PRE, data: 'Headline changed to "Temporary headline that must not be saved"',
      steps: ['Open Edit → Details', 'Change Professional Headline', 'Click Back (no Submit)', 'Open Edit → Details again'],
      expected: 'Original headline is still shown; nothing saved.', actual: `Headline after reopening: "${v}"; save call made: ${calls.length > 0}.`,
      pass: !!v && !v.startsWith('Temporary') && calls.length === 0, mark: [S4.fieldBox(S4.headline(page))], markLabel: 'headline unchanged',
    });
  });

  test('TC_TBO_077 edit and save headline', async ({ page }) => {
    await openEditDetails(page);
    const NEW = 'Owner of Ravi Traders retail and FMCG distribution business';
    await S4.headline(page).fill(NEW);
    const writes = [];
    page.on('response', (r) => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) writes.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
    await submitBtn(page).click(); await settle(page);
    const toast = (await page.locator('.Toastify__toast').allInnerTexts()).join(' ');
    const afterUrl = page.url();
    await page.goto(VIEW); await settle(page); await closeToasts(page);
    const shown = (await bodyText(page)).includes(NEW);
    const hl = page.getByText(NEW).first();
    await record(page, {
      id: 'TC_TBO_077', area: A_EDIT, title: 'Edit: change Professional Headline and Submit – change is saved and shown', type: 'Positive', priority: 'Critical', pre: PRE, data: NEW,
      steps: ['Open Edit → Details', 'Change Professional Headline', 'Click Submit', 'Open Edit Profile'],
      expected: 'Save succeeds and Edit Profile shows the new headline.', actual: `API: ${writes.join(', ') || 'none'}; toast: "${toast}"; URL after submit: ${afterUrl}; new headline shown: ${shown}.`,
      pass: shown && writes.some((w) => /→ 2\d\d/.test(w)) && !writes.some((w) => /→ [45]\d\d/.test(w)), severity: 'Critical',
      mark: [shown ? hl : page.getByText('Professional Headline (100 Characters)').first().locator('xpath=..')], markLabel: shown ? 'new headline saved' : 'change not saved',
    });
  });

  test('TC_TBO_078 optional multi-selects saved', async ({ page }) => {
    await openEditDetails(page);
    for (const i of [0, 1, 3]) await clearMulti(page, i);
    await pickMulti(page, 0, ['Consumer Goods', 'Export']);
    await pickMulti(page, 1, ['Mentor', 'Advisor']);
    await pickMulti(page, 3, ['Early Traction']);
    const chosen = [0, 1, 3].map(async (i) => S4.ms(page, i).innerText());
    const before = (await Promise.all(chosen)).join(' | ');
    let saved = null;
    page.on('request', (r) => { if (r.method() === 'PUT' && r.url().includes('/me/personas/TradBizOwner')) saved = r.postData(); });
    await submitBtn(page).click(); await settle(page);
    await page.goto(EDIT); await settle(page);
    await page.getByRole('button', { name: 'Save and continue' }).click();
    await S4.headline(page).waitFor({ timeout: 20000 });
    await page.waitForFunction(() => { const e = document.querySelector('input[placeholder^="Please add a brief professional headline"]'); return e && e.value; }, null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const after = (await Promise.all([0, 1, 3].map((i) => S4.ms(page, i).innerText()))).join(' | ');
    const kept = /Consumer Goods/.test(after) && /Mentor/.test(after) && /Early Traction/.test(after);
    let sentKeys = 'no PUT seen';
    if (saved) { const j = JSON.parse(saved); const p = j.profile || j; sentKeys = ['sectorsOfInterest', 'possibleRoleForCollaboration', 'startupConnectionStage'].map((k) => k + '=' + JSON.stringify(p[k])).join(', '); }
    await record(page, {
      id: 'TC_TBO_078', area: A_EDIT, title: 'Edit: Additional sectors, Possible roles and Startup stage are saved', type: 'Positive', priority: 'High', pre: PRE,
      data: 'Sectors: Consumer Goods, Export; Roles: Mentor, Advisor; Stage: Early Traction',
      steps: ['Open Edit → Details', 'Select Additional sectors, Possible roles and Stage of startup', 'Click Submit', 'Open Edit → Details again'],
      expected: 'All three selections are still shown after reopening (and in "What is missing?" they are no longer listed).',
      actual: `Before submit: "${before}". After reopening: "${after}". Values sent in the save request (PUT → 200): ${sentKeys}.`,
      pass: kept, severity: 'Major', mark: [0, 1, 3].map((i) => S4.ms(page, i)), markLabel: kept ? 'selections saved' : 'selections lost after Submit',
    });
  });

  test('TC_TBO_079 change password page', async ({ page }) => {
    await openDash(page);
    await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(600);
    await page.locator('a', { hasText: 'Change Password' }).first().click(); await settle(page); await closeToasts(page);
    const t = await bodyText(page);
    const ok = /password/i.test(t) && !/404|not found/i.test(t);
    await record(page, {
      id: 'TC_TBO_079', area: A_DASH, title: 'Account menu → Change Password opens the change-password page', type: 'Positive', priority: 'Low', pre: PRE, data: '- (password not changed)',
      steps: ['Open account menu', 'Click Change Password'], expected: 'Change-password page/instructions open.',
      actual: `URL: ${page.url()}; page mentions password: ${/password/i.test(t)}.`, pass: ok, mark: [page.locator('main').first()], markLabel: 'change password page',
    });
  });

  test('TC_TBO_080 logout', async ({ page }) => {
    await openDash(page);
    await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(600);
    await page.getByText('Log out', { exact: true }).first().click();
    await page.waitForTimeout(4000); await page.waitForLoadState('networkidle').catch(() => {});
    const urlAfter = page.url();
    await page.goto(DASH); await settle(page);
    const t = await bodyText(page);
    const loggedOut = !t.includes(U.id);
    await record(page, {
      id: 'TC_TBO_080', area: A_DASH, title: 'Log out ends the session', type: 'Positive', priority: 'High', pre: PRE, data: '-',
      steps: ['Open account menu', 'Click Log out', 'Open /profile/dashboard again'],
      expected: 'User is logged out; dashboard no longer shows the user\'s data.', actual: `After logout URL: ${urlAfter}. Dashboard afterwards shows user data: ${!loggedOut}.`,
      pass: loggedOut, mark: [page.locator('header, nav').first()], markLabel: 'after logout',
    });
    fs.rmSync(AUTH, { force: true });
  });
});
