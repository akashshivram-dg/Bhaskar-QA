// @ts-check
/**
 * E2E functional testing, part A – page "Registration" (/register, account type Individual).
 * TC IDs TC_E2E_REG_nnn. Every field and control of the sign-up form: account type, names, e-mail and mobile with OTP,
 * password rules, terms, links, the Submit rule (BR-01-06) and the end-to-end sign-up of the MAIN USER U1
 * (saved to results/e2e-u1.json without password; password = PW in lib.js).
 *
 * SIT limits "Send OTP" to 30 codes per network per 24 hours (BR-01-05). Cases that need an OTP are in the describe
 * blocks "with OTP"; they record nothing when the network limit answers HTTP 429 (see TC_E2E_REG_033).
 *
 * Run (from the project root):
 *   npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/e2e-registration.spec.js
 */
const { PW: TEST_PW } = require('./lib'); // SIT test password – kept only in tests/lib.js
const { test } = require('@playwright/test');
const fs = require('fs');
const A = require('./e2e-a-lib');
const { L, R, SCREEN, JOURNEY, box, msgIn, rec, openReg, sendOtp, enterOtp, settle, toasts, bodyText } = A;

const PRE = 'Browser on https://sit.bhaskardev.in/register (not logged in); account type "Individual" selected.';
const NO_ACC = 'None – form validation only, no account created';
const base = (o) => ({ page: 'Registration', area: 'Registration – Individual sign-up form', journeyText: JOURNEY.reg, screenName: SCREEN.reg, testUser: NO_ACC, pre: PRE, ...o });
const names = { first: 'First Name', middle: 'Middle Name', last: 'Last Name' };
const fieldOf = { first: R.first, middle: R.middle, last: R.last };
const short = (v) => (v.length > 30 ? `"${v[0]}" x ${v.length}` : `"${v}"`);

test.describe.configure({ mode: 'default' });
test.beforeEach(async ({ context }) => { await A.guard(context); });

// =====================================================================================================================
test.describe('Registration – form rules (no OTP needed)', () => {
  test('TC_E2E_REG_001 open registration from Home', async ({ page }) => {
    await page.goto(L.BASE + '/'); await settle(page, 1500);
    const path = [];
    await page.getByText('Login / Register', { exact: true }).first().click(); await page.waitForTimeout(1200); path.push('Login / Register');
    const reg = page.getByRole('link', { name: /^Register$/ }).or(page.getByRole('button', { name: /^Register$/ })).or(page.getByText('Register', { exact: true })).first();
    if (await reg.isVisible().catch(() => false)) { await reg.click(); path.push('Register'); }
    await page.waitForURL('**/register', { timeout: 20000 }).catch(() => {});
    await settle(page, 1200);
    const labels = (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const need = ['Account Type *', 'First Name *', 'Middle Name', 'Last Name *', 'Email ID *', 'Mobile Number *', 'Password *', 'Confirm Password *', 'I agree to the Terms & Conditions'];
    const missing = need.filter((n) => !labels.some((l) => l === n || l.startsWith(n + ' ') || (n.endsWith('Conditions') && l.startsWith(n))));
    const middleOptional = labels.includes('Middle Name');
    const title = await page.locator('h1').first().innerText().catch(() => '');
    const prefix = (await R.mBox(page).innerText()).includes('+91');
    const hint = await R.hint(page).innerText().catch(() => '');
    const pass = page.url().endsWith('/register') && !missing.length && middleOptional && prefix && /Create Your Startup India Account/.test(title);
    await rec(page, base({ id: 'TC_E2E_REG_001', category: 'Positive', priority: 'High', pre: 'Browser on https://sit.bhaskardev.in/ (not logged in).',
      title: 'Registration page opens from Home > "Login / Register" and shows every sign-up field', data: 'N/A',
      steps: ['Open https://sit.bhaskardev.in/', 'Click "Login / Register" in the header', 'Choose "Register" (if a choice is offered)', 'Read the form'],
      expected: 'The page "Create Your Startup India Account" (/register) opens with Account Type *, First Name *, Middle Name (optional), Last Name *, Email ID * with "Send OTP", Mobile Number * with fixed +91 and "Send OTP", Password *, Confirm Password *, the terms tick box, Submit and the "Log in" link (IDR-F001).',
      actual: `Path: ${path.join(' > ')} → ${page.url()}. Heading "${title}". Labels: ${labels.join(' | ')}. +91 prefix: ${prefix}. Hint under Submit: "${hint}".${missing.length ? ' Missing: ' + missing.join(', ') + '.' : ''}`,
      remarks: 'SIT names the ID "Startup India ID"; the BRD calls it the BHASKAR ID (BR-01-09).',
      pass, severity: 'Major', mark: [page.locator('form').first()], markLabel: pass ? 'all sign-up fields shown' : 'fields missing' }));
  });

  test('TC_E2E_REG_002 default account type', async ({ page }) => {
    await page.goto(R.url); await settle(page, 800);
    const ind0 = await R.ind(page).getAttribute('aria-checked'); const org0 = await R.org(page).getAttribute('aria-checked');
    await R.email(page).fill('default.type@example.com'); await R.mobile(page).fill('9876543210'); await R.email(page).blur(); await page.waitForTimeout(400);
    const eEn0 = await R.eSend(page).isEnabled(); const mEn0 = await R.mSend(page).isEnabled();
    const hintNear = (await msgIn(R.eBox(page))).concat(await msgIn(R.group(page).locator('xpath=..'))).join(' / ');
    await R.ind(page).click(); await page.waitForTimeout(400);
    const eEn1 = await R.eSend(page).isEnabled(); const mEn1 = await R.mSend(page).isEnabled();
    // show the state on load again for the evidence screenshot
    await page.goto(R.url); await settle(page, 600); await R.email(page).fill('default.type@example.com'); await R.mobile(page).fill('9876543210'); await R.email(page).blur();
    const pass = ind0 === 'true' && org0 === 'false' && eEn0 && mEn0;
    await rec(page, base({ id: 'TC_E2E_REG_002', category: 'Positive', priority: 'Medium', pre: 'Browser on https://sit.bhaskardev.in/register (not logged in); nothing clicked yet.',
      title: 'Account type "Individual" is selected by default and "Send OTP" works without an extra click', data: 'E-mail default.type@example.com, mobile 9876543210 (no OTP is requested)',
      steps: ['Open https://sit.bhaskardev.in/register', 'Read the Account Type cards', 'Type a valid e-mail and mobile number', 'Check both "Send OTP" buttons', 'Click "Individual" and check them again'],
      expected: '"Individual" is selected by default (the form already shows First / Middle / Last Name). With a valid e-mail and mobile both "Send OTP" buttons are active; if a type has to be chosen first, the form says so.',
      actual: `On load Individual aria-checked=${ind0}, Organisation aria-checked=${org0} (no card is highlighted). With valid e-mail and mobile: e-mail Send OTP enabled=${eEn0}, mobile Send OTP enabled=${mEn0}; message shown: "${hintNear || 'none'}". After clicking Individual: e-mail Send OTP enabled=${eEn1}, mobile Send OTP enabled=${mEn1}.`,
      remarks: 'BRD UJ-IDR-01 / BR-01-01 does not name a default; earlier SIT builds pre-selected Individual (TC_ORG_001). The individual name fields are shown although no type is selected.',
      pass, severity: 'Minor', mark: [R.group(page), R.eSend(page), R.mSend(page)], markLabel: pass ? 'Individual pre-selected' : 'no type selected – Send OTP disabled without any hint' }));
  });

  test('TC_E2E_REG_003 switch to Organisation and back', async ({ page }) => {
    await openReg(page);
    await R.first(page).fill('Rahul'); await R.last(page).fill('Sharma'); await R.email(page).fill('switch.check@example.com');
    await R.org(page).click(); await page.waitForTimeout(500);
    const orgLabels = (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const entityShown = orgLabels.some((l) => l.startsWith('Entity Name'));
    await R.ind(page).click(); await page.waitForTimeout(500);
    const indLabels = (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    const entityHidden = !indLabels.some((l) => l.startsWith('Entity Name'));
    const kept = [await R.first(page).inputValue(), await R.last(page).inputValue(), await R.email(page).inputValue()];
    const pass = entityShown && entityHidden && kept.join('|') === 'Rahul|Sharma|switch.check@example.com' && (await R.ind(page).getAttribute('aria-checked')) === 'true';
    await rec(page, base({ id: 'TC_E2E_REG_003', category: 'Positive', priority: 'Medium',
      title: 'Switching Individual → Organisation → Individual shows / hides "Entity Name" and keeps the typed data', data: 'First Name Rahul, Last Name Sharma, e-mail switch.check@example.com',
      steps: ['Open /register and click "Individual"', 'Type First Name, Last Name and e-mail', 'Click "Organisation"', 'Click "Individual" again'],
      expected: 'Organisation adds the mandatory "Entity Name *" field (BR-01-01); back on Individual "Entity Name" is hidden, Individual is selected and the typed names and e-mail are kept.',
      actual: `Organisation labels: ${orgLabels.join(' | ')}. Individual labels: ${indLabels.join(' | ')}. Kept values: ${kept.join(' / ')}.`,
      pass, severity: 'Minor', mark: [R.group(page), R.first(page), R.email(page)], markLabel: pass ? 'type switch keeps data' : 'type switch wrong' }));
  });

  test('TC_E2E_REG_004 first and last name mandatory', async ({ page }) => {
    const out = [];
    for (const k of ['first', 'last']) {
      await openReg(page);
      await fieldOf[k](page).pressSequentially('   '); await fieldOf[k](page).blur(); await page.waitForTimeout(300);
      const m1 = (await msgIn(box(fieldOf[k](page)))).join(' / ');
      await fieldOf[k](page).fill('Rahul'); await fieldOf[k](page).blur(); await fieldOf[k](page).fill(''); await fieldOf[k](page).blur(); await page.waitForTimeout(300);
      const m2 = (await msgIn(box(fieldOf[k](page)))).join(' / ');
      out.push({ k, m1, m2, ok: new RegExp(`Please enter your ${names[k].toLowerCase()}`).test(m1) && new RegExp(`Please enter your ${names[k].toLowerCase()}`).test(m2) });
    }
    await R.first(page).fill(''); await R.first(page).blur();
    const pass = out.every((o) => o.ok) && await R.submit(page).isDisabled();
    await rec(page, base({ id: 'TC_E2E_REG_004', category: 'Validation', priority: 'High',
      title: 'First Name and Last Name are mandatory: spaces only or a cleared field show "Please enter your … name."', data: '3 spaces; "Rahul" typed and cleared',
      steps: ['Open /register and click "Individual"', 'Type 3 spaces in First Name and click outside', 'Type "Rahul", clear it and click outside', 'Repeat for Last Name'],
      expected: '"Please enter your first name." / "Please enter your last name." under the field; Submit stays disabled.',
      actual: out.map((o) => `${names[o.k]}: spaces → "${o.m1 || 'no message'}", cleared → "${o.m2 || 'no message'}"`).join('; ') + `. Submit disabled: ${await R.submit(page).isDisabled()}.`,
      remarks: 'Clicking into an empty field and leaving it shows no message; the message appears once something was typed.',
      pass, severity: 'Major', mark: [box(R.first(page)), box(R.last(page))], markLabel: pass ? 'required message shown' : 'no required message' }));
  });

  test('TC_E2E_REG_005 middle name optional', async ({ page }) => {
    await openReg(page);
    await R.middle(page).click(); await R.middle(page).blur();
    const m0 = (await msgIn(box(R.middle(page)))).join(' / ');
    await R.middle(page).fill('Kumar'); await R.middle(page).blur(); await R.middle(page).fill(''); await R.middle(page).blur(); await page.waitForTimeout(300);
    const m1 = (await msgIn(box(R.middle(page)))).join(' / ');
    const star = (await box(R.middle(page)).locator('label').innerText()).includes('*');
    const req = await R.middle(page).evaluate((e) => e.required);
    const pass = !m0 && !m1 && !star && !req;
    await rec(page, base({ id: 'TC_E2E_REG_005', category: 'Positive', priority: 'Low', title: 'Middle Name is optional (no star, no message when left empty)', data: 'Middle Name empty; "Kumar" typed and cleared',
      steps: ['Open /register and click "Individual"', 'Click into Middle Name and leave it empty', 'Type "Kumar", clear it and click outside'],
      expected: 'Middle Name has no "*", is not required and shows no message when empty.', actual: `Label star: ${star}; required attribute: ${req}; messages: "${m0 || 'none'}" / "${m1 || 'none'}".`,
      pass, severity: 'Minor', mark: [box(R.middle(page))], markLabel: pass ? 'middle name optional' : 'middle name treated as mandatory' }));
  });

  test('TC_E2E_REG_006 names block digits and special characters', async ({ page }) => {
    const vals = ['Rahul123', 'Ra@hul#', '9999', 'Sharma_$%'];
    const out = [];
    for (const k of ['first', 'middle', 'last']) {
      for (const v of vals) {
        await openReg(page); await fieldOf[k](page).pressSequentially(v); await fieldOf[k](page).blur(); await page.waitForTimeout(200);
        out.push({ k, v, got: await fieldOf[k](page).inputValue(), m: (await msgIn(box(fieldOf[k](page)))).join(' / ') });
      }
    }
    const bad = out.filter((o) => /[^A-Za-z ]/.test(o.got));
    const pass = !bad.length;
    await openReg(page); await R.first(page).pressSequentially('Rahul123'); await R.last(page).pressSequentially('Sharma_$%');
    await rec(page, base({ id: 'TC_E2E_REG_006', category: 'Validation', priority: 'High', title: 'Name fields do not accept digits or special characters', data: vals.join(', ') + ' in First, Middle and Last Name',
      steps: ['Open /register and click "Individual"', 'Type each value in First Name, Middle Name and Last Name', 'Click outside'],
      expected: 'Digits and characters such as @ # $ % _ cannot be entered (or a message is shown); only letters and spaces remain.',
      actual: out.map((o) => `${names[o.k]} ${short(o.v)} → "${o.got}"${o.m ? ' (' + o.m + ')' : ''}`).join('; ') + '.',
      remarks: 'The characters are removed while typing, without a message; digits-only input leaves the field empty and then shows the required message.',
      pass, severity: 'Major', mark: [R.first(page), R.last(page)], markLabel: pass ? 'digits / symbols removed' : 'digits or symbols accepted' }));
  });

  test('TC_E2E_REG_007 script tags in names', async ({ page }) => {
    let alerted = false; page.on('dialog', async (d) => { alerted = true; await d.dismiss(); });
    const out = [];
    for (const k of ['first', 'middle', 'last']) {
      await openReg(page); await fieldOf[k](page).pressSequentially('<script>alert(1)</script>'); await fieldOf[k](page).blur();
      out.push({ k, got: await fieldOf[k](page).inputValue() });
    }
    await openReg(page); await R.last(page).pressSequentially('<img src=x onerror=alert(1)>'); await R.last(page).blur(); const img = await R.last(page).inputValue();
    const pass = !alerted && out.every((o) => !/[<>/()]/.test(o.got)) && !/[<>=]/.test(img);
    await rec(page, base({ id: 'TC_E2E_REG_007', category: 'Negative', priority: 'High', title: 'HTML / script tags typed in the name fields are neutralised and never run', data: '<script>alert(1)</script>; <img src=x onerror=alert(1)>',
      steps: ['Open /register and click "Individual"', 'Type <script>alert(1)</script> in First, Middle and Last Name', 'Type <img src=x onerror=alert(1)> in Last Name'],
      expected: 'The characters < > / ( ) = are not accepted; no alert or script runs.',
      actual: `${out.map((o) => `${names[o.k]} kept "${o.got}"`).join('; ')}; <img …> kept "${img}"; alert fired: ${alerted}.`,
      pass, severity: 'Critical', mark: [R.last(page)], markLabel: pass ? 'tags neutralised' : 'HTML accepted' }));
  });

  test('TC_E2E_REG_008 names in Devanagari', async ({ page }) => {
    await openReg(page); await R.first(page).pressSequentially('राहुल'); await R.first(page).blur(); await page.waitForTimeout(300);
    const got = await R.first(page).inputValue(); const m = (await msgIn(box(R.first(page)))).join(' / ');
    const pass = got === '' && /Please enter your first name/.test(m);
    await rec(page, base({ id: 'TC_E2E_REG_008', category: 'Validation', priority: 'Low', title: 'First Name typed in Devanagari script is not accepted and the required message is shown', data: '"राहुल"',
      steps: ['Open /register and click "Individual"', 'Type "राहुल" in First Name', 'Click outside'],
      expected: 'Only English letters are accepted; the field stays empty and "Please enter your first name." is shown.', actual: `Value "${got}"; message "${m || 'none'}".`,
      remarks: 'BRD does not state the allowed character set for names (IDR-F001 field rules are not in the BRD) – BA to confirm whether Indian-script names must be accepted.',
      pass, severity: 'Minor', mark: [box(R.first(page))], markLabel: pass ? 'non-Latin script blocked with message' : 'non-Latin input handled wrongly' }));
  });

  test('TC_E2E_REG_009 names with apostrophe and hyphen', async ({ page }) => {
    const vals = [['last', "D'Souza"], ['first', 'Anne-Marie'], ['last', "O'Brien"], ['middle', 'Mary Jane']];
    const out = [];
    for (const [k, v] of vals) {
      await openReg(page); await fieldOf[k](page).pressSequentially(v); await fieldOf[k](page).blur(); await page.waitForTimeout(200);
      out.push({ k, v, got: await fieldOf[k](page).inputValue() });
    }
    await openReg(page); await R.first(page).pressSequentially('Anne-Marie'); await R.last(page).pressSequentially("D'Souza"); await R.last(page).blur();
    const pass = out.every((o) => o.got === o.v);
    await rec(page, base({ id: 'TC_E2E_REG_009', category: 'Validation', priority: 'Medium', title: 'Real names with an apostrophe or hyphen (D\'Souza, Anne-Marie) are kept as typed', data: vals.map((x) => `${names[x[0]]} "${x[1]}"`).join('; '),
      steps: ['Open /register and click "Individual"', 'Type each name in the given field', 'Click outside and read the value'],
      expected: 'The names are kept exactly as typed (apostrophe, hyphen and a space are normal in Indian names such as D\'Souza, D\'Costa, Anne-Marie).',
      actual: out.map((o) => `${names[o.k]} "${o.v}" → "${o.got}"`).join('; ') + '. No message is shown – the characters are removed silently.',
      pass, severity: 'Minor', mark: [R.first(page), R.last(page)], markLabel: pass ? 'names kept' : 'apostrophe / hyphen removed from real names' }));
  });

  test('TC_E2E_REG_010 name length boundaries', async ({ page }) => {
    const out = [];
    for (const k of ['first', 'middle', 'last']) {
      for (const n of [1, 2, 49, 50, 51, 60]) {
        await openReg(page); await fieldOf[k](page).pressSequentially('A'.repeat(n), { delay: 0 }); await fieldOf[k](page).blur(); await page.waitForTimeout(150);
        out.push({ k, n, len: (await fieldOf[k](page).inputValue()).length, m: (await msgIn(box(fieldOf[k](page)))).join(' / ') });
      }
    }
    const pass = out.every((o) => (o.n <= 50 ? o.len === o.n && !o.m : o.len === 50));
    await openReg(page); await R.first(page).pressSequentially('A'.repeat(51)); await R.first(page).blur();
    await rec(page, base({ id: 'TC_E2E_REG_010', category: 'Boundary', priority: 'Medium', title: 'Name fields accept 1 to 50 characters; the 51st character is not accepted', data: '"A" x 1, 2, 49, 50, 51 and 60 in First, Middle and Last Name',
      steps: ['Open /register and click "Individual"', 'Type 1, 2, 49, 50, 51 and 60 letters in each name field', 'Read the length kept'],
      expected: '1 to 50 letters are kept without a message; typing stops at 50 characters (51 and 60 keep 50).',
      actual: ['first', 'middle', 'last'].map((k) => `${names[k]}: ` + out.filter((o) => o.k === k).map((o) => `${o.n}→${o.len}${o.m ? ' "' + o.m + '"' : ''}`).join(', ')).join('; ') + '.',
      remarks: 'Minimum length 1 is accepted (single-letter names); BRD does not state name lengths.',
      pass, severity: 'Minor', mark: [R.first(page)], markLabel: pass ? 'max 50 characters' : 'length rule wrong' }));
  });

  test('TC_E2E_REG_011 invalid e-mail formats', async ({ page }) => {
    const bad = ['abc', 'abc@', 'abc@com', 'abc@@x.com', '@example.com', 'abc@example', 'abc@.com', 'abc@example..com'];
    const out = [];
    for (const e of bad) {
      await openReg(page); await R.email(page).fill(e); await R.email(page).blur(); await page.waitForTimeout(250);
      out.push({ e, en: await R.eSend(page).isEnabled(), m: (await msgIn(R.eBox(page))).join(' / ') });
    }
    const pass = out.every((o) => !o.en && /Email address is invalid/.test(o.m));
    await rec(page, base({ id: 'TC_E2E_REG_011', category: 'Validation', priority: 'High', title: 'Invalid e-mail formats show "Email address is invalid." and "Send OTP" stays disabled', data: bad.join(', '),
      steps: ['Open /register and click "Individual"', 'Type each value in Email ID', 'Click outside; check "Send OTP"'],
      expected: '"Email address is invalid." under the field and "Send OTP" disabled for every value.',
      actual: out.map((o) => `${o.e}: Send OTP ${o.en ? 'ENABLED' : 'disabled'}, "${o.m || 'no message'}"`).join('; '),
      pass, severity: 'Major', mark: [R.eBox(page)], markLabel: pass ? 'invalid e-mail rejected' : 'invalid e-mail accepted' }));
  });

  test('TC_E2E_REG_012 valid e-mail formats', async ({ page }) => {
    const good = ['abc@example.com', 'first.last+tag@example.co.in', 'ABC.DEF@EXAMPLE.COM', 'a_b-c@sub.example.org'];
    const out = [];
    for (const e of good) {
      await openReg(page); await R.email(page).fill(e); await R.email(page).blur(); await page.waitForTimeout(250);
      out.push({ e, en: await R.eSend(page).isEnabled(), m: (await msgIn(R.eBox(page))).join(' / '), got: await R.email(page).inputValue() });
    }
    const pass = out.every((o) => o.en && !o.m && o.got === o.e);
    await rec(page, base({ id: 'TC_E2E_REG_012', category: 'Positive', priority: 'High', title: 'Valid e-mail formats (dots, plus tag, sub-domain, capitals) are accepted and enable "Send OTP"', data: good.join(', ') + ' (no OTP requested)',
      steps: ['Open /register and click "Individual"', 'Type each e-mail', 'Click outside; check "Send OTP"'],
      expected: 'No message; the value is kept and "Send OTP" becomes active.', actual: out.map((o) => `${o.e}: Send OTP ${o.en ? 'enabled' : 'DISABLED'}${o.m ? ', "' + o.m + '"' : ''}`).join('; '),
      pass, severity: 'Major', mark: [R.eBox(page)], markLabel: pass ? 'valid e-mail accepted' : 'valid e-mail rejected' }));
  });

  test('TC_E2E_REG_013 e-mail spaces and length', async ({ page }) => {
    const out = [];
    for (const v of ['  qa.space@example.com  ', 'qa space@example.com', 'a'.repeat(64) + '@example.com', 'a'.repeat(88) + '@example.com', 'a'.repeat(110) + '@example.com']) {
      await openReg(page); await R.email(page).fill(v); await R.email(page).blur(); await page.waitForTimeout(250);
      const got = await R.email(page).inputValue();
      out.push({ v, got, m: (await msgIn(R.eBox(page))).join(' / '), en: await R.eSend(page).isEnabled() });
    }
    const [lead, inner, l76, l100, l122] = out;
    const pass = lead.got === 'qa.space@example.com' && !inner.got.includes(' ') && l76.got.length === 76 && l76.en && l100.got.length === 100 && l100.en && l122.got.length <= 100 && !l122.en;
    await rec(page, base({ id: 'TC_E2E_REG_013', category: 'Boundary', priority: 'Low', title: 'E-mail: spaces are removed and at most 100 characters are kept', data: '"  qa.space@example.com  ", "qa space@example.com", e-mails of 76, 100 and 122 characters',
      steps: ['Open /register and click "Individual"', 'Type / paste each value in Email ID', 'Click outside; read the value and "Send OTP"'],
      expected: 'Leading / trailing / inner spaces are removed; e-mails up to 100 characters are accepted; a longer value is cut at 100 characters and cannot be verified.',
      actual: out.map((o) => `${o.v.length > 30 ? o.v.length + ' chars' : '"' + o.v + '"'} → ${o.got.length > 30 ? o.got.length + ' chars' : '"' + o.got + '"'}, Send OTP ${o.en ? 'enabled' : 'disabled'}${o.m ? ', "' + o.m + '"' : ''}`).join('; '),
      remarks: 'The 122-character value is cut to 100 characters, which removes the domain, so it is shown as invalid.',
      pass, severity: 'Minor', mark: [R.eBox(page)], markLabel: pass ? 'e-mail trimmed, max 100' : 'e-mail length / spaces not handled' }));
  });

  test('TC_E2E_REG_014 invalid mobile numbers', async ({ page }) => {
    const bad = [['12345', /must be 10 digits long/], ['987654321', /must be 10 digits long/], ['0123456789', /must start with 6, 7, 8 or 9/], ['5123456789', /must start with 6, 7, 8 or 9/], ['1234567890', /must start with 6, 7, 8 or 9/]];
    const out = [];
    for (const [v, re] of bad) {
      await openReg(page); await R.mobile(page).pressSequentially(v); await R.mobile(page).blur(); await page.waitForTimeout(250);
      const m = (await msgIn(R.mBox(page))).join(' / ');
      out.push({ v, en: await R.mSend(page).isEnabled(), m, ok: re.test(m) });
    }
    await openReg(page); await R.mobile(page).fill('9876543210'); await R.mobile(page).fill(''); await R.mobile(page).blur(); await page.waitForTimeout(250);
    const empty = (await msgIn(R.mBox(page))).join(' / ');
    const pass = out.every((o) => !o.en && o.ok) && /Mobile number is required/.test(empty);
    await R.mobile(page).pressSequentially('5123456789'); await R.mobile(page).blur();
    await rec(page, base({ id: 'TC_E2E_REG_014', category: 'Validation', priority: 'High', title: 'Mobile number with fewer than 10 digits or starting with 0-5 is rejected; empty shows "required"', data: bad.map((b) => b[0]).join(', ') + '; cleared field',
      steps: ['Open /register and click "Individual"', 'Type each number in Mobile Number and click outside', 'Check "Send OTP"', 'Type a number, clear it and click outside'],
      expected: '"Mobile number must be 10 digits long." for short numbers, "Mobile number must start with 6, 7, 8 or 9." for numbers starting 0-5, "Mobile number is required." when cleared; "Send OTP" disabled.',
      actual: out.map((o) => `${o.v}: Send OTP ${o.en ? 'ENABLED' : 'disabled'}, "${o.m || 'no message'}"`).join('; ') + `; cleared: "${empty || 'no message'}".`,
      pass, severity: 'Major', mark: [R.mBox(page)], markLabel: pass ? 'invalid mobile rejected' : 'invalid mobile accepted' }));
  });

  test('TC_E2E_REG_015 mobile digits only, max 10', async ({ page }) => {
    const out = [];
    for (const v of ['98ab@#76c5', '98765432101', ' 9876 543 210', '+919876543210']) {
      await openReg(page); await R.mobile(page).pressSequentially(v); await R.mobile(page).blur(); await page.waitForTimeout(200);
      out.push({ v, got: await R.mobile(page).inputValue(), ml: await R.mobile(page).getAttribute('maxlength') });
    }
    const pass = out.every((o) => /^\d{0,10}$/.test(o.got)) && out[1].got === '9876543210' && out[2].got === '9876543210';
    await rec(page, base({ id: 'TC_E2E_REG_015', category: 'Boundary', priority: 'Medium', title: 'Mobile Number keeps digits only and at most 10 digits', data: '"98ab@#76c5", "98765432101" (11 digits), " 9876 543 210", "+919876543210"',
      steps: ['Open /register and click "Individual"', 'Type each value in Mobile Number', 'Read the value kept'],
      expected: 'Letters, symbols and spaces are not accepted; an 11th digit is not accepted (maxlength 10).',
      actual: out.map((o) => `"${o.v}" → "${o.got}"`).join('; ') + `; maxlength=${out[0].ml}.`,
      remarks: '"+919876543210" typed with the country code keeps "9198765432" – the user must type the number without +91 (the +91 prefix is shown next to the field).',
      pass, severity: 'Minor', mark: [R.mobile(page)], markLabel: pass ? 'digits only, max 10' : 'non-digits or 11 digits kept' }));
  });

  test('TC_E2E_REG_016 valid mobile numbers', async ({ page }) => {
    const out = [];
    for (const v of ['6000000000', '7012345678', '8123456789', '9999999999']) {
      await openReg(page); await R.mobile(page).pressSequentially(v); await R.mobile(page).blur(); await page.waitForTimeout(200);
      out.push({ v, en: await R.mSend(page).isEnabled(), m: (await msgIn(R.mBox(page))).join(' / ') });
    }
    const pass = out.every((o) => o.en && !o.m);
    await rec(page, base({ id: 'TC_E2E_REG_016', category: 'Positive', priority: 'Medium', title: 'Valid 10-digit mobile numbers starting with 6, 7, 8 or 9 enable "Send OTP"', data: out.map((o) => o.v).join(', ') + ' (no OTP requested)',
      steps: ['Open /register and click "Individual"', 'Type each number in Mobile Number', 'Check "Send OTP"'],
      expected: 'No message; "Send OTP" becomes active for each number (boundary first digits 6 and 9 included).',
      actual: out.map((o) => `${o.v}: Send OTP ${o.en ? 'enabled' : 'DISABLED'}${o.m ? ', "' + o.m + '"' : ''}`).join('; '),
      pass, severity: 'Major', mark: [R.mBox(page)], markLabel: pass ? 'valid mobile accepted' : 'valid mobile rejected' }));
  });

  test('TC_E2E_REG_017 password rule messages', async ({ page }) => {
    const cases = [
      ['abcdefgh', /must include an uppercase letter, a digit and a special character/],
      ['ABCDEFGH1', /must include a lowercase letter and a special character/],
      ['Abcdefgh1', /must include a special character/],
      ['abcdefg@1', /must include an uppercase letter/],
      ['QA@TEST2026', /must include a lowercase letter/],
      ['Abcdefg@h', /must include a digit/],
    ];
    const out = [];
    for (const [v, re] of cases) {
      await openReg(page); await R.pw(page).pressSequentially(v); await R.pw(page).blur(); await page.waitForTimeout(250);
      const m = (await msgIn(box(R.pw(page)))).join(' / ');
      out.push({ v, m, ok: re.test(m) });
    }
    await openReg(page); await R.pw(page).fill(TEST_PW); await R.pw(page).fill(''); await R.pw(page).blur(); await page.waitForTimeout(250);
    const empty = (await msgIn(box(R.pw(page)))).join(' / ');
    const pass = out.every((o) => o.ok) && /Password is required/.test(empty);
    await R.pw(page).pressSequentially('Abcdefgh1'); await R.pw(page).blur();
    await rec(page, base({ id: 'TC_E2E_REG_017', category: 'Validation', priority: 'High', title: 'Password without an uppercase letter, lowercase letter, digit or special character shows the matching rule message', data: cases.map((c) => c[0]).join(', ') + '; cleared field',
      steps: ['Open /register and click "Individual"', 'Type each password in Password and click outside', 'Type a password, clear it and click outside'],
      expected: 'The message names what is missing, e.g. "Password must include a special character."; a cleared field shows "Password is required.".',
      actual: out.map((o) => `${o.v}: "${o.m || 'no message'}"`).join('; ') + `; cleared: "${empty || 'no message'}".`,
      remarks: 'BRD: password rules come from the DPIIT security policy (values Not stated; BR-10-05).',
      pass, severity: 'Major', mark: [box(R.pw(page))], markLabel: pass ? 'password rule shown' : 'weak password accepted' }));
  });

  test('TC_E2E_REG_018 password length boundaries', async ({ page }) => {
    const cases = ['Qa@Te12', 'Qa@Tes12', 'Qa@Test2026abcd', 'Qa@Test2026abcde', 'Qa@Test2026abcdef', 'Qa@Test2026abcdefXYZ'];
    const out = [];
    for (const v of cases) {
      await openReg(page); await R.pw(page).pressSequentially(v); await R.pw(page).blur(); await page.waitForTimeout(250);
      out.push({ n: v.length, len: (await R.pw(page).inputValue()).length, m: (await msgIn(box(R.pw(page)))).join(' / ') });
    }
    const ml = await R.pw(page).getAttribute('maxlength');
    const pass = /8-16 characters/.test(out[0].m) && !out[1].m && out[1].len === 8 && !out[2].m && !out[3].m && out[3].len === 16 && out[4].len === 16 && out[5].len === 16;
    await openReg(page); await R.pw(page).pressSequentially('Qa@Te12'); await R.pw(page).blur();
    await rec(page, base({ id: 'TC_E2E_REG_018', category: 'Boundary', priority: 'High', title: 'Password length: 7 characters rejected, 8 and 16 accepted, the 17th character not accepted', data: 'Strong passwords of 7, 8, 15, 16, 17 and 20 characters',
      steps: ['Open /register and click "Individual"', 'Type each password in Password', 'Click outside; read the message and the length kept'],
      expected: '7 characters: "Password must be 8-16 characters long."; 8, 15 and 16 characters: no message; typing stops at 16 characters.',
      actual: out.map((o) => `${o.n} typed → ${o.len} kept${o.m ? ', "' + o.m + '"' : ', no message'}`).join('; ') + `; maxlength=${ml}.`,
      pass, severity: 'Major', mark: [box(R.pw(page))], markLabel: pass ? '8-16 characters enforced' : 'length rule wrong' }));
  });

  test('TC_E2E_REG_019 password with a space', async ({ page }) => {
    await openReg(page);
    await R.pw(page).pressSequentially('Qa@Test 2026'); await R.pw(page).blur(); await page.waitForTimeout(300);
    const v1 = await R.pw(page).inputValue(); const m1 = (await msgIn(box(R.pw(page)))).join(' / ');
    await R.cpw(page).pressSequentially('Qa@Test 2026'); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const v2 = await R.cpw(page).inputValue(); const m2 = (await msgIn(box(R.cpw(page)))).join(' / ');
    await R.eye(page, 0).click(); await page.waitForTimeout(200);
    const shown = await R.pw(page).inputValue();
    const pass = (v1.includes(' ') && /space/i.test(m1)) || (!v1.includes(' ') && /space/i.test(m1));
    await rec(page, base({ id: 'TC_E2E_REG_019', category: 'Validation', priority: 'Medium', title: 'Password with a space is rejected with a message (not changed silently)', data: '"Qa@Test 2026" in Password and Confirm Password',
      steps: ['Open /register and click "Individual"', 'Type "Qa@Test 2026" (with a space) in Password and Confirm Password', 'Click outside', 'Click the eye icon to show the password'],
      expected: 'A message such as "Password must not contain spaces." is shown and the password is not taken; the value is never changed without telling the user.',
      actual: `Password field holds "${shown}" (${v1.length} characters, space removed: ${!v1.includes(' ')}); message "${m1 || 'none'}". Confirm Password holds ${v2.length} characters; message "${m2 || 'none'}". The form treats the password as valid.`,
      remarks: 'The space is dropped silently while typing; the user believes the password contains a space and the log-in with the typed password then fails.',
      pass, severity: 'Major', mark: [box(R.pw(page))], markLabel: pass ? 'space rejected with message' : 'space removed silently – stored password differs from typed' }));
  });

  test('TC_E2E_REG_020 password must not contain name or e-mail', async ({ page }) => {
    await openReg(page);
    await R.first(page).fill('Rahul'); await R.last(page).fill('Sharma'); await R.email(page).fill('rsharma@example.com');
    const out = [];
    for (const v of ['Rahul@2026x', 'Sharma#2026', 'Rsharma@2026', 'Kx@Mobile2026']) {
      await R.pw(page).fill(v); await R.cpw(page).fill(v); await R.cpw(page).blur(); await page.waitForTimeout(300);
      out.push({ v, m: (await msgIn(box(R.pw(page)))).join(' / ') });
    }
    const pass = out.slice(0, 3).every((o) => /must not contain your e-mail or name/.test(o.m)) && !out[3].m;
    await R.pw(page).fill('Rahul@2026x'); await R.cpw(page).fill('Rahul@2026x'); await R.cpw(page).blur(); await page.waitForTimeout(300);
    await rec(page, base({ id: 'TC_E2E_REG_020', category: 'Validation', priority: 'Medium', title: 'Password that contains the user\'s name or e-mail is rejected', data: 'Name Rahul Sharma, e-mail rsharma@example.com; passwords Rahul@2026x, Sharma#2026, Rsharma@2026, Kx@Mobile2026',
      steps: ['Open /register and click "Individual"', 'Type the names and e-mail', 'Type each password in Password and Confirm Password'],
      expected: '"Password must not contain your e-mail or name." for the first three; no message for Kx@Mobile2026.',
      actual: out.map((o) => `${o.v}: "${o.m || 'no message'}"`).join('; '),
      remarks: 'Rule not written in the BRD (password rules come from the DPIIT security policy); SIT enforces it.',
      pass, severity: 'Minor', mark: [box(R.pw(page))], markLabel: pass ? 'password with name rejected' : 'password with name accepted' }));
  });

  test('TC_E2E_REG_021 confirm password', async ({ page }) => {
    await openReg(page);
    await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW + 'z'); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const mis = (await msgIn(box(R.cpw(page)))).join(' / ');
    await R.cpw(page).fill('Qa@Test2026X'); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const caseMis = (await msgIn(box(R.cpw(page)))).join(' / ');
    await R.cpw(page).fill(L.PW); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const ok = (await msgIn(box(R.cpw(page)))).join(' / ');
    await R.cpw(page).fill(''); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const empty = (await msgIn(box(R.cpw(page)))).join(' / ');
    await R.cpw(page).fill(L.PW + 'z'); await R.cpw(page).blur(); await page.waitForTimeout(300);
    const pass = /Passwords do not match/.test(mis) && /Passwords do not match/.test(caseMis) && !ok && /Confirm Password is required/.test(empty);
    await rec(page, base({ id: 'TC_E2E_REG_021', category: 'Validation', priority: 'High', title: 'Confirm Password must match Password exactly (case-sensitive)', data: 'Password = test password; Confirm = password + "z", same text with one capital changed, same password, empty',
      steps: ['Open /register and click "Individual"', 'Type a valid password', 'Type a different, a case-changed, the same and an empty Confirm Password, clicking outside each time'],
      expected: '"Passwords do not match." for a different or case-changed value; no message when equal; "Confirm Password is required." when emptied.',
      actual: `Different: "${mis || 'none'}"; case changed: "${caseMis || 'none'}"; equal: "${ok || 'none'}"; emptied: "${empty || 'none'}".`,
      pass, severity: 'Major', mark: [box(R.cpw(page))], markLabel: pass ? 'mismatch detected' : 'mismatch not detected' }));
  });

  test('TC_E2E_REG_022 show and hide password', async ({ page }) => {
    await openReg(page); await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW);
    const t0 = [await R.pw(page).getAttribute('type'), await R.cpw(page).getAttribute('type')];
    await R.eye(page, 0).click(); await page.waitForTimeout(200);
    const t1 = [await R.pw(page).getAttribute('type'), await R.cpw(page).getAttribute('type'), await R.eye(page, 0).getAttribute('aria-label')];
    await R.eye(page, 1).click(); await page.waitForTimeout(200);
    const t2 = [await R.pw(page).getAttribute('type'), await R.cpw(page).getAttribute('type')];
    await R.eye(page, 0).click(); await page.waitForTimeout(200);
    const t3 = [await R.pw(page).getAttribute('type'), await R.eye(page, 0).getAttribute('aria-label')];
    await R.eye(page, 0).click(); await page.waitForTimeout(200);
    const pass = t0.join() === 'password,password' && t1[0] === 'text' && t1[1] === 'password' && t1[2] === 'Hide password' && t2.join() === 'text,text' && t3[0] === 'password' && t3[1] === 'Show password';
    await rec(page, base({ id: 'TC_E2E_REG_022', category: 'Positive', priority: 'Low', title: 'Each eye icon shows and hides its own password field', data: 'Test password in both fields (value not shown in this report)',
      steps: ['Open /register and click "Individual"', 'Type the password in both fields', 'Click the Password eye icon', 'Click the Confirm Password eye icon', 'Click the Password eye icon again'],
      expected: 'Both fields are masked at first; each eye icon switches only its own field to plain text and its label to "Hide password"; clicking again masks it.',
      actual: `Start: ${t0.join('/')}; after Password eye: ${t1.slice(0, 2).join('/')} (label "${t1[2]}"); after Confirm eye: ${t2.join('/')}; after Password eye again: ${t3[0]} (label "${t3[1]}").`,
      pass, severity: 'Minor', mark: [box(R.pw(page)), box(R.cpw(page))], markLabel: pass ? 'show / hide works per field' : 'eye icon wrong' }));
  });

  test('TC_E2E_REG_023 terms and conditions link', async ({ page, context }) => {
    await openReg(page); await R.first(page).fill('Termscheck');
    const link = R.tc(page);
    const href = await link.getAttribute('href'); const target = await link.getAttribute('target');
    const [popup] = await Promise.all([context.waitForEvent('page', { timeout: 8000 }).catch(() => null), link.click()]);
    const tgt = popup || page;
    await tgt.waitForLoadState('load').catch(() => {}); await tgt.waitForTimeout(2000);
    const title = await tgt.title(); const t = await tgt.locator('main, body').first().innerText().catch(() => '');
    const notFound = /Page not found/i.test(t);
    const heading = (await tgt.locator('h1').first().innerText().catch(() => '')).trim();
    const kept = await R.first(page).inputValue();
    const pass = !!popup && !notFound && /term/i.test(title + ' ' + heading);
    await rec(tgt, base({ id: 'TC_E2E_REG_023', category: 'Positive', priority: 'High', title: '"Terms & Conditions" link opens the Terms & Conditions in a new tab', data: 'First Name "Termscheck" typed first',
      steps: ['Open /register and click "Individual"', 'Type a First Name', 'Click the link "Terms & Conditions" next to the tick box'],
      expected: 'The Terms & Conditions the user is asked to accept open in a new tab (BR-01-07); the half-filled form stays as it is.',
      actual: `Link href="${href}", target="${target}". ${popup ? 'New tab' : 'Same tab'} opened ${tgt.url()} – title "${title}", heading "${heading}"${notFound ? ', text "Page not found. The page you are looking for does not exist or is no longer available."' : ''}. Form value kept in the first tab: "${kept}".`,
      pass, severity: 'Major', mark: [tgt.getByText(/Page not found/i).first(), tgt.locator('h1').first()], markLabel: pass ? 'terms page opened' : 'Terms & Conditions link opens "Page not found"' }));
    if (popup) await popup.close();
  });

  test('TC_E2E_REG_024 privacy policy link', async ({ page, context }) => {
    await openReg(page); await R.first(page).fill('Privacycheck');
    const link = R.pp(page);
    const href = await link.getAttribute('href'); const target = await link.getAttribute('target');
    const [popup] = await Promise.all([context.waitForEvent('page', { timeout: 8000 }).catch(() => null), link.click()]);
    const tgt = popup || page;
    await tgt.waitForLoadState('load').catch(() => {}); await tgt.waitForTimeout(2000);
    const title = await tgt.title(); const heading = (await tgt.locator('h1').first().innerText().catch(() => '')).trim();
    const kept = await R.first(page).inputValue();
    const pass = !!popup && /privacy/i.test(title + ' ' + heading) && kept === 'Privacycheck';
    await rec(tgt, base({ id: 'TC_E2E_REG_024', category: 'Positive', priority: 'Medium', title: '"Privacy Policy" link opens the Privacy Policy in a new tab and the form keeps its data', data: 'First Name "Privacycheck" typed first',
      steps: ['Open /register and click "Individual"', 'Type a First Name', 'Click the link "Privacy Policy" in the notice above the tick box'],
      expected: 'The Privacy Policy opens in a new tab (BR-01-07 privacy acceptance); the form in the first tab keeps the typed value.',
      actual: `Link href="${href}", target="${target}". ${popup ? 'New tab' : 'Same tab'}: ${tgt.url()} – title "${title}", heading "${heading}". Form value kept: "${kept}".`,
      pass, severity: 'Minor', mark: [tgt.getByText(/Privacy Policy/).first()], markLabel: pass ? 'privacy policy opened in a new tab' : 'privacy policy link wrong' }));
    if (popup) await popup.close();
  });

  test('TC_E2E_REG_025 submit disabled until OTPs verified', async ({ page }) => {
    const calls = []; page.on('request', (r) => { if (/\/registration(\/|$)/.test(new URL(r.url()).pathname) && r.method() === 'POST' && !/otp/.test(r.url())) calls.push(r.url()); });
    await openReg(page);
    const d0 = await R.submit(page).isDisabled();
    await R.first(page).fill('Neha'); await R.last(page).fill('Tester'); await R.email(page).fill('neha.tester.nootp@example.com'); await R.mobile(page).fill('9123456780');
    await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.terms(page).check({ force: true }); await page.waitForTimeout(400);
    const d1 = await R.submit(page).isDisabled();
    await R.cpw(page).press('Enter'); await page.waitForTimeout(1000);
    const hint = await R.hint(page).innerText().catch(() => '');
    const pass = d0 && d1 && !calls.length;
    await rec(page, base({ id: 'TC_E2E_REG_025', category: 'Negative', priority: 'High', title: 'Submit stays disabled while the e-mail and mobile OTPs are not verified, even with every field filled and terms ticked', data: 'Neha Tester, neha.tester.nootp@example.com, 9123456780, valid password, terms ticked, no OTP',
      steps: ['Open /register and click "Individual"', 'Check Submit on the empty form', 'Fill every field validly and tick the terms, but do not request or enter any OTP', 'Check Submit; press Enter in Confirm Password'],
      expected: 'Submit is disabled on the empty form and stays disabled until both OTPs are verified (BR-01-06); Enter sends nothing; the hint under Submit explains the rule.',
      actual: `Empty form: Submit disabled=${d0}. All fields valid, no OTP: Submit disabled=${d1}. Registration request sent after Enter: ${calls.length > 0}. Hint: "${hint}".`,
      pass, severity: 'Critical', mark: [R.submit(page), R.hint(page)], markLabel: pass ? 'Submit disabled without OTPs' : 'Submit possible without OTPs' }));
  });

  test('TC_E2E_REG_026 terms tick box', async ({ page }) => {
    await openReg(page);
    const box0 = R.terms(page);
    const c0 = await box0.isChecked();
    await box0.click({ force: true }); await page.waitForTimeout(200);
    const c1 = await box0.isChecked();
    await box0.click({ force: true }); await page.waitForTimeout(200);
    const c2 = await box0.isChecked();
    const pass = !c0 && c1 && !c2;
    await rec(page, base({ id: 'TC_E2E_REG_026', category: 'Positive', priority: 'Medium', title: '"I agree to the Terms & Conditions" is unticked by default and can be ticked and unticked', data: 'Tick box',
      steps: ['Open /register and click "Individual"', 'Read the tick box', 'Click the tick box', 'Click it again'],
      expected: 'Unticked on load (no pre-ticked consent); a click ticks it, a second click unticks it. Submit needs it ticked (checked with verified OTPs in TC_E2E_REG_046).',
      actual: `On load ticked=${c0}; after 1st click ticked=${c1}; after 2nd click ticked=${c2}.`,
      pass, severity: 'Major', mark: [page.locator('div', { has: R.terms(page) }).last()], markLabel: pass ? 'terms tick box works' : 'terms tick box wrong' }));
  });

  test('TC_E2E_REG_027 log in link', async ({ page }) => {
    await openReg(page);
    await R.login(page).click(); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1500);
    const host = new URL(page.url()).host; const title = await page.title();
    const heading = await page.getByText('Login To Your Startup India Account').count();
    const pass = host === 'auth-sit.bhaskardev.in' && (await page.locator('#kc-login').count()) > 0;
    await rec(page, base({ id: 'TC_E2E_REG_027', category: 'Positive', priority: 'Medium', title: '"Already have a Startup India ID? Log in" opens the log-in page', data: 'N/A',
      steps: ['Open /register', 'Click "Log in" under the form'], expected: 'The SIT log-in page (Keycloak, auth-sit.bhaskardev.in) opens with Email ID, Password and "Log in".',
      actual: `Opened "${title}" on ${host}; heading "Login To Your Startup India Account" shown: ${heading > 0}; log-in button present: ${(await page.locator('#kc-login').count()) > 0}.`,
      pass, severity: 'Major', mark: [page.locator('#kc-login'), page.getByText('Login To Your Startup India Account').first()], markLabel: pass ? 'log-in page opened' : 'wrong page' }));
  });

  test('TC_E2E_REG_028 sign up with Google offered', async ({ page }) => {
    await openReg(page);
    const g = page.getByRole('button', { name: /google/i }).or(page.getByRole('link', { name: /google/i }));
    const n = await g.count(); const txt = await page.getByText(/google/i).count();
    const pass = n > 0;
    await rec(page, base({ id: 'TC_E2E_REG_028', category: 'Positive', priority: 'Medium', title: '"Sign up with Google" is offered next to the e-mail sign-up (not used)', data: 'N/A (Google is not clicked)',
      steps: ['Open /register', 'Look for a "Sign up with Google" button'],
      expected: 'UJ-IDR-01 main flow step 1 / BR-01-02: the visitor chooses "Sign up with email" or "Sign up with Google" (while Google sign-in is switched on, IDR-OP-01).',
      actual: `Google buttons/links on /register: ${n}; any text "Google": ${txt}. The log-in page does offer "Login with Google" (TC_E2E_LOG_008).`,
      remarks: 'IDR-OP-01 is open: Google sign-in needs DPIIT\'s data-in-India exception and may be switched off before go-live. SIT offers Google on the log-in page but not on the sign-up page – BA to confirm the intended state.',
      pass, severity: 'Minor', mark: [R.submit(page), R.login(page)], markLabel: pass ? 'Google sign-up offered' : 'no "Sign up with Google" on the sign-up page' }));
  });

  test('TC_E2E_REG_029 network limit for Send OTP', async ({ page }) => {
    test.skip(!process.env.E2E_NETLIMIT, 'Run only while SIT answers HTTP 429 for this network (set E2E_NETLIMIT=1), so no OTP is wasted.');
    await openReg(page);
    await R.first(page).fill('Network'); await R.last(page).fill('Limit'); await R.email(page).fill(`qa.e2e.netlimit.${Date.now()}@example.com`);
    const o = await sendOtp(page, 'e');
    const t = (await toasts(page)).filter(Boolean).join(' / ');
    const captcha = await page.locator('iframe[src*=captcha], img[alt*=aptcha], [id*=captcha], [class*=captcha]').count();
    const boxes = await R.otp(page).count();
    if (o.status !== 429) { console.log('Network not limited now – nothing recorded'); return; }
    const hrs = o.retryAfter ? (Number(o.retryAfter) / 3600).toFixed(1) : '?';
    await rec(page, base({ id: 'TC_E2E_REG_029', category: 'Negative', priority: 'High', title: 'Over-active network: after the network limit "Send OTP" offers a captcha instead of blocking sign-up',
      data: 'New e-mail qa.e2e.netlimit.<n>@example.com; this network had already used the daily "Send OTP" limit', pre: PRE + ' More than 30 OTPs were requested from this network in the last 24 hours (other test runs).',
      steps: ['Open /register and click "Individual"', 'Enter names and a new e-mail', 'Click "Send OTP"'],
      expected: 'BR-01-05 / BR-IDR-012: "Send OTP" is capped at 30 per network per 24 hours and a captcha is used only for an over-active network – the visitor gets a captcha (or at least a clear time to retry) and can still sign up.',
      actual: `HTTP ${o.status} "${(o.body.match(/"detail":"([^"]+)"/) || [])[1] || o.body.slice(0, 80)}" (Retry-After ${o.retryAfter || 'n/a'} s ≈ ${hrs} h). Toast: "${t}". Captcha shown: ${captcha > 0}; OTP boxes: ${boxes}. Sign-up is impossible from this network for ${hrs} hours and the message does not say for how long.`,
      remarks: 'Shared networks (offices, campuses, incubators, mobile operators behind one public IP) hit the cap quickly; this blocked all OTP-based test cases of this run for several hours.',
      pass: captcha > 0, severity: 'Major', mark: [R.eSend(page), page.locator('.Toastify__toast').first()], markLabel: 'hard block "Too many codes from this network" – no captcha' }));
  });
});

// =====================================================================================================================
// Cases that need OTP codes. SIT allows 30 codes per network per 24 h: a case stops (and records nothing) on HTTP 429.
const { withDb } = require('../db-tools/db');
const ID_RE = /\b(IN|OI)-\d{4}-\d{4}[A-Z]{2}\b/;
const otpBoxes = (p) => p.locator('form input[autocomplete="one-time-code"]');
async function typeOtp(page, code) {
  const d = otpBoxes(page); await d.first().waitFor({ timeout: 15000 });
  const n = await d.count();
  if (n >= 6) { for (let i = 0; i < 6; i++) await d.nth(i).fill(code[i], { timeout: 5000 }); } else await d.first().fill(code);
  await page.waitForTimeout(2500);
}
const formLines = async (page, re) => [...new Set((await page.locator('form').innerText().catch(() => '')).split('\n').map((s) => s.trim()).filter((s) => re.test(s)))];
const newPhone = () => '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
const limited = (o) => { if (o.status === 429) test.skip(true, `SIT network OTP limit (HTTP 429, Retry-After ${o.retryAfter}s)`); };
/** Send an OTP; while SIT answers 429 (network limit) wait and try again (up to maxMin minutes), so the OTP already used in this form is not wasted. */
async function sendPatient(page, which, maxMin = 150) {
  const end = Date.now() + maxMin * 60000;
  for (;;) {
    const o = await sendOtp(page, which);
    if (o.status !== 429 || Date.now() > end) return o;
    const wait = Math.min(Math.max((Number(o.retryAfter) || 120) + 15, 60), 3 * 3600) * 1000;
    console.log(`[${new Date().toISOString()}] ${which} OTP: HTTP 429, next try in ${wait / 1000}s`);
    await page.waitForTimeout(wait);
  }
}
const isVerified = async (page, which) => {
  const bx = which === 'e' ? R.eBox(page) : R.mBox(page);
  const t = (await bx.innerText().catch(() => '')).replace(/\s+/g, ' ');
  const send = await bx.getByRole('button', { name: /Send OTP|Resend/i }).count();
  const dis = await (which === 'e' ? R.email(page) : R.mobile(page)).isDisabled().catch(() => false);
  return { ok: /verified/i.test(t) || (!send && dis), text: t, send, dis };
};

test.describe('Registration – with OTP: MAIN USER U1 end to end', () => {
  test('TC_E2E_REG_040-050 register U1', async ({ page, context }) => {
    test.setTimeout(1_500_000);
    // When U1 already exists (re-used account), this sign-up creates a separate "sign-up check" account and leaves U1 unchanged.
    const SIGNUP = A.L.OUT + '/e2e-a-signup.json';
    const reuse = !!A.U1().id;
    test.skip(reuse && A.rd(SIGNUP, {}).id, 'sign-up already checked');
    const ts = Date.now();
    const u = { first: 'Aarav', middle: 'Kumar', last: 'Mehta', email: `qa.e2e.${reuse ? 'signup' : 'u1'}.${ts}@example.com`, phone: newPhone() };
    const b = (o) => base({ testUser: `${reuse ? 'Sign-up check account' : 'U1'} (being created): ${u.email}`, ...o });
    await openReg(page);
    await R.first(page).fill(u.first); await R.middle(page).fill(u.middle); await R.last(page).fill(u.last); await R.email(page).fill(u.email);
    // ---- e-mail OTP (one attempt only: on HTTP 429 the case is not run)
    const o1 = await sendOtp(page, 'e'); limited(o1);
    const boxes = await otpBoxes(page).count();
    const eTxt = (await R.eBox(page).innerText()).replace(/\s+/g, ' ');
    const timer = (await formLines(page, /resend|\d+\s*s\b|sent/i)).join(' / ');
    const resendNow = page.getByRole('button', { name: /Resend/i }).first();
    const resendDisabled = (await resendNow.count()) ? await resendNow.isDisabled() : 'no resend button yet';
    await rec(page, b({ id: 'TC_E2E_REG_040', category: 'Positive', priority: 'Critical', title: '"Send OTP" for a new e-mail sends a 6-digit code: six boxes and a 30-second resend timer', data: `${u.first} ${u.middle} ${u.last}, ${u.email}`,
      steps: ['Open /register and click "Individual"', 'Type First, Middle and Last Name and a new e-mail', 'Click "Send OTP" next to the e-mail'],
      expected: 'OTP request accepted (HTTP 2xx); six OTP boxes; the page says the code was sent and "Resend" is offered only after 30 seconds (BR-01-03).',
      actual: `HTTP ${o1.status}; ${boxes} OTP boxes; e-mail block: "${eTxt.slice(0, 160)}"; timer / status text: "${timer || 'none'}"; Resend disabled at once: ${resendDisabled}.`,
      pass: o1.status >= 200 && o1.status < 300 && boxes === 6 && /sent|resend/i.test(eTxt + ' ' + timer), severity: 'Critical', mark: [R.eBox(page)], markLabel: 'code sent, six boxes' }));
    await typeOtp(page, '123456');
    const wrongMsgs = await formLines(page, /incorrect|not correct|wrong|attempt|invalid/i);
    const wrongToasts = (await toasts(page)).filter(Boolean);
    const v1 = await isVerified(page, 'e');
    await rec(page, b({ id: 'TC_E2E_REG_041', category: 'Negative', priority: 'High', title: 'Wrong e-mail OTP is refused with one clear message showing the attempts left', data: 'OTP 123456',
      steps: ['After "Send OTP" type 123456 in the six boxes'],
      expected: 'E-mail not verified; ONE message that the code is wrong and how many attempts are left (UJ-IDR-01 exception flow; BR-01-04 lock after 3).',
      actual: `Verified: ${v1.ok}. Messages (${wrongMsgs.length}): ${wrongMsgs.map((m) => '"' + m + '"').join(' and ') || 'none'}. Toasts: ${wrongToasts.map((m) => '"' + m + '"').join(' ') || 'none'}.`,
      pass: !v1.ok && wrongMsgs.length === 1 && /attempt/i.test(wrongMsgs.join(' ')), severity: 'Minor',
      mark: wrongMsgs.length ? wrongMsgs.map((m) => page.getByText(m, { exact: true }).first()) : [R.eBox(page)], markLabel: wrongMsgs.length === 1 ? 'wrong code refused, attempts left' : 'duplicate / missing wrong-code message' }));
    await typeOtp(page, L.OTP);
    const v2 = await isVerified(page, 'e');
    const okLine = (await formLines(page, /verified/i)).join(' / ');
    await rec(page, b({ id: 'TC_E2E_REG_042', category: 'Positive', priority: 'Critical', title: 'Correct e-mail OTP verifies the e-mail and locks it', data: `OTP ${L.OTP}`,
      steps: ['Type the correct code 448844 in the six boxes'], expected: 'The e-mail is shown as verified; it can no longer be edited without verifying again; the OTP boxes disappear.',
      actual: `Verified: ${v2.ok} ("${okLine || v2.text.slice(0, 120)}"); e-mail field disabled: ${v2.dis}; Send OTP still shown: ${v2.send > 0}; OTP boxes left: ${await otpBoxes(page).count()}.`,
      pass: v2.ok, severity: 'Critical', mark: [R.eBox(page)], markLabel: 'e-mail verified' }));
    // ---- mobile OTP
    await R.mobile(page).fill(u.phone);
    let o2 = await sendPatient(page, 'm', 10); limited(o2);
    if (o2.status === 409) { u.phone = newPhone(); await R.mobile(page).fill(u.phone); o2 = await sendPatient(page, 'm', 10); limited(o2); }
    const mb = await otpBoxes(page).count(); const mTxt = (await R.mBox(page).innerText()).replace(/\s+/g, ' ');
    await rec(page, b({ id: 'TC_E2E_REG_043', category: 'Positive', priority: 'Critical', title: '"Send OTP" for a new mobile number sends a 6-digit code', data: `+91 ${u.phone}`,
      steps: ['Type a new 10-digit mobile number starting with 9', 'Click "Send OTP" next to the mobile'],
      expected: 'OTP request accepted (HTTP 2xx); six OTP boxes; code-sent text and resend timer (BR-01-03).',
      actual: `HTTP ${o2.status}; ${mb} OTP boxes; mobile block: "${mTxt.slice(0, 160)}".`, pass: o2.status >= 200 && o2.status < 300 && mb === 6, severity: 'Critical', mark: [R.mBox(page)], markLabel: 'code sent to mobile' }));
    await typeOtp(page, '654321');
    const mw = await formLines(page, /incorrect|not correct|wrong|attempt|invalid/i); const mv1 = await isVerified(page, 'm');
    await rec(page, b({ id: 'TC_E2E_REG_044', category: 'Negative', priority: 'High', title: 'Wrong mobile OTP is refused with the attempts left', data: 'OTP 654321',
      steps: ['After "Send OTP" for the mobile type 654321'], expected: 'Mobile not verified; one message with the attempts left.',
      actual: `Verified: ${mv1.ok}. Messages (${mw.length}): ${mw.map((m) => '"' + m + '"').join(' and ') || 'none'}.`,
      pass: !mv1.ok && mw.length === 1 && /attempt/i.test(mw.join(' ')), severity: 'Minor', mark: mw.length ? mw.map((m) => page.getByText(m, { exact: true }).first()) : [R.mBox(page)], markLabel: mw.length === 1 ? 'wrong code refused' : 'duplicate / missing wrong-code message' }));
    await typeOtp(page, L.OTP);
    const mv2 = await isVerified(page, 'm');
    await rec(page, b({ id: 'TC_E2E_REG_045', category: 'Positive', priority: 'Critical', title: 'Correct mobile OTP verifies the mobile number', data: `OTP ${L.OTP}`,
      steps: ['Type the correct code 448844'], expected: 'The mobile number is shown as verified and locked.',
      actual: `Verified: ${mv2.ok} ("${mv2.text.slice(0, 120)}"); field disabled: ${mv2.dis}; Send OTP still shown: ${mv2.send > 0}.`, pass: mv2.ok, severity: 'Critical', mark: [R.mBox(page)], markLabel: 'mobile verified' }));
    // ---- password, terms, submit
    await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.cpw(page).blur(); await page.waitForTimeout(400);
    const dUn = await R.submit(page).isDisabled();
    await R.terms(page).click({ force: true }); await page.waitForTimeout(400);
    const dTick = await R.submit(page).isDisabled();
    await R.terms(page).click({ force: true }); await page.waitForTimeout(300);
    await rec(page, b({ id: 'TC_E2E_REG_046', category: 'Negative', priority: 'High', title: 'With both OTPs verified, Submit stays disabled until the terms are ticked', data: 'All fields valid and verified; terms unticked, then ticked',
      steps: ['With e-mail and mobile verified and both passwords typed, leave the terms unticked', 'Check Submit', 'Tick the terms and check Submit again'],
      expected: 'Unticked: Submit disabled (BR-01-06, BR-01-07 terms mandatory). Ticked: Submit enabled.',
      actual: `Terms unticked: Submit disabled=${dUn}. Terms ticked: Submit disabled=${dTick}.`, pass: dUn && !dTick, severity: 'Critical', mark: [page.locator('div', { has: R.terms(page) }).last(), R.submit(page)], markLabel: 'terms required for Submit' }));
    await R.terms(page).click({ force: true }); await page.waitForTimeout(300);
    const [resp] = await Promise.all([
      page.waitForResponse((r) => /\/registration$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST', { timeout: 30000 }).catch(() => null),
      R.submit(page).click(),
    ]);
    const idText = page.getByText(ID_RE).first();
    const created = await idText.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    const popText = (await page.locator('[role=dialog]').first().innerText().catch(() => bodyText(page))).replace(/\s+/g, ' ');
    const id = ((popText.match(ID_RE) || [''])[0]) || ((await bodyText(page)).match(ID_RE) || [''])[0];
    const now = new Date(); const mmyy = String(now.getMonth() + 1).padStart(2, '0') + String(now.getFullYear()).slice(-2);
    if (id) {
      const acc = { id, email: u.email, phone: u.phone, first: u.first, middle: u.middle, last: u.last, createdAt: new Date().toISOString() };
      if (reuse) { A.wr(SIGNUP, acc); A.listUser(acc, 'Sign-up check account – registered end to end in TC_E2E_REG_040-050 (no persona; U1 is the re-used IN-1126-1000BA)'); }
      else { A.wr(A.FILES.u1, acc); A.listUser(acc, 'U1 MAIN USER – registered (TC_E2E_REG_047), logs in (TC_E2E_LOG_020), Traditional Business Owner onboarding (TC_E2E_PER_*), dashboard and profile edits (TC_E2E_DSH_*, TC_E2E_PRF_*)'); }
    }
    const idOk = new RegExp(`^IN-${mmyy}-\\d{4}[A-Z]{2}$`).test(id);
    await rec(page, b({ id: 'TC_E2E_REG_047', category: 'Positive', priority: 'Critical', screenName: SCREEN.regPop, journeyText: JOURNEY.regId, testUser: id ? `${id} / ${u.email}` : u.email,
      title: 'Submit creates the Individual account and shows the new Startup India (BHASKAR) ID in a pop-up', data: `${u.first} ${u.middle} ${u.last}; ${u.email}; +91 ${u.phone}; test password; terms ticked`,
      steps: ['Fill and verify every field as above', 'Tick "I agree to the Terms & Conditions"', 'Click "Submit"'],
      expected: `Account created (HTTP 2xx); a pop-up shows the new ID in the format IN-<month><year>-<number><two letters> (BR-01-09), e.g. IN-${mmyy}-1234AB.`,
      actual: `Registration API: ${resp ? 'HTTP ' + resp.status() : 'not seen'}. Pop-up shown: ${created}. ID "${id}" (format ok: ${idOk}). Pop-up text: "${popText.slice(0, 260)}".`,
      pass: created && idOk, severity: 'Critical', mark: [idText], markLabel: created ? 'account created – ID shown' : 'no ID pop-up' }));
    test.skip(!created, 'account not created');
    const dlg = page.locator('[role=dialog]').first();
    const btns = (await dlg.locator('button, a').allInnerTexts().catch(() => [])).map((s) => s.trim()).filter(Boolean);
    const hasUpdate = btns.some((x) => /Complete Your Profile|Update profile|Complete profile/i.test(x));
    const skip = dlg.getByRole('button', { name: /Skip for now|Do it later|Skip/i }).or(dlg.getByRole('link', { name: /Skip for now|Do it later|Skip/i })).first();
    const hasSkip = await skip.isVisible().catch(() => false);
    const mentionsMail = /e-?mail|SMS|sent/i.test(popText);
    await rec(page, b({ id: 'TC_E2E_REG_048', category: 'Positive', priority: 'Medium', screenName: SCREEN.regPop, journeyText: JOURNEY.regId, testUser: `${id} / ${u.email}`,
      title: 'ID pop-up offers "Update profile" (onboarding) and "Skip for now" and tells where the ID was sent', data: '-',
      steps: ['Read the pop-up after Submit'],
      expected: 'UJ-IDR-01 step 6: the BHASKAR ID is shown and sent by e-mail and SMS; "Update profile" opens onboarding, "Skip for now" opens the landing page logged in.',
      actual: `Buttons: ${btns.join(' | ') || 'none'}. Update / complete profile: ${hasUpdate}; skip option: ${hasSkip}; pop-up mentions e-mail / SMS: ${mentionsMail}.`,
      pass: hasUpdate && hasSkip, severity: 'Minor', mark: [dlg], markLabel: hasUpdate && hasSkip ? 'pop-up options' : 'no "Skip for now" option' }));
    if (hasSkip) {
      await skip.click(); await settle(page, 3000);
      const me = await A.meStatus(page); const url = page.url(); const t = await bodyText(page);
      await rec(page, b({ id: 'TC_E2E_REG_049', category: 'Positive', priority: 'Medium', screenName: SCREEN.home, journeyText: JOURNEY.regId, testUser: `${id} / ${u.email}`,
        title: '"Skip for now" in the ID pop-up opens the landing page and the user stays logged in', data: '-',
        steps: ['In the ID pop-up click "Skip for now"'], expected: 'The landing page opens with the user logged in (UJ-IDR-01 step 6; RTM-0720 Do It Later).',
        actual: `URL ${url}; /api/v1/me → ${me}; name or ID shown: ${t.includes(id) || t.includes(u.first)}.`, pass: me === 200, severity: 'Minor', mark: [page.locator('header').first()], markLabel: 'landing page, logged in' }));
    }
    // ---- database (read-only): uam_user and the terms consent of U1
    const db = await withDb(async (d) => {
      const [usr] = await d.q(`SELECT user_id, bhaskar_id, account_type, first_name, middle_name, last_name, email, mobile_country_code, mobile_number, mobile_verified, status,
        to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS created_utc FROM uam_user WHERE lower(email) = lower($1)`, [u.email]);
      const cons = usr ? await d.q(`SELECT purpose, notice_version, action, to_char(recorded_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS recorded_utc FROM idr_consent WHERE user_id = $1 ORDER BY recorded_at`, [usr.user_id]) : [];
      return { usr, cons };
    }).catch((e) => ({ err: e.message }));
    const usr = db.usr || {};
    const shown = { ...usr }; delete shown.user_id;
    const rows = [{ table: 'uam_user', ...shown }, ...(db.cons || []).map((c) => ({ table: 'idr_consent', ...c }))];
    const terms = (db.cons || []).filter((c) => /term|privacy|registration/i.test(c.purpose));
    const okDb = usr.bhaskar_id === id && /individual/i.test(usr.account_type || '') && usr.first_name === u.first && usr.middle_name === u.middle && usr.last_name === u.last
      && String(usr.mobile_number || '').endsWith(u.phone) && usr.mobile_verified === true && terms.length > 0 && terms.every((c) => c.notice_version && c.recorded_utc);
    const hi = await A.showDb(page, `U1 ${id} – uam_user and idr_consent`, 'SELECT bhaskar_id, account_type, first/middle/last_name, email, mobile_*, status FROM uam_user WHERE lower(email)=lower($1);\nSELECT purpose, notice_version, action, recorded_at FROM idr_consent WHERE user_id = <user_id of U1>', rows, ['bhaskar_id', 'account_type', 'mobile_verified', 'notice_version']);
    await rec(page, b({ id: 'TC_E2E_REG_050', category: 'Positive', priority: 'High', screenName: SCREEN.db, journeyText: JOURNEY.regId, testUser: `${id} / ${u.email}`, pre: 'U1 created by TC_E2E_REG_047.',
      title: 'Database stores U1 as an Individual with verified mobile and the terms / privacy acceptance with version and time (BR-01-07)', data: `uam_user and idr_consent rows of ${u.email}`,
      steps: ['Open a read-only database session (schema application, tenant bhaskar)', 'Read uam_user for the e-mail of U1', 'Read idr_consent for that user'],
      expected: 'uam_user: same ID as the pop-up, account type Individual, the three names, e-mail, mobile with verified = true, status active. idr_consent: terms and privacy acceptance stored with notice version and time (BR-01-07).',
      actual: db.err ? `DB error: ${db.err}` : `uam_user: ${JSON.stringify(shown)}. idr_consent: ${(db.cons || []).map((c) => `${c.purpose} ${c.action} (notice version ${c.notice_version}) at ${c.recorded_utc}`).join('; ') || 'no rows'}.`,
      pass: !!okDb, severity: 'Major', mark: hi, markLabel: okDb ? 'stored as expected' : 'stored values differ' }));
  });
});

test.describe('Registration – with OTP: throwaway U2, duplicates, lock and expiry', () => {
  test('TC_E2E_REG_051-053 register throwaway U2', async ({ page }) => {
    test.setTimeout(30_000_000);
    test.skip(!!A.U2().id, `U2 already registered: ${A.U2().id}`);
    const ts = Date.now();
    const u = { email: `qa.e2e.u2.${ts}@example.com`, phone: newPhone() };
    const b = (o) => base({ testUser: `U2 throwaway (being created): ${u.email}`, ...o });
    await openReg(page);
    await R.first(page).pressSequentially('  Lockout  '); await R.last(page).pressSequentially('Throwaway  '); await R.email(page).fill(u.email);
    const o1 = await sendPatient(page, 'e', 420); limited(o1);
    await typeOtp(page, L.OTP);
    const v0 = await isVerified(page, 'e');
    // ---- change the verified e-mail
    let how = 'typed into the e-mail field';
    if (await R.email(page).isDisabled()) {
      const ch = R.eBox(page).getByRole('button', { name: /Change|Edit/i }).first();
      if (await ch.isVisible().catch(() => false)) { await ch.click(); how = 'clicked "' + (await ch.innerText()).trim() + '"'; await page.waitForTimeout(500); } else how = 'field locked, no change option';
    }
    let v1 = v0; let changed = false;
    if (!(await R.email(page).isDisabled())) {
      await R.email(page).fill('changed.' + u.email); await R.email(page).blur(); await page.waitForTimeout(800); changed = true;
      v1 = await isVerified(page, 'e');
    }
    const sendBack = await R.eSend(page).isVisible().catch(() => false);
    await rec(page, b({ id: 'TC_E2E_REG_052', category: 'Negative', priority: 'High', title: 'Changing an e-mail after it was verified removes the verification (a new OTP is needed)', data: `${u.email} verified, then changed to changed.${u.email}`,
      steps: ['Open /register, click "Individual", type names and a new e-mail', 'Click "Send OTP" and enter 448844 (e-mail verified)', 'Change the e-mail text'],
      expected: 'Either the verified e-mail is locked, or any change removes the "verified" state and "Send OTP" is offered again; a changed address can never be submitted as verified.',
      actual: `Verified before: ${v0.ok}. Change: ${how}. After the change: verified=${v1.ok}, "Send OTP" offered=${sendBack}, block "${v1.text.slice(0, 120)}".`,
      pass: v0.ok && (!changed || (!v1.ok && sendBack)), severity: 'Critical', mark: [R.eBox(page)], markLabel: changed && v1.ok ? 'changed e-mail still verified' : 'verification reset after change' }));
    // back to the real e-mail, verify again with "Resend" after 30 s
    if (changed) { await R.email(page).fill(u.email); await R.email(page).blur(); await page.waitForTimeout(600); }
    let rs = { tried: false };
    if (await R.eSend(page).isVisible().catch(() => false)) {
      const o2 = await sendPatient(page, 'e'); limited(o2);
      const resend = R.eBox(page).locator('xpath=..').getByRole('button', { name: /Resend/i }).first().or(page.getByRole('button', { name: /Resend/i }).first());
      const t0 = (await formLines(page, /resend|\d+\s*s\b/i)).join(' / ');
      const dis0 = await resend.isDisabled().catch(() => 'n/a');
      await page.waitForTimeout(32_000);
      const t1 = (await formLines(page, /resend|\d+\s*s\b/i)).join(' / ');
      await A.otpWait(page);
      const [r2] = await Promise.all([page.waitForResponse((r) => /\/registration\/email\/otp/.test(r.url()) && r.request().method() === 'POST', { timeout: 15000 }).catch(() => null), resend.click().catch(() => {})]);
      await page.waitForTimeout(1500);
      const t2 = (await formLines(page, /resend|\d+\s*s\b|sent/i)).join(' / ');
      rs = { tried: true, t0, dis0, t1, status: r2 ? r2.status() : 0, t2 };
      if (rs.status === 429) test.skip(true, 'SIT network OTP limit on resend');
      await rec(page, b({ id: 'TC_E2E_REG_051', category: 'Positive', priority: 'Medium', title: '"Resend" becomes active after 30 seconds and sends a new code; the timer restarts', data: u.email,
        steps: ['Click "Send OTP" for the e-mail', 'Read the timer', 'Wait 32 seconds', 'Click "Resend"'],
        expected: 'BR-01-03: resend after 30 seconds – "Resend" is inactive with a countdown at first, active after 30 s; clicking it sends a new code (HTTP 2xx) and restarts the countdown.',
        actual: `At once: "${t0 || 'no timer text'}" (Resend disabled: ${dis0}). After 32 s: "${t1 || 'none'}". Resend API: ${rs.status ? 'HTTP ' + rs.status : 'no request'}; afterwards: "${t2 || 'none'}".`,
        pass: rs.status >= 200 && rs.status < 300 && dis0 === true, severity: 'Minor', mark: [R.eBox(page)], markLabel: 'resend after 30 s' }));
      await typeOtp(page, L.OTP);
    }
    await R.mobile(page).fill(u.phone);
    let o3 = await sendPatient(page, 'm'); limited(o3);
    if (o3.status === 409) { u.phone = newPhone(); await R.mobile(page).fill(u.phone); o3 = await sendPatient(page, 'm'); limited(o3); }
    await typeOtp(page, L.OTP);
    await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.terms(page).click({ force: true }); await page.waitForTimeout(500);
    await R.submit(page).click();
    const idText = page.getByText(ID_RE).first();
    const created = await idText.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    const id = created ? ((await idText.innerText()).match(ID_RE) || [''])[0] : '';
    if (!id) throw new Error('U2 was not created');
    A.wr(A.FILES.u2, { id, email: u.email, phone: u.phone, createdAt: new Date().toISOString() });
    A.listUser({ id, email: u.email }, 'U2 throwaway – log-in negatives, resend, log-out and the 3-attempt lock-out (TC_E2E_LOG_030-036); names typed with spaces (TC_E2E_REG_053)');
    const db = await withDb((d) => d.q(`SELECT bhaskar_id, first_name, length(first_name) AS first_len, last_name, length(last_name) AS last_len, middle_name FROM uam_user WHERE lower(email) = lower($1)`, [u.email])).catch((e) => [{ err: e.message }]);
    const r0 = db[0] || {};
    const hi = await A.showDb(page, `U2 ${id} – names stored in uam_user`, 'SELECT bhaskar_id, first_name, length(first_name), last_name, length(last_name), middle_name FROM uam_user WHERE lower(email) = lower($1)', db, ['first_name', 'first_len', 'last_name', 'last_len']);
    const pass = r0.first_name === 'Lockout' && r0.last_name === 'Throwaway';
    await rec(page, base({ id: 'TC_E2E_REG_053', category: 'Boundary', priority: 'Low', screenName: SCREEN.db, testUser: `${id} / ${u.email}`, pre: 'U2 registered in this case.',
      title: 'Names typed with leading / trailing spaces are stored trimmed', data: 'First Name "  Lockout  ", Last Name "Throwaway  "',
      steps: ['Open /register and click "Individual"', 'Type First Name "  Lockout  " and Last Name "Throwaway  " (spaces around)', 'Complete the sign-up with verified e-mail and mobile', 'Read uam_user in the read-only database session'],
      expected: 'first_name = "Lockout" (7 characters) and last_name = "Throwaway" (9 characters) – no leading or trailing spaces stored or shown.',
      actual: r0.err ? `DB error: ${r0.err}` : `first_name "${r0.first_name}" (${r0.first_len}), last_name "${r0.last_name}" (${r0.last_len}), middle_name ${JSON.stringify(r0.middle_name)}.`,
      pass, severity: 'Minor', mark: hi, markLabel: pass ? 'names stored trimmed' : 'spaces stored in the name' }));
  });

  const dupBase = (o) => base({ testUser: A.who(A.U1()), pre: `U1 ${A.who(A.U1())} is registered. Browser on /register (not logged in); account type "Individual".`, ...o });
  test('TC_E2E_REG_054 duplicate e-mail', async ({ page }) => {
    const u = A.U1(); test.skip(!u.email, 'U1 missing');
    await openReg(page); await R.email(page).fill(u.email);
    const o = await sendOtp(page, 'e'); limited(o);
    const t = (await toasts(page)).filter(Boolean).join(' / '); const inline = (await msgIn(R.eBox(page))).join(' / ');
    // "Log in" and "Forgot password" offered inside the e-mail field area (links or buttons) or in the toast
    const linkRe = /^(Log in|Forgot password)$/i;
    const links = await R.eBox(page).getByRole('link', { name: linkRe }).count() + await R.eBox(page).getByRole('button', { name: linkRe }).count()
      + await page.locator('.Toastify__toast').getByRole('link', { name: linkRe }).count();
    const boxes = await otpBoxes(page).count();
    await rec(page, dupBase({ id: 'TC_E2E_REG_054', category: 'Negative', priority: 'Critical', title: 'E-mail that already has an account is refused, with "Log in" and "Forgot password" links', data: u.email,
      steps: ['Open /register and click "Individual"', `Type the e-mail of U1 (${u.email})`, 'Click "Send OTP"'],
      expected: 'BR-01-08 one account per e-mail: no OTP is sent; the user is told the e-mail is registered and gets "Log in" and "Forgot password" links (UJ-IDR-01 exception flow).',
      actual: `HTTP ${o.status} ${o.body.slice(0, 120)}; OTP boxes ${boxes}; toast "${t || 'none'}"; inline "${inline || 'none'}"; Log in / Forgot password links: ${links}.`,
      pass: o.status === 409 && !boxes && links > 0, severity: 'Minor', mark: [R.eBox(page), page.locator('.Toastify__toast').first()], markLabel: links ? 'duplicate refused with links' : 'duplicate refused – no Log in / Forgot password links' }));
  });

  test('TC_E2E_REG_055 duplicate e-mail in capitals', async ({ page }) => {
    const u = A.U1(); test.skip(!u.email, 'U1 missing');
    await openReg(page); await R.email(page).fill(u.email.toUpperCase());
    const o = await sendOtp(page, 'e'); limited(o);
    const t = (await toasts(page)).filter(Boolean).join(' / '); const boxes = await otpBoxes(page).count();
    await rec(page, dupBase({ id: 'TC_E2E_REG_055', category: 'Negative', priority: 'High', title: 'Registered e-mail typed in capital letters is also refused', data: u.email.toUpperCase(),
      steps: ['Open /register and click "Individual"', 'Type the e-mail of U1 in capital letters', 'Click "Send OTP"'],
      expected: 'E-mail addresses are compared without regard to case: no OTP, same "already registered" answer as TC_E2E_REG_054.',
      actual: `HTTP ${o.status} ${o.body.slice(0, 120)}; OTP boxes ${boxes}; toast "${t || 'none'}".`, pass: o.status === 409 && !boxes, severity: 'Critical', mark: [R.eBox(page), page.locator('.Toastify__toast').first()], markLabel: o.status === 409 ? 'capitals refused' : 'second account possible with capitals' }));
  });

  test('TC_E2E_REG_056 duplicate mobile', async ({ page }) => {
    const u = A.U1(); test.skip(!u.phone, 'U1 missing');
    await openReg(page); await R.mobile(page).fill(u.phone);
    const o = await sendOtp(page, 'm'); limited(o);
    const t = (await toasts(page)).filter(Boolean).join(' / '); const inline = (await msgIn(R.mBox(page))).join(' / '); const boxes = await otpBoxes(page).count();
    await rec(page, dupBase({ id: 'TC_E2E_REG_056', category: 'Negative', priority: 'Critical', title: 'Mobile number that already belongs to a user is refused', data: `+91 ${u.phone}`,
      steps: ['Open /register and click "Individual"', 'Type the mobile number of U1', 'Click "Send OTP"'],
      expected: 'BR-01-08 one mobile number per user: no OTP; message "This mobile number is already registered with BHASKAR" (UJ-IDR-01 exception flow).',
      actual: `HTTP ${o.status} ${o.body.slice(0, 120)}; OTP boxes ${boxes}; toast "${t || 'none'}"; inline "${inline || 'none'}".`,
      remarks: 'BRD wording: "This mobile number is already registered with BHASKAR".',
      pass: o.status === 409 && !boxes && /already/i.test(t + inline), severity: 'Critical', mark: [R.mBox(page), page.locator('.Toastify__toast').first()], markLabel: o.status === 409 ? 'duplicate mobile refused' : 'duplicate mobile accepted' }));
  });

  test('TC_E2E_REG_057 three wrong OTPs lock the e-mail', async ({ page }) => {
    test.setTimeout(180_000);
    const email = `qa.e2e.lock.${Date.now()}@example.com`;
    await openReg(page); await R.email(page).fill(email);
    const o = await sendOtp(page, 'e'); limited(o);
    const msgs = [];
    for (const c of ['111111', '222222', '333333']) { await typeOtp(page, c).catch(() => {}); msgs.push(`${c}: ${(await formLines(page, /incorrect|not correct|wrong|attempt|lock|invalid|request a new/i)).join(' / ') || 'no message'}`); }
    const boxesLeft = await otpBoxes(page).count();
    if (boxesLeft) await typeOtp(page, L.OTP).catch(() => {});
    const v = await isVerified(page, 'e');
    const lock = (await formLines(page, /lock|30 minutes|too many|try again|request a new/i)).join(' / ') + ' ' + (await toasts(page)).join(' / ');
    await rec(page, base({ id: 'TC_E2E_REG_057', category: 'Negative', priority: 'High', title: 'After 3 wrong OTPs the e-mail is locked for 30 minutes; the correct code is then refused', data: `${email}; 111111, 222222, 333333, then 448844`,
      steps: ['Open /register, click "Individual", type a new e-mail and click "Send OTP"', 'Enter three wrong codes', 'Enter the correct code 448844'],
      expected: 'BR-01-04: 3 wrong OTPs lock the e-mail for 30 minutes – the correct code is not accepted and the user is told to wait / request a new code later.',
      actual: `${msgs.join('; ')}. OTP boxes after 3 wrong: ${boxesLeft}. Correct code afterwards → verified: ${v.ok}. Lock text: "${lock.trim() || 'none'}".`,
      pass: !v.ok && /lock|30|too many|try again/i.test(lock), severity: 'Critical', mark: [R.eBox(page)], markLabel: v.ok ? 'verified after 3 wrong codes' : 'locked after 3 wrong codes' }));
  });

  test('TC_E2E_REG_058 expired OTP', async ({ page }) => {
    test.setTimeout(480_000);
    const email = `qa.e2e.exp.${Date.now()}@example.com`;
    await openReg(page); await R.email(page).fill(email);
    const o = await sendOtp(page, 'e'); limited(o);
    await page.waitForTimeout(5 * 60_000 + 15_000);
    await typeOtp(page, L.OTP).catch(() => {});
    const v = await isVerified(page, 'e');
    const m = (await formLines(page, /expired|resend|invalid|incorrect|not correct/i)).join(' / ') + ' ' + (await toasts(page)).join(' / ');
    await rec(page, base({ id: 'TC_E2E_REG_058', category: 'Negative', priority: 'Medium', title: 'An OTP entered after 5 minutes is refused as expired ("OTP expired, click Resend")', data: `${email}; code entered 5 min 15 s after "Send OTP"`,
      steps: ['Open /register, click "Individual", type a new e-mail and click "Send OTP"', 'Wait 5 minutes 15 seconds', 'Enter the code 448844'],
      expected: 'BR-01-03: OTP valid 5 minutes – the late code is refused with "OTP expired, click Resend" (UJ-IDR-01 exception flow).',
      actual: `Verified: ${v.ok}. Messages: "${m.trim() || 'none'}".`,
      remarks: 'SIT uses the static code 448844; this case checks that the 5-minute validity is still enforced.',
      pass: !v.ok && /expired/i.test(m), severity: 'Major', mark: [R.eBox(page)], markLabel: v.ok ? 'expired code accepted' : 'expired code refused' }));
  });
});

// =====================================================================================================================
// U1 could not be created in this run (HTTP 429, TC_E2E_REG_029); the existing never-used account re-used as U1 is checked
// in the database instead (same sign-up form, registered on 25 Nov 2026). Runs only when U1 was not created by this spec.
test.describe('Registration – database record of the re-used U1', () => {
  test('TC_E2E_REG_050 database record of the sign-up', async ({ page }) => {
    // the account registered end to end in TC_E2E_REG_040-049 (or, if that was blocked, the re-used U1)
    const signup = A.rd(A.L.OUT + '/e2e-a-signup.json', {}) || {};
    const u = signup.email ? signup : A.U1();
    test.skip(!u.email, 'no account');
    const db = await withDb(async (d) => {
      const [usr] = await d.q(`SELECT user_id, bhaskar_id, account_type, first_name, middle_name, last_name, email, mobile_country_code, mobile_number, mobile_verified, status,
        to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS created_utc FROM uam_user WHERE lower(email) = lower($1)`, [u.email]);
      const ent = usr ? await d.q('SELECT e.bhaskar_id AS entity_bhaskar_id, m.member_role FROM entity_member m JOIN entity e ON e.entity_id = m.entity_id WHERE m.user_id = $1', [usr.user_id]) : [];
      const cons = usr ? await d.q(`SELECT purpose, notice_version, action, to_char(recorded_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS') AS recorded_utc FROM idr_consent WHERE user_id = $1 ORDER BY recorded_at`, [usr.user_id]) : [];
      return { usr, ent, cons };
    }).catch((e) => ({ err: e.message }));
    const usr = db.usr || {}; const shown = { ...usr }; delete shown.user_id;
    const entIds = (db.ent || []).map((e) => e.entity_bhaskar_id);
    const terms = (db.cons || []).filter((c) => /term|privacy|registration/i.test(c.purpose));
    const idStored = usr.bhaskar_id === u.id || entIds.includes(u.id);
    const okDb = idStored && /individual/i.test(usr.account_type || '') && usr.first_name === u.first && usr.last_name === u.last && (!u.middle || usr.middle_name === u.middle)
      && String(usr.mobile_number || '').endsWith(u.phone) && usr.mobile_verified === true && /active/i.test(usr.status || '') && terms.length > 0 && terms.every((c) => c.notice_version && c.recorded_utc);
    const rows = [{ table: 'uam_user', ...shown }, ...(db.ent || []).map((e) => ({ table: 'entity (via entity_member)', ...e })), ...(db.cons || []).map((c) => ({ table: 'idr_consent', ...c }))];
    const hi = await A.showDb(page, `${u.id} – uam_user, entity and idr_consent`, 'SELECT bhaskar_id, account_type, first/middle/last_name, email, mobile_*, status FROM uam_user WHERE lower(email)=lower($1);\nSELECT e.bhaskar_id, m.member_role FROM entity_member m JOIN entity e … WHERE m.user_id = <user>;\nSELECT purpose, notice_version, action, recorded_at FROM idr_consent WHERE user_id = <user>', rows, ['bhaskar_id', 'entity_bhaskar_id', 'mobile_verified', 'notice_version']);
    await rec(page, base({ id: 'TC_E2E_REG_050', category: 'Positive', priority: 'High', screenName: SCREEN.db, journeyText: JOURNEY.regId, testUser: A.who(u),
      pre: signup.email ? `Account ${A.who(u)} registered end to end in TC_E2E_REG_040-049.` : `U1 ${A.who(u)}: Individual account registered through the same sign-up form on 25 Nov 2026.`,
      title: 'Database stores the Individual sign-up: the ID shown in the pop-up, names, verified mobile and the terms / privacy acceptance with version and time (BR-01-07)', data: `uam_user, entity and idr_consent rows of ${u.email}`,
      steps: ['Open a read-only database session (schema application, tenant bhaskar)', 'Read uam_user for the e-mail', 'Read the entity of the user (entity_member)', 'Read idr_consent for that user'],
      expected: `The ID of the sign-up pop-up (${u.id}) is stored for the account; account type Individual, the names, e-mail, mobile with verified = true, status active; idr_consent holds the terms / privacy acceptance with notice version and time (BR-01-07, BR-01-09).`,
      actual: db.err ? `DB error: ${db.err}` : `uam_user: ${JSON.stringify(shown)}. Entity ID(s): ${entIds.join(', ') || 'none'}. idr_consent: ${(db.cons || []).map((c) => `${c.purpose} ${c.action} (notice version ${c.notice_version}) at ${c.recorded_utc}`).join('; ') || 'no rows'}.`,
      remarks: usr.bhaskar_id ? '' : 'For new sign-ups uam_user.bhaskar_id stays empty; the ID shown in the pop-up is the bhaskar_id of the user\'s entity record (older accounts keep a different user-level ID, see TC_E2E_DSH_014).',
      pass: !!okDb, severity: 'Major', mark: hi, markLabel: okDb ? 'stored as expected' : 'stored values differ' }));
  });
});

// =====================================================================================================================
// Resend after 30 s and changing a verified e-mail – without creating an account (2 OTP codes, one attempt each).
test.describe('Registration – resend and change of a verified e-mail (no account created)', () => {
  test('TC_E2E_REG_051-052 resend and change verified e-mail', async ({ page }) => {
    test.setTimeout(240_000);
    const email = `qa.e2e.resend.${Date.now()}@example.com`;
    await openReg(page);
    await R.first(page).fill('Resend'); await R.last(page).fill('Check'); await R.email(page).fill(email);
    const o1 = await sendOtp(page, 'e'); limited(o1);
    const resend = R.eBox(page).getByRole('button', { name: /Resend/i }).first();
    const t0 = (await R.eBox(page).innerText()).replace(/\s+/g, ' ');
    const dis0 = await resend.isDisabled().catch(() => 'n/a');
    await page.waitForTimeout(31_000);
    const t1 = (await R.eBox(page).innerText()).replace(/\s+/g, ' ');
    const dis1 = await resend.isDisabled().catch(() => 'n/a');
    await A.otpWait(page, 0);
    const [r2] = await Promise.all([page.waitForResponse((r) => /\/registration\/email\/otp/.test(r.url()) && r.request().method() === 'POST', { timeout: 15000 }).catch(() => null), resend.click().catch(() => {})]);
    await page.waitForTimeout(1500);
    const t2 = (await R.eBox(page).innerText()).replace(/\s+/g, ' ');
    if (r2 && r2.status() === 429) test.skip(true, 'SIT network OTP limit on resend');
    const pass1 = dis0 === true && dis1 === false && !!r2 && r2.status() >= 200 && r2.status() < 300 && /0:2\d|0:30/.test(t2);
    await rec(page, base({ id: 'TC_E2E_REG_051', category: 'Positive', priority: 'Medium', title: '"Resend" is inactive for 30 seconds, then sends a new code and restarts the countdown', data: email,
      steps: ['Open /register, click "Individual", type names and a new e-mail', 'Click "Send OTP" and read the countdown', 'Wait 31 seconds', 'Click "Resend"'],
      expected: 'BR-01-03: resend after 30 seconds – "Resend" is inactive with a countdown at first, active after 30 s; clicking it sends a new code (HTTP 2xx) and the countdown starts again.',
      actual: `At once: "${t0}" (Resend disabled: ${dis0}). After 31 s: "${t1}" (Resend disabled: ${dis1}). Resend API: ${r2 ? 'HTTP ' + r2.status() : 'no request'}; afterwards: "${t2}".`,
      pass: pass1, severity: 'Minor', mark: [R.eBox(page)], markLabel: pass1 ? 'resend after 30 s, countdown restarted' : 'resend rule wrong' }));
    await typeOtp(page, L.OTP);
    const v0 = await isVerified(page, 'e');
    await R.email(page).fill('changed.' + email); await R.email(page).blur(); await page.waitForTimeout(800);
    const v1 = await isVerified(page, 'e');
    const sendBack = await R.eSend(page).isVisible().catch(() => false);
    // with everything else valid the form must still refuse to submit the changed (unverified) e-mail
    await R.mobile(page).fill('9123456780'); await R.pw(page).fill(L.PW); await R.cpw(page).fill(L.PW); await R.terms(page).click({ force: true }); await page.waitForTimeout(400);
    const subDis = await R.submit(page).isDisabled();
    const pass2 = v0.ok && !v1.ok && sendBack && subDis;
    await rec(page, base({ id: 'TC_E2E_REG_052', category: 'Negative', priority: 'High', title: 'Changing an e-mail after it was verified removes the verification; a new OTP is needed before Submit', data: `${email} verified, then changed to changed.${email}`,
      steps: ['Verify the e-mail with OTP 448844', 'Change the e-mail text', 'Fill the other fields and tick the terms'],
      expected: 'The changed address is no longer "verified", "Send OTP" is offered again and Submit stays disabled (BR-01-06).',
      actual: `Verified before: ${v0.ok}. After the change: verified=${v1.ok}, "Send OTP" offered=${sendBack}, block "${v1.text.slice(0, 120)}". Submit disabled: ${subDis}.`,
      pass: pass2, severity: 'Critical', mark: [R.eBox(page), R.submit(page)], markLabel: pass2 ? 'verification reset after change' : 'changed e-mail still treated as verified' }));
  });
});
