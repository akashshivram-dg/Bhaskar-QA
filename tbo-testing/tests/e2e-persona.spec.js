// @ts-check
/**
 * BHASKAR SIT – E2E functional, part B: Persona Selection (Individual > Traditional Business Owner).
 * Step 2 Choose Persona, Step 3 Contact Card, Step 4 Persona Details. TC_E2E_PER_010 onward.
 * Run:  npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/e2e-persona.spec.js
 * Dry run (no results written):  E2E_DRY=1 ...
 */
const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const H = require('./e2e-persona-lib');
const { L, USERS, open, pageErrors, errOf, box, G, ms, yes, no, pick, rec, S4, fillValidS3, fillValidS4, clearS4, idOf, toastText } = H;
const { blockWrites } = L;

const FIX = path.join(L.ROOT, 'fixtures');
const PNG = fs.readFileSync(path.join(FIX, 'square-profile.png'));
const WIDE = fs.readFileSync(path.join(L.ROOT, 'explore', 'shots', '01_created.png'));
const URL_P2 = L.BASE + '/register/account-type';
const URL_P3 = L.BASE + '/register/basic-information?role=TradBizOwner';
const URL_P4 = L.BASE + '/register/complete-profile?role=TradBizOwner';

const PRE2 = 'Individual user signed up and logged in; no persona saved yet; user on Step 2 "Choose your persona".';
const PRE3 = 'Individual user logged in; "Traditional Business Owner" chosen on Step 2; user on Step 3 "Basic user information" (Contact card).';
const PRE4 = 'Individual user logged in; Step 3 saved; user on Step 4 "Onboard as Traditional Business Owner".';
const J = 'UJ-IDR-07 Onboarding (J-IDR-012)';

const lines = async (page) => (await page.locator('body').innerText()).split('\n').map((s) => s.trim()).filter(Boolean);
const lineDiff = (a, b) => { const s = new Set(a); return b.filter((x) => !s.has(x)); };
const save3 = (page) => page.getByRole('button', { name: /Save & Continue/ });

test.describe.configure({ mode: 'serial' });

// =====================================================================
// Step 2 – Choose persona   (user A)
// =====================================================================
test.describe('Step 2 Choose Persona', () => {
  test.setTimeout(240_000);
  test.use({ storageState: USERS.A.abs });
  const U = USERS.A;
  const R = (page, r) => rec(page, { area: 'Choose Persona', screen: 'Step 2 – Choose your persona', pre: PRE2, ...r }, U);
  const NAMES = ['Startup Founder / Entrepreneur', 'Traditional Business Owner', 'Individual Investor', 'Mentor', 'Enabler', 'Explorer', 'Student'];

  test('persona list and descriptions', async ({ page }) => {
    await open(page, URL_P2, U); await idOf(page, U);
    const cards = await page.getByRole('radio').allInnerTexts();
    const names = cards.map((c) => c.trim());
    const bodyHead = await page.locator('body').innerText();
    await R(page, {
      id: 'TC_E2E_PER_010', cat: 'Positive', prio: 'Critical', title: 'Individual account is offered the 7 individual personas on Choose Persona',
      data: 'Account type Individual', steps: ['Log in as an Individual user with no persona', 'Open Step 2 "Choose your persona"', 'Read the persona cards'],
      expected: 'Exactly 7 cards: Startup Founder / Entrepreneur, Traditional Business Owner, Individual Investor, Mentor, Enabler, Explorer, Student (BR-07-02); no organisation personas.',
      actual: `${names.length} cards: ${names.join(', ')}.`, pass: names.length === 7 && NAMES.every((n, i) => names[i] === n),
      mark: [page.getByRole('radio').first(), page.getByRole('radio').nth(6)], label: '7 individual personas', journey: J,
    });
    await R(page, {
      id: 'TC_E2E_PER_011', cat: 'Validation', prio: 'Medium', title: 'Page heading, step indicator and BHASKAR ID are shown on Step 2',
      data: '-', steps: ['Open Step 2', 'Read heading, progress text and ID badge'],
      expected: 'Heading "Choose your persona", "STEP 2 OF 4 · 25% COMPLETE", stepper Sign Up / Choose Persona / Contact Card / Persona Details, and the user\'s ID badge (RTM-0712 screens headed for onboarding).',
      actual: `Heading: ${/Choose your persona/.test(bodyHead)}; progress: ${/STEP 2 OF 4 · 25% COMPLETE/.test(bodyHead)}; stepper: ${/Persona Details/.test(bodyHead) && /Contact Card/.test(bodyHead)}; ID: ${U && /IN-\d{4}-\w+/.test(bodyHead)}. Badge reads "Startup India ID" (BRD calls it BHASKAR ID).`,
      pass: /Choose your persona/.test(bodyHead) && /STEP 2 OF 4 · 25% COMPLETE/.test(bodyHead) && /Persona Details/.test(bodyHead) && /IN-\d{4}-\w+/.test(bodyHead),
      mark: [page.getByText('Choose your persona').first(), page.getByText(/STEP 2 OF 4/).first()], label: 'Step 2 of 4', journey: J,
      remarks: 'BRD names the identifier "BHASKAR ID"; SIT labels it "Startup India ID" – BA to confirm the label.',
    });
    const tbo = page.getByRole('radio', { name: /Traditional Business Owner/ });
    if (await tbo.count()) await tbo.hover({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500);
    const tips = await page.locator('[role=tooltip]').allInnerTexts();
    const want = /currently owning a MSME-registered enterprise, including a trading or retail business/;
    await R(page, {
      id: 'TC_E2E_PER_012', cat: 'Positive', prio: 'High', title: 'Traditional Business Owner description is shown on the card (hover)',
      data: 'Hover on "Traditional Business Owner"', steps: ['Open Step 2', 'Hover the Traditional Business Owner card'],
      expected: 'Description: "An individual, above the age of 18, and currently owning a MSME-registered enterprise, including a trading or retail business."',
      actual: `Tooltip texts found: ${tips.length}; TBO description present: ${tips.some((t) => want.test(t))}.`, pass: tips.some((t) => want.test(t)),
      mark: [tbo], label: 'TBO description', journey: J,
    });
    const student = page.getByRole('radio', { name: /^Student/ });
    await student.hover(); await page.waitForTimeout(600);
    const uniq = new Set(tips.map((t) => t.trim()));
    const explorer = tips.find((t) => /aspiring/.test(t));
    const dup = tips.filter((t) => t === explorer).length;
    await R(page, {
      id: 'TC_E2E_PER_013', cat: 'Validation', prio: 'Low', title: 'Each persona card has its own description (Student vs Explorer)',
      data: 'Hover Explorer and Student', steps: ['Open Step 2', 'Read the description of Explorer and of Student'],
      expected: 'Student has a description that fits a student; it is not a copy of the Explorer text.',
      actual: `${tips.length} descriptions, ${uniq.size} distinct. Explorer and Student both read: "${(explorer || '').slice(0, 110)}…" (${dup} cards share it).`,
      pass: dup < 2, sev: 'Minor', mark: [student, page.locator('[role=tooltip]:visible').last()], label: 'Student shows the Explorer description', journey: J,
    });
  });

  test('selection rules', async ({ page }) => {
    await open(page, URL_P2, U);
    const sc = save3(page);
    const calls = await blockWrites(page);
    const disabled = (await sc.getAttribute('aria-disabled')) === 'true' || (await sc.isDisabled());
    await R(page, {
      id: 'TC_E2E_PER_014', cat: 'Negative', prio: 'High', title: 'Save & Continue is disabled until a persona is selected',
      data: 'No persona selected', steps: ['Open Step 2', 'Do not select a persona', 'Look at "Save & Continue"'],
      expected: 'Button is disabled (BR-07-02: exactly one persona must be chosen).', actual: `Button disabled: ${disabled}.`, pass: disabled, sev: 'Major',
      mark: [sc], label: disabled ? 'disabled without persona' : 'enabled without persona', journey: J,
    });
    await sc.click({ force: true }).catch(() => {}); await page.waitForTimeout(1200);
    await R(page, {
      id: 'TC_E2E_PER_015', cat: 'Negative', prio: 'High', title: 'Forced click on disabled Save & Continue does not leave Step 2',
      data: 'Click with no persona selected', steps: ['Open Step 2', 'Click "Save & Continue" without a persona'],
      expected: 'User stays on Step 2; nothing is submitted.', actual: `URL: ${page.url()}; write calls: ${calls.length}.`,
      pass: page.url().includes('/account-type') && calls.length === 0, sev: 'Major', mark: [sc], label: 'stayed on Step 2', journey: J,
    });
    const tbo = page.getByRole('radio', { name: /Traditional Business Owner/ });
    await tbo.click();
    const checkedN = await page.locator('[role=radio][aria-checked=true]').count();
    const enabled = !((await sc.getAttribute('aria-disabled')) === 'true');
    await R(page, {
      id: 'TC_E2E_PER_016', cat: 'Positive', prio: 'Critical', title: 'Selecting Traditional Business Owner marks it selected and enables Save & Continue',
      data: 'Persona: Traditional Business Owner', steps: ['Click the "Traditional Business Owner" card'],
      expected: 'Card is selected (aria-checked true), only one card selected, Save & Continue enabled.',
      actual: `TBO aria-checked="${await tbo.getAttribute('aria-checked')}"; selected cards: ${checkedN}; button enabled: ${enabled}.`,
      pass: (await tbo.getAttribute('aria-checked')) === 'true' && checkedN === 1 && enabled, mark: [tbo, sc], label: 'TBO selected', journey: J,
    });
    await page.getByRole('radio', { name: /^Mentor/ }).click();
    const sel = await page.locator('[role=radio][aria-checked=true]').allInnerTexts();
    await R(page, {
      id: 'TC_E2E_PER_017', cat: 'Boundary', prio: 'High', title: 'Only one persona can be selected at a time',
      data: 'Select TBO, then Mentor', steps: ['Click "Traditional Business Owner"', 'Click "Mentor"'],
      expected: 'Only Mentor is selected; TBO is deselected (BR-07-02: exactly one).', actual: `Selected: ${sel.map((s) => s.trim()).join(', ')}.`,
      pass: sel.length === 1 && /Mentor/.test(sel[0]), sev: 'Major', mark: [page.getByRole('radio', { name: /^Mentor/ }), tbo], label: 'single selection', journey: J,
    });
    await page.getByRole('radio', { name: /^Mentor/ }).click();
    const again = await page.locator('[role=radio][aria-checked=true]').count();
    await R(page, {
      id: 'TC_E2E_PER_018', cat: 'Boundary', prio: 'Low', title: 'Clicking the selected persona again keeps exactly one persona selected',
      data: 'Click Mentor twice', steps: ['Select Mentor', 'Click Mentor again'],
      expected: 'Still exactly one persona selected (Save & Continue stays usable).', actual: `Selected cards after second click: ${again}.`,
      pass: again === 1, mark: [page.getByRole('radio', { name: /^Mentor/ })], label: 'one persona selected', journey: J,
    });
  });

  test('logout, do it later, not logged in', async ({ page, browser }) => {
    await open(page, URL_P2, U);
    const logout = await page.getByRole('button', { name: /Log ?out/i }).count();
    await R(page, {
      id: 'TC_E2E_PER_019', cat: 'Positive', prio: 'Medium', title: 'Log out is available on Step 2',
      data: '-', steps: ['Open Step 2', 'Look for "Logout"'],
      expected: 'A "Logout" button is available (UJ-IDR-07 main flow 1: steps with "Do it later" and "Log out"); Steps 3 and 4 have it.',
      actual: logout ? 'Logout button shown.' : 'No Logout button on Step 2 (only "Do it later" and "Save & Continue"); Steps 3 and 4 show Logout.',
      pass: logout > 0, sev: 'Minor', mark: [page.getByText(/Startup India ID/).first()], label: logout ? 'Logout present' : 'no Logout on Step 2', journey: J,
    });
    await page.getByRole('radio', { name: /Traditional Business Owner/ }).click();
    await page.getByRole('button', { name: 'Do it later' }).click();
    await page.waitForTimeout(4000); await page.waitForLoadState('networkidle').catch(() => {});
    const t = await page.locator('body').innerText();
    await R(page, {
      id: 'TC_E2E_PER_020', cat: 'Positive', prio: 'High', title: '"Do it later" on Step 2 opens the landing page with the user still logged in',
      data: 'TBO selected, then Do it later', steps: ['Select a persona', 'Click "Do it later"'],
      expected: 'Landing page opens, user logged in (name / ID in header); onboarding can be resumed from the account icon (BRD alt flow; RTM-0720).',
      actual: `URL: ${page.url()}; logged-in name shown: ${/Meena TBOContact|IN-\d{4}-\w+/.test(t)}.`, pass: !page.url().includes('/register/') && /IN-\d{4}-\w+/.test(t),
      mark: [page.locator('header').first()], label: 'landing page logged in', journey: J,
    });
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: { cookies: [], origins: [] } });
    const p2 = await ctx.newPage();
    await p2.goto(URL_P2); await p2.waitForURL('**/auth-sit.bhaskardev.in/**', { timeout: 15000 }).catch(() => {}); await p2.waitForLoadState('networkidle').catch(() => {}); await p2.waitForTimeout(1500);
    const toLogin = p2.url().includes('auth-sit') || (await p2.getByRole('textbox', { name: 'Email ID' }).isVisible().catch(() => false));
    await R(p2, {
      id: 'TC_E2E_PER_021', cat: 'Negative', prio: 'High', title: 'Step 2 cannot be opened without logging in',
      data: 'Direct URL /register/account-type in a new browser session', steps: ['Open a new browser session (not logged in)', 'Go to https://sit.bhaskardev.in/register/account-type'],
      expected: 'Redirected to the log-in page; persona choices are not shown.', actual: `URL: ${p2.url()}; log-in page shown: ${toLogin}.`, pass: toLogin, sev: 'Major',
      mark: [p2.locator('body')], label: toLogin ? 'redirected to log-in' : 'Step 2 open without login', journey: J,
    });
    await ctx.close();
  });
});

// =====================================================================
// Step 3 – Contact Card   (user A)
// =====================================================================
test.describe('Step 3 Contact Card', () => {
  test.setTimeout(300_000);
  test.use({ storageState: USERS.A.abs });
  const U = USERS.A;
  const R = (page, r) => rec(page, { area: 'Contact Card', screen: 'Step 3 – Basic user information (Contact card)', pre: PRE3, journey: 'UJ-IDR-07 Onboarding (J-IDR-012); IDR-F015 / IDR-F016', ...r }, U);

  test('move from Step 2 and Back', async ({ page }) => {
    await open(page, URL_P2, U);
    const tbo = page.getByRole('radio', { name: /Traditional Business Owner/ });
    await tbo.click();
    await save3(page).click();
    const ok = await page.waitForURL('**/register/{basic-information,complete-profile}**',{ timeout: 20000 }).then(() => true).catch(() => false);
    await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000);
    const t = await page.locator('body').innerText();
    const onStep = /Step 3 of 4/i.test(t) ? 'Step 3 (Contact Card)' : /Step 4 of 4/i.test(t) ? 'Step 4 (Persona Details)' : 'unknown';
    await R(page, {
      id: 'TC_E2E_PER_022', cat: 'Positive', prio: 'Critical', area: 'Choose Persona', screen: 'Step 2 → next step', pre: PRE2,
      title: 'Save & Continue with Traditional Business Owner opens the next onboarding step for that persona',
      data: 'Persona: Traditional Business Owner', steps: ['Select Traditional Business Owner', 'Click "Save & Continue"'],
      expected: 'Next step opens with "Onboard as Traditional Business Owner" and role=TradBizOwner in the URL: Step 3 Contact Card (BR-07-01 order) – or Step 4 when the Contact Card is already submitted.',
      actual: `Opened ${onStep}; URL: ${page.url()}; subtitle "Onboard as Traditional Business Owner": ${/Onboard as Traditional Business Owner/.test(t)}.`,
      pass: ok && /Onboard as Traditional Business Owner/.test(t) && /role=TradBizOwner/.test(page.url()),
      mark: [page.getByText(/Onboard as Traditional Business Owner/).first()], label: 'next step for TBO',
      remarks: 'This account already had a submitted Contact Card (sign-up is rate-limited on SIT), so the app skipped Step 3 and opened Step 4.',
    });
    if (onStep.startsWith('Step 4')) {
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await page.waitForURL('**/basic-information**', { timeout: 15000 }).catch(() => {});
      await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(3000);
      const vals = { yob: await G(page, /Year of Birth/).inputValue(), gender: await G(page, /Gender/).inputValue(), pan: await G(page, /^PAN/).inputValue(), pin: await G(page, /Pin Code/).inputValue() };
      await R(page, {
        id: 'TC_E2E_PER_071', cat: 'Positive', prio: 'High', area: 'Contact Card', screen: 'Step 4 → Step 3 (Back)', pre: PRE4,
        title: 'Back from Persona Details opens the Contact Card with the saved values',
        data: 'Saved: YOB 1985, Female, PAN set, PIN 400001', steps: ['On Step 4 click "Back"', 'Read the Contact Card values'],
        expected: 'Step 3 opens and shows the values saved earlier (Year of Birth, Gender, PAN, Pin Code).',
        actual: `URL: ${page.url()}; YOB "${vals.yob}", Gender "${vals.gender}", PAN "${vals.pan}", Pin "${vals.pin}".`, pass: vals.yob === '1985' && /^[A-Z]{5}\d{4}[A-Z]$/.test(vals.pan) && vals.pin === '400001',
        sev: 'Major', mark: [box(G(page, /Year of Birth/)), box(G(page, /^PAN/))], label: vals.yob ? 'saved values shown' : 'saved values not shown',
      });
      await page.reload(); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(4000);
      const v2 = { yob: await G(page, /Year of Birth/).inputValue(), pan: await G(page, /^PAN/).inputValue(), pin: await G(page, /Pin Code/).inputValue() };
      await R(page, {
        id: 'TC_E2E_PER_072', cat: 'Positive', prio: 'High', area: 'Contact Card', screen: 'Step 3 (reload)', pre: PRE3,
        title: 'Saved Contact Card values are still shown after the Contact Card page is reloaded',
        data: 'Contact Card saved (status submitted in the database: YOB 1985, PIN 400001, PAN)', steps: ['Open Step 3 with saved values', 'Reload the page (F5)', 'Read Year of Birth, PAN, Pin Code'],
        expected: 'Saved values are loaded again (values kept when the step is reopened).',
        actual: `After reload: YOB "${v2.yob}", PAN "${v2.pan}", Pin "${v2.pin}" – ${v2.yob || v2.pan || v2.pin ? 'values shown' : 'form is empty although the Contact Card is saved'}.`,
        pass: v2.yob === '1985' && !!v2.pan && v2.pin === '400001', sev: 'Major', mark: [box(G(page, /Year of Birth/)), box(G(page, /^PAN/)), box(G(page, /Pin Code/))],
        label: v2.yob ? 'saved values shown' : 'saved Contact Card not loaded after reload',
      });
    }
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.waitForURL('**/account-type', { timeout: 15000 }).catch(() => {});
    await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000);
    const kept = await page.getByRole('radio', { name: /Traditional Business Owner/ }).getAttribute('aria-checked').catch(() => null);
    await R(page, {
      id: 'TC_E2E_PER_023', cat: 'Positive', prio: 'Medium', area: 'Choose Persona', screen: 'Step 3 → Step 2 (Back)', pre: PRE3,
      title: 'Back from the Contact Card returns to Step 2 with Traditional Business Owner still selected',
      data: '-', steps: ['On Step 3 click "Back"'], expected: 'Step 2 opens and "Traditional Business Owner" is still selected.',
      actual: `URL: ${page.url()}; TBO aria-checked="${kept}".`, pass: kept === 'true',
      mark: [page.getByRole('radio', { name: /Traditional Business Owner/ })], label: kept === 'true' ? 'selection kept' : 'selection lost on Back',
    });
  });

  test('layout and read-only fields', async ({ page }) => {
    await open(page, URL_P3, U);
    const t = await page.locator('body').innerText();
    const need = ['Step 3 of 4', 'Basic user information', 'Contact card', 'Address', 'Alternate contact', 'Back', 'Do it later', 'Save & Continue', 'Logout'];
    const miss = need.filter((n) => !new RegExp(n, 'i').test(t));
    await R(page, {
      id: 'TC_E2E_PER_024', cat: 'Positive', prio: 'High', title: 'Contact Card page shows its sections, ID badge and action buttons',
      data: '-', steps: ['Open Step 3'], expected: 'Sections Contact card, Address, Alternate contact, About; ID badge; Back, Do it later, Save & Continue, Logout.',
      actual: miss.length ? 'Missing: ' + miss.join(', ') : 'All sections and buttons shown.', pass: !miss.length,
      mark: [page.getByRole('heading', { name: /Contact card/i }).first()], label: 'Contact card sections',
    });
    const names = [await G(page, /First Name/).inputValue(), await G(page, /Middle Name/).inputValue(), await G(page, /Last Name/).inputValue(), await G(page, /^Email ID/).inputValue()];
    const phone = await page.locator('input[type=tel]').first().inputValue();
    const dis = [await G(page, /First Name/).isDisabled(), await G(page, /Last Name/).isDisabled(), await G(page, /^Email ID/).isDisabled(), await page.locator('input[type=tel]').first().isDisabled()];
    await R(page, {
      id: 'TC_E2E_PER_025', cat: 'Positive', prio: 'High', title: 'First, middle, last name, e-mail and mobile are pre-filled from sign-up and read-only',
      data: `Sign-up details of ${U.email}`, steps: ['Open Step 3', 'Read First / Middle / Last Name, Email ID, Phone Number'],
      expected: 'Values from sign-up are shown and cannot be edited ("cannot be changed" tag).',
      actual: `Values: ${names.join(' | ')} | ${phone}; disabled: ${dis.join(', ')}.`, pass: names[0] === 'Meena' && names[2] === 'TBOContact' && names[3] === U.email && /^\d{10}$/.test(phone) && dis.every(Boolean),
      mark: [box(G(page, /First Name/)), box(G(page, /^Email ID/))], label: 'pre-filled read-only fields',
    });
    const nat = G(page, /Nationality/), cres = G(page, /Country of residence/);
    const natOpts = (await nat.locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await R(page, {
      id: 'TC_E2E_PER_026', cat: 'Validation', prio: 'High', title: 'Nationality and Country of residence default to India and are locked',
      data: '-', steps: ['Open Step 3', 'Look at Nationality and Country of residence'],
      expected: 'Nationality India (only accepted nationality, BR-07-03) and Country of residence India, both read-only; no "Country of incorporation".',
      actual: `Nationality "${await nat.evaluate((e) => e.options[e.selectedIndex]?.text)}" options [${natOpts}] disabled ${await nat.isDisabled()}; Country "${await cres.evaluate((e) => e.options[e.selectedIndex]?.text)}" disabled ${await cres.isDisabled()}.`,
      pass: (await nat.isDisabled()) && (await cres.isDisabled()) && natOpts.join() === 'India',
      mark: [box(nat), box(cres)], label: 'India locked',
    });
    const yob = G(page, /Year of Birth/);
    const years = (await yob.locator('option').allInnerTexts()).map(Number).filter(Boolean);
    await R(page, {
      id: 'TC_E2E_PER_027', cat: 'Boundary', prio: 'High', title: 'Year of Birth: latest year offered is 2008 (age 18 in 2026), 2009 is not offered',
      data: 'Current year 2026', steps: ['Open the Year of Birth list'], expected: 'Latest year 2008; no year after 2008 (persona descriptions: "above the age of 18").',
      actual: `Years ${Math.min(...years)}–${Math.max(...years)}; 2009 listed: ${years.includes(2009)}.`, pass: Math.max(...years) === 2008 && !years.includes(2009), sev: 'Major',
      mark: [box(yob)], label: 'latest year ' + Math.max(...years), journey: J,
    });
    await R(page, {
      id: 'TC_E2E_PER_028', cat: 'Boundary', prio: 'Low', title: 'Year of Birth: oldest year offered is 1900 and the list has no gaps',
      data: '-', steps: ['Open the Year of Birth list'], expected: 'Years 2008 down to 1900 in descending order without gaps.',
      actual: `${years.length} entries; first ${years[0]}, last ${years[years.length - 1]}.`, pass: years[years.length - 1] === 1900 && years.length === 109 && years.every((y, i) => i === 0 || years[i - 1] - y === 1),
      mark: [box(yob)], label: 'range 2008 to 1900', journey: J,
    });
    const gOpts = (await G(page, /Gender/).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await R(page, {
      id: 'TC_E2E_PER_029', cat: 'Positive', prio: 'Medium', title: 'Gender offers Male, Female and Others',
      data: '-', steps: ['Open the Gender list'], expected: 'Options Male, Female, Others.', actual: `Options: ${gOpts.join(', ')}.`, pass: gOpts.join() === 'Male,Female,Others',
      mark: [box(G(page, /Gender/))], label: 'gender options', journey: J,
    });
  });

  test('empty submit messages', async ({ page }) => {
    await open(page, URL_P3, U);
    const calls = await blockWrites(page);
    await save3(page).click(); await page.waitForTimeout(1500);
    const errs = await pageErrors(page);
    const has = (re) => errs.filter((e) => re.test(e)).join('; ');
    const submitted = calls.length;
    const item = async (id, title, loc, re, expectedMsg, extra = {}) => {
      const m = has(re), own = await errOf(loc);
      await R(page, {
        id, cat: 'Validation', prio: extra.prio || 'High', title, data: `${extra.field || 'Field'} left empty`, steps: ['Open Step 3 with all fields empty', 'Click "Save & Continue"'],
        expected: `"${expectedMsg}" shown for the field; nothing saved.`, actual: `Message: ${m || own || 'none'}; write calls: ${submitted}.`,
        pass: !!m && submitted === 0, sev: extra.sev || 'Major', mark: [box(loc)], label: m ? 'required message shown' : 'no required message',
      });
    };
    await item('TC_E2E_PER_030', 'Year of Birth is mandatory', G(page, /Year of Birth/), /Year of Birth is required/, 'Year of Birth is required', { field: 'Year of Birth' });
    await item('TC_E2E_PER_031', 'Gender is mandatory', G(page, /Gender/), /Gender is required/, 'Gender is required', { field: 'Gender' });
    await item('TC_E2E_PER_032', 'PAN is mandatory', G(page, /^PAN/), /PAN is required/, 'PAN is required', { field: 'PAN' });
    await item('TC_E2E_PER_033', 'Pin Code is mandatory', G(page, /Pin Code/), /Pin code is required/, 'Pin code is required', { field: 'Pin Code' });
    await item('TC_E2E_PER_034', 'State is mandatory', G(page, /^State/), /State is required/, 'State is required', { field: 'State' });
    await item('TC_E2E_PER_035', 'District is mandatory', G(page, /^District/), /District is required/, 'District is required', { field: 'District' });
    await item('TC_E2E_PER_036', 'Address line 1 is mandatory', G(page, /Address line 1/), /Address line 1 is required/, 'Address line 1 is required', { field: 'Address line 1' });
    await item('TC_E2E_PER_037', 'Professional Headline is mandatory', G(page, /Professional Headline/), /headline is required/i, 'Professional headline is required', { field: 'Professional Headline' });
    await item('TC_E2E_PER_038', 'Brief Introduction is mandatory', page.locator('textarea').first(), /introduction is required/i, 'Brief introduction is required', { field: 'Brief Introduction' });
    await item('TC_E2E_PER_039', 'Are you a professional? must be answered', yes(page, 1), /Yes or No/, 'Please select Yes or No', { field: 'Are you a professional?' });
    await item('TC_E2E_PER_040', 'Primary sector is mandatory', G(page, /^Primary sector/), /Primary sector is required/, 'Primary sector is required', { field: 'Primary sector' });
    await item('TC_E2E_PER_041', 'Stakeholder type is mandatory', ms(page, 1), /stakeholder/i, 'Select at least one stakeholder type', { field: 'Stakeholder type' });
    // PER_042 is run separately below (needs all other fields valid)
    await page.evaluate(() => window.scrollTo(0, 0));
    await R(page, {
      id: 'TC_E2E_PER_043', cat: 'Negative', prio: 'Critical', title: 'Save & Continue with every field empty is blocked and does not call the server',
      data: 'All fields empty', steps: ['Open Step 3', 'Click "Save & Continue" without entering anything'],
      expected: 'All mandatory messages shown together (≥ 12), user stays on Step 3, no save request.', actual: `${errs.length} messages: ${errs.join('; ')}; write calls: ${submitted}; URL ${page.url()}.`,
      pass: errs.length >= 12 && submitted === 0 && page.url().includes('basic-information'), sev: 'Critical', mark: [page.locator('main form').first()], label: `${errs.length} required messages`,
    });
  });

  test('primary e-mail question', async ({ page }) => {
    await open(page, URL_P3, U);
    const calls = await blockWrites(page);
    await fillValidS3(page, ['primaryEmail']);
    await save3(page).click(); await page.waitForTimeout(2000);
    const q = page.getByText(/Is this your primary Email ID/).first().locator('xpath=ancestor::div[1]');
    const msg = (await H.redTexts(q)).join('; ');
    const all = (await pageErrors(page)).join('; ');
    await R(page, {
      id: 'TC_E2E_PER_042', cat: 'Validation', prio: 'High', title: '"Is this your primary Email ID for all communication?" is mandatory (marked *)',
      data: 'All fields valid, question left unanswered', steps: ['Fill every Contact Card field with valid data', 'Leave "Is this your primary Email ID for all communication?" unanswered', 'Click "Save & Continue"'],
      expected: 'The mandatory (*) question shows a message (e.g. "Please select Yes or No") and nothing is saved.',
      actual: `Message near the question: "${msg || 'none'}"; all messages: "${all || 'none'}"; save request sent: ${calls.length ? calls[0] : 'no'}.`,
      pass: !!msg && calls.length === 0, sev: 'Minor', mark: [q], label: msg ? 'message shown' : 'mandatory * but no check',
      remarks: 'Question carries a red asterisk; if it is optional the asterisk should be removed.',
    });
  });

  test('pin code, state and district', async ({ page }) => {
    await open(page, URL_P3, U);
    const calls = await blockWrites(page);
    const pin = G(page, /Pin Code/), state = G(page, /^State/), dist = G(page, /^District/);
    const stateTxt = () => state.evaluate((e) => e.options[e.selectedIndex]?.text || '');
    const distOpts = async () => (await dist.locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await pin.fill('110001'); await page.waitForTimeout(2500);
    await R(page, {
      id: 'TC_E2E_PER_044', cat: 'Positive', prio: 'High', title: 'Valid Pin Code 110001 auto-fills State (locked) and loads the District list',
      data: 'Pin Code 110001', steps: ['Enter Pin Code 110001'], expected: 'State = Delhi and read-only; District list = Central Delhi, New Delhi (RTM-0687 child list reloads).',
      actual: `State "${await stateTxt()}" disabled ${await state.isDisabled()}; districts: ${(await distOpts()).join(', ')}.`, pass: /Delhi/.test(await stateTxt()) && (await state.isDisabled()) && (await distOpts()).length > 0,
      mark: [box(pin), box(state), box(dist)], label: 'State auto-filled, locked',
    });
    await pin.fill('400001'); await page.waitForTimeout(2500);
    await R(page, {
      id: 'TC_E2E_PER_045', cat: 'Positive', prio: 'High', title: 'Changing the Pin Code reloads State and District (110001 → 400001)',
      data: 'Pin 110001 then 400001', steps: ['Enter 110001', 'Replace with 400001'], expected: 'State changes to Maharashtra and the District list shows Maharashtra districts, not Delhi ones (RTM-0687).',
      actual: `State "${await stateTxt()}"; districts: ${(await distOpts()).join(', ')}.`, pass: /Maharashtra/.test(await stateTxt()) && !(await distOpts()).some((d) => /Delhi/.test(d)),
      mark: [box(state), box(dist)], label: 'state & district reloaded', sev: 'Major',
    });
    const msgOf = async (v) => { await pin.fill(v); await pin.blur(); await page.waitForTimeout(1500); return errOf(pin); };
    const m0 = await msgOf('000000');
    await R(page, {
      id: 'TC_E2E_PER_046', cat: 'Negative', prio: 'High', title: 'Pin Code 000000 is rejected with a message',
      data: 'Pin Code 000000', steps: ['Enter 000000 in Pin Code'], expected: '"Pin code must be exactly 6 digits and cannot start with 0".', actual: `Message: ${m0 || 'none'}.`,
      pass: /exactly 6 digits and cannot start with 0/.test(m0), sev: 'Major', mark: [box(pin)], label: m0 ? 'rejected' : 'no message',
    });
    await R(page, {
      id: 'TC_E2E_PER_047', cat: 'Negative', prio: 'Medium', title: 'After an invalid Pin Code the State from the previous PIN is not kept as an auto-filled value',
      data: 'PIN 400001 (Maharashtra) then 000000', steps: ['Enter 400001 (State becomes Maharashtra)', 'Replace it with 000000'],
      expected: 'State and District are cleared (or reopened empty) once the PIN is invalid, so a stale state cannot be saved against a wrong PIN.',
      actual: `State shown after 000000: "${await stateTxt()}"; State disabled ${await state.isDisabled()}; District options: ${(await distOpts()).join(', ') || 'none'}.`,
      pass: !/Maharashtra|Delhi/.test(await stateTxt()), sev: 'Minor', mark: [box(state), box(dist)], label: 'stale State kept after invalid PIN',
      remarks: 'BRD RTM-0687: child lists must follow the parent value. The PIN message itself is shown (TC_E2E_PER_046).',
    });
    const m012 = await msgOf('012345');
    await R(page, {
      id: 'TC_E2E_PER_048', cat: 'Boundary', prio: 'Medium', title: 'Six-digit Pin Code starting with 0 (012345) is rejected',
      data: 'Pin Code 012345', steps: ['Enter 012345 in Pin Code'], expected: 'Message "cannot start with 0".', actual: `Message: ${m012 || 'none'}.`, pass: /cannot start with 0/.test(m012), sev: 'Major',
      mark: [box(pin)], label: m012 ? 'rejected' : 'accepted',
    });
    await pin.fill(''); await pin.pressSequentially('11AB@1', { delay: 20 });
    const pv = await pin.inputValue();
    await R(page, {
      id: 'TC_E2E_PER_049', cat: 'Negative', prio: 'Medium', title: 'Pin Code does not accept letters or symbols',
      data: 'Typed "11AB@1"', steps: ['Type 11AB@1 in Pin Code'], expected: 'Only digits are kept.', actual: `Field value "${pv}".`, pass: /^\d*$/.test(pv),
      mark: [box(pin)], label: /^\d*$/.test(pv) ? 'digits only' : 'non-digits accepted',
    });
    await pin.fill(''); await pin.pressSequentially('1100011234', { delay: 10 });
    const pl = (await pin.inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_050', cat: 'Boundary', prio: 'Low', title: 'Pin Code is limited to 6 digits',
      data: 'Typed 10 digits', steps: ['Type 1100011234 in Pin Code'], expected: 'Only 6 digits are kept.', actual: `${pl} characters kept.`, pass: pl === 6,
      mark: [box(pin)], label: pl === 6 ? 'limited to 6' : `${pl} chars accepted`,
    });
    await pin.fill('99999'); await pin.blur(); await page.waitForTimeout(1200);
    const m5 = await errOf(pin);
    const b5 = await pageErrors(page); await save3(page).click(); await page.waitForTimeout(1200);
    const m5s = await errOf(pin);
    await R(page, {
      id: 'TC_E2E_PER_051', cat: 'Boundary', prio: 'Medium', title: 'Five-digit Pin Code (99999) is not accepted',
      data: 'Pin Code 99999', steps: ['Enter 99999', 'Click "Save & Continue"'], expected: 'A Pin Code message ("exactly 6 digits") is shown at the latest on submit; nothing saved.',
      actual: `On leaving the field: "${m5 || 'none'}"; after Save & Continue: "${m5s || 'none'}"; write calls: ${calls.length}.`, pass: /6 digits|pin/i.test(m5s || m5) && calls.length === 0, sev: 'Major',
      mark: [box(pin)], label: m5s || m5 ? 'message shown' : 'no message for 5 digits',
    });
    const resp = page.waitForResponse((x) => x.url().includes('/pincodes/'), { timeout: 8000 }).catch(() => null);
    await pin.fill('999999');
    const r = await resp; await page.waitForTimeout(600);
    const toast = await toastText(page);
    await R(page, {
      id: 'TC_E2E_PER_052', cat: 'Negative', prio: 'High', title: 'PIN not found (999999): user can choose State and District manually',
      data: 'Pin Code 999999 (not in the PIN directory)', steps: ['Enter 999999 in Pin Code'], expected: 'Message that the PIN was not found; State and District become selectable (UJ-IDR-07 exception flow "PIN not found: type state and district").',
      actual: `API ${r ? r.status() : '-'}; toast: "${toast || 'none'}"; State disabled: ${await state.isDisabled()}; State options: ${(await state.locator('option').count())}.`,
      pass: !!r && r.status() === 404 && !(await state.isDisabled()) && (await state.locator('option').count()) > 30, mark: [box(pin), box(state)], label: 'state selectable for unknown PIN',
    });
    const nf = (await page.locator('body').innerText()).match(/pin code not found.*/i);
    await R(page, {
      id: 'TC_E2E_PER_073', cat: 'Negative', prio: 'Medium', title: 'PIN not found (999999) tells the user that the PIN was not found',
      data: 'Pin Code 999999', steps: ['Enter 999999 in Pin Code', 'Look for a message'], expected: 'A visible message such as "Pin code not found. Choose the state and district." (the API returns this text with HTTP 404).',
      actual: `API ${r ? r.status() : '-'}; message on screen: ${nf ? nf[0] : 'none – State just becomes editable'}.`, pass: !!nf, sev: 'Minor', mark: [box(pin)], label: nf ? 'PIN-not-found message' : 'no PIN-not-found message',
    });
    await state.selectOption({ label: 'Goa' }); await page.waitForTimeout(1500);
    const dOpts = await distOpts();
    await R(page, {
      id: 'TC_E2E_PER_053', cat: 'Positive', prio: 'Medium', title: 'With an unknown PIN, choosing a State loads its Districts',
      data: 'PIN 999999, State Goa', steps: ['Enter 999999', 'Select State "Goa"', 'Open District'], expected: 'District list shows Goa districts.',
      actual: `Districts: ${dOpts.join(', ') || 'none'}.`, pass: dOpts.length > 0, sev: 'Major', mark: [box(dist)], label: 'districts for Goa',
    });
  });

  test('PAN', async ({ page }) => {
    await open(page, URL_P3, U);
    const calls = await blockWrites(page);
    const pan = G(page, /^PAN/);
    const msg = async (v) => { await pan.fill(''); await pan.fill(v); await pan.blur(); await page.waitForTimeout(700); return errOf(pan); };
    const cases = [
      ['TC_E2E_PER_054', 'Validation', 'PAN whose 4th character is not P is rejected for an individual', 'ABCDE1234F', /4th character of the PAN must be P/, 'Major', 'High'],
      ['TC_E2E_PER_055', 'Validation', 'PAN with wrong pattern (digit in the first five) is rejected', 'AB1PK12345', /PAN is invalid/, 'Major', 'High'],
      ['TC_E2E_PER_056', 'Boundary', 'PAN shorter than 10 characters (9) is rejected', 'ABCPK1234', /PAN is invalid/, 'Major', 'Medium'],
      ['TC_E2E_PER_057', 'Boundary', 'PAN longer than 10 characters (11) is not accepted', 'ABCPK1234LX', /PAN is invalid|10 characters|^$/, 'Major', 'Medium', 10],
      ['TC_E2E_PER_058', 'Negative', 'PAN with special characters is rejected', 'AB@#P12$4L', /PAN is invalid/, 'Major', 'Medium'],
      ['TC_E2E_PER_059', 'Negative', 'PAN with only spaces is treated as empty', '          ', /PAN is (required|invalid)/, 'Major', 'Medium'],
    ];
    for (const [id, cat, title, v, re, sev, prio, maxLen] of cases) {
      const m = await msg(v);
      await R(page, {
        id, cat, prio, title, data: `PAN "${v}"`, steps: [`Enter "${v}" in PAN`, 'Leave the field'], expected: 'PAN validation message shown; form cannot be saved (RTM-0583 PAN check).',
        actual: `Message: ${m || 'none'}; value "${await pan.inputValue()}".`, pass: (maxLen ? (await pan.inputValue()).length <= maxLen : re.test(m)) && calls.length === 0, sev, mark: [box(pan)], label: (maxLen ? (await pan.inputValue()).length <= maxLen : re.test(m)) ? 'PAN rejected' : 'invalid PAN accepted',
        journey: 'UJ-IDR-07 Onboarding (J-IDR-012); IDR-F015',
      });
    }
    await pan.fill(''); await pan.pressSequentially('abcpk1234l', { delay: 15 });
    const lv = await pan.inputValue(); await pan.blur(); await page.waitForTimeout(500);
    await R(page, {
      id: 'TC_E2E_PER_060', cat: 'Positive', prio: 'Low', title: 'PAN typed in lower case is converted to upper case and accepted',
      data: 'abcpk1234l', steps: ['Type abcpk1234l in PAN'], expected: 'Field shows ABCPK1234L with no message.', actual: `Field "${lv}"; message: ${(await errOf(pan)) || 'none'}.`,
      pass: lv === 'ABCPK1234L' && !(await errOf(pan)), mark: [box(pan)], label: 'converted to upper case',
    });
    const mv = await msg('ABCPK1234L');
    await R(page, {
      id: 'TC_E2E_PER_061', cat: 'Positive', prio: 'High', title: 'Valid PAN (4th character P) is accepted without a message',
      data: 'PAN ABCPK1234L', steps: ['Enter ABCPK1234L in PAN'], expected: 'No validation message.', actual: `Message: ${mv || 'none'}.`, pass: !mv, mark: [box(pan)], label: 'valid PAN',
    });
  });

  test('alternate contact', async ({ page }) => {
    await open(page, URL_P3, U);
    const calls = await blockWrites(page);
    const secE = page.locator('input[type=email]').first();
    const secP = page.locator('input[placeholder="10-digit mobile number"]');
    const vE = box(secE).getByRole('button', { name: 'Verify' }), vP = box(secP).getByRole('button', { name: 'Verify' });
    const eMsg = async (v) => { await secE.fill(v); await secE.blur(); await page.waitForTimeout(700); return errOf(secE); };
    const pMsg = async (v) => { await secP.fill(v); await secP.blur(); await page.waitForTimeout(700); return errOf(secP); };
    let m = await eMsg('qa.sec@');
    await R(page, {
      id: 'TC_E2E_PER_062', cat: 'Negative', prio: 'Medium', title: 'Invalid secondary e-mail (qa.sec@) shows "Email is invalid" and cannot be verified',
      data: 'qa.sec@', steps: ['Enter qa.sec@ in Secondary Email ID'], expected: '"Email is invalid"; Verify disabled.', actual: `Message: ${m || 'none'}; Verify disabled: ${await vE.isDisabled()}.`,
      pass: /invalid/i.test(m) && (await vE.isDisabled()), mark: [box(secE)], label: m ? 'invalid e-mail' : 'no message',
    });
    m = await eMsg('qa.tbo.1795603990585@example.com');
    await R(page, {
      id: 'TC_E2E_PER_063', cat: 'Negative', prio: 'Medium', title: 'Secondary e-mail equal to the primary e-mail is rejected',
      data: `Secondary e-mail = ${U.email}`, steps: ['Enter the primary e-mail in Secondary Email ID'], expected: '"Secondary Email ID must be different from your primary Email ID"; Verify disabled; no OTP.',
      actual: `Message: ${m || 'none'}; Verify disabled: ${await vE.isDisabled()}.`, pass: /different from your primary/i.test(m) && (await vE.isDisabled()), mark: [box(secE)], label: m ? 'same as primary rejected' : 'accepted',
    });
    m = await eMsg('qa.second.perb@example.com');
    await R(page, {
      id: 'TC_E2E_PER_064', cat: 'Positive', prio: 'Medium', title: 'Valid secondary e-mail enables Verify',
      data: 'qa.second.perb@example.com', steps: ['Enter a valid different e-mail in Secondary Email ID'], expected: 'No message and the Verify button becomes enabled.',
      actual: `Message: ${m || 'none'}; Verify disabled: ${await vE.isDisabled()}.`, pass: !m && !(await vE.isDisabled()), mark: [box(secE)], label: 'Verify enabled',
      remarks: 'Verify was not clicked: SIT sign-up/OTP endpoints answered HTTP 429 "Too many codes from this network" during this run.',
    });
    await secE.fill('');
    m = await pMsg('98765');
    await R(page, {
      id: 'TC_E2E_PER_065', cat: 'Boundary', prio: 'Medium', title: 'Secondary phone with 5 digits is rejected',
      data: '98765', steps: ['Enter 98765 in Secondary Phone Number'], expected: '"Phone number must be 10 digits starting with 6, 7, 8 or 9"; Verify disabled.',
      actual: `Message: ${m || 'none'}; Verify disabled: ${await vP.isDisabled()}.`, pass: /10 digits starting with 6, 7, 8 or 9/.test(m) && (await vP.isDisabled()), sev: 'Major', mark: [box(secP)], label: m ? 'rejected' : 'no message',
    });
    m = await pMsg('1234567890');
    await R(page, {
      id: 'TC_E2E_PER_066', cat: 'Validation', prio: 'Medium', title: 'Secondary phone starting with 1 (1234567890) shows the 6-9 start-digit message',
      data: '1234567890', steps: ['Enter 1234567890 in Secondary Phone Number'], expected: '"Phone number must be 10 digits starting with 6, 7, 8 or 9" (same message as for 5 digits); Verify disabled.',
      actual: `Message: ${m || 'none'}; Verify disabled: ${await vP.isDisabled()}.`, pass: /starting with 6, 7, 8 or 9/.test(m) && (await vP.isDisabled()), sev: 'Minor', mark: [box(secP)], label: m ? 'rejected with message' : 'no message for wrong start digit',
    });
    await secP.fill(''); await secP.pressSequentially('98ab@#7654', { delay: 15 });
    const pv = await secP.inputValue();
    await R(page, {
      id: 'TC_E2E_PER_067', cat: 'Negative', prio: 'Medium', title: 'Secondary phone does not accept letters or symbols',
      data: 'Typed 98ab@#7654', steps: ['Type 98ab@#7654 in Secondary Phone Number'], expected: 'Only digits kept.', actual: `Field "${pv}".`, pass: /^\d*$/.test(pv), mark: [box(secP)], label: /^\d*$/.test(pv) ? 'digits only' : 'letters accepted',
    });
    await secP.fill(''); await secP.pressSequentially('98765432101', { delay: 10 });
    const pl = (await secP.inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_068', cat: 'Boundary', prio: 'Low', title: 'Secondary phone is limited to 10 digits', data: 'Typed 11 digits', steps: ['Type 98765432101'],
      expected: 'Only 10 digits kept.', actual: `${pl} characters kept.`, pass: pl === 10, mark: [box(secP)], label: pl === 10 ? 'limited to 10' : 'more than 10 accepted',
    });
    const mine = await page.locator('input[type=tel]').first().inputValue();
    m = await pMsg(mine);
    await R(page, {
      id: 'TC_E2E_PER_069', cat: 'Negative', prio: 'Medium', title: 'Secondary phone equal to the primary mobile is rejected',
      data: `Secondary phone = ${mine}`, steps: ['Enter the primary mobile in Secondary Phone Number'], expected: '"Secondary Phone Number must be different from your primary Phone Number"; Verify disabled.',
      actual: `Message: ${m || 'none'}; Verify disabled: ${await vP.isDisabled()}.`, pass: /different from your primary/i.test(m) && (await vP.isDisabled()), mark: [box(secP)], label: m ? 'same as primary rejected' : 'accepted',
    });
    m = await pMsg('9811122233');
    await R(page, {
      id: 'TC_E2E_PER_070', cat: 'Positive', prio: 'Medium', title: 'Valid secondary phone enables Verify', data: '9811122233', steps: ['Enter 9811122233 in Secondary Phone Number'],
      expected: 'No message; Verify enabled.', actual: `Message: ${m || 'none'}; Verify disabled: ${await vP.isDisabled()}.`, pass: !m && !(await vP.isDisabled()), mark: [box(secP)], label: 'Verify enabled',
      remarks: 'Verify was not clicked (OTP rate limit on SIT).',
    });
    void calls;
  });

  test('about section on the Contact Card', async ({ page }) => {
    await open(page, URL_P3, U);
    const calls = await blockWrites(page);
    const h = G(page, /Professional Headline/), it = page.locator('textarea').first();
    await h.fill('     '); await h.blur(); await page.waitForTimeout(600);
    let m = await errOf(h);
    await R(page, {
      id: 'TC_E2E_PER_077', cat: 'Negative', prio: 'Medium', title: 'Contact Card: Professional Headline with only spaces is treated as empty', data: '"     " (5 spaces)', steps: ['Enter only spaces in Professional Headline'],
      expected: '"Professional headline is required".', actual: `Message: ${m || 'none'}.`, pass: /headline is required/i.test(m), sev: 'Major', mark: [box(h)], label: m ? 'treated as empty' : 'blank headline accepted',
    });
    await h.fill(''); await h.pressSequentially('H'.repeat(300), { delay: 0 });
    const hl = (await h.inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_078', cat: 'Boundary', prio: 'Medium', title: 'Contact Card: Professional Headline is limited to 250 characters', data: '300 × "H"', steps: ['Type 300 characters in Professional Headline'],
      expected: 'Only 250 characters are kept.', actual: `${hl} characters kept.`, pass: hl === 250, mark: [box(h)], label: hl === 250 ? 'limited to 250' : `${hl} chars accepted`,
    });
    await it.fill('      '); await it.blur(); await page.waitForTimeout(600);
    m = await errOf(it);
    await R(page, {
      id: 'TC_E2E_PER_079', cat: 'Negative', prio: 'Medium', title: 'Contact Card: Brief Introduction with only spaces is treated as empty', data: '"      " (6 spaces)', steps: ['Enter only spaces in Brief Introduction'],
      expected: '"Brief introduction is required".', actual: `Message: ${m || 'none'}.`, pass: /introduction is required/i.test(m), sev: 'Major', mark: [box(it)], label: m ? 'treated as empty' : 'blank introduction accepted',
    });
    await it.fill(''); await it.pressSequentially('B'.repeat(1100), { delay: 0 });
    const il = (await it.inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_144', cat: 'Boundary', prio: 'Medium', title: 'Contact Card: Brief Introduction is limited to 1000 characters with a live counter', data: '1100 × "B"', steps: ['Type 1100 characters in Brief Introduction'],
      expected: 'Only 1000 characters kept; counter shows 1000/1000.', actual: `${il} characters kept; counter: ${/1000\s*\/\s*1000/.test(await page.locator('body').innerText())}.`, pass: il === 1000, mark: [box(it)], label: il === 1000 ? 'limited to 1000' : `${il} chars accepted`,
    });
    await h.fill('<script>alert(1)</script>'); await h.blur(); await page.waitForTimeout(600);
    m = await errOf(h);
    await R(page, {
      id: 'TC_E2E_PER_145', cat: 'Negative', prio: 'High', title: 'Contact Card: Professional Headline rejects a script tag', data: '<script>alert(1)</script>', steps: ['Enter <script>alert(1)</script> in Professional Headline'],
      expected: 'A message that links / special characters are not allowed.', actual: `Message: ${m || 'none'}.`, pass: /not allowed|invalid|character/i.test(m), sev: 'Major', mark: [box(h)], label: m ? 'rejected' : 'script text accepted',
    });
    void calls;
  });
});


// =====================================================================
// Step 3 – save, duplicate PAN, Do it later   (user A)
// =====================================================================
test.describe('Step 3 save and navigation', () => {
  test.setTimeout(300_000);
  test.use({ storageState: USERS.A.abs });
  const U = USERS.A;
  const R = (page, r) => rec(page, { area: 'Contact Card', screen: 'Step 3 – Basic user information (Contact card)', pre: PRE3, journey: 'UJ-IDR-07 Onboarding (J-IDR-012); IDR-F015', ...r }, U);

  test('duplicate PAN', async ({ page }) => {
    await open(page, URL_P3, U);
    const USED = 'SAJPY9669Q'; // PAN saved by another test user (account B)
    await fillValidS3(page, ['pan']);
    await G(page, /^PAN/).fill(USED);
    const t0 = await page.locator('body').innerText();
    const [resp] = await Promise.all([
      page.waitForResponse((x) => x.url().includes('/contact-card') && x.request().method() !== 'GET', { timeout: 15000 }).catch(() => null),
      save3(page).click(),
    ]);
    let seen = [];
    for (let i = 0; i < 16 && !seen.length; i++) {
      await page.waitForTimeout(250);
      const now = (await page.locator('body').innerText()).split('\n').map((x) => x.trim());
      seen = now.filter((x) => /PAN/i.test(x) && /already|used|exist|another/i.test(x));
    }
    const detail = resp ? ((await resp.text().catch(() => '')).match(/"detail":"([^"]+)"/) || [])[1] : '';
    await R(page, {
      id: 'TC_E2E_PER_074', cat: 'Negative', prio: 'High', title: 'PAN already used by another BHASKAR ID shows a clear message and keeps the user on Step 3',
      data: 'PAN ' + USED + ' (saved by another test user), all other fields valid', steps: ['Fill every Contact Card field with valid data', 'Enter a PAN that another account already uses', 'Click "Save & Continue"'],
      expected: 'User stays on Step 3 and sees "This PAN is already used by another BHASKAR ID." near PAN or as a message (BR-07-06; RTM-0723).',
      actual: `API ${resp ? resp.status() : 'no call'} "${detail || ''}"; on screen: ${seen.length ? '"' + seen.join('; ') + '"' : 'no message'}; URL ${page.url()}.`,
      pass: seen.length > 0 && page.url().includes('basic-information'), sev: 'Major', mark: [box(G(page, /^PAN/)), save3(page)], label: seen.length ? 'duplicate PAN message shown' : 'duplicate PAN: no message',
    });
  });

  test('do it later and valid save', async ({ page }) => {
    await open(page, URL_P3, U);
    await page.getByRole('button', { name: 'Do it later' }).click();
    await page.waitForURL((u) => !u.pathname.startsWith('/register'), { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const idShown = await page.getByText(/IN-\d{4}-\w+/).first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    await R(page, {
      id: 'TC_E2E_PER_075', cat: 'Positive', prio: 'Medium', title: '"Do it later" on the Contact Card opens the landing page, user still logged in',
      data: '-', steps: ['Open Step 3', 'Click "Do it later"'], expected: 'Landing page opens with the user logged in (draft kept; onboarding resumes from the account icon – RTM-0720).',
      actual: `URL: ${page.url()}; logged-in ID shown: ${idShown}.`, pass: !page.url().includes('/register/') && idShown, mark: [page.locator('header').first()], label: 'landing page logged in',
    });
    await open(page, URL_P3, U);
    await fillValidS3(page, ['pan']);
    await G(page, /^PAN/).fill('PZMPE7577L'); // PAN already saved for this account (cannot change after save, BR-07-07)
    const resps = [];
    page.on('response', (x) => { if (x.request().method() !== 'GET' && x.url().includes('/api/')) resps.push(`${x.request().method()} ${new URL(x.url()).pathname} ${x.status()}`); });
    await save3(page).click();
    const ok = await page.waitForURL('**/complete-profile**', { timeout: 20000 }).then(() => true).catch(() => false);
    await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1500);
    await R(page, {
      id: 'TC_E2E_PER_076', cat: 'Positive', prio: 'Critical', title: 'Save & Continue with valid Contact Card data opens Persona Details (Step 4)',
      data: 'YOB 1985, Female, PAN (4th char P, same as already saved), PIN 400001, District Mumbai, Address line 1, primary e-mail Yes, headline, introduction, professional Yes 12 years, sector Retail, stakeholder Startups',
      steps: ['Fill all mandatory Contact Card fields with valid data', 'Click "Save & Continue"'],
      expected: 'Contact Card saved (success response); Step 4 "Onboard as Traditional Business Owner" opens (BR-07-01).', actual: `API: ${resps.join(', ') || 'none'}; URL: ${page.url()}.`,
      pass: ok, sev: 'Critical', mark: [page.getByText(/Onboard as Traditional Business Owner/).first()], label: ok ? 'Step 4 opened' : 'Save failed',
    });
  });
});


// =====================================================================
// Step 4 – Persona Details (Traditional Business Owner)   (user A: persona draft, nothing saved on Step 4)
// =====================================================================
test.describe('Step 4 Persona Details', () => {
  test.setTimeout(420_000);
  test.use({ storageState: USERS.A.abs });
  const U = USERS.A;
  const R = (page, r) => rec(page, { area: 'Persona Details', screen: 'Step 4 – Onboard as Traditional Business Owner', pre: PRE4, journey: 'UJ-IDR-07 Onboarding (J-IDR-012); IDR-F018 / IDR-F016', ...r }, U);
  const text = (page) => Promise.race([page.locator('body').innerText(), new Promise((r) => setTimeout(() => r(''), 10000))]);

  /** Fill everything valid except `skip`, run `act`, click Submit with writes blocked, read the field message. */
  async function neg4(page, o) {
    await open(page, URL_P4, U);
    const calls = await blockWrites(page);
    await fillValidS4(page, o.skip || []);
    if (o.act) await o.act(page);
    await S4.submit(page).click(); await page.waitForTimeout(1500);
    const f = o.field(page);
    const own = await errOf(f);
    const all = (await pageErrors(page)).join('; ');
    const shown = o.re.test(own) || (!o.ownOnly && o.re.test(all));
    await R(page, {
      id: o.id, cat: o.cat || 'Validation', prio: o.prio || 'High', title: o.title, data: o.data, steps: o.steps,
      expected: o.expected, actual: `Message at the field: "${own || 'none'}"${own ? '' : `; messages on page: "${all || 'none'}"`}; write calls: ${calls.length}.`,
      pass: shown && calls.length === 0, sev: o.sev || 'Major', mark: o.mark ? o.mark(page) : [box(f)], label: shown ? (o.ok || 'validation shown') : (o.bad || 'no validation message'), remarks: o.remarks,
    });
  }
  const stepsFill = (extra) => ['Fill every other mandatory field with valid data', ...extra, 'Click "Submit"'];

  test('layout, duplicate fields and empty submit', async ({ page }) => {
    await open(page, URL_P4, U); await idOf(page, U);
    const t = await text(page);
    const need = ['Step 4 of 4', 'Onboard as Traditional Business Owner', 'FUNCTIONAL DETAILS', 'CONTACT DETAILS', 'PROFILE', 'Back', 'Do it later', 'Submit'];
    const miss = need.filter((n) => !new RegExp(n.replace(/[()]/g, '\\$&'), 'i').test(t));
    await R(page, {
      id: 'TC_E2E_PER_080', cat: 'Positive', prio: 'High', title: 'Persona Details page shows the TBO sections, ID badge and action buttons',
      data: '-', steps: ['Open Step 4 as a Traditional Business Owner'], expected: '"Step 4 of 4", "Onboard as Traditional Business Owner", sections Functional Details, Contact Details, Profile; Back, Do it later, Submit (RTM-0714: Step 3 shows the chosen persona only).',
      actual: miss.length ? 'Missing: ' + miss.join(', ') : 'All sections and buttons shown.', pass: !miss.length, mark: [page.getByText(/Onboard as Traditional Business Owner/).first()], label: 'Step 4 – TBO',
    });
    const hv = await S4.headline(page).inputValue(), iv = await S4.intro(page).inputValue();
    await R(page, {
      id: 'TC_E2E_PER_081', cat: 'Validation', prio: 'High', title: 'Details already given on the Contact Card step are not asked again on Persona Details',
      data: 'Step 3 saved with headline "Owner of a family-run retail business in Delhi", introduction, sector Retail, stakeholder Startups, address line 1', steps: ['Save Step 3 with headline, introduction, sector, stakeholder and address', 'Open Step 4'],
      expected: 'Common details are collected once (UJ-IDR-07 objective: "gives Contact Card and common details once, then persona form"); Step 4 shows only the TBO-specific fields or pre-fills the saved values.',
      actual: `Step 4 asks Professional Headline ("${hv || 'empty'}"), Brief Introduction ("${iv ? iv.slice(0, 20) : 'empty'}"), Primary sector, stakeholder type, address lines and profile picture again; all are empty although Step 3 saved them.`,
      pass: !!hv && !!iv, sev: 'Major', mark: [box(S4.headline(page)), page.locator('textarea').first()], label: 'common details asked twice, not pre-filled',
      remarks: 'Form catalogue lists 7 fields for IDR-F018 (TBO) and 27 for the common form IDR-F016; Step 4 shows about 20. BA to confirm which step owns which field.',
    });
    const calls = await blockWrites(page);
    await S4.submit(page).click(); await page.waitForTimeout(1500);
    const errs = await pageErrors(page);
    const rawCount = await page.locator('.field-error').count();
    const has = (re) => errs.filter((e) => re.test(e)).join('; ');
    const item = async (id, title, loc, re, msg) => {
      const m = (await errOf(loc)) || '';
      await R(page, {
        id, cat: 'Validation', prio: 'High', title, data: 'Field left empty', steps: ['Open Step 4 with all fields empty', 'Click "Submit"'],
        expected: `"${msg}" (or similar required message) shown at the field; nothing saved.`, actual: `Message: ${m || 'none'}; write calls: ${calls.length}.`,
        pass: re.test(m) && calls.length === 0, sev: 'Major', mark: [box(loc)], label: re.test(m) ? 'required message shown' : 'no required message',
      });
    };
    await item('TC_E2E_PER_083', 'Professional Headline is mandatory on Step 4', S4.headline(page), /headline is required/i, 'Professional headline is required');
    await item('TC_E2E_PER_084', 'Brief Introduction is mandatory on Step 4', S4.intro(page), /introduction is required/i, 'Brief introduction is required');
    await item('TC_E2E_PER_085', 'Primary sector is mandatory on Step 4', S4.primary(page), /Primary sector is required/i, 'Primary sector is required');
    await item('TC_E2E_PER_086', 'Are you a professional? must be answered on Step 4', yes(page, 0), /Yes or No/, 'Please select Yes or No');
    await item('TC_E2E_PER_087', 'Stakeholder type is mandatory on Step 4', ms(page, 1), /stakeholder/i, 'Select at least one stakeholder type');
    await item('TC_E2E_PER_088', 'Address line 1 is mandatory on Step 4', S4.addr1(page), /Address (line )?1 is required/i, 'Address 1 is required');
    await item('TC_E2E_PER_089', 'Name of business is mandatory', S4.org(page), /required/i, 'This field is required');
    await item('TC_E2E_PER_091', 'State of the business is mandatory', S4.bizState(page), /required/i, 'This field is required');
    await item('TC_E2E_PER_092', 'District of the business is mandatory', S4.bizDistrict(page), /required/i, 'This field is required');
    await item('TC_E2E_PER_093', 'Current role is mandatory', S4.role(page), /required/i, 'This field is required');
    const hqv = await S4.hq(page).evaluate((e) => e.options[e.selectedIndex]?.text || '');
    await R(page, {
      id: 'TC_E2E_PER_090', cat: 'Positive', prio: 'Medium', title: 'Country of headquarter is pre-selected as India on a new profile', data: '-', steps: ['Open Step 4 with nothing entered', 'Look at Country of headquarter'],
      expected: 'India is pre-selected (only India is accepted, BR-07-03), so no required message is needed.', actual: `Selected value: "${hqv}"; messages at the field: ${(await errOf(S4.hq(page))) || 'none'}.`, pass: hqv === 'India', mark: [box(S4.hq(page))], label: 'India pre-selected',
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    await R(page, {
      id: 'TC_E2E_PER_094', cat: 'Negative', prio: 'Critical', title: 'Submit with every Persona Details field empty is blocked and nothing is sent to the server',
      data: 'All fields empty', steps: ['Open Step 4', 'Click "Submit" without entering anything'], expected: 'All 10 mandatory messages shown (headline, introduction, primary sector, professional, stakeholder, address 1, business name, state, district, role); user stays on Step 4; no save request.',
      actual: `${rawCount} messages (${errs.length} distinct): ${errs.join('; ')}; write calls: ${calls.length}; URL ${page.url()}.`, pass: rawCount >= 10 && calls.length === 0 && page.url().includes('complete-profile'), sev: 'Critical',
      mark: [page.locator('main form').first()], label: `${rawCount} required messages`,
    });
  });

  test('headline and introduction', async ({ page }) => {
    await open(page, URL_P4, U);
    const h = S4.headline(page), it = S4.intro(page);
    await h.fill(''); await h.pressSequentially('H'.repeat(300), { delay: 0 });
    const hl = (await h.inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_095', cat: 'Boundary', prio: 'Medium', title: 'Professional Headline is limited to 250 characters',
      data: '300 × "H"', steps: ['Type 300 characters in Professional Headline'], expected: 'Only 250 characters are kept (field limit).', actual: `${hl} characters kept.`, pass: hl === 250,
      mark: [box(h)], label: hl === 250 ? 'limited to 250' : `${hl} chars accepted`, remarks: 'Earlier build limited the headline to 100 characters; BRD gives no length.',
    });
    await h.fill('H'.repeat(249));
    await R(page, {
      id: 'TC_E2E_PER_096', cat: 'Boundary', prio: 'Low', title: 'Professional Headline accepts 249 characters without a message',
      data: '249 × "H"', steps: ['Type 249 characters in Professional Headline'], expected: 'All 249 characters kept; no message.', actual: `${(await h.inputValue()).length} characters kept; message: ${(await errOf(h)) || 'none'}.`,
      pass: (await h.inputValue()).length === 249 && !(await errOf(h)), mark: [box(h)], label: '249 accepted',
    });
    await it.fill('A'.repeat(50));
    const c1 = /50\s*\/\s*1000/.test(await text(page));
    await R(page, {
      id: 'TC_E2E_PER_097', cat: 'Positive', prio: 'Low', title: 'Brief Introduction character counter updates while typing',
      data: '50 characters', steps: ['Type 50 characters in Brief Introduction'], expected: 'Counter shows 50/1000.', actual: c1 ? 'Counter shows 50/1000.' : 'Counter did not show 50/1000.', pass: c1, mark: [box(it)], label: 'counter 50/1000',
    });
    await it.fill(''); await it.pressSequentially('B'.repeat(1100), { delay: 0 });
    const il = (await it.inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_098', cat: 'Boundary', prio: 'Medium', title: 'Brief Introduction is limited to 1000 characters',
      data: '1100 × "B"', steps: ['Type 1100 characters in Brief Introduction'], expected: 'Only 1000 characters kept; counter 1000/1000.', actual: `${il} characters kept; counter 1000/1000: ${/1000\s*\/\s*1000/.test(await text(page))}.`,
      pass: il === 1000, mark: [box(it)], label: il === 1000 ? 'limited to 1000' : `${il} chars accepted`,
    });
    await h.fill('Owner & Founder – R&D (India) @ 100% | MSME-registered');
    await h.blur();
    await R(page, {
      id: 'TC_E2E_PER_099', cat: 'Positive', prio: 'Low', title: 'Professional Headline accepts common business punctuation (& – ( ) @ % |)',
      data: 'Owner & Founder – R&D (India) @ 100% | MSME-registered', steps: ['Type the text in Professional Headline'], expected: 'Accepted without a message.', actual: `Message: ${(await errOf(h)) || 'none'}; value kept: ${(await h.inputValue()).length} chars.`,
      pass: !(await errOf(h)), mark: [box(h)], label: 'accepted',
    });
  });

  test('headline and introduction submit checks', async ({ page }) => {
    await neg4(page, {
      id: 'TC_E2E_PER_100', cat: 'Negative', prio: 'Medium', title: 'Professional Headline with only spaces is treated as empty', data: '"     " (5 spaces)',
      steps: stepsFill(['Enter only spaces in Professional Headline']), expected: '"Professional headline is required" shown; nothing submitted.',
      skip: ['headline'], act: (p) => S4.headline(p).fill('     '), field: (p) => S4.headline(p), re: /headline is required/i, bad: 'blank headline accepted',
    });
    await neg4(page, {
      id: 'TC_E2E_PER_101', cat: 'Negative', prio: 'High', title: 'Professional Headline rejects a script tag', data: '<script>alert(1)</script>',
      steps: stepsFill(['Enter <script>alert(1)</script> in Professional Headline']), expected: 'A message that the text is not allowed; nothing submitted (the headline is shown on the public profile).',
      skip: ['headline'], act: (p) => S4.headline(p).fill('<script>alert(1)</script>'), field: (p) => S4.headline(p), re: /invalid|not allowed|character|special|valid/i, bad: 'script text accepted',
      remarks: 'Allowed-character rule is not stated in the BRD; the headline is displayed publicly, so markup should be refused or encoded.',
    });
    await neg4(page, {
      id: 'TC_E2E_PER_102', cat: 'Negative', prio: 'Medium', title: 'Brief Introduction with only spaces is treated as empty', data: '"      " (6 spaces)',
      steps: stepsFill(['Enter only spaces in Brief Introduction']), expected: '"Brief introduction is required" shown; nothing submitted.',
      skip: ['intro'], act: (p) => S4.intro(p).fill('      '), field: (p) => S4.intro(p), re: /introduction is required/i, bad: 'blank introduction accepted',
    });
  });

  test('sectors', async ({ page }) => {
    await open(page, URL_P4, U);
    const opts = (await S4.primary(page).locator('option').allInnerTexts()).map((x) => x.trim()).filter((x) => !/^Select/.test(x));
    await S4.primary(page).selectOption({ label: 'Retail' });
    const sel = await S4.primary(page).evaluate((e) => e.options[e.selectedIndex].text);
    await R(page, {
      id: 'TC_E2E_PER_103', cat: 'Positive', prio: 'High', title: 'Primary sector list is shown and Retail can be selected',
      data: 'Retail', steps: ['Open Primary sector', 'Select Retail'], expected: 'Sector list (Retail, Export, Consumer Goods …) shown; Retail selected.', actual: `${opts.length} sectors; Export listed: ${opts.includes('Export')}; selected "${sel}".`,
      pass: sel === 'Retail' && opts.includes('Export') && opts.includes('Consumer Goods') && opts.length >= 55, mark: [box(S4.primary(page))], label: 'Retail selected',
    });
    await ms(page, 0).click();
    const lb = page.locator('ul[role="listbox"]:visible');
    const item = lb.locator('button', { hasText: /^\s*Retail\s*$/ });
    const present = await item.count();
    const enabled = present ? await item.first().isEnabled() : false;
    await R(page, {
      id: 'TC_E2E_PER_104', cat: 'Negative', prio: 'Medium', title: 'Additional sectors of interest do not offer the chosen primary sector',
      data: 'Primary = Retail', steps: ['Select Primary sector "Retail"', 'Open Additional sectors of interest'], expected: '"Retail" is not offered (help text: "other than your primary sector").',
      actual: present ? `"Retail" is listed and ${enabled ? 'can be selected' : 'disabled'}.` : '"Retail" not listed.', pass: !present || !enabled, sev: 'Minor', mark: present ? [item] : [lb], label: present && enabled ? 'primary sector offered again' : 'excluded',
    });
    await ms(page, 0).click();
    await ms(page, 0).click();
    const items = page.locator('ul[role="listbox"]:visible button');
    let picked = 0;
    for (let i = 0; i < 12 && picked < 5; i++) { const b = items.nth(i); if ((await b.isEnabled()) && !/^\s*Retail\s*$/.test(await b.innerText())) { await b.click(); picked++; } }
    const sixthBtn = items.nth(10);
    const sixthName = (await sixthBtn.innerText()).trim();
    const sixthDisabled = await sixthBtn.isDisabled();
    const label = (await ms(page, 0).innerText()).replace(/\s+/g, ' ');
    const countSel = label.split(/ ?, (?=[A-Z0-9])/).length;
    await R(page, {
      id: 'TC_E2E_PER_105', cat: 'Boundary', prio: 'Medium', title: 'Additional sectors of interest allow at most 5',
      data: 'Pick 5 sectors, then try a 6th', steps: ['Open Additional sectors of interest', 'Select 5 sectors', 'Try to select a 6th sector'], expected: 'After 5 selections the remaining options are disabled (help text: "up to 5 sectors").',
      actual: `Picked ${picked}; 6th option "${sixthName}" disabled: ${sixthDisabled}; button shows: "${label.slice(0, 150)}".`, pass: picked === 5 && sixthDisabled, sev: 'Minor',
      mark: [ms(page, 0)], label: sixthDisabled ? 'limited to 5' : '6th sector allowed',
    });
    if (await page.locator('ul[role="listbox"]:visible').count()) await ms(page, 0).click();
    await ms(page, 1).click();
    const st = (await page.locator('ul[role="listbox"]:visible').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    await ms(page, 1).click();
    const wantSt = ['Startups', 'Investors', 'Mentors', 'Incubators', 'Accelerators', 'Corporates', 'Government Bodies', 'Academia', 'Service Enablers', 'Industry Associations'];
    await R(page, {
      id: 'TC_E2E_PER_106', cat: 'Positive', prio: 'Medium', title: 'Stakeholder type list offers the 10 stakeholder types',
      data: '-', steps: ['Open "What type of stakeholder do you want to engage with…"'], expected: wantSt.join(', '), actual: `Options: ${st.join(', ')}.`, pass: wantSt.every((w) => st.includes(w)),
      mark: [ms(page, 1)], label: 'stakeholder options',
    });
    await pick(page, 1, ['Startups', 'Investors', 'Government Bodies']);
    const sl = await ms(page, 1).innerText();
    await R(page, {
      id: 'TC_E2E_PER_107', cat: 'Positive', prio: 'High', title: 'Several stakeholder types can be selected together',
      data: 'Startups, Investors, Government Bodies', steps: ['Open the stakeholder list', 'Select Startups, Investors, Government Bodies'], expected: 'All three shown as selected.', actual: `Button: "${sl}".`, pass: ['Startups', 'Investors', 'Government Bodies'].every((x) => sl.includes(x)),
      mark: [ms(page, 1)], label: 'multiple selected',
    });
    await ms(page, 2).click();
    const stg = (await page.locator('ul[role="listbox"]:visible').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
    await ms(page, 2).click();
    await R(page, {
      id: 'TC_E2E_PER_108', cat: 'Positive', prio: 'Low', title: 'Stage of startups to connect with offers 4 stages', data: '-', steps: ['Open "Stage of startups you want to connect with"'],
      expected: 'Ideation, Validation, Early Traction, Scaling.', actual: `Options: ${stg.join(', ')}.`, pass: ['Ideation', 'Validation', 'Early Traction', 'Scaling'].every((x) => stg.includes(x)) && stg.length === 4, mark: [ms(page, 2)], label: 'stage options',
    });
  });

  test('professional yes/no', async ({ page }) => {
    await open(page, URL_P4, U);
    await yes(page, 0).click(); await page.waitForTimeout(500);
    const shown = await S4.years(page).isVisible().catch(() => false);
    const yopts = shown ? await S4.years(page).locator('option').allInnerTexts() : [];
    await no(page, 0).click(); await page.waitForTimeout(500);
    const hidden = !(await S4.years(page).isVisible().catch(() => false));
    const t = await text(page);
    const student = /Current Course|EDUCATIONAL BACKGROUND/i.test(t);
    await R(page, {
      id: 'TC_E2E_PER_109', cat: 'Positive', prio: 'High', title: '"Are you a professional?" Yes shows Total years of Experience (0–60); No hides it',
      data: 'Yes then No', steps: ['Click "Yes"', 'Open Total years of Experience', 'Click "No"'], expected: 'Years list 0 Years … 60 Years (61 entries) on Yes; hidden on No.',
      actual: `Shown on Yes: ${shown} (${yopts.filter((o) => /Year/.test(o)).length} options, first "${yopts[1] || ''}", last "${yopts[yopts.length - 1] || ''}"); hidden on No: ${hidden}.`,
      pass: shown && hidden && yopts.filter((o) => /Year/.test(o)).length === 61, mark: [yes(page, 0), no(page, 0)], label: 'years toggle',
    });
    await R(page, {
      id: 'TC_E2E_PER_110', cat: 'Negative', prio: 'High', title: 'Professional = No does not add Student fields (Current Course / Educational Background) to the TBO form',
      data: 'Are you a professional? = No', steps: ['Open Step 4 for a Traditional Business Owner', 'Click "No" for "Are you a professional?"'], expected: 'Only TBO fields; no mandatory "Current Course" or "Educational Background" (Student persona fields). Earlier defect BUG_TBO_006 re-checked.',
      actual: student ? 'Student fields appear (Current Course / Educational Background).' : 'No Student fields appear; form unchanged (re-test of BUG_TBO_006: fixed).', pass: !student, sev: 'Major', mark: [no(page, 0)], label: student ? 'Student fields on TBO form' : 'no Student fields',
    });
  });

  test('professional yes without years, no answer', async ({ page }) => {
    await neg4(page, {
      id: 'TC_E2E_PER_111', cat: 'Validation', prio: 'High', title: 'Professional = Yes without Total years of Experience is not accepted', data: 'Yes, years not chosen',
      steps: stepsFill(['Click "Yes" for Are you a professional?', 'Leave Total years of Experience empty']), expected: 'A message that years of experience is required; nothing submitted.',
      skip: ['prof'], act: async (p) => { await yes(p, 0).click(); await p.waitForTimeout(400); }, field: (p) => S4.years(p), re: /experience|year|required/i, bad: 'years of experience not required',
    });
    await neg4(page, {
      id: 'TC_E2E_PER_112', cat: 'Validation', prio: 'High', title: 'Submit without answering "Are you a professional?" shows "Please select Yes or No"', data: 'No answer',
      steps: stepsFill(['Do not click Yes or No']), expected: '"Please select Yes or No" shown; nothing submitted.', skip: ['prof'], field: (p) => yes(p, 0), re: /Yes or No/,
    });
  });

  test('address lines', async ({ page }) => {
    await open(page, URL_P4, U);
    await S4.addr1(page).pressSequentially('X'.repeat(170), { delay: 0 });
    const l1 = (await S4.addr1(page).inputValue()).length;
    await S4.addr2(page).pressSequentially('Y'.repeat(170), { delay: 0 });
    await S4.addr3(page).pressSequentially('Z'.repeat(170), { delay: 0 });
    const l2 = (await S4.addr2(page).inputValue()).length, l3 = (await S4.addr3(page).inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_113', cat: 'Boundary', prio: 'Low', title: 'Address lines 1, 2 and 3 are limited to 150 characters each', data: '170 characters in each line',
      steps: ['Type 170 characters in Address line 1', 'Type 170 characters in Address line 2', 'Type 170 characters in Address line 3'], expected: 'Each line keeps 150 characters.', actual: `Kept: line 1 ${l1}, line 2 ${l2}, line 3 ${l3}.`,
      pass: l1 === 150 && l2 === 150 && l3 === 150, mark: [box(S4.addr1(page)), box(S4.addr3(page))], label: l1 === 150 ? 'limited to 150' : 'more than 150 accepted',
    });
    await neg4(page, {
      id: 'TC_E2E_PER_114', cat: 'Negative', prio: 'Medium', title: 'Address line 1 with only spaces is treated as empty', data: '"    " (4 spaces)',
      steps: stepsFill(['Enter only spaces in Address line 1']), expected: '"Address line 1 is required" shown; nothing submitted.', skip: ['addr1'], act: (p) => S4.addr1(p).fill('    '), field: (p) => S4.addr1(p), re: /Address (line )?1 is required/i, bad: 'blank address accepted',
    });
    await neg4(page, {
      id: 'TC_E2E_PER_115', cat: 'Validation', prio: 'High', title: 'Address line 1 is mandatory when everything else is valid', data: 'Address line 1 empty',
      steps: stepsFill(['Leave Address line 1 empty']), expected: '"Address 1 is required" shown; nothing submitted.', skip: ['addr1'], field: (p) => S4.addr1(p), re: /Address (line )?1 is required/i,
    });
  });

  const urlNeg = (id, cat, title, key, val, prio, sev, bad) => test(`${id} ${key} url`, async ({ page }) => {
    await neg4(page, {
      id, cat, prio, sev, title, data: `${key}: ${val}`, steps: stepsFill([`Enter "${val}" in ${key}`]), expected: 'URL validation message (https / correct site); nothing submitted.',
      act: (p) => S4[key](p).fill(val), field: (p) => S4[key](p), re: /url|https|valid|link|format/i, bad, ownOnly: true,
    });
  });
  urlNeg('TC_E2E_PER_116', 'Validation', 'Website with http:// (not https) is rejected', 'website', 'http://ravitraders.example.com', 'Medium', 'Minor', 'http URL accepted');
  urlNeg('TC_E2E_PER_117', 'Validation', 'LinkedIn without https:// is rejected', 'linkedin', 'www.linkedin.com/in/ravi-tbo', 'Medium', 'Minor', 'non-https URL accepted');
  urlNeg('TC_E2E_PER_118', 'Validation', 'LinkedIn field with a Facebook URL is rejected', 'linkedin', 'https://www.facebook.com/ravi.tbo', 'Low', 'Minor', 'wrong-site URL accepted');
  urlNeg('TC_E2E_PER_119', 'Validation', 'X field with a non-X site is rejected', 'x', 'https://example.com/ravitbo', 'Low', 'Minor', 'wrong-site URL accepted');
  urlNeg('TC_E2E_PER_120', 'Validation', 'Instagram with plain text (not a URL) is rejected', 'instagram', 'ravi traders insta', 'Medium', 'Minor', 'plain text accepted as URL');
  urlNeg('TC_E2E_PER_121', 'Negative', 'YouTube with a javascript: URL is rejected', 'youtube', 'javascript:alert(1)', 'High', 'Major', 'javascript: URL accepted');

  test('valid links and counts', async ({ page }) => {
    await open(page, URL_P4, U);
    const vals = { website: 'https://ravitraders.example.com', linkedin: 'https://www.linkedin.com/in/ravi-tbo', x: 'https://x.com/ravitbo', facebook: 'https://www.facebook.com/ravitbo', instagram: 'https://www.instagram.com/ravitbo', youtube: 'https://www.youtube.com/@ravitbo' };
    for (const [k, v] of Object.entries(vals)) { await S4[k](page).fill(v); await S4[k](page).blur(); }
    await page.waitForTimeout(500);
    const errs = [];
    for (const k of Object.keys(vals)) { const e = await errOf(S4[k](page)); if (e) errs.push(`${k}: ${e}`); }
    await R(page, {
      id: 'TC_E2E_PER_122', cat: 'Positive', prio: 'Medium', title: 'Valid https links for website, LinkedIn, X, Facebook, Instagram and YouTube are accepted', data: Object.values(vals).join(', '),
      steps: ['Enter a valid https link in each of the six link fields'], expected: 'No validation message.', actual: errs.length ? errs.join('; ') : 'No validation message.', pass: !errs.length, mark: [box(S4.linkedin(page)), box(S4.youtube(page))], label: 'valid links',
    });
    await S4.website(page).fill('https://' + 'a'.repeat(520) + '.com');
    const wl = (await S4.website(page).inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_123', cat: 'Boundary', prio: 'Low', title: 'Website / blog link is limited to 500 characters', data: 'URL of 528 characters', steps: ['Type a 528-character https URL in Website / blog'], expected: 'Only 500 characters are kept.', actual: `${wl} characters kept.`, pass: wl === 500,
      mark: [box(S4.website(page))], label: wl === 500 ? 'limited to 500' : `${wl} chars accepted`,
    });
  });

  const PIC = async (page, file) => {
    await open(page, URL_P4, U);
    const before = await text(page);
    await S4.file(page).setInputFiles(file);
    await page.waitForTimeout(2000);
    const after = await text(page);
    const nl = after.split('\n').map((x) => x.trim()).filter((x) => x && !before.split('\n').map((y) => y.trim()).includes(x));
    const near = await errOf(S4.file(page));
    return { nl, near, named: after.includes(file.name), box: box(S4.file(page)), imgs: await box(S4.file(page)).locator('img').count() };
  };
  test('profile picture', async ({ page }) => {
    let r = await PIC(page, { name: 'ravi-profile.png', mimeType: 'image/png', buffer: PNG });
    await R(page, {
      id: 'TC_E2E_PER_124', cat: 'Positive', prio: 'Medium', title: 'Upload a valid square PNG profile picture (under 5 MB)', data: `ravi-profile.png (400×400, ${Math.round(PNG.length / 1024)} KB)`,
      steps: ['Click Choose File', 'Pick a square PNG'], expected: 'File accepted (name or preview shown), no error.', actual: `File name shown: ${r.named}; previews: ${r.imgs}; messages: ${r.near || r.nl.join('; ') || 'none'}.`, pass: (r.named || r.imgs > 0) && !r.near,
      mark: [r.box], label: 'profile picture',
    });
    r = await PIC(page, { name: 'profile.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%test\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF') });
    await R(page, {
      id: 'TC_E2E_PER_125', cat: 'Negative', prio: 'Medium', title: 'Profile picture in PDF format is rejected', data: 'profile.pdf', steps: ['Click Choose File', 'Pick profile.pdf'], expected: 'File rejected with a message (JPG / PNG only).',
      actual: `Message: ${r.near || r.nl.join('; ') || 'none'}; file name kept on screen: ${r.named}.`, pass: (!!r.near || r.nl.some((l) => /jpg|png|format|type|allowed|invalid/i.test(l))) && !r.named, sev: 'Major', mark: [r.box], label: r.named ? 'PDF accepted' : 'PDF rejected',
    });
    r = await PIC(page, { name: 'big-profile.png', mimeType: 'image/png', buffer: Buffer.concat([PNG, Buffer.alloc(6 * 1024 * 1024)]) });
    await R(page, {
      id: 'TC_E2E_PER_126', cat: 'Boundary', prio: 'Medium', title: 'Profile picture larger than 5 MB is rejected', data: 'big-profile.png (about 6 MB)', steps: ['Click Choose File', 'Pick a PNG larger than 5 MB'], expected: 'File rejected with a size message (help text on the Contact Card: max 5 MB).',
      actual: `Message: ${r.near || r.nl.join('; ') || 'none'}; file name kept: ${r.named}.`, pass: (!!r.near || r.nl.some((l) => /mb|size|large/i.test(l))) && !r.named, sev: 'Major', mark: [r.box], label: r.named ? 'oversize file accepted' : 'oversize rejected',
    });
    r = await PIC(page, { name: 'wide-profile.png', mimeType: 'image/png', buffer: WIDE });
    await R(page, {
      id: 'TC_E2E_PER_127', cat: 'Boundary', prio: 'Low', title: 'Non-square profile picture gets a clear message (or is handled) – no generic server text', data: 'wide-profile.png (1366×900)', steps: ['Click Choose File', 'Pick a non-square PNG under 5 MB'],
      expected: 'Either accepted/cropped, or a clear field message about the required shape; never the generic "request has invalid fields".', actual: `Message: ${r.near || r.nl.join('; ') || 'none'}; file shown: ${r.named}.`,
      pass: !/request has invalid fields/i.test(r.nl.join(' ') + r.near), sev: 'Minor', mark: [r.box], label: 'non-square image',
    });
  });

  test('name of business, country, business PIN, role', async ({ page }) => {
    await neg4(page, {
      id: 'TC_E2E_PER_128', cat: 'Negative', prio: 'Medium', title: 'Name of business with only spaces is treated as empty', data: '"     "', steps: stepsFill(['Enter only spaces in Name of business']), expected: '"This field is required" shown; nothing submitted.',
      skip: ['org'], act: (p) => S4.org(p).fill('     '), field: (p) => S4.org(p), re: /required/i, bad: 'blank business name accepted',
    });
    await neg4(page, {
      id: 'TC_E2E_PER_129', cat: 'Negative', prio: 'Medium', title: 'Name of business with only special characters is rejected', data: '@@@###$$$', steps: stepsFill(['Enter @@@###$$$ in Name of business']), expected: 'A validation message for an invalid business name; nothing submitted.',
      skip: ['org'], act: (p) => S4.org(p).fill('@@@###$$$'), field: (p) => S4.org(p), re: /invalid|valid|character|special|required/i, sev: 'Minor', bad: 'special characters accepted', remarks: 'Allowed-character rule is not stated in the BRD.',
    });
    await open(page, URL_P4, U);
    await S4.org(page).pressSequentially('N'.repeat(300), { delay: 0 });
    const nl = (await S4.org(page).inputValue()).length;
    await R(page, {
      id: 'TC_E2E_PER_130', cat: 'Boundary', prio: 'Low', title: 'Name of business has a length limit', data: '300 × "N"', steps: ['Type 300 characters in Name of business'], expected: 'The field stops at a defined limit (for example 150–250); it does not take unlimited text.',
      actual: `${nl} characters kept.`, pass: nl < 300, sev: 'Minor', mark: [box(S4.org(page))], label: nl < 300 ? `limited to ${nl}` : 'no length limit',
    });
    const hq = (await S4.hq(page).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await S4.hq(page).selectOption({ label: 'India' });
    await R(page, {
      id: 'TC_E2E_PER_131', cat: 'Positive', prio: 'Medium', title: 'Country of headquarter offers India and can be selected', data: 'India', steps: ['Open Country of headquarter', 'Select India'], expected: 'India is offered and selected.',
      actual: `Options: ${hq.join(', ')}; selected: ${await S4.hq(page).evaluate((e) => e.options[e.selectedIndex].text)}.`, pass: hq.includes('India'), mark: [box(S4.hq(page))], label: 'India selected', remarks: hq.length === 1 ? 'Only India is offered (BR-07-03 accepted nationality).' : '',
    });
    const pin = S4.bizPin(page);
    await pin.fill('110001'); await page.waitForTimeout(2500);
    const bs = await S4.bizState(page).evaluate((e) => e.options[e.selectedIndex]?.text || '');
    const bd = (await S4.bizDistrict(page).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await R(page, {
      id: 'TC_E2E_PER_132', cat: 'Positive', prio: 'Medium', title: 'Valid PIN code of the business (110001) fills the State and loads the District list', data: 'Pin code of the business 110001', steps: ['Enter 110001 in Pin code of the business'],
      expected: 'State of the business = Delhi and the District list loads (RTM-0687).', actual: `State "${bs}"; ${bd.length} districts: ${bd.slice(0, 4).join(', ')}…`, pass: /Delhi/.test(bs) && bd.length > 0, mark: [box(pin), box(S4.bizState(page))], label: 'State auto-filled',
    });
    await pin.fill('000000'); await pin.blur(); await page.waitForTimeout(1500);
    const m0 = await errOf(pin);
    await R(page, {
      id: 'TC_E2E_PER_133', cat: 'Negative', prio: 'Medium', title: 'Invalid PIN code of the business (000000) shows the same PIN message as the Contact Card', data: 'Pin code of the business 000000', steps: ['Enter 000000 in Pin code of the business'],
      expected: '"Pin code must be exactly 6 digits and cannot start with 0" (same rule as Contact Card).', actual: `Message: ${m0 || 'none'}; State now "${await S4.bizState(page).evaluate((e) => e.options[e.selectedIndex]?.text || '')}".`, pass: /exactly 6 digits/.test(m0), sev: 'Minor',
      mark: [box(pin)], label: m0 ? 'PIN rejected' : 'invalid PIN not rejected',
    });
    await pin.fill('12345'); await pin.blur(); await page.waitForTimeout(1000);
    const m5 = await errOf(pin);
    await R(page, {
      id: 'TC_E2E_PER_134', cat: 'Boundary', prio: 'Low', title: 'Five-digit PIN code of the business is rejected', data: '12345', steps: ['Enter 12345 in Pin code of the business'], expected: 'PIN message shown (6 digits required).', actual: `Message: ${m5 || 'none'}.`, pass: /6 digits/.test(m5), sev: 'Minor', mark: [box(pin)], label: m5 ? 'rejected' : 'no message',
    });
    const roles = (await S4.role(page).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await R(page, {
      id: 'TC_E2E_PER_135', cat: 'Positive', prio: 'Medium', title: 'Current role offers Owner, Proprietor, Partner, Director, Managing Director, Others', data: '-', steps: ['Open Current role'],
      expected: 'Owner, Proprietor, Partner, Director, Managing Director, Others.', actual: `Options: ${roles.join(', ')}.`, pass: ['Owner', 'Proprietor', 'Partner', 'Director', 'Managing Director', 'Others'].every((x) => roles.includes(x)), mark: [box(S4.role(page))], label: 'role options',
    });
    await S4.role(page).selectOption({ label: 'Others' }); await page.waitForTimeout(500);
    const any = page.getByLabel(/Any Other/).first();
    await R(page, {
      id: 'TC_E2E_PER_136', cat: 'Positive', prio: 'Medium', title: 'Current role "Others" opens the "Any Other" text field', data: 'Others', steps: ['Select Current role "Others"'], expected: 'An "Any Other" text field appears.',
      actual: `Any Other field shown: ${await any.isVisible().catch(() => false)}.`, pass: await any.isVisible().catch(() => false), mark: [any], label: 'Any Other field',
    });
    await neg4(page, {
      id: 'TC_E2E_PER_137', cat: 'Validation', prio: 'Medium', title: 'Current role "Others" requires the "Any Other" text', data: 'Current role = Others, Any Other empty',
      steps: stepsFill(['Select Current role "Others"', 'Leave "Any Other" empty']), expected: 'A required message under "Any Other"; nothing submitted.', skip: ['role'], act: (p) => S4.role(p).selectOption({ label: 'Others' }),
      field: (p) => p.getByLabel(/Any Other/).first(), re: /required|specify|other/i, bad: '"Any Other" not required',
    });
  });

  test('business state and district required with a valid PIN', async ({ page }) => {
    await neg4(page, {
      id: 'TC_E2E_PER_138', cat: 'Validation', prio: 'Medium', title: 'District of the business must be chosen even when the State is filled from the PIN', data: 'PIN 110001, District left unselected',
      steps: stepsFill(['Enter PIN 110001 in Pin code of the business', 'Do not choose a District']), expected: '"This field is required" under District of the business; nothing submitted.', skip: ['biz'],
      act: async (p) => { await S4.bizPin(p).fill('110001'); await p.waitForTimeout(2500); }, field: (p) => S4.bizDistrict(p), re: /required/i,
    });
  });
});

// =====================================================================
// Step 4 – Back, Do it later, Logout   (user C, a different account)
// =====================================================================
test.describe('Step 4 navigation', () => {
  test.setTimeout(240_000);
  test.use({ storageState: USERS.C.abs });
  const U = USERS.C;
  const R = (page, r) => rec(page, { area: 'Persona Details', screen: 'Step 4 – Onboard as Traditional Business Owner', pre: PRE4, journey: 'UJ-IDR-07 Onboarding (J-IDR-012)', ...r }, U);

  test('back, do it later, logout', async ({ page }) => {
    await open(page, URL_P4, U); await idOf(page, U);
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.waitForURL('**/basic-information**', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await R(page, {
      id: 'TC_E2E_PER_139', cat: 'Positive', prio: 'Medium', title: 'Back on Persona Details opens the Contact Card', data: '-', steps: ['On Step 4 click "Back"'], expected: 'Step 3 "Basic user information" opens.',
      actual: `URL: ${page.url()}.`, pass: page.url().includes('basic-information'), mark: [page.getByText('Basic user information').first()], label: 'Step 3 opened',
    });
    await open(page, URL_P4, U);
    await page.getByRole('button', { name: 'Do it later' }).click();
    await page.waitForURL((u) => !u.pathname.startsWith('/register'), { timeout: 20000 }).catch(() => {});
    const idShown = await page.getByText(/IN-\d{4}-\w+/).first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    await R(page, {
      id: 'TC_E2E_PER_140', cat: 'Positive', prio: 'Medium', title: '"Do it later" on Persona Details opens the landing page, user still logged in', data: '-', steps: ['On Step 4 click "Do it later"'],
      expected: 'Landing page opens, user logged in; draft kept (RTM-0720).', actual: `URL: ${page.url()}; logged-in ID shown: ${idShown}.`, pass: !page.url().includes('/register/') && idShown, mark: [page.locator('header').first()], label: 'landing page logged in',
    });
    await open(page, URL_P4, U);
    await page.getByRole('button', { name: 'Logout', exact: true }).click();
    const dlg = page.getByText('Do you want to log out of your Startup India account?');
    await dlg.waitFor({ timeout: 8000 }).catch(() => {});
    const dlgShown = await dlg.isVisible().catch(() => false);
    await page.getByRole('button', { name: 'Cancel', exact: true }).click().catch(() => {});
    await page.waitForTimeout(800);
    const stillIn = await page.evaluate(() => fetch('/api/v1/me', { credentials: 'include' }).then((r) => r.status).catch(() => 0));
    await R(page, {
      id: 'TC_E2E_PER_146', cat: 'Negative', prio: 'Medium', title: 'Logout asks for confirmation and Cancel keeps the user logged in', data: 'Click Logout, then Cancel', steps: ['On Step 4 click "Logout"', 'Click "Cancel" in the "Log out?" dialog'],
      expected: 'A "Log out?" confirmation appears (BRD: Log out > confirm); Cancel closes it and the session stays active (/me answers 200).', actual: `Dialog shown: ${dlgShown}; session status after Cancel: ${stillIn}; URL ${page.url()}.`,
      pass: dlgShown && stillIn === 200 && page.url().includes('complete-profile'), sev: 'Major', mark: [page.getByRole('button', { name: 'Logout', exact: true })], label: dlgShown ? 'confirmation then cancel keeps session' : 'no confirmation',
    });
    await page.getByRole('button', { name: 'Logout', exact: true }).click();
    await dlg.waitFor({ timeout: 8000 }).catch(() => {});
    await page.getByRole('button', { name: 'Log out', exact: true }).click().catch(() => {});
    await page.waitForTimeout(5000);
    const me = await page.evaluate(() => fetch('/api/v1/me', { credentials: 'include' }).then((r) => r.status).catch(() => 0));
    await R(page, {
      id: 'TC_E2E_PER_141', cat: 'Positive', prio: 'High', title: 'Logout on Persona Details ends the session', data: '-', steps: ['On Step 4 click "Logout"', 'Confirm if asked'], expected: 'User is signed out (log-in page / landing page without the user); the session API answers 401 (UJ-IDR-07 main flow 1).',
      actual: `URL: ${page.url()}; /api/v1/me status after logout: ${me}.`, pass: me === 401, sev: 'Major', mark: [page.locator('body')], label: me === 401 ? 'signed out' : 'session still active',
    });
  });
});

// =====================================================================
// End to end – Submit valid Persona Details (user A) and reopen
// =====================================================================
test.describe('Persona Details end to end', () => {
  test.setTimeout(300_000);
  test.use({ storageState: USERS.A.abs });
  const U = USERS.A;
  const R = (page, r) => rec(page, { area: 'Persona Details', screen: 'Step 4 – Onboard as Traditional Business Owner', pre: PRE4, journey: 'UJ-IDR-07 Onboarding (J-IDR-012); IDR-F018', ...r }, U);
  const text = (page) => Promise.race([page.locator('body').innerText(), new Promise((r) => setTimeout(() => r(''), 10000))]);

  test('submit with all valid data and reopen', async ({ page }) => {
    await open(page, URL_P4, U);
    const writes = [];
    const failBodies = [];
    page.on('response', async (r) => { if (r.request().method() !== 'GET' && r.url().includes('/api/') && !/site-stats/.test(r.url())) { writes.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); if (r.status() >= 400) failBodies.push(await r.text().catch(() => '')); } });
    await fillValidS4(page);
    await pick(page, 0, ['Consumer Goods', 'Export']);
    await pick(page, 2, ['Early Traction']);
    await S4.addr2(page).fill('Block A, Inner Circle'); await S4.addr3(page).fill('Near Metro Gate 2');
    await S4.website(page).fill('https://ravitraders.example.com');
    await S4.linkedin(page).fill('https://www.linkedin.com/in/ravi-tbo');
    await S4.file(page).setInputFiles({ name: 'ravi-profile.png', mimeType: 'image/png', buffer: PNG });
    await page.waitForTimeout(1500);
    const before = (await text(page)).split('\n').map((x) => x.trim());
    await S4.submit(page).click();
    await page.waitForTimeout(7000);
    const after = (await text(page)).split('\n').map((x) => x.trim()).filter((x) => x && !before.includes(x));
    const errs = await pageErrors(page);
    const toast = await toastText(page);
    const okWrite = writes.some((w) => /\s2\d\d$/.test(w)) && !writes.some((w) => /\s[45]\d\d$/.test(w));
    const serverErr = failBodies.map((b) => { const e = [...b.matchAll(/"field":"([^"]+)","message":"([^"]+)"/g)].map((m) => `${m[1]} ${m[2]}`); return e.join('; ') || b.slice(0, 120); }).join(' | ');
    await R(page, {
      id: 'TC_E2E_PER_142', cat: 'Positive', prio: 'Critical', title: 'Submit Persona Details with all valid data (end to end)',
      data: 'Headline "Owner of a family-run retail business in Delhi"; Retail + Consumer Goods, Export; professional Yes 12 years; stakeholder Startups; stage Early Traction; address lines 1-3; website and LinkedIn https links; square PNG; business "Ravi Traders", India, PIN 110001, Delhi / New Delhi; role Proprietor',
      steps: ['Fill every mandatory and optional field with valid data', 'Upload a square PNG picture', 'Click "Submit"'],
      expected: 'Profile saved (2xx responses, no error); user moves on from onboarding (completion message / dashboard / profile) (BR-07-10: individual with all checks passing becomes Verified).',
      actual: `API: ${writes.join(', ') || 'none'}${serverErr ? '; server errors: ' + serverErr : ''}; URL: ${page.url()}; new text: ${after.slice(0, 6).join('; ') || 'none'}; field messages: ${errs.join('; ') || 'none'}.`,
      pass: okWrite && errs.length === 0, sev: 'Critical', mark: [S4.submit(page), box(S4.bizState(page)), box(S4.bizDistrict(page))], label: okWrite ? 'submitted' : 'Submit fails: HTTP 400',
    });
    const visible = !!toast.replace(/[\s|]/g, '') || errs.length > 0 || after.some((l) => /error|failed|invalid|could not|try again|something went wrong/i.test(l));
    await R(page, {
      id: 'TC_E2E_PER_147', cat: 'Negative', prio: 'High', title: 'When Submit is rejected by the server, the user is told what went wrong',
      data: 'Submit with all valid data; server answers HTTP 400', steps: ['Fill every field with valid data', 'Click "Submit"', 'Look for a message'],
      expected: 'A visible error message (toast or field message) explains the failure; the user is not left on an unchanged form.',
      actual: okWrite ? 'Submit succeeded, no error to show.' : `Server answered: ${writes.filter((w) => / [45]\d\d$/.test(w)).join(', ') || 'n/a'}; message shown on screen: ${visible ? 'yes' : 'none (form unchanged, no toast, no field message)'}.`,
      pass: okWrite || visible, sev: 'Major', mark: [S4.submit(page)], label: okWrite || visible ? 'error shown' : 'no error message',
    });
    await page.goto(URL_P4); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(4000);
    const hv = await S4.headline(page).inputValue().catch(() => '');
    const ov = await S4.org(page).inputValue().catch(() => '');
    const left = !page.url().includes('/register/');
    await R(page, {
      id: 'TC_E2E_PER_143', cat: 'Positive', prio: 'High', title: 'Submitted Persona Details are shown again when the page is reopened', data: '-', steps: ['Reopen /register/complete-profile?role=TradBizOwner'],
      expected: 'Saved headline and business name are shown (or the wizard redirects because onboarding is complete).', actual: `URL: ${page.url()}; headline "${hv}"; business "${ov}".`,
      pass: (hv === 'Owner of a family-run retail business in Delhi' && ov === 'Ravi Traders') || left, sev: 'Major', mark: [box(S4.headline(page)), box(S4.org(page))], label: hv ? 'saved values shown' : 'saved values not shown',
    });
  });
});

async function redTexts2(page, loc) {
  const el = loc.locator('xpath=ancestor::div[1]');
  return H.redTexts(el);
}

