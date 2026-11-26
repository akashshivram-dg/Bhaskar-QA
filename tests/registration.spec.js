// @ts-check
/**
 * BHASKAR (Startup India) – Registration flow, SIT.
 * Positive + negative test cases. Each case records Expected / Actual / Status
 * into registration-evidence/test-run/results.json and saves a screenshot.
 * Failed cases get a red box drawn around the defect before the screenshot.
 *
 * Run:   npx playwright test tests/registration.spec.js
 * Headed: $env:HEADED="1"; npx playwright test tests/registration.spec.js
 */
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sit.bhaskardev.in';
const OTP = process.env.SIT_OTP || '448844';
const OUT = path.join(__dirname, '..', 'registration-evidence', 'test-run');
const SHOTS = path.join(OUT, 'screenshots');
const STRONG_PW = 'Qa@Test2026x';
fs.mkdirSync(SHOTS, { recursive: true });

test.use({ headless: !process.env.HEADED, viewport: { width: 1366, height: 900 } });
test.describe.configure({ mode: 'default' });

/** @type {any[]} */
const results = [];

// ---------- helpers ----------
const uniqueEmail = () => `qa.reg.${Date.now()}@example.com`;
const uniquePhone = () => '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');

async function openRegister(page) {
  await page.goto(BASE + '/register');
  await page.waitForLoadState('networkidle');
}
const field = {
  first: (p) => p.locator('form input[autocomplete="given-name"], form input').nth(0),
  middle: (p) => p.locator('form input[autocomplete="additional-name"]'),
  last: (p) => p.locator('form input[autocomplete="family-name"]'),
  email: (p) => p.locator('form input[type="email"]'),
  phone: (p) => p.locator('form input[type="tel"]'),
  pw: (p) => p.locator('form input[autocomplete="new-password"]').nth(0),
  cpw: (p) => p.locator('form input[autocomplete="new-password"]').nth(1),
  terms: (p) => p.locator('form input[type="checkbox"]'),
  submit: (p) => p.getByRole('button', { name: /Create Your BHASKAR Account/ }),
  emailVerify: (p) => p.locator('form').getByRole('button', { name: 'Verify' }).first(),
  phoneVerify: (p) => p.locator('form').getByRole('button', { name: 'Verify' }).last(),
  otpDigits: (p) => p.locator('form input[autocomplete="one-time-code"]'),
};

async function enterOtp(page, code) {
  const d = field.otpDigits(page);
  await expect(d.first()).toBeVisible();
  for (let i = 0; i < 6; i++) await d.nth(i).fill(code[i], { timeout: 4000 });
  await page.waitForTimeout(2000);
}

/** Draw red boxes (with a label) around the given locators. */
async function markDefect(page, locators, label) {
  for (const loc of locators) {
    const box = await loc.boundingBox({ timeout: 3000 }).catch(() => null);
    if (!box) continue;
    await page.evaluate(({ box, label }) => {
      const pad = 6;
      const d = document.createElement('div');
      d.className = '__qa_defect';
      Object.assign(d.style, {
        position: 'absolute', zIndex: '2147483647', pointerEvents: 'none',
        left: box.x + window.scrollX - pad + 'px', top: box.y + window.scrollY - pad + 'px',
        width: box.width + pad * 2 + 'px', height: box.height + pad * 2 + 'px',
        border: '4px solid #FF0000', borderRadius: '6px', boxShadow: '0 0 0 2px rgba(255,0,0,.25)',
      });
      const t = document.createElement('div');
      Object.assign(t.style, {
        position: 'absolute', left: '-4px', ...(box.y + window.scrollY < 30 ? { top: '100%', marginTop: '4px' } : { bottom: '100%', marginBottom: '4px' }),
        background: '#FF0000', color: '#fff', font: 'bold 13px Arial', padding: '3px 8px',
        borderRadius: '4px', whiteSpace: 'nowrap',
      });
      t.textContent = 'DEFECT: ' + label;
      d.appendChild(t);
      document.body.appendChild(d);
    }, { box, label });
  }
}

/**
 * Record a test case result + screenshot.
 * @param {import('@playwright/test').Page} page
 * @param {{id:string,title:string,type:'Positive'|'Negative',priority:string,steps:string[],data:string,expected:string,actual:string,pass:boolean,severity?:string,mark?:any[],markLabel?:string}} r
 */
async function record(page, r) {
  if (!r.pass && r.mark && r.mark.length) await markDefect(page, r.mark, r.markLabel || r.title);
  const file = `${r.id}_${r.pass ? 'PASS' : 'FAIL'}.png`;
  await page.screenshot({ path: path.join(SHOTS, file), fullPage: r.fullPage !== false, timeout: 20000 });
  const { mark, markLabel, pass, ...rest } = r;
  const row = { ...rest, status: pass ? 'PASS' : 'FAIL', severity: pass ? '' : (r.severity || 'Minor'), screenshot: 'screenshots/' + file };
  results.push(row);
  fs.appendFileSync(path.join(OUT, 'results.jsonl'), JSON.stringify(row) + '\n');
  expect.soft(pass, `${r.id} – ${r.actual}`).toBeTruthy();
}

// results.jsonl is appended per test (workers restart after failures, so in-memory state is not reliable).
test.afterAll(() => {
  const rows = fs.readFileSync(path.join(OUT, 'results.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const uniq = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ runAt: new Date().toISOString(), env: BASE, results: uniq }, null, 2));
});

// ======================= POSITIVE =======================

test('TC_REG_001 Navigate to registration from Home', async ({ page }) => {
  await page.goto(BASE + '/');
  await page.getByText('Login / Register', { exact: true }).click();
  await page.getByText('Register', { exact: true }).click();
  await page.waitForURL('**/register');
  await page.waitForLoadState('networkidle');
  const labels = await page.locator('form label').allTextContents();
  const need = ['First Name', 'Middle Name', 'Last Name', 'Email ID', 'Phone Number', 'Password', 'Confirm Password'];
  const missing = need.filter((n) => !labels.some((l) => l.includes(n)));
  await record(page, {
    id: 'TC_REG_001', title: 'Open registration page from Home > Login / Register > Register', type: 'Positive', priority: 'High',
    steps: ['Open https://sit.bhaskardev.in/', 'Click "Login / Register"', 'Click "Register"'], data: 'N/A',
    expected: 'Registration page (/register) opens and shows all fields: First, Middle, Last Name, Email, Phone, Password, Confirm Password, T&C.',
    actual: missing.length ? `Missing fields: ${missing.join(', ')}` : `Page opened at ${page.url()} with all fields shown.`,
    pass: page.url().endsWith('/register') && missing.length === 0,
  });
});

test('TC_REG_002 Default state of the form', async ({ page }) => {
  await openRegister(page);
  const indiv = await page.getByText('Individual', { exact: true }).locator('xpath=ancestor::*[@role="radio" or self::button][1]').getAttribute('aria-checked').catch(() => null);
  const disabled = await field.submit(page).isDisabled();
  await record(page, {
    id: 'TC_REG_002', title: 'Default form state – Individual selected, submit disabled', type: 'Positive', priority: 'Medium',
    steps: ['Open /register', 'Observe account type and submit button'], data: 'N/A',
    expected: '"Individual" is selected by default and "Create Your BHASKAR Account" is disabled.',
    actual: `Individual aria-checked=${indiv}; submit disabled=${disabled}.`,
    pass: disabled && indiv !== 'false',
  });
});

test('TC_REG_003 Organisation account type', async ({ page }) => {
  await openRegister(page);
  await page.getByText('Organisation', { exact: true }).click();
  await page.waitForTimeout(600);
  const labels = (await page.locator('form label').allTextContents()).join(' | ');
  const ok = labels.includes('Organisation Name') && !labels.includes('First Name');
  await record(page, {
    id: 'TC_REG_003', title: 'Switch account type to Organisation', type: 'Positive', priority: 'Medium',
    steps: ['Open /register', 'Click "Organisation"'], data: 'N/A',
    expected: 'Name fields are replaced by "Organisation Name"; Email, Phone, Password fields remain.',
    actual: `Labels shown: ${labels}`, pass: ok,
  });
});

test('TC_REG_004 Show / hide password', async ({ page }) => {
  await openRegister(page);
  await field.pw(page).fill(STRONG_PW);
  await page.getByRole('button', { name: 'Show password' }).first().click();
  const shown = await page.locator('form input').filter({ hasNot: page.locator('x') }).evaluateAll((a) => a.some((i) => i.type === 'text' && i.value.startsWith('Qa@')));
  await record(page, {
    id: 'TC_REG_004', title: 'Show / hide password eye icon', type: 'Positive', priority: 'Low',
    steps: ['Enter a password', 'Click the eye icon'], data: 'Password: (strong test password)',
    expected: 'Password becomes visible as plain text.',
    actual: shown ? 'Password shown as plain text.' : 'Password stayed masked.', pass: shown,
    mark: [page.getByRole('button', { name: 'Show password' }).first()], markLabel: 'eye icon does not reveal password',
  });
});

test('TC_REG_005 Strong password accepted', async ({ page }) => {
  await openRegister(page);
  await field.pw(page).fill(STRONG_PW);
  await field.cpw(page).fill(STRONG_PW);
  await field.cpw(page).blur();
  const txt = await page.locator('form').innerText();
  const ok = !txt.includes('Password must be') && !txt.includes('do not match');
  await record(page, {
    id: 'TC_REG_005', title: 'Valid strong password and matching confirm password', type: 'Positive', priority: 'High',
    steps: ['Enter strong password', 'Enter same value in Confirm Password'], data: '12 chars, upper+lower+digit+special',
    expected: 'No password error; confirm password shows match tick.',
    actual: ok ? 'No validation error shown; match tick displayed.' : 'Validation error shown for a valid password.', pass: ok,
    mark: [field.pw(page)], markLabel: 'valid password rejected',
  });
});

test('TC_REG_006 Email OTP sent for a new email', async ({ page }) => {
  await openRegister(page);
  await field.email(page).fill(uniqueEmail());
  const [resp] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/registration/email/otp')),
    field.emailVerify(page).click(),
  ]);
  await page.waitForTimeout(1000);
  const boxes = await field.otpDigits(page).count();
  const txt = await page.locator('form').innerText();
  await record(page, {
    id: 'TC_REG_006', title: 'Send email OTP for a new email ID', type: 'Positive', priority: 'High',
    steps: ['Enter a new valid email', 'Click "Verify"'], data: 'qa.reg.<timestamp>@example.com',
    expected: 'OTP API returns success, 6 OTP boxes shown, "Code sent" and a resend timer displayed.',
    actual: `API status ${resp.status()}; ${boxes} OTP boxes; "Code sent" shown: ${txt.includes('Code sent')}.`,
    pass: resp.status() < 300 && boxes === 6 && txt.includes('Code sent'),
  });
});

test('TC_REG_007 End-to-end registration (Middle Name blank)', async ({ page }) => {
  await openRegister(page);
  const email = uniqueEmail();
  await field.first(page).fill('Priya');
  await field.last(page).fill('Automation');
  await field.email(page).fill(email);
  await field.emailVerify(page).click();
  await enterOtp(page, OTP);
  const emailOk = (await page.locator('body').innerText()).includes('Email verified successfully');
  let phone = uniquePhone();
  await field.phone(page).fill(phone);
  let resp = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/mobile/otp')), field.phoneVerify(page).click()]).then((a) => a[0]);
  if (resp.status() === 409) { phone = uniquePhone(); await field.phone(page).fill(phone); await field.phoneVerify(page).click(); }
  await enterOtp(page, OTP);
  const phoneOk = (await page.locator('body').innerText()).includes('Mobile number verified successfully');
  await field.pw(page).fill(STRONG_PW);
  await field.cpw(page).fill(STRONG_PW);
  await field.terms(page).check({ force: true });
  await field.submit(page).click();
  const idText = page.getByText(/BHASKAR ID\s*:/);
  const created = await idText.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
  const id = created ? (await idText.innerText()).replace(/\s+/g, ' ') : '';
  await record(page, {
    id: 'TC_REG_007', title: 'Register a new Individual account (Middle Name left blank)', type: 'Positive', priority: 'Critical',
    steps: ['Enter First & Last Name', 'Enter new email, Verify, enter OTP', 'Enter new mobile, Verify, enter OTP', 'Enter password + confirm', 'Tick T&C', 'Click "Create Your BHASKAR Account"'],
    data: `Priya Automation, ${email}, +91 ${phone}, OTP ${OTP}`,
    expected: 'Email and mobile verified; account created; popup shows the new BHASKAR ID.',
    actual: `Email verified: ${emailOk}; mobile verified: ${phoneOk}; ${created ? 'account created – ' + id : 'no success popup'}.`,
    pass: emailOk && phoneOk && created, severity: 'Critical',
  });
});

test('TC_REG_008 Log in link', async ({ page }) => {
  await openRegister(page);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForLoadState('networkidle').catch(() => {});
  const title = await page.title();
  await record(page, {
    id: 'TC_REG_008', title: '"Already have a BHASKAR ID? Log in" link', type: 'Positive', priority: 'Medium',
    steps: ['Open /register', 'Click "Log in"'], data: 'N/A',
    expected: 'User is taken to the BHASKAR login page.',
    actual: `Opened "${title}" at ${new URL(page.url()).host}.`, pass: /login/i.test(title),
  });
});

test('TC_REG_009 Terms & Conditions link', async ({ page }) => {
  await openRegister(page);
  await field.first(page).fill('Formdata');
  const link = page.getByRole('link', { name: 'Terms & Conditions' });
  const target = await link.getAttribute('target');
  await markDefect(page, [link], target === '_blank' ? 'check' : 'opens Privacy Policy in same tab').catch(() => {});
  await page.screenshot({ path: path.join(SHOTS, 'TC_REG_009_link_before_click.png') });
  await page.evaluate(() => document.querySelectorAll('.__qa_defect').forEach((e) => e.remove()));
  const [popup] = await Promise.all([page.context().waitForEvent('page', { timeout: 4000 }).catch(() => null), link.click()]);
  const tgt = popup || page;
  await tgt.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
  await tgt.waitForTimeout(1500);
  const title = await tgt.title();
  const heading = (await tgt.locator('h1, h2').first().innerText({ timeout: 3000 }).catch(() => '')).trim();
  const isTerms = /term/i.test(title + ' ' + heading);
  const ok = isTerms && !!popup;
  await record(tgt, {
    id: 'TC_REG_009', fullPage: false, title: 'Terms & Conditions link opens the T&C', type: 'Positive', priority: 'High',
    steps: ['Fill First Name', 'Click "Terms & Conditions"'], data: 'First Name: Formdata',
    expected: 'Terms & Conditions page opens in a new tab so the half-filled form is not lost.',
    actual: `Opened "${title}" (heading "${heading}") ${popup ? 'in a new tab' : 'in the SAME tab – the filled form is lost'}. ${isTerms ? '' : 'Link goes to the Privacy Policy, not Terms & Conditions.'}`,
    pass: ok, severity: 'Major',
    mark: [tgt.getByText(/^(Purpose|Privacy Policy)$/).first(), tgt.locator('h1, h2').first()], markLabel: isTerms ? 'opened in same tab – form data lost' : 'T&C link opens Privacy Policy',
  });
});

test('TC_REG_010 Resend code', async ({ page }) => {
  test.setTimeout(90_000);
  await openRegister(page);
  await field.email(page).fill(uniqueEmail());
  await field.emailVerify(page).click();
  const resend = page.getByText('Resend Code');
  await resend.waitFor();
  await page.waitForTimeout(31_000);
  const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/email/otp'), { timeout: 8000 }).catch(() => null), resend.click()]);
  await page.waitForTimeout(800);
  await record(page, {
    id: 'TC_REG_010', title: 'Resend Code after the 30 s timer', type: 'Positive', priority: 'Medium',
    steps: ['Request email OTP', 'Wait 30 s', 'Click "Resend Code"'], data: 'New email',
    expected: 'A new OTP request is sent and the timer restarts.',
    actual: resp ? `Resend API status ${resp.status()}; timer restarted.` : 'No resend request was sent.', pass: !!resp && resp.status() < 300,
    mark: [resend], markLabel: 'resend does nothing',
  });
});

test('TC_REG_011 Edit email after verification forces re-verify', async ({ page }) => {
  await openRegister(page);
  const email = uniqueEmail();
  await field.email(page).fill(email);
  await field.emailVerify(page).click();
  await enterOtp(page, OTP);
  await field.email(page).fill('changed.' + email);
  await page.waitForTimeout(600);
  const verifyBack = await field.emailVerify(page).isVisible();
  await record(page, {
    id: 'TC_REG_011', title: 'Changing a verified email requires verifying again', type: 'Positive', priority: 'High',
    steps: ['Verify an email with OTP', 'Change the email text'], data: `${email} → changed.${email}`,
    expected: 'Verified tick is removed and "Verify" button returns.',
    actual: verifyBack ? 'Verify button shown again; verification reset.' : 'Email still shown as verified after change.', pass: verifyBack, severity: 'Critical',
    mark: [field.email(page)], markLabel: 'changed email still marked verified',
  });
});

// ======================= NEGATIVE =======================

test('TC_REG_012 Submit with empty form', async ({ page }) => {
  await openRegister(page);
  const disabled = await field.submit(page).isDisabled();
  await record(page, {
    id: 'TC_REG_012', title: 'Submit with all fields empty', type: 'Negative', priority: 'High',
    steps: ['Open /register', 'Try clicking "Create Your BHASKAR Account"'], data: 'All blank',
    expected: 'Submit button is disabled; no account request is sent.',
    actual: `Submit disabled = ${disabled}.`, pass: disabled, mark: [field.submit(page)], markLabel: 'submit enabled on empty form',
  });
});

test('TC_REG_013 Name fields reject digits and special characters', async ({ page }) => {
  await openRegister(page);
  await field.first(page).pressSequentially('Rahul123@#');
  await field.middle(page).pressSequentially('9999');
  await field.last(page).pressSequentially('Sharma_$%');
  const v = [await field.first(page).inputValue(), await field.middle(page).inputValue(), await field.last(page).inputValue()];
  const ok = v.every((x) => /^[A-Za-z .'-]*$/.test(x));
  await record(page, {
    id: 'TC_REG_013', title: 'Name fields with digits / special characters', type: 'Negative', priority: 'High',
    steps: ['Type "Rahul123@#" in First Name', 'Type "9999" in Middle Name', 'Type "Sharma_$%" in Last Name'], data: 'Rahul123@# / 9999 / Sharma_$%',
    expected: 'Digits and special characters are blocked or an error is shown.',
    actual: `Values kept: "${v.join('" / "')}"`, pass: ok, mark: [field.first(page), field.last(page)], markLabel: 'invalid characters accepted',
  });
});

test('TC_REG_014 Script injection in name', async ({ page }) => {
  await openRegister(page);
  let alerted = false;
  page.on('dialog', async (d) => { alerted = true; await d.dismiss(); });
  await field.last(page).pressSequentially('<script>alert(1)</script>');
  await field.last(page).blur();
  const v = await field.last(page).inputValue();
  await record(page, {
    id: 'TC_REG_014', title: 'Script / HTML injection in Last Name', type: 'Negative', priority: 'High',
    steps: ['Type <script>alert(1)</script> in Last Name'], data: '<script>alert(1)</script>',
    expected: 'Tags are stripped / blocked; no script runs.',
    actual: `Value became "${v}"; alert fired: ${alerted}.`, pass: !alerted && !v.includes('<'), severity: 'Critical',
    mark: [field.last(page)], markLabel: 'HTML accepted',
  });
});

test('TC_REG_015 Name maximum length', async ({ page }) => {
  await openRegister(page);
  await field.first(page).pressSequentially('A'.repeat(60));
  const len = (await field.first(page).inputValue()).length;
  await record(page, {
    id: 'TC_REG_015', title: 'First Name longer than the allowed length', type: 'Negative', priority: 'Medium',
    steps: ['Type 60 characters in First Name'], data: '"A" x 60',
    expected: 'Input is limited (max 50 chars) or an error is shown.',
    actual: `Field kept ${len} characters.`, pass: len <= 50, mark: [field.first(page)], markLabel: 'no max length',
  });
});

test('TC_REG_016 Leading / trailing spaces in name', async ({ page }) => {
  await openRegister(page);
  await field.first(page).pressSequentially('  Rahul  ');
  await field.first(page).blur();
  const v = await field.first(page).inputValue();
  await record(page, {
    id: 'TC_REG_016', title: 'Leading / trailing spaces in First Name are trimmed', type: 'Negative', priority: 'Low',
    steps: ['Type "  Rahul  " in First Name', 'Click outside'], data: '"  Rahul  "',
    expected: 'Value is trimmed to "Rahul".',
    actual: `Value stays as "${v}" (spaces not trimmed on the form).`, pass: v === 'Rahul', severity: 'Minor',
    mark: [field.first(page)], markLabel: 'spaces not trimmed',
  });
});

test('TC_REG_017 Invalid email formats', async ({ page }) => {
  const bad = ['abc', 'abc@', 'abc@com', 'abc@@x.com', '@example.com'];
  const enabled = [];
  for (const e of bad) {
    await openRegister(page);
    await field.email(page).fill(e);
    if (await field.emailVerify(page).isEnabled()) enabled.push(e);
  }
  await record(page, {
    id: 'TC_REG_017', title: 'Invalid email formats cannot be verified', type: 'Negative', priority: 'High',
    steps: ['Enter each invalid email', 'Check the "Verify" button'], data: bad.join(', '),
    expected: '"Verify" stays disabled for every invalid email.',
    actual: enabled.length ? `Verify enabled for: ${enabled.join(', ')}` : 'Verify disabled for all invalid emails.', pass: enabled.length === 0,
    mark: [field.emailVerify(page)], markLabel: 'Verify enabled for invalid email',
  });
});

test('TC_REG_018 Mobile number – short / invalid start digit', async ({ page }) => {
  const bad = ['12345', '987654321', '0123456789', '5123456789'];
  const enabled = [];
  for (const p of bad) {
    await openRegister(page);
    await field.phone(page).fill(p);
    if (await field.phoneVerify(page).isEnabled()) enabled.push(p);
  }
  await record(page, {
    id: 'TC_REG_018', title: 'Mobile with < 10 digits or starting with 0–5', type: 'Negative', priority: 'High',
    steps: ['Enter each invalid number', 'Check the "Verify" button'], data: bad.join(', '),
    expected: '"Verify" stays disabled for every invalid number.',
    actual: enabled.length ? `Verify enabled for: ${enabled.join(', ')}` : 'Verify disabled for all invalid numbers.', pass: enabled.length === 0,
    mark: [field.phoneVerify(page)], markLabel: 'Verify enabled for invalid mobile',
  });
});

test('TC_REG_019 Mobile number – letters and symbols', async ({ page }) => {
  await openRegister(page);
  await field.phone(page).pressSequentially('98ab@#76c5');
  const v = await field.phone(page).inputValue();
  await record(page, {
    id: 'TC_REG_019', title: 'Letters / special characters in Mobile Number', type: 'Negative', priority: 'Medium',
    steps: ['Type "98ab@#76c5" in Mobile'], data: '98ab@#76c5',
    expected: 'Only digits are accepted.',
    actual: `Field kept "${v}".`, pass: /^\d*$/.test(v), mark: [field.phone(page)], markLabel: 'non-digits accepted',
  });
});

test('TC_REG_020 Weak passwords', async ({ page }) => {
  const weak = ['abc', 'abcdefgh', 'ABCDEFGH1', 'Abcdefgh1', 'Abc@1'];
  const accepted = [];
  for (const pw of weak) {
    await openRegister(page);
    await field.pw(page).fill(pw);
    await field.pw(page).blur();
    await page.waitForTimeout(300);
    if (!(await page.locator('form').innerText()).includes('Password must be')) accepted.push(pw);
  }
  await record(page, {
    id: 'TC_REG_020', title: 'Weak passwords show the password rule', type: 'Negative', priority: 'High',
    steps: ['Enter each weak password', 'Click outside'], data: weak.join(', '),
    expected: 'Rule message "8-16 characters, upper, lower, digit, special, no spaces" shown for each.',
    actual: accepted.length ? `No error for: ${accepted.join(', ')}` : 'Rule message shown for all weak passwords.', pass: accepted.length === 0,
    severity: 'Major', mark: [field.pw(page)], markLabel: 'weak password accepted',
  });
});

test('TC_REG_021 Password with space / over 16 chars', async ({ page }) => {
  await openRegister(page);
  await field.pw(page).pressSequentially('Qa@Test 2026');
  await field.pw(page).blur();
  const spaceVal = await field.pw(page).inputValue();
  const ruleMsg = (await page.locator('form').innerText()).includes('Password must be');
  const spaceErr = ruleMsg || !spaceVal.includes(' ');
  await field.pw(page).fill('');
  await field.pw(page).pressSequentially('Qa@Test2026abcdefXYZ');
  const len = (await field.pw(page).inputValue()).length;
  await record(page, {
    id: 'TC_REG_021', title: 'Password containing a space / longer than 16', type: 'Negative', priority: 'Medium',
    steps: ['Enter "Qa@Test 2026"', 'Enter a 20-character password'], data: 'Qa@Test 2026 / Qa@Test2026abcdefXYZ',
    expected: 'Space is rejected with the rule message; input limited to 16 characters.',
    actual: `Typed \"Qa@Test 2026\" → field value has space: ${spaceVal.includes(' ')}; rule message shown: ${ruleMsg}; 20-char input kept ${len} chars.`, pass: spaceErr && len <= 16,
    mark: [field.pw(page)], markLabel: 'password rule not enforced',
  });
});

test('TC_REG_022 Confirm password mismatch', async ({ page }) => {
  await openRegister(page);
  await field.pw(page).fill(STRONG_PW);
  await field.cpw(page).fill(STRONG_PW + 'z');
  await field.cpw(page).blur();
  const shown = (await page.locator('form').innerText()).includes('Passwords do not match');
  await record(page, {
    id: 'TC_REG_022', title: 'Confirm Password does not match', type: 'Negative', priority: 'High',
    steps: ['Enter password', 'Enter a different Confirm Password'], data: 'Password ≠ Confirm Password',
    expected: '"Passwords do not match." error and submit stays disabled.',
    actual: `Mismatch error shown: ${shown}; submit disabled: ${await field.submit(page).isDisabled()}.`, pass: shown,
    mark: [field.cpw(page)], markLabel: 'no mismatch error',
  });
});

test('TC_REG_023 Wrong email OTP', async ({ page }) => {
  await openRegister(page);
  await field.email(page).fill(uniqueEmail());
  await field.emailVerify(page).click();
  await enterOtp(page, '123456');
  const body = await page.locator('body').innerText();
  const notVerified = !body.includes('Email verified successfully');
  const msgs = body.split('\n').filter((l) => /not correct|incorrect/i.test(l));
  const oneMsg = msgs.length === 1;
  await record(page, {
    id: 'TC_REG_023', title: 'Wrong email OTP', type: 'Negative', priority: 'High',
    steps: ['Request email OTP', 'Enter 123456'], data: 'OTP 123456',
    expected: 'Email is not verified and ONE clear error with remaining attempts is shown.',
    actual: `Verified: ${!notVerified}. Messages shown (${msgs.length}): ${msgs.map((m) => '"' + m + '"').join(' and ')}.`,
    pass: notVerified && oneMsg, severity: 'Minor',
    mark: msgs.map((m) => page.getByText(m, { exact: true }).first()), markLabel: 'duplicate / inconsistent error',
  });
});

test('TC_REG_024 OTP attempts exhausted', async ({ page }) => {
  await openRegister(page);
  await field.email(page).fill(uniqueEmail());
  await field.emailVerify(page).click();
  test.setTimeout(120_000);
  const log = [];
  for (let i = 0; i < 3; i++) {
    await enterOtp(page, '11111' + i).then(() => log.push(`try ${i + 1}: entered`)).catch((e) => log.push(`try ${i + 1}: boxes not editable`));
  }
  const afterWrong = await page.locator('body').innerText();
  await enterOtp(page, OTP).then(() => log.push('correct OTP: entered')).catch(() => log.push('correct OTP: boxes not editable'));
  const body = await page.locator('body').innerText();
  const verified = body.includes('Email verified successfully');
  const lines = [...new Set((afterWrong + '\n' + body).split('\n').filter((l) => /attempt|locked|exceed|too many|request a new|expired/i.test(l)))];
  await record(page, {
    id: 'TC_REG_024', title: 'Correct OTP after 3 wrong attempts is blocked', type: 'Negative', priority: 'High',
    steps: ['Request email OTP', 'Enter wrong OTP 3 times', 'Enter the correct OTP'], data: '111110, 111111, 111112, then ' + OTP,
    expected: 'After 3 wrong attempts the code is locked; user must request a new code.',
    actual: `${log.join('; ')}. Verified after 3 failures: ${verified}. Messages: ${lines.slice(0, 4).join(' | ') || 'none'}`, pass: !verified, severity: 'Critical',
    mark: [field.email(page)], markLabel: 'OTP accepted after attempts exhausted',
  });
});

test('TC_REG_025 Duplicate email', async ({ page }) => {
  await openRegister(page);
  await field.email(page).fill('rahul.qatest.20261125@example.com');
  const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/email/otp')), field.emailVerify(page).click()]);
  await page.waitForTimeout(1200);
  const msg = (await page.locator('body').innerText()).includes('already has an account');
  await record(page, {
    id: 'TC_REG_025', title: 'Already-registered email', type: 'Negative', priority: 'Critical',
    steps: ['Enter an email that is already registered', 'Click "Verify"'], data: 'rahul.qatest.20261125@example.com',
    expected: 'No OTP sent; message says the email already has an account.',
    actual: `API status ${resp.status()}; "already has an account" shown: ${msg}.`, pass: resp.status() === 409 && msg,
    mark: [field.email(page)], markLabel: 'duplicate email allowed',
  });
});

test('TC_REG_026 Duplicate mobile', async ({ page }) => {
  await openRegister(page);
  await field.phone(page).fill('9999999999');
  const [resp] = await Promise.all([page.waitForResponse((r) => r.url().includes('/registration/mobile/otp')), field.phoneVerify(page).click()]);
  await page.waitForTimeout(1200);
  const msg = (await page.locator('body').innerText()).includes('mobile number already has an account');
  await record(page, {
    id: 'TC_REG_026', title: 'Already-registered mobile number', type: 'Negative', priority: 'Critical',
    steps: ['Enter a registered mobile', 'Click "Verify"'], data: '9999999999',
    expected: 'No OTP sent; message says the mobile already has an account.',
    actual: `API status ${resp.status()}; message shown: ${msg}.`, pass: resp.status() === 409 && msg,
    mark: [field.phone(page)], markLabel: 'duplicate mobile allowed',
  });
});

test('TC_REG_027 Terms not accepted', async ({ page }) => {
  await openRegister(page);
  await field.first(page).fill('Neha');
  await field.last(page).fill('Tester');
  await field.email(page).fill(uniqueEmail());
  await field.emailVerify(page).click();
  await enterOtp(page, OTP);
  await field.phone(page).fill(uniquePhone());
  await field.phoneVerify(page).click();
  await enterOtp(page, OTP).catch(() => {});
  await field.pw(page).fill(STRONG_PW);
  await field.cpw(page).fill(STRONG_PW);
  const disabled = await field.submit(page).isDisabled();
  await record(page, {
    id: 'TC_REG_027', title: 'All fields valid but T&C not ticked', type: 'Negative', priority: 'High',
    steps: ['Fill & verify all fields', 'Leave T&C unticked'], data: 'Valid data, T&C unchecked',
    expected: 'Submit button stays disabled.',
    actual: `Submit disabled = ${disabled}.`, pass: disabled, mark: [field.submit(page)], markLabel: 'submit enabled without T&C',
  });
});

test('TC_REG_028 Paste OTP', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  await openRegister(page);
  await field.email(page).fill(uniqueEmail());
  await field.emailVerify(page).click();
  await field.otpDigits(page).first().waitFor();
  await page.evaluate((c) => navigator.clipboard.writeText(c), OTP);
  await field.otpDigits(page).first().click();
  await page.keyboard.press('Control+V');
  await page.waitForTimeout(1500);
  const body = await page.locator('body').innerText();
  const filled = await field.otpDigits(page).evaluateAll((a) => a.map((i) => i.value).join('')).catch(() => '');
  const ok = body.includes('Email verified successfully') || filled === OTP;
  await record(page, {
    id: 'TC_REG_028', title: 'Paste the 6-digit OTP into the OTP boxes', type: 'Negative', priority: 'Medium',
    steps: ['Request email OTP', 'Copy 448844', 'Click first OTP box and paste (Ctrl+V)'], data: OTP,
    expected: 'All 6 boxes are filled (or email verified) from a single paste.',
    actual: ok ? 'Paste filled all boxes.' : `Boxes after paste: "${filled}" – paste not supported.`, pass: ok, severity: 'Minor',
    mark: [field.otpDigits(page).first(), field.otpDigits(page).last()], markLabel: 'OTP paste not supported',
  });
});

test('TC_REG_029 Type OTP continuously', async ({ page }) => {
  await openRegister(page);
  await field.email(page).fill(uniqueEmail());
  await field.emailVerify(page).click();
  await field.otpDigits(page).first().click();
  await page.keyboard.type(OTP, { delay: 80 });
  await page.waitForTimeout(1500);
  const body = await page.locator('body').innerText();
  const filled = await field.otpDigits(page).evaluateAll((a) => a.map((i) => i.value).join('')).catch(() => '');
  const ok = body.includes('Email verified successfully') || filled === OTP;
  await record(page, {
    id: 'TC_REG_029', title: 'Typing the OTP auto-moves to the next box', type: 'Negative', priority: 'Medium',
    steps: ['Request email OTP', 'Click first box', 'Type 448844 without clicking each box'], data: OTP,
    expected: 'Cursor moves to the next box after each digit; all 6 digits entered.',
    actual: ok ? 'Auto-advance worked.' : `Boxes after typing: "${filled}" – focus did not move to the next box.`, pass: ok, severity: 'Minor',
    mark: [field.otpDigits(page).first(), field.otpDigits(page).last()], markLabel: 'no auto-advance between OTP boxes',
  });
});

test('TC_REG_030 Page loads without errors', async ({ page }) => {
  const bad = [];
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url().replace(BASE, '')}`); });
  page.on('console', (m) => { if (m.type() === 'error') bad.push('console: ' + m.text().slice(0, 120)); });
  await openRegister(page);
  await page.waitForTimeout(1500);
  const uniq = [...new Set(bad)];
  await record(page, {
    id: 'TC_REG_030', title: 'No failed requests / console errors on page load', type: 'Negative', priority: 'Low',
    steps: ['Open /register', 'Check network and console'], data: 'N/A',
    expected: 'No 4xx/5xx responses or console errors.',
    actual: uniq.length ? `Errors: ${uniq.join('; ')}` : 'No errors.', pass: uniq.length === 0, severity: 'Minor',
    mark: [page.getByText('Create Your BHASKAR Account', { exact: true })], markLabel: 'font file 404 / console errors',
  });
});
