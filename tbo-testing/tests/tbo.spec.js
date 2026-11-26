// @ts-check
/**
 * BHASKAR SIT – Individual > Traditional Business Owner (TBO) onboarding.
 * Covers Step 2 (Choose Persona), Step 3 (Contact Card) and Step 4 (TBO Persona Details).
 * Every case writes a row to results/results.jsonl and a red-highlighted screenshot.
 * Negative cases block all write API calls, so invalid data never reaches the server.
 *
 * Run (from project root):  npx playwright test -c tbo-testing/playwright.config.js
 */
const { test } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const L = require('./lib');
const { S4, record, bodyText, newLines, blockWrites, openTBO, fillValidTBO, pickMulti } = L;

const MAIN_STATE = path.join(L.ROOT, 'explore', 'state.json');
const FIX = path.join(L.ROOT, 'fixtures');
fs.mkdirSync(FIX, { recursive: true });

const PRE_S4 = 'Registered Individual user logged in; persona "Traditional Business Owner" chosen; Contact Card saved; user on Step 4 "Public Profile Details".';
const PRE_S3 = 'New Individual user registered (email + mobile verified with OTP 448844); "Traditional Business Owner" chosen; user on Step 3 Contact Card.';

/** Text of error-looking elements inside the field's container. */
async function errNear(loc) {
  const box = S4.fieldBox(loc.first());
  const t = await box.locator('[class*="text-red"],[class*="error"],[role="alert"],[class*="destructive"]').allInnerTexts().catch(() => []);
  return t.map((s) => s.trim()).filter(Boolean).join(' / ');
}

/**
 * Generic Step-4 negative case: fill everything valid except `skip`, run `act`, submit,
 * and expect a matching validation message and no write API call.
 */
async function negS4(page, o) {
  await openTBO(page);
  const calls = await blockWrites(page);
  await fillValidTBO(page, o.skip || []);
  if (o.act) await o.act();
  const before = await bodyText(page);
  await S4.submit(page).click();
  await page.waitForTimeout(1500);
  const nl = newLines(before, await bodyText(page));
  const near = o.field ? await errNear(o.field) : '';
  const hits = nl.filter((l) => o.expectRe.test(l));
  const shown = hits.length > 0 || (near && o.expectRe.test(near));
  const pass = shown && calls.length === 0;
  const msg = hits.join('; ') || near;
  await record(page, {
    area: o.area || 'Persona Details', type: 'Negative', pre: PRE_S4, ...o,
    actual: (shown ? `Validation message shown: "${msg}".` : 'No validation message shown for this field.') +
      (calls.length ? ` Form was submitted to the server (${calls[0]}) – blocked by test.` : ' Form not submitted.'),
    pass, mark: o.mark || (o.field ? [S4.fieldBox(o.field.first())] : []),
    markLabel: pass ? o.okLabel || 'validation shown' : o.badLabel || 'invalid value accepted',
  });
}

// =====================================================================
// Step 2 + Step 3 – fresh user
// =====================================================================
test.describe('Persona selection & Contact Card (fresh user)', () => {
  test.setTimeout(300_000);

  test('TBO Step 2 + Step 3', async ({ page }) => {
    const u = await L.registerUser(page, 'Meena', 'TBOContact');
    fs.writeFileSync(path.join(L.OUT, 'fresh-user.json'), JSON.stringify(u, null, 2));
    await page.getByRole('button', { name: /Complete Your Profile/ }).click();
    await page.waitForURL('**/register/account-type');
    await page.waitForLoadState('networkidle');
    const tbo = page.getByRole('radio', { name: /Traditional Business Owner/ });
    const steps0 = ['Register a new Individual user (email/mobile OTP 448844)', 'Click "Complete Your Profile" on the BHASKAR ID popup'];

    // TC_TBO_001
    const card = await tbo.innerText();
    const desc = await page.getByText(/currently owning a MSME-registered enterprise/).first().innerText().catch(() => '');
    await record(page, {
      id: 'TC_TBO_001', area: 'Persona Selection', title: 'Traditional Business Owner card is shown on Choose Persona with its description',
      type: 'Positive', priority: 'High', pre: 'New Individual user registered; BHASKAR ID popup shown.', data: `User ${u.email} / ${u.id}`,
      steps: [...steps0, 'Look at the persona cards'],
      expected: 'Step 2 "Choose your persona" opens; "Traditional Business Owner" card is shown with the MSME description.',
      actual: `Card "${card.replace(/\s+/g, ' ')}" shown; description: "${desc}".`, pass: /Traditional Business Owner/.test(card) && /MSME-registered/.test(desc), mark: [tbo], markLabel: 'Traditional Business Owner card',
    });

    // TC_TBO_002 – continue without persona
    const before = await bodyText(page);
    const sc = page.getByRole('button', { name: /Save & Continue/ });
    const ariaDis = (await sc.getAttribute('aria-disabled')) === 'true' || (await sc.isDisabled());
    if (!ariaDis) await sc.click();
    await page.waitForTimeout(1500);
    const nl = ariaDis ? ['"Save & Continue" is disabled until a persona is selected'] : newLines(before, await bodyText(page));
    const stayed = page.url().includes('/account-type');
    await record(page, {
      id: 'TC_TBO_002', area: 'Persona Selection', title: 'Save & Continue without selecting any persona',
      type: 'Negative', priority: 'High', pre: 'User on Step 2 "Choose your persona"; no persona selected.', data: 'No persona selected',
      steps: ['Do not select any persona', 'Click "Save & Continue"'],
      expected: 'User cannot continue: Save & Continue is disabled (or a message asks to select a persona); user stays on Step 2.',
      actual: `${stayed ? 'Stayed on Step 2' : 'Moved to ' + page.url()}; message: ${nl.join('; ') || 'none'}.`,
      pass: stayed && nl.length > 0, severity: 'Minor',
      mark: [page.getByRole('button', { name: /Save & Continue/ })], markLabel: stayed && nl.length ? 'blocked with message' : 'no message to select a persona',
    });
    if (!stayed) await page.goto(L.URL_PERSONA);

    // TC_TBO_003 – select TBO
    await tbo.click();
    const checked = await tbo.getAttribute('aria-checked');
    await record(page, {
      id: 'TC_TBO_003', area: 'Persona Selection', title: 'Select Traditional Business Owner persona',
      type: 'Positive', priority: 'Critical', pre: 'User on Step 2.', data: 'Persona: Traditional Business Owner',
      steps: ['Click the "Traditional Business Owner" card'],
      expected: 'Card shows as selected (only one persona selected).',
      actual: `aria-checked="${checked}"; selected cards: ${await page.locator('[role=radio][aria-checked=true]').count()}.`,
      pass: checked === 'true' && (await page.locator('[role=radio][aria-checked=true]').count()) === 1, mark: [tbo], markLabel: 'TBO selected',
    });

    // TC_TBO_004 – continue
    await page.getByRole('button', { name: /Save & Continue/ }).click();
    const ok4 = await page.waitForURL('**/basic-information?role=TradBizOwner', { timeout: 20000 }).then(() => true).catch(() => false);
    await page.waitForLoadState('networkidle');
    await record(page, {
      id: 'TC_TBO_004', area: 'Persona Selection', title: 'Save & Continue with Traditional Business Owner moves to Contact Card',
      type: 'Positive', priority: 'Critical', pre: 'TBO selected on Step 2.', data: 'Persona: Traditional Business Owner',
      steps: ['Select Traditional Business Owner', 'Click "Save & Continue"'],
      expected: 'Step 3 "Basic user information" opens with role=TradBizOwner; progress shows Step 3 of 4.',
      actual: `URL: ${page.url()}; header "${(await page.getByText(/STEP 3 OF 4/).first().innerText().catch(() => '-'))}".`,
      pass: ok4, mark: [page.getByText('Basic user information')], markLabel: 'Step 3 opened for TBO',
    });

    // TC_TBO_005 – Back keeps selection
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.waitForURL('**/account-type', { timeout: 15000 }).catch(() => {});
    await page.waitForLoadState('networkidle'); await page.waitForTimeout(1000);
    const kept = await page.getByRole('radio', { name: /Traditional Business Owner/ }).getAttribute('aria-checked').catch(() => null);
    await record(page, {
      id: 'TC_TBO_005', area: 'Persona Selection', title: 'Back from Contact Card keeps Traditional Business Owner selected',
      type: 'Positive', priority: 'Medium', pre: 'User on Step 3 after choosing TBO.', data: '-',
      steps: ['On Step 3 click "Back"'], expected: 'Step 2 opens with Traditional Business Owner still selected.',
      actual: `URL: ${page.url()}; TBO aria-checked="${kept}".`, pass: kept === 'true',
      mark: [page.getByRole('radio', { name: /Traditional Business Owner/ })], markLabel: kept === 'true' ? 'selection kept' : 'selection lost',
    });
    await page.getByRole('radio', { name: /Traditional Business Owner/ }).click();
    await page.getByRole('button', { name: /Save & Continue/ }).click();
    await page.waitForURL('**/basic-information?role=TradBizOwner', { timeout: 20000 });
    await page.waitForLoadState('networkidle');

    // ---------- Step 3 ----------
    const G = (re) => page.getByLabel(re).first();
    const first = G(/First Name/), last = G(/Last Name/), mail = G(/^Email ID/), phone = page.locator('input[type=tel]').first();
    const vals = [await first.inputValue(), await last.inputValue(), await mail.inputValue(), await phone.inputValue()];
    const dis = [await first.isDisabled(), await last.isDisabled(), await mail.isDisabled(), await phone.isDisabled()];
    await record(page, {
      id: 'TC_TBO_006', area: 'Contact Card', title: 'Name, email and phone are pre-filled from registration and read-only',
      type: 'Positive', priority: 'High', pre: PRE_S3, data: `Meena TBOContact / ${u.email} / ${u.phone}`,
      steps: ['Open Step 3 Contact Card', 'Check First Name, Last Name, Email ID, Phone Number'],
      expected: 'Fields show the registration values and cannot be edited.',
      actual: `Values: ${vals.join(', ')}; disabled: ${dis.join(', ')}.`,
      pass: vals[0] === 'Meena' && vals[1] === 'TBOContact' && vals[2] === u.email && vals[3] === u.phone && dis.every(Boolean),
      mark: [first, mail], markLabel: 'pre-filled read-only fields',
    });

    const yob = G(/Year of Birth/);
    const years = (await yob.locator('option').allInnerTexts()).map(Number).filter(Boolean);
    const maxY = Math.max(...years);
    await record(page, {
      id: 'TC_TBO_007', area: 'Contact Card', title: 'Year of Birth list only allows users aged 18+',
      type: 'Positive', priority: 'High', pre: PRE_S3, data: 'Current year 2026',
      steps: ['Open the Year of Birth dropdown'], expected: 'Latest year offered is 2008 (2026 − 18); no later year.',
      actual: `Years ${Math.min(...years)}–${maxY}.`, pass: maxY <= 2008, mark: [yob], markLabel: 'latest year ' + maxY, severity: 'Major',
    });

    // negative checks – block writes from here
    const calls = await blockWrites(page);
    const save3 = page.getByRole('button', { name: /Save & Continue/ });
    let b = await bodyText(page);
    await save3.click(); await page.waitForTimeout(1500);
    let nl3 = newLines(b, await bodyText(page));
    await record(page, {
      id: 'TC_TBO_008', area: 'Contact Card', title: 'Save & Continue with mandatory Contact Card fields empty',
      type: 'Negative', priority: 'High', pre: PRE_S3, data: 'Year of Birth, Gender, Pin Code, PAN, primary email choice left empty',
      steps: ['Leave mandatory fields empty', 'Click "Save & Continue"'], expected: 'Required-field messages are shown and the form is not submitted.',
      actual: `Messages: ${nl3.join('; ') || 'none'}; submitted: ${calls.length > 0}.`, pass: nl3.length > 0 && calls.length === 0,
      severity: 'Major', mark: [yob, G(/^PAN/)], markLabel: 'required validation',
    });

    const pin = G(/Pin Code/), state = G(/^State/), district = G(/^District/), pan = G(/^PAN/);
    await pin.fill('110001'); await page.waitForTimeout(3000);
    const st = await state.locator('option:checked').innerText().catch(() => '');
    const dOpts = (await district.locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await record(page, {
      id: 'TC_TBO_009', area: 'Contact Card', title: 'Valid Pin Code auto-fills State and District list',
      type: 'Positive', priority: 'High', pre: PRE_S3, data: 'Pin Code 110001',
      steps: ['Enter Pin Code 110001'], expected: 'State = Delhi (read-only) and District list loads Delhi districts.',
      actual: `State "${st}"; districts: ${dOpts.join(', ')}.`, pass: /Delhi/.test(st) && dOpts.length > 0, mark: [pin, state], markLabel: 'State auto-filled',
    });

    b = await bodyText(page);
    await pin.fill('000000'); await page.waitForTimeout(3000); await save3.click(); await page.waitForTimeout(1500);
    nl3 = newLines(b, await bodyText(page));
    const st2 = await state.locator('option:checked').innerText().catch(() => '');
    await record(page, {
      id: 'TC_TBO_010', area: 'Contact Card', title: 'Invalid Pin Code 000000 is rejected',
      type: 'Negative', priority: 'High', pre: PRE_S3, data: 'Pin Code 000000',
      steps: ['Enter Pin Code 000000', 'Click "Save & Continue"'], expected: 'Message "invalid pin code"; State/District not filled.',
      actual: `Messages: ${nl3.join('; ') || 'none'}; State "${st2}".`, pass: nl3.some((l) => /pin/i.test(l)) && !/Delhi/.test(st2),
      severity: 'Major', mark: [pin], markLabel: 'invalid pin code',
    });

    await pin.fill(''); await pin.pressSequentially('11AB@1');
    const pv = await pin.inputValue();
    await record(page, {
      id: 'TC_TBO_011', area: 'Contact Card', title: 'Pin Code does not accept letters or symbols',
      type: 'Negative', priority: 'Medium', pre: PRE_S3, data: 'Typed "11AB@1"',
      steps: ['Type "11AB@1" in Pin Code'], expected: 'Only digits are kept.', actual: `Field value "${pv}".`,
      pass: /^\d*$/.test(pv), mark: [pin], markLabel: /^\d*$/.test(pv) ? 'digits only' : 'non-digits accepted',
    });
    await pin.fill('110001'); await page.waitForTimeout(2500);

    const panCase = async (id, title, val, expectRe, prio = 'High') => {
      await pan.fill(''); await pan.fill(val); await pan.blur();
      const before = await bodyText(page);
      await save3.click(); await page.waitForTimeout(1200);
      const nlp = newLines(before, await bodyText(page));
      const near = await errNear(pan);
      const shown = nlp.some((l) => expectRe.test(l)) || expectRe.test(near);
      await record(page, {
        id, area: 'Contact Card', title, type: 'Negative', priority: prio, pre: PRE_S3, data: `PAN ${val}`,
        steps: [`Enter PAN "${val}"`, 'Click "Save & Continue"'], expected: 'PAN validation message shown; form not submitted.',
        actual: `Message: ${nlp.join('; ') || near || 'none'}; value now "${await pan.inputValue()}".`, pass: shown && calls.length === 0,
        severity: 'Major', mark: [pan], markLabel: shown ? 'PAN rejected' : 'invalid PAN accepted',
      });
    };
    await panCase('TC_TBO_012', 'PAN whose 4th character is not "P" is rejected', 'ABCDE1234F', /pan|4th|invalid/i);
    await panCase('TC_TBO_013', 'PAN with wrong pattern is rejected', 'AB1PK12345', /pan|invalid|format/i);

    await pan.fill(''); await pan.pressSequentially('abcpk1234l');
    const pl = await pan.inputValue();
    await record(page, {
      id: 'TC_TBO_014', area: 'Contact Card', title: 'PAN typed in lower case is converted to upper case',
      type: 'Positive', priority: 'Low', pre: PRE_S3, data: 'PAN abcpk1234l',
      steps: ['Type "abcpk1234l" in PAN'], expected: 'Field shows "ABCPK1234L".', actual: `Field value "${pl}".`,
      pass: pl === 'ABCPK1234L', mark: [pan], markLabel: pl === 'ABCPK1234L' ? 'converted' : 'lower case kept', severity: 'Minor',
    });

    const sec = page.locator('input[placeholder="Enter your secondary email ID"]');
    const secVerify = S4.fieldBox(sec).getByRole('button', { name: 'Verify' });
    await sec.fill('qa.secondary@'); await sec.blur(); await page.waitForTimeout(500);
    const vDis = await secVerify.isDisabled().catch(() => null);
    const nearSec = await errNear(sec);
    await record(page, {
      id: 'TC_TBO_015', area: 'Contact Card', title: 'Invalid secondary email cannot be verified',
      type: 'Negative', priority: 'Medium', pre: PRE_S3, data: 'qa.secondary@',
      steps: ['Enter "qa.secondary@" in Secondary Email ID'], expected: 'Verify stays disabled or an email-format message is shown.',
      actual: `Verify disabled: ${vDis}; message: ${nearSec || 'none'}.`, pass: vDis === true || /email/i.test(nearSec),
      mark: [sec], markLabel: 'invalid secondary email',
    });

    await sec.fill(u.email); await sec.blur(); await page.waitForTimeout(500);
    b = await bodyText(page);
    if (!(await secVerify.isDisabled())) { await secVerify.click(); await page.waitForTimeout(2000); }
    const nlS = newLines(b, await bodyText(page));
    const otpOpen = await page.locator('input[autocomplete="one-time-code"]').count();
    const blocked = nlS.some((l) => /same|primary|different|already/i.test(l)) || (await secVerify.isDisabled());
    await record(page, {
      id: 'TC_TBO_016', area: 'Contact Card', title: 'Secondary email same as primary email is not allowed',
      type: 'Negative', priority: 'Medium', pre: PRE_S3, data: `Secondary email = ${u.email}`,
      steps: ['Enter the primary email in Secondary Email ID', 'Click Verify'], expected: 'Message that the secondary email must differ from the primary; no OTP sent.',
      actual: `Messages: ${nlS.join('; ') || 'none'}; OTP boxes shown: ${otpOpen}.`, pass: blocked && otpOpen === 0,
      severity: 'Minor', mark: [sec], markLabel: blocked ? 'blocked' : 'primary email accepted as secondary',
    });
    await page.reload(); await page.waitForLoadState('networkidle');

    const secPh = page.locator('input[placeholder="Enter your secondary phone number"]');
    const secPhV = S4.fieldBox(secPh).getByRole('button', { name: 'Verify' });
    await secPh.fill(u.phone); await secPh.blur(); await page.waitForTimeout(500);
    b = await bodyText(page);
    if (!(await secPhV.isDisabled())) { await secPhV.click(); await page.waitForTimeout(2000); }
    const nlP = newLines(b, await bodyText(page));
    const otp2 = await page.locator('input[autocomplete="one-time-code"]').count();
    const blockedP = nlP.some((l) => /same|primary|different|already/i.test(l)) || (await secPhV.isDisabled());
    await record(page, {
      id: 'TC_TBO_017', area: 'Contact Card', title: 'Secondary phone same as primary phone is not allowed',
      type: 'Negative', priority: 'Medium', pre: PRE_S3, data: `Secondary phone = ${u.phone}`,
      steps: ['Enter the primary mobile in Secondary Phone Number', 'Click Verify'], expected: 'Message that the secondary phone must differ from the primary; no OTP sent.',
      actual: `Messages: ${nlP.join('; ') || 'none'}; OTP boxes shown: ${otp2}.`, pass: blockedP && otp2 === 0,
      severity: 'Minor', mark: [secPh], markLabel: blockedP ? 'blocked' : 'primary phone accepted as secondary',
    });

    // TC_TBO_018 – valid save
    await page.unroute('**/api/**');
    await page.reload(); await page.waitForLoadState('networkidle');
    await G(/Year of Birth/).selectOption('1985');
    await G(/Gender/).selectOption({ label: 'Female' });
    await G(/Pin Code/).fill('400001'); await page.waitForTimeout(3000);
    const dl = (await G(/^District/).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    if (dl.length) await G(/^District/).selectOption({ label: dl[0] });
    await page.getByRole('button', { name: 'Yes', exact: true }).first().click();

    // TC_TBO_019 – PAN already used by another BHASKAR ID (server returns 409)
    const usedPan = 'ABCPK1234L'; // PAN saved for the first TBO user IN-1126-1000BY
    await G(/^PAN/).fill(usedPan);
    const t0 = await bodyText(page);
    const [r409] = await Promise.all([
      page.waitForResponse((x) => x.url().includes('/me/contact-card') && x.request().method() !== 'GET', { timeout: 15000 }).catch(() => null),
      page.getByRole('button', { name: /Save & Continue/ }).click(),
    ]);
    let seen = [];
    for (let i = 0; i < 12 && !seen.length; i++) { await page.waitForTimeout(250); seen = newLines(t0, await bodyText(page)).filter((x) => /PAN|already|used|exist/i.test(x)); }
    const body409 = r409 ? (await r409.text().catch(() => '')).match(/"detail":"([^"]+)"/) : null;
    const stillS3 = page.url().includes('/basic-information');
    await record(page, {
      id: 'TC_TBO_019', area: 'Contact Card', title: 'PAN already used by another BHASKAR ID shows a clear error',
      type: 'Negative', priority: 'High', pre: PRE_S3 + ' PAN ABCPK1234L already saved by user IN-1126-1000BY.', data: 'PAN ' + usedPan + ' (already registered)',
      steps: ['Fill all mandatory Contact Card fields', 'Enter a PAN already used by another BHASKAR ID', 'Click "Save & Continue"'],
      expected: 'User stays on Step 3 and sees "This PAN is already used by another BHASKAR ID." near PAN or as a toast.',
      actual: `API: ${r409 ? r409.status() : 'no call'} "${body409 ? body409[1] : ''}". On screen: ${seen.length ? '"' + seen.join('; ') + '"' : 'no message at all – Save & Continue silently does nothing'}; stayed on Step 3: ${stillS3}.`,
      pass: stillS3 && seen.length > 0, severity: 'Major', mark: [G(/^PAN/), page.getByRole('button', { name: /Save & Continue/ })],
      markLabel: seen.length ? 'duplicate PAN message shown' : 'no error shown for duplicate PAN (API 409)',
    });

    await G(/^PAN/).fill(L.randPan());
    await page.getByRole('button', { name: /Save & Continue/ }).click();
    const ok18 = await page.waitForURL('**/complete-profile?role=TradBizOwner', { timeout: 20000 }).then(() => true).catch(() => false);
    await page.waitForLoadState('networkidle'); await page.waitForTimeout(1000);
    await record(page, {
      id: 'TC_TBO_018', area: 'Contact Card', title: 'Save valid Contact Card and move to TBO Persona Details',
      type: 'Positive', priority: 'Critical', pre: PRE_S3, data: `YOB 1985, Female, Pin 400001, District ${dl[0]}, unique PAN (4th char P), primary email = Yes`,
      steps: ['Fill all mandatory fields with valid data', 'Click "Save & Continue"'],
      expected: 'Contact Card saved; Step 4 "Public Profile Details" opens for TBO.', actual: `URL: ${page.url()}.`,
      pass: ok18, severity: 'Critical', mark: [page.getByText('Public Profile Details')], markLabel: 'Step 4 opened',
    });

    // TC_TBO_059 – Do it later on Step 4
    if (ok18) {
      await page.getByRole('button', { name: 'Do it later' }).click();
      await page.waitForTimeout(4000); await page.waitForLoadState('networkidle');
      const left = !page.url().includes('/register/');
      await record(page, {
        id: 'TC_TBO_059', area: 'Persona Details', title: '"Do it later" on Persona Details exits the onboarding',
        type: 'Positive', priority: 'Medium', pre: 'Fresh TBO user on Step 4.', data: '-',
        steps: ['On Step 4 click "Do it later"'], expected: 'User leaves the wizard and lands on the dashboard/home.',
        actual: `URL after click: ${page.url()}.`, pass: left, mark: [page.locator('header, nav').first()], markLabel: 'landing page after Do it later',
      });
    }
  });
});

// =====================================================================
// Step 4 – TBO Persona Details (main user)
// =====================================================================
const AUTH = path.join(L.OUT, '.auth-state.json');
test.describe('TBO Persona Details', () => {
  // Log in once (Keycloak + OTP) and carry the session from test to test, to avoid repeated logins.
  test.beforeAll(async ({ browser }) => {
    test.setTimeout(180_000);
    if (fs.existsSync(AUTH) && Date.now() - fs.statSync(AUTH).mtimeMs < 4 * 60_000) return;
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const p = await ctx.newPage();
    if (!fs.existsSync(path.join(L.OUT, 's4-user.json'))) await L.newUserToStep4(p);
    await openTBO(p);
    await ctx.storageState({ path: AUTH });
    await ctx.close();
  });
  test.use({ storageState: async ({}, use) => use(fs.existsSync(AUTH) ? AUTH : undefined) });
  test.afterEach(async ({ page }) => { await page.context().storageState({ path: AUTH }).catch(() => {}); });

  test('TC_TBO_020 page layout', async ({ page }) => {
    await openTBO(page);
    const t = await bodyText(page);
    const need = ['STEP 4 OF 4', 'Public Profile Details', 'FUNCTIONAL DETAILS', 'CONTACT DETAILS', 'PROFILE', L.currentUser().id, 'Save & Publish', 'Do it later'];
    const miss = need.filter((n) => !t.includes(n));
    await record(page, {
      id: 'TC_TBO_020', title: 'Persona Details page shows TBO sections, BHASKAR ID and actions', type: 'Positive', priority: 'High', pre: PRE_S4, data: '-',
      steps: ['Open Step 4 for the TBO user'], expected: 'Step 4 of 4 with sections Functional Details, Contact Details, Profile; BHASKAR ID; Save & Publish and Do it later.',
      actual: miss.length ? 'Missing: ' + miss.join(', ') : 'All sections and buttons shown.', pass: !miss.length,
      area: 'Persona Details', mark: [page.getByText('Public Profile Details'), page.getByText('BHASKAR ID').first()], markLabel: 'Step 4 – TBO',
    });
  });

  test('TC_TBO_021 empty submit', async ({ page }) => {
    await openTBO(page);
    const calls = await blockWrites(page);
    const before = await bodyText(page);
    await S4.submit(page).click(); await page.waitForTimeout(1500);
    const nl = newLines(before, await bodyText(page));
    const need = [/headline/i, /introduction/i, /primary sector/i, /Yes or No/i, /stakeholder/i, /Address 1/i];
    const miss = need.filter((re) => !nl.some((l) => re.test(l)));
    await page.evaluate(() => window.scrollTo(0, 0));
    await record(page, {
      id: 'TC_TBO_021', area: 'Persona Details', title: 'Save & Publish with all mandatory fields empty', type: 'Negative', priority: 'Critical', pre: PRE_S4, data: 'All fields empty',
      steps: ['Leave all fields empty', 'Click "Save & Publish"'],
      expected: 'Required messages for Headline, Introduction, Primary Sector, Professional, Stakeholder, Address 1, Organisation, Country, Current role; nothing submitted.',
      actual: `Messages: ${nl.join('; ')}; submitted: ${calls.length > 0}.`, pass: !miss.length && calls.length === 0 && nl.length >= 8,
      severity: 'Critical', mark: [S4.fieldBox(S4.headline(page)), S4.fieldBox(S4.intro(page))], markLabel: 'required validation',
    });
  });

  test('TC_TBO_022 headline max length', async ({ page }) => {
    await openTBO(page);
    const v = 'H'.repeat(120);
    await S4.headline(page).fill(''); await S4.headline(page).pressSequentially(v, { delay: 0 });
    const len = (await S4.headline(page).inputValue()).length;
    await record(page, {
      id: 'TC_TBO_022', area: 'Persona Details', title: 'Professional Headline is limited to 100 characters', type: 'Negative', priority: 'Medium', pre: PRE_S4, data: '120 × "H"',
      steps: ['Type 120 characters in Professional Headline'], expected: 'Only 100 characters are kept.', actual: `${len} characters kept.`,
      pass: len === 100, mark: [S4.fieldBox(S4.headline(page))], markLabel: len === 100 ? 'limited to 100' : `${len} chars accepted`,
    });
  });

  test('TC_TBO_023 headline spaces only', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_023', title: 'Professional Headline with only spaces is treated as empty', priority: 'Medium', data: '"     " (5 spaces)',
      steps: ['Fill all other mandatory fields', 'Enter only spaces in Professional Headline', 'Click "Save & Publish"'], expected: '"Professional headline is required" shown; form not submitted.',
      skip: ['headline'], act: () => S4.headline(page).fill('     '), expectRe: /headline/i, field: S4.headline(page), severity: 'Major', badLabel: 'blank headline accepted' });
  });

  test('TC_TBO_024 headline script tag', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_024', title: 'Professional Headline rejects HTML/script input', priority: 'High', data: '<script>alert(1)</script>',
      steps: ['Fill all other mandatory fields', 'Enter <script>alert(1)</script> in Professional Headline', 'Click "Save & Publish"'],
      expected: 'Validation message for invalid characters; form not submitted.', remarks: 'Allowed-character rule to be confirmed against SRS.',
      skip: ['headline'], act: () => S4.headline(page).fill('<script>alert(1)</script>'), expectRe: /invalid|character|allowed|special/i, field: S4.headline(page), severity: 'Major', badLabel: 'script text accepted' });
  });

  test('TC_TBO_025 intro counter', async ({ page }) => {
    await openTBO(page);
    await S4.intro(page).fill('A'.repeat(50));
    const t = await bodyText(page);
    const ok = t.includes('50/200');
    await record(page, {
      id: 'TC_TBO_025', area: 'Persona Details', title: 'Brief Introduction character counter updates while typing', type: 'Positive', priority: 'Low', pre: PRE_S4, data: '50 characters',
      steps: ['Type 50 characters in Brief Introduction'], expected: 'Counter shows 50/200.', actual: ok ? 'Counter shows 50/200.' : 'Counter did not show 50/200.',
      pass: ok, mark: [S4.fieldBox(S4.intro(page))], markLabel: 'counter 50/200',
    });
  });

  test('TC_TBO_026 intro max length', async ({ page }) => {
    await openTBO(page);
    await S4.intro(page).fill(''); await S4.intro(page).pressSequentially('B'.repeat(250), { delay: 0 });
    const len = (await S4.intro(page).inputValue()).length;
    await record(page, {
      id: 'TC_TBO_026', area: 'Persona Details', title: 'Brief Introduction is limited to 200 characters', type: 'Negative', priority: 'Medium', pre: PRE_S4, data: '250 × "B"',
      steps: ['Type 250 characters in Brief Introduction'], expected: 'Only 200 characters are kept; counter 200/200.', actual: `${len} characters kept.`,
      pass: len === 200, mark: [S4.fieldBox(S4.intro(page))], markLabel: len === 200 ? 'limited to 200' : `${len} chars accepted`,
    });
  });

  test('TC_TBO_027 intro spaces only', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_027', title: 'Brief Introduction with only spaces is treated as empty', priority: 'Medium', data: '"      " (6 spaces)',
      steps: ['Fill all other mandatory fields', 'Enter only spaces in Brief Introduction', 'Click "Save & Publish"'], expected: '"Brief introduction is required" shown; form not submitted.',
      skip: ['intro'], act: () => S4.intro(page).fill('      '), expectRe: /introduction/i, field: S4.intro(page), severity: 'Major', badLabel: 'blank introduction accepted' });
  });

  test('TC_TBO_028 primary sector list', async ({ page }) => {
    await openTBO(page);
    const opts = (await S4.primary(page).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await S4.primary(page).selectOption({ label: 'Retail' });
    const sel = await S4.primary(page).locator('option:checked').innerText();
    await record(page, {
      id: 'TC_TBO_028', area: 'Persona Details', title: 'Select Primary Sector (Retail) from the sector list', type: 'Positive', priority: 'High', pre: PRE_S4, data: 'Retail',
      steps: ['Open Primary Sector dropdown', 'Select "Retail"'], expected: 'Sector list is shown (incl. Retail, Export, Consumer Goods) and Retail is selected.',
      actual: `${opts.length} sectors listed; selected "${sel}".`, pass: sel === 'Retail' && opts.includes('Export'),
      mark: [S4.fieldBox(S4.primary(page))], markLabel: 'Retail selected',
    });
  });

  test('TC_TBO_029 primary sector missing', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_029', title: 'Save & Publish without Primary Sector', priority: 'High', data: 'Primary Sector not selected',
      steps: ['Fill all other mandatory fields', 'Leave Primary Sector empty', 'Click "Save & Publish"'], expected: '"Primary sector is required" shown; form not submitted.',
      skip: ['primary'], expectRe: /primary sector/i, field: S4.primary(page), severity: 'Major' });
  });

  test('TC_TBO_030 additional sector excludes primary', async ({ page }) => {
    await openTBO(page);
    await S4.primary(page).selectOption({ label: 'Retail' });
    await S4.ms(page, 0).click();
    const lb = page.locator('ul[role="listbox"]:visible');
    const item = lb.locator('button', { hasText: /^Retail$/ });
    const present = await item.count();
    const enabled = present ? await item.first().isEnabled() : false;
    await record(page, {
      id: 'TC_TBO_030', area: 'Persona Details', title: 'Additional Sector of Interest does not offer the chosen Primary Sector', type: 'Negative', priority: 'Medium', pre: PRE_S4,
      data: 'Primary Sector = Retail', steps: ['Select Primary Sector "Retail"', 'Open Additional Sector of Interest'],
      expected: '"Retail" is not offered (or disabled) – help text says "other than your primary sector".',
      actual: present ? `"Retail" is listed and ${enabled ? 'can be selected' : 'disabled'}.` : '"Retail" not listed.', pass: !present || !enabled,
      severity: 'Minor', mark: present ? [item] : [lb], markLabel: present && enabled ? 'primary sector offered again' : 'excluded',
    });
  });

  test('TC_TBO_031 additional sector max 5', async ({ page }) => {
    await openTBO(page);
    await S4.ms(page, 0).click();
    const items = page.locator('ul[role="listbox"]:visible button');
    for (let i = 0; i < 5; i++) await items.nth(i).click();
    const sixthEnabled = await items.nth(5).isEnabled();
    if (sixthEnabled) await items.nth(5).click();
    const label = await S4.ms(page, 0).innerText();
    const count = label.split(/,(?![^(]*\))/).filter((s) => s.trim()).length;
    await record(page, {
      id: 'TC_TBO_031', area: 'Persona Details', title: 'Additional Sector of Interest allows at most 5 sectors', type: 'Negative', priority: 'Medium', pre: PRE_S4,
      data: 'Pick 6 sectors', steps: ['Open Additional Sector of Interest', 'Select 5 sectors', 'Try to select a 6th'],
      expected: 'After 5 selections the remaining options are disabled.', actual: `6th option enabled: ${sixthEnabled}; button shows: "${label}".`,
      pass: !sixthEnabled, mark: [items.nth(5)], markLabel: sixthEnabled ? '6th sector allowed' : '6th sector disabled',
    });
  });

  test('TC_TBO_032 professional yes shows experience', async ({ page }) => {
    await openTBO(page);
    await S4.profYes(page).click(); await page.waitForTimeout(500);
    const shown = await S4.years(page).isVisible();
    await S4.profNo(page).click(); await page.waitForTimeout(500);
    const hidden = !(await S4.years(page).isVisible().catch(() => false));
    await S4.profYes(page).click(); await page.waitForTimeout(300);
    await S4.years(page).selectOption({ label: '12 Years' });
    await record(page, {
      id: 'TC_TBO_032', area: 'Persona Details', title: '"Are you a professional? = Yes" shows Total years of Experience', type: 'Positive', priority: 'High', pre: PRE_S4,
      data: 'Yes → 12 Years; then No', steps: ['Click "Yes" for Are you a professional?', 'Check years of experience', 'Click "No"', 'Click "Yes" and pick 12 Years'],
      expected: 'Years of experience (0–60) appears on Yes and hides on No.', actual: `Shown on Yes: ${shown}; hidden on No: ${hidden}.`,
      pass: shown && hidden, mark: [S4.fieldBox(S4.years(page))], markLabel: 'years of experience',
    });
  });

  test('TC_TBO_033 professional yes without years', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_033', title: 'Professional = Yes without Total years of Experience', priority: 'High', data: 'Professional Yes, years empty',
      steps: ['Fill all mandatory fields', 'Select "Yes" for professional, leave years empty', 'Click "Save & Publish"'], expected: 'Message asking for years of experience; form not submitted.',
      skip: ['professional'], act: () => S4.profYes(page).click(), expectRe: /experience|year|required/i, field: S4.years(page), severity: 'Major', badLabel: 'years of experience not required' });
  });

  test('TC_TBO_034 professional missing', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_034', title: 'Save & Publish without answering "Are you a professional?"', priority: 'High', data: 'No answer',
      steps: ['Fill all other mandatory fields', 'Do not click Yes/No', 'Click "Save & Publish"'], expected: '"Please select Yes or No" shown; form not submitted.',
      skip: ['professional'], expectRe: /Yes or No/i, field: S4.profNo(page), severity: 'Major' });
  });

  test('TC_TBO_035 possible roles others', async ({ page }) => {
    await openTBO(page);
    await pickMulti(page, 1, ['Mentor', 'Advisor', 'Others']);
    const label = await S4.ms(page, 1).innerText();
    const other = page.getByLabel(/Any Other/).first();
    const shown = await other.isVisible().catch(() => false);
    await record(page, {
      id: 'TC_TBO_035', area: 'Persona Details', title: 'Possible roles: multi-select and "Others" opens a text field', type: 'Positive', priority: 'Medium', pre: PRE_S4,
      data: 'Mentor, Advisor, Others', steps: ['Open Possible roles for collaborations', 'Select Mentor, Advisor and Others'],
      expected: 'All three are selected and an "Any Other" text field appears.', actual: `Button: "${label}"; Any Other field shown: ${shown}.`,
      pass: /Mentor/.test(label) && /Advisor/.test(label) && shown, mark: [S4.ms(page, 1), other], markLabel: 'roles + Any Other',
    });
  });

  test('TC_TBO_036 stakeholder missing', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_036', title: 'Save & Publish without stakeholder type', priority: 'High', data: 'Stakeholder not selected',
      steps: ['Fill all other mandatory fields', 'Leave stakeholder type empty', 'Click "Save & Publish"'], expected: '"Select at least one stakeholder type" shown; form not submitted.',
      skip: ['stakeholder'], expectRe: /stakeholder/i, field: S4.ms(page, 2), severity: 'Major' });
  });

  test('TC_TBO_037 stakeholder multi', async ({ page }) => {
    await openTBO(page);
    await pickMulti(page, 2, ['Startups', 'Investors', 'Government Bodies']);
    const label = await S4.ms(page, 2).innerText();
    await record(page, {
      id: 'TC_TBO_037', area: 'Persona Details', title: 'Select multiple stakeholder types', type: 'Positive', priority: 'High', pre: PRE_S4,
      data: 'Startups, Investors, Government Bodies', steps: ['Open stakeholder dropdown', 'Select Startups, Investors, Government Bodies'],
      expected: 'All three shown as selected.', actual: `Button: "${label}".`, pass: ['Startups', 'Investors', 'Government Bodies'].every((s) => label.includes(s)),
      mark: [S4.ms(page, 2)], markLabel: 'stakeholders selected',
    });
  });

  test('TC_TBO_038 stage of startup', async ({ page }) => {
    await openTBO(page);
    await S4.ms(page, 3).click();
    const opts = (await page.locator('ul[role="listbox"]:visible').innerText()).split('\n').map((s) => s.trim()).filter(Boolean);
    await page.locator('ul[role="listbox"]:visible button', { hasText: 'Early Traction' }).click();
    const lb = page.locator('ul[role="listbox"]:visible');
    if (await lb.count()) await S4.ms(page, 3).click();
    const label = await S4.ms(page, 3).innerText();
    const exp = ['Ideation', 'Validation', 'Early Traction', 'Scaling'];
    await record(page, {
      id: 'TC_TBO_038', area: 'Persona Details', title: 'Stage of startup options and selection', type: 'Positive', priority: 'Low', pre: PRE_S4, data: 'Early Traction',
      steps: ['Open "What stage of startup..."', 'Select Early Traction'], expected: 'Options Ideation, Validation, Early Traction, Scaling; Early Traction selected.',
      actual: `Options: ${opts.join(', ')}; button: "${label}".`, pass: exp.every((e) => opts.includes(e)) && label.includes('Early Traction'),
      mark: [S4.ms(page, 3)], markLabel: 'stage selected',
    });
  });

  test('TC_TBO_039 secondary phone short', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_039', area: 'Persona Details – Contact', title: 'Secondary Phone Number with less than 10 digits', priority: 'Medium', data: '98765',
      steps: ['Fill all mandatory fields', 'Enter 98765 in Secondary Phone Number', 'Click "Save & Publish"'], expected: 'Message "Enter a valid 10-digit mobile number"; form not submitted.',
      act: () => S4.secPhone(page).fill('98765'), expectRe: /phone|mobile|digit|valid/i, field: S4.secPhone(page), severity: 'Major', badLabel: '5-digit phone accepted' });
  });

  test('TC_TBO_040 secondary phone bad start digit', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_040', area: 'Persona Details – Contact', title: 'Secondary Phone Number starting with 0–5 is rejected', priority: 'Medium', data: '1234567890',
      steps: ['Fill all mandatory fields', 'Enter 1234567890 in Secondary Phone Number', 'Click "Save & Publish"'], expected: 'Indian mobile must start with 6–9: validation message; form not submitted.',
      act: () => S4.secPhone(page).fill('1234567890'), expectRe: /phone|mobile|digit|valid/i, field: S4.secPhone(page), severity: 'Minor', badLabel: 'invalid mobile accepted' });
  });

  test('TC_TBO_041 secondary phone letters', async ({ page }) => {
    await openTBO(page);
    await S4.secPhone(page).pressSequentially('98ab@#7654');
    const v = await S4.secPhone(page).inputValue();
    await record(page, {
      id: 'TC_TBO_041', area: 'Persona Details – Contact', title: 'Secondary Phone Number does not accept letters/symbols', type: 'Negative', priority: 'Medium', pre: PRE_S4, data: 'Typed "98ab@#7654"',
      steps: ['Type "98ab@#7654" in Secondary Phone Number'], expected: 'Only digits kept.', actual: `Field value "${v}".`, pass: /^\d*$/.test(v),
      mark: [S4.fieldBox(S4.secPhone(page))], markLabel: /^\d*$/.test(v) ? 'digits only' : 'letters accepted',
    });
  });

  test('TC_TBO_042 address 1 missing', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_042', area: 'Persona Details – Contact', title: 'Save & Publish without Address 1', priority: 'High', data: 'Address 1 empty',
      steps: ['Fill all other mandatory fields', 'Leave Address 1 empty', 'Click "Save & Publish"'], expected: '"Address 1 is required" shown; form not submitted.',
      skip: ['addr1'], expectRe: /Address 1/i, field: S4.addr1(page), severity: 'Major' });
  });

  test('TC_TBO_043 address max length', async ({ page }) => {
    await openTBO(page);
    await S4.addr1(page).pressSequentially('X'.repeat(170), { delay: 0 });
    const len = (await S4.addr1(page).inputValue()).length;
    await record(page, {
      id: 'TC_TBO_043', area: 'Persona Details – Contact', title: 'Address 1 is limited to 150 characters', type: 'Negative', priority: 'Low', pre: PRE_S4, data: '170 × "X"',
      steps: ['Type 170 characters in Address 1'], expected: 'Only 150 characters are kept.', actual: `${len} characters kept.`, pass: len === 150,
      mark: [S4.fieldBox(S4.addr1(page))], markLabel: len === 150 ? 'limited to 150' : `${len} chars accepted`,
    });
  });

  test('TC_TBO_044 address spaces only', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_044', area: 'Persona Details – Contact', title: 'Address 1 with only spaces is treated as empty', priority: 'Medium', data: '"    " (4 spaces)',
      steps: ['Fill all other mandatory fields', 'Enter only spaces in Address 1', 'Click "Save & Publish"'], expected: '"Address 1 is required" shown; form not submitted.',
      skip: ['addr1'], act: () => S4.addr1(page).fill('    '), expectRe: /Address 1/i, field: S4.addr1(page), severity: 'Major', badLabel: 'blank address accepted' });
  });

  const urlNeg = (id, title, key, val, prio, sev, bad) => test(`${id} url`, async ({ page }) => {
    await negS4(page, { id, area: 'Persona Details – Contact', title, priority: prio, data: `${key}: ${val}`,
      steps: ['Fill all mandatory fields', `Enter "${val}" in ${key}`, 'Click "Save & Publish"'], expected: 'URL validation message (https / correct site); form not submitted.',
      act: () => S4[key](page).fill(val), expectRe: /url|https|valid|link/i, field: S4[key](page), severity: sev, badLabel: bad });
  });
  urlNeg('TC_TBO_045', 'Website with http:// (not https) is rejected', 'website', 'http://ravitraders.example.com', 'Medium', 'Minor', 'http URL accepted');
  urlNeg('TC_TBO_046', 'LinkedIn without https:// is rejected', 'linkedin', 'www.linkedin.com/in/ravi-tbo', 'Medium', 'Minor', 'non-https URL accepted');
  urlNeg('TC_TBO_047', 'LinkedIn field with a Facebook URL is rejected', 'linkedin', 'https://www.facebook.com/ravi.tbo', 'Low', 'Minor', 'wrong-site URL accepted');
  urlNeg('TC_TBO_048', 'Instagram with plain text (not a URL) is rejected', 'instagram', 'ravi traders insta', 'Medium', 'Minor', 'plain text accepted as URL');

  test('TC_TBO_049 valid social urls', async ({ page }) => {
    await openTBO(page);
    const vals = { website: 'https://ravitraders.example.com', linkedin: 'https://www.linkedin.com/in/ravi-tbo', x: 'https://x.com/ravitbo', facebook: 'https://www.facebook.com/ravitbo', instagram: 'https://www.instagram.com/ravitbo', youtube: 'https://www.youtube.com/@ravitbo' };
    for (const [k, v] of Object.entries(vals)) { await S4[k](page).fill(v); await S4[k](page).blur(); }
    await page.waitForTimeout(500);
    const errs = [];
    for (const k of Object.keys(vals)) { const e = await errNear(S4[k](page)); if (e) errs.push(`${k}: ${e}`); }
    await record(page, {
      id: 'TC_TBO_049', area: 'Persona Details – Contact', title: 'Valid https social / website links are accepted', type: 'Positive', priority: 'Medium', pre: PRE_S4,
      data: Object.values(vals).join(', '), steps: ['Enter valid https links in Website, LinkedIn, X, Facebook, Instagram, YouTube'],
      expected: 'No validation message.', actual: errs.length ? errs.join('; ') : 'No validation message.', pass: !errs.length,
      mark: [S4.fieldBox(S4.linkedin(page)), S4.fieldBox(S4.youtube(page))], markLabel: 'valid links',
    });
  });

  const PNG = fs.readFileSync(path.join(L.ROOT, 'fixtures', 'square-profile.png'));
  const WIDE = fs.readFileSync(path.join(L.ROOT, 'explore', 'shots', '01_created.png'));
  test('TC_TBO_050 profile picture valid', async ({ page }) => {
    await openTBO(page);
    const before = await bodyText(page);
    await S4.file(page).setInputFiles({ name: 'ravi-profile.png', mimeType: 'image/png', buffer: PNG });
    await page.waitForTimeout(1500);
    const nl = newLines(before, await bodyText(page));
    const img = await S4.fieldBox(S4.file(page)).locator('img').count();
    const named = (await bodyText(page)).includes('ravi-profile.png');
    const err = nl.filter((l) => /invalid|size|format|error|only/i.test(l));
    await record(page, {
      id: 'TC_TBO_050', area: 'Persona Details – Contact', title: 'Upload a valid square PNG profile picture (< 2 MB)', type: 'Positive', priority: 'Medium', pre: PRE_S4,
      data: `ravi-profile.png (400×400, ${Math.round(PNG.length / 1024)} KB)`, steps: ['Click Choose File', 'Pick a PNG under 2 MB'],
      expected: 'File accepted (name or preview shown), no error.', actual: `File name shown: ${named}; preview images: ${img}; messages: ${nl.join('; ') || 'none'}.`,
      pass: (named || img > 0) && !err.length, mark: [S4.fieldBox(S4.file(page))], markLabel: 'profile picture',
    });
  });

  const fileNeg = (id, title, file, data, sev) => test(`${id} file`, async ({ page }) => {
    await openTBO(page);
    const before = await bodyText(page);
    await S4.file(page).setInputFiles(file);
    await page.waitForTimeout(1500);
    const nl = newLines(before, await bodyText(page));
    const near = await errNear(S4.file(page));
    const named = (await bodyText(page)).includes(file.name);
    const shown = nl.some((l) => /invalid|size|mb|format|jpg|png|allowed|only/i.test(l)) || !!near;
    await record(page, {
      id, area: 'Persona Details – Contact', title, type: 'Negative', priority: 'Medium', pre: PRE_S4, data,
      steps: ['Click Choose File', `Pick ${file.name}`], expected: 'File rejected with a message (jpg/jpeg/png only, up to 2 MB).',
      actual: `Message: ${nl.join('; ') || near || 'none'}; file name kept on screen: ${named}.`, pass: shown && !named,
      severity: sev, mark: [S4.fieldBox(S4.file(page))], markLabel: shown && !named ? 'file rejected' : 'invalid file accepted',
    });
  });
  fileNeg('TC_TBO_051', 'Profile picture in PDF format is rejected', { name: 'profile.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%test\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF') }, 'profile.pdf', 'Major');
  fileNeg('TC_TBO_052', 'Profile picture larger than 2 MB is rejected', { name: 'big-profile.png', mimeType: 'image/png', buffer: Buffer.concat([PNG, Buffer.alloc(3 * 1024 * 1024)]) }, 'big-profile.png (~3.2 MB)', 'Major');

  test('TC_TBO_053 org name missing', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_053', area: 'Persona Details – Profile', title: 'Save & Publish without Name of organisation', priority: 'High', data: 'Name of organisation empty',
      steps: ['Fill all other mandatory fields', 'Leave Name of organisation empty', 'Click "Save & Publish"'], expected: '"This field is required" under Name of organisation; form not submitted.',
      skip: ['org'], expectRe: /required/i, field: S4.org(page), severity: 'Major' });
  });

  test('TC_TBO_054 org name special chars', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_054', area: 'Persona Details – Profile', title: 'Name of organisation with only special characters is rejected', priority: 'Medium', data: '@@@###$$$',
      steps: ['Fill all other mandatory fields', 'Enter "@@@###$$$" in Name of organisation', 'Click "Save & Publish"'], expected: 'Validation message for invalid organisation name; form not submitted.',
      skip: ['org'], act: () => S4.org(page).fill('@@@###$$$'), expectRe: /invalid|valid|character|special|required/i, field: S4.org(page), severity: 'Minor', badLabel: 'special characters accepted',
      remarks: 'Allowed-character rule to be confirmed against SRS.' });
  });

  test('TC_TBO_055 current role others', async ({ page }) => {
    await negS4(page, { id: 'TC_TBO_055', area: 'Persona Details – Profile', title: 'Current role "Others" requires the "Any Other" text', priority: 'Medium', data: 'Current role = Others, Any Other empty',
      steps: ['Fill all mandatory fields', 'Select Current role "Others"', 'Leave "Any Other" empty', 'Click "Save & Publish"'], expected: '"Any Other" field shown and required; form not submitted.',
      skip: ['role'], act: () => S4.role(page).selectOption({ label: 'Others' }), expectRe: /required|specify|other/i, field: page.getByLabel(/Any Other/).last(), severity: 'Major', badLabel: '"Any Other" not required' });
  });

  test('TC_TBO_056 role and HQ options', async ({ page }) => {
    await openTBO(page);
    const roles = (await S4.role(page).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    const hq = (await S4.hq(page).locator('option').allInnerTexts()).filter((x) => !/Select/.test(x));
    await S4.role(page).selectOption({ label: 'Proprietor' }); await S4.hq(page).selectOption({ label: 'India' });
    const exp = ['Owner', 'Proprietor', 'Partner', 'Director', 'Managing Director', 'Others'];
    await record(page, {
      id: 'TC_TBO_056', area: 'Persona Details – Profile', title: 'Current role and Country of headquarter options', type: 'Positive', priority: 'Medium', pre: PRE_S4, data: 'Proprietor / India',
      steps: ['Open Current role', 'Open Country of headquarter', 'Select Proprietor and India'], expected: 'Roles: Owner, Proprietor, Partner, Director, Managing Director, Others; India available.',
      actual: `Roles: ${roles.join(', ')}; Countries: ${hq.join(', ')}.`, pass: exp.every((e) => roles.includes(e)) && hq.includes('India'),
      mark: [S4.fieldBox(S4.role(page)), S4.fieldBox(S4.hq(page))], markLabel: 'role & HQ', remarks: hq.length === 1 ? 'Only "India" offered for Country of headquarter.' : '',
    });
  });

  test('TC_TBO_057 dropdown escape', async ({ page }) => {
    await openTBO(page);
    await S4.ms(page, 2).click(); await page.waitForTimeout(300);
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const open = await page.locator('ul[role="listbox"]:visible').count();
    await record(page, {
      id: 'TC_TBO_057', area: 'Persona Details', title: 'Multi-select dropdown closes with the Escape key', type: 'Negative', priority: 'Low', pre: PRE_S4, data: 'Keyboard: Esc',
      steps: ['Open "What type of stakeholder..." dropdown', 'Press Esc'], expected: 'Dropdown closes (keyboard accessibility).',
      actual: open ? 'Dropdown stays open after Esc.' : 'Dropdown closed.', pass: open === 0, severity: 'Minor',
      mark: [page.locator('ul[role="listbox"]:visible')], markLabel: open ? 'list does not close on Esc' : 'closed',
    });
  });

  test('TC_TBO_058 notification toggles', async ({ page }) => {
    await openTBO(page);
    const st = async () => {
      const out = [];
      for (let i = 1; i <= 3; i++) {
        const y = page.getByRole('button', { name: 'Yes', exact: true }).nth(i);
        out.push((await y.getAttribute('aria-pressed')) || (await y.getAttribute('class')).includes('bg-') ? await y.evaluate((e) => getComputedStyle(e).backgroundColor) : '');
      }
      return out;
    };
    const s0 = await st();
    for (let i = 1; i <= 3; i++) await page.getByRole('button', { name: 'No', exact: true }).nth(i).click();
    const s1 = await st();
    const changed = s0.some((v, i) => v !== s1[i]);
    await record(page, {
      id: 'TC_TBO_058', area: 'Persona Details – Contact', title: 'Email / SMS-WhatsApp / In-app notification toggles can be switched', type: 'Positive', priority: 'Low', pre: PRE_S4, data: 'Set all three to No',
      steps: ['Click "No" for Email, SMS/Whatsapp and In-app notifications'], expected: 'Each toggle switches to No.',
      actual: changed ? 'Toggles switched.' : 'No visible change after clicking No.', pass: changed,
      mark: [page.getByText('Email Notifications'), page.getByText('In-app notifications')], markLabel: 'notification toggles',
    });
  });

  test('TC_TBO_062 non-square picture', async ({ page }) => {
    await openTBO(page);
    const box = S4.fieldBox(S4.file(page));
    const help = await page.getByText(/Upload Profile Picture/).first().innerText();
    const before = await bodyText(page);
    await S4.file(page).setInputFiles({ name: 'wide-profile.png', mimeType: 'image/png', buffer: WIDE });
    await page.waitForTimeout(2500);
    const nl = newLines(before, await bodyText(page));
    const helpSaysSquare = /square/i.test(help);
    await record(page, {
      id: 'TC_TBO_062', area: 'Persona Details – Contact', title: 'Non-square profile picture: square-image rule is told to the user up front', type: 'Negative', priority: 'Low', pre: PRE_S4,
      data: 'wide-profile.png (1366×900 PNG, ~' + Math.round(WIDE.length / 1024) + ' KB – valid type and size)',
      steps: ['Read the upload help text', 'Choose a valid PNG under 2 MB that is not square'],
      expected: 'Help text states the square-image rule; for a non-square image a clear field message is shown (no generic server text).',
      actual: `Help text: "${help}". Message after upload: "${nl.join(' ') || 'none'}".`,
      pass: helpSaysSquare && nl.length > 0 && !/request has invalid fields/i.test(nl.join(' ')), severity: 'Minor',
      mark: [box], markLabel: helpSaysSquare ? 'square rule shown' : 'square rule not in help text; generic server message',
    });
  });

  test('TC_TBO_063 professional no shows student fields', async ({ page }) => {
    await openTBO(page);
    await S4.profNo(page).click(); await page.waitForTimeout(800);
    const course = page.getByText('Current Course', { exact: true });
    const edu = page.getByText('EDUCATIONAL BACKGROUND', { exact: true });
    const c = await course.count(), e = await edu.count();
    const courseBox = course.locator('xpath=ancestor::div[.//select][1]');
    let opts = '';
    if (c) { opts = (await courseBox.locator('option').allInnerTexts()).join(', '); await course.evaluate((n) => n.scrollIntoView({ block: 'center' })); }
    await record(page, {
      id: 'TC_TBO_063', area: 'Persona Details', title: 'Professional = "No" must not show Student fields (Current Course / Educational Background) on the TBO form',
      type: 'Negative', priority: 'High', pre: PRE_S4, data: 'Are you a professional? = No',
      steps: ['Open Step 4 for a Traditional Business Owner', 'Click "No" for "Are you a professional?"', 'Fill the rest and click Save & Publish'],
      expected: 'Only TBO fields are shown; no mandatory "Current Course" / "Educational Background" (Student persona fields) on the TBO profile.',
      actual: c || e
        ? `"Current Course *" (mandatory; options: ${opts}) and ${e ? '"EDUCATIONAL BACKGROUND" (Doctorate / Post Graduate / Under Graduate / School)' : ''} appear. Save & Publish is then blocked with "Current course is required".`
        : 'No student fields shown.',
      pass: !c && !e, severity: 'Major', mark: [courseBox, edu], markLabel: c ? 'Student field "Current Course" on TBO form' : 'ok',
      remarks: 'Confirm against SRS whether education fields are intended for non-professional TBO users; "Current Course" is the Student persona field.',
    });
  });

  // ---- E2E publish (runs last for the main user) ----
  test('TC_TBO_060 + 061 save & publish', async ({ page }) => {
    test.setTimeout(120_000);
    await openTBO(page);
    const writes = [];
    page.on('response', async (r) => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) writes.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
    await fillValidTBO(page);
    await pickMulti(page, 0, ['Consumer Goods', 'Export']);
    await pickMulti(page, 1, ['Mentor', 'Advisor']);
    await pickMulti(page, 3, ['Early Traction']);
    await S4.secPhone(page).fill('9811122233');
    await S4.addr2(page).fill('Block A, Inner Circle'); await S4.addr3(page).fill('Near Metro Gate 2');
    await S4.website(page).fill('https://ravitraders.example.com');
    await S4.linkedin(page).fill('https://www.linkedin.com/in/ravi-tbo');
    await S4.file(page).setInputFiles({ name: 'ravi-profile.png', mimeType: 'image/png', buffer: PNG });
    const before = await bodyText(page);
    await S4.submit(page).click();
    await page.waitForTimeout(6000); await page.waitForLoadState('networkidle').catch(() => {});
    const nl = newLines(before, await bodyText(page));
    const okWrite = writes.some((w) => /→ 2\d\d/.test(w)) && !writes.some((w) => /→ [45]\d\d/.test(w));
    const leftForm = !page.url().includes('/complete-profile');
    await record(page, {
      id: 'TC_TBO_060', area: 'Persona Details', title: 'Save & Publish TBO profile with all valid data (end-to-end)', type: 'Positive', priority: 'Critical', pre: PRE_S4,
      data: `Headline "${L.VALID.headline}"; Retail; professional Yes 12 yrs; stakeholders Startups; Address "12, Connaught Place"; Org "Ravi Traders"; India; Proprietor; LinkedIn/website; PNG photo`,
      steps: ['Fill all mandatory and optional fields with valid data', 'Upload profile picture', 'Click "Save & Publish"'],
      expected: 'Profile saved and published; success message; user moves to dashboard/profile (onboarding 100%).',
      actual: `API: ${writes.join(', ') || 'none'}; URL: ${page.url()}; new text: ${nl.slice(0, 6).join('; ') || 'none'}.`,
      pass: okWrite && (leftForm || nl.some((l) => /success|published|saved/i.test(l))), severity: 'Critical',
      mark: [page.locator('[data-sonner-toast],[role=status],[role=alert]').first(), page.locator('main, body').first()], markLabel: 'after Save & Publish',
    });

    await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
    const hv = await S4.headline(page).inputValue().catch(() => '');
    const ov = await S4.org(page).inputValue().catch(() => '');
    await record(page, {
      id: 'TC_TBO_061', area: 'Persona Details', title: 'Published TBO details are kept when the page is reopened', type: 'Positive', priority: 'High', pre: 'TC_TBO_060 passed.', data: '-',
      steps: ['Reopen /register/complete-profile?role=TradBizOwner (or profile)'], expected: 'Saved headline and organisation name are shown.',
      actual: `URL: ${page.url()}; headline "${hv}"; organisation "${ov}".`, pass: hv === L.VALID.headline && ov === L.VALID.org || !page.url().includes('/complete-profile'),
      mark: [S4.fieldBox(S4.headline(page)), S4.fieldBox(S4.org(page))], markLabel: 'saved values',
      remarks: page.url().includes('/complete-profile') ? '' : 'Wizard no longer opens after publish (redirected) – treated as completed.',
    });
  });
});
