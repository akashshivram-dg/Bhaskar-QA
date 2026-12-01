// @ts-check
/**
 * E2E functional testing, part A – page "Login" (Keycloak log-in of SIT, e-mail + password + one OTP).
 * TC IDs TC_E2E_LOG_nnn.
 *  - Page rules without an account: empty fields, invalid format, unregistered e-mail, CIN, show / hide, "Unable to Log in?",
 *    Google button, captcha, links.
 *  - MAIN USER U1 (results/e2e-u1.json): ONE log-in (password + OTP 448844); the session is saved to
 *    results/.auth-e2e-u1.json and reused by the Persona Selection, Dashboard and Profile specs.
 *  - Throwaway account U2 (results/e2e-u2.json): wrong password / OTP, resend, e-mail case, log-out and the
 *    3-attempt lock-out (BR-05-03). The lock-out is never tried on U1.
 *
 * Run (from the project root):
 *   npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/e2e-login.spec.js
 */
const { test } = require('@playwright/test');
const fs = require('fs');
const A = require('./e2e-a-lib');
const { L, K, R, SCREEN, JOURNEY, FILES, rec, openLogin, kcLogin, settle, bodyText, meStatus } = A;

const PRE = 'Browser on the SIT log-in page (opened from https://sit.bhaskardev.in/register > "Log in"); not logged in.';
const NO_ACC = 'None – no account used';
const base = (o) => ({ page: 'Login', area: 'Login – Keycloak e-mail, password and OTP', journeyText: JOURNEY.login, screenName: SCREEN.login, testUser: NO_ACC, pre: PRE, ...o });
const errText = async (page) => (await K.err(page).allInnerTexts().catch(() => [])).map((s) => s.trim()).filter(Boolean).join(' / ');
const GENERIC = 'Invalid username or password.';

test.describe.configure({ mode: 'default' });
test.beforeEach(async ({ context }) => { await A.guard(context); });

// =====================================================================================================================
test.describe('Login – page rules (no account)', () => {
  test('TC_E2E_LOG_001 log-in page layout', async ({ page }) => {
    await page.goto(L.BASE + '/'); await settle(page, 1200);
    const trail = [];
    await page.getByText('Login / Register', { exact: true }).first().click(); await page.waitForTimeout(1500); trail.push('Login / Register');
    if (!(await K.user(page).isVisible().catch(() => false))) {
      const lg = page.getByRole('link', { name: /^(Login|Log in)$/ }).or(page.getByRole('button', { name: /^(Login|Log in)$/ })).first();
      if (await lg.isVisible().catch(() => false)) { await lg.click(); trail.push('Login'); }
    }
    await K.user(page).waitFor({ timeout: 20000 }).catch(() => {});
    await settle(page, 800);
    const t = await bodyText(page);
    const checks = {
      heading: /Login To Your Startup India Account/.test(t), email: (await page.locator('label', { hasText: /^Email ID\*?$/ }).count()) > 0,
      password: (await page.locator('label', { hasText: /^Password\*?$/ }).count()) > 0, eye: (await K.eye(page).count()) > 0,
      help: (await K.help(page).count()) > 0, login: (await K.submit(page).count()) > 0, google: (await K.google(page).count()) > 0,
      register: (await page.getByRole('link', { name: /Register/ }).count()) > 0, cinNotice: /Log-in with CIN is no longer available/.test(t),
    };
    const pass = Object.values(checks).every(Boolean) && new URL(page.url()).host === 'auth-sit.bhaskardev.in';
    await rec(page, base({ id: 'TC_E2E_LOG_001', category: 'Positive', priority: 'High', pre: 'Browser on https://sit.bhaskardev.in/ (not logged in).',
      title: 'Log-in page opens from Home and shows e-mail, password, help, Google and register options', data: 'N/A',
      steps: ['Open https://sit.bhaskardev.in/', 'Click "Login / Register" in the header (and "Login" if a choice is offered)', 'Read the log-in page'],
      expected: 'The SIT log-in page "Login To Your Startup India Account" opens with Email ID *, Password * (eye icon), "Unable to Log in?", "Log in", "Login with Google", "Register" and the notice that log-in with CIN is no longer available (BR-05-01, IDR-F003).',
      actual: `Path: ${trail.join(' > ')} → ${page.url().slice(0, 70)}…  Checks: ${Object.entries(checks).map(([k, v]) => `${k}=${v}`).join(', ')}.`,
      pass, severity: 'Major', mark: [page.locator('form').first()], markLabel: pass ? 'log-in form' : 'log-in page incomplete' }));
  });

  test('TC_E2E_LOG_002 empty e-mail and password', async ({ page }) => {
    await openLogin(page);
    const reqs = []; page.on('request', (r) => { if (r.method() === 'POST' && /login-actions\/authenticate/.test(r.url())) reqs.push(r.url()); });
    await K.user(page).fill('someone@example.com'); await K.submit(page).click(); await settle(page, 1200);
    const e2 = await errText(page);
    await K.user(page).fill(''); await K.pw(page).fill('');
    await K.submit(page).click(); await settle(page, 1200);
    const e1 = await errText(page);
    const v = await page.evaluate(() => ['username', 'password'].map((id) => (document.getElementById(id) || {}).validationMessage || ''));
    const pass = !reqs.length && !/Invalid username or password/.test(e1);
    await rec(page, base({ id: 'TC_E2E_LOG_002', category: 'Negative', priority: 'Medium', title: 'Log in with empty Email ID and Password shows "required" messages without a server round trip',
      data: 'Email ID empty, Password empty; then e-mail someone@example.com with empty password',
      steps: ['Open the log-in page', 'Type only an e-mail and click "Log in"', 'Clear the e-mail, leave Email ID and Password empty and click "Log in"'],
      expected: 'The mandatory fields (marked *) say what is missing, e.g. "Please enter your e-mail ID" / "Please enter your password"; nothing is sent to the server.',
      actual: `Both empty: form posted to the server ${reqs.length} time(s); message "${e1 || 'none'}"; browser validation "${v.join(' / ') || 'none'}". E-mail only: message "${e2 || 'none'}".`,
      pass, severity: 'Minor', mark: [K.err(page).first(), K.pw(page)], markLabel: pass ? 'required messages' : 'empty fields answered with "Invalid username or password."' }));
  });

  test('TC_E2E_LOG_003 invalid e-mail format', async ({ page }) => {
    await openLogin(page);
    const out = [];
    for (const v of ['abc', 'abc@', 'abc@example']) {
      await K.user(page).fill(v); await K.pw(page).fill('Wrong@Pass1'); await K.submit(page).click(); await settle(page, 1200);
      out.push({ v, e: await errText(page), otp: await K.otp(page).count() });
    }
    const pass = out.every((o) => o.e && !o.otp);
    await rec(page, base({ id: 'TC_E2E_LOG_003', category: 'Negative', priority: 'Medium', title: 'Log-in with an e-mail in a wrong format is refused', data: '"abc", "abc@", "abc@example" with password Wrong@Pass1',
      steps: ['Open the log-in page', 'Type each value in Email ID and any password', 'Click "Log in"'],
      expected: 'Log-in refused with a message and no OTP page; the message does not tell which credential was wrong (BR-05-04).',
      actual: out.map((o) => `${o.v}: "${o.e || 'no message'}", OTP page ${o.otp ? 'SHOWN' : 'not shown'}`).join('; '),
      remarks: 'No e-mail format check on the log-in page; the generic message is shown.',
      pass, severity: 'Major', mark: [K.err(page).first(), K.user(page)], markLabel: pass ? 'refused with generic message' : 'wrong format accepted' }));
  });

  test('TC_E2E_LOG_004 unregistered e-mail', async ({ page }) => {
    await openLogin(page);
    const email = `qa.e2e.nosuchuser.${Date.now()}@example.com`;
    await K.user(page).fill(email); await K.pw(page).fill('Wrong@Pass1'); await K.submit(page).click(); await settle(page, 1500);
    const e = await errText(page); const otp = await K.otp(page).count();
    const keptUser = await K.user(page).inputValue(); const keptPw = (await K.pw(page).inputValue()).length;
    const t = await bodyText(page);
    const reveals = /not registered|no account|does not exist|unknown/i.test(t);
    const pass = e === GENERIC && !otp && !reveals;
    await rec(page, base({ id: 'TC_E2E_LOG_004', category: 'Negative', priority: 'High', title: 'Log-in with an e-mail that has no account shows the same generic message (BR-05-04)', data: `${email} / Wrong@Pass1`,
      steps: ['Open the log-in page', 'Type an e-mail that is not registered and any password', 'Click "Log in"'],
      expected: '"Invalid username or password." – the same text as for a wrong password, so nobody can find out whether an e-mail is registered; no OTP page.',
      actual: `Message "${e || 'none'}"; OTP page: ${otp > 0}; text revealing an unknown e-mail: ${reveals}. E-mail kept in the field: ${keptUser === email}; password field emptied: ${keptPw === 0}.`,
      pass, severity: 'Major', mark: [K.err(page).first()], markLabel: pass ? 'generic message' : 'message reveals the e-mail is unknown' }));
  });

  test('TC_E2E_LOG_005 log-in with a CIN', async ({ page }) => {
    await openLogin(page);
    const cin = 'U72900DL2021PTC123456';
    await K.user(page).fill(cin); await K.pw(page).fill('Wrong@Pass1'); await K.submit(page).click(); await settle(page, 1500);
    const e = await errText(page); const t = await bodyText(page);
    const notice = (t.match(/Log-in with CIN is no longer available[^\n|]*/) || [''])[0];
    await K.help(page).click(); await page.waitForTimeout(800);
    const forgot = page.getByText(/forgotten my login ID/i).first();
    const hasForgot = await forgot.isVisible().catch(() => false);
    const pass = !!e && !(await K.otp(page).count()) && /Log-in with CIN is no longer available/.test(notice) && hasForgot;
    await rec(page, base({ id: 'TC_E2E_LOG_005', category: 'Negative', priority: 'Medium', title: 'Log-in with a CIN is refused; the CIN notice and "Forgot login ID" help are shown', data: `${cin} / Wrong@Pass1`,
      steps: ['Open the log-in page', 'Type a CIN in Email ID and any password', 'Click "Log in"', 'Click "Unable to Log in?"'],
      expected: 'BR-05-01 / DEC-IDR-002: only the registered e-mail is the login ID; "Log-in with CIN is no longer available." with a way to find the login ID ("Forgot login ID", UJ-IDR-06).',
      actual: `Message "${e || 'none'}". Notice: "${notice}". "Unable to Log in?" shows the forgot-login-ID help: ${hasForgot}.`,
      pass, severity: 'Minor', mark: [page.getByText(/Log-in with CIN is no longer available/).first(), forgot], markLabel: pass ? 'CIN refused, notice + forgot login ID' : 'CIN handling wrong' }));
  });

  test('TC_E2E_LOG_006 show and hide password', async ({ page }) => {
    await openLogin(page);
    await K.pw(page).fill('Visible@123');
    const t0 = await K.pw(page).getAttribute('type'); const l0 = await K.eye(page).first().getAttribute('aria-label');
    await K.eye(page).first().click(); await page.waitForTimeout(200);
    const t1 = await K.pw(page).getAttribute('type'); const l1 = await K.eye(page).first().getAttribute('aria-label');
    await K.eye(page).first().click(); await page.waitForTimeout(200);
    const t2 = await K.pw(page).getAttribute('type');
    await K.eye(page).first().click(); await page.waitForTimeout(200);
    const pass = t0 === 'password' && t1 === 'text' && t2 === 'password' && /Show/.test(l0 || '') && /Hide/.test(l1 || '');
    await rec(page, base({ id: 'TC_E2E_LOG_006', category: 'Positive', priority: 'Low', title: 'Eye icon shows and hides the log-in password', data: 'Password "Visible@123" (dummy)',
      steps: ['Open the log-in page', 'Type a password', 'Click the eye icon', 'Click it again'],
      expected: 'Masked at first; the eye icon shows the password as text (label "Hide password") and masks it again.',
      actual: `Start type=${t0} (label "${l0}"); after click type=${t1} (label "${l1}"); after 2nd click type=${t2}.`,
      pass, severity: 'Minor', mark: [K.pw(page), K.eye(page).first()], markLabel: pass ? 'show / hide works' : 'eye icon wrong' }));
  });

  test('TC_E2E_LOG_007 unable to log in help', async ({ page }) => {
    await openLogin(page);
    await K.user(page).fill('help.check@example.com');
    await K.help(page).click(); await page.waitForTimeout(1000);
    const panel = page.getByText('Frequently Asked Questions for Log in Issues', { exact: false }).first();
    const items = (await page.locator('a', { hasText: /click here/i }).evaluateAll((a) => a.map((e) => ({ t: (e.closest('li,p,div')?.innerText || '').replace(/\s+/g, ' ').slice(0, 140), href: e.getAttribute('href') || '' }))));
    const res = [];
    for (let i = 0; i < items.length; i++) {
      const href = items[i].href; if (!href) continue;
      const url = href.startsWith('http') ? href : 'https://auth-sit.bhaskardev.in' + href;
      const p2 = await page.context().newPage();
      await p2.goto(url).catch(() => {}); await settle(p2, 1500);
      const h = (await p2.locator('h1, h2').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
      const nf = /Page not found/i.test(await bodyText(p2));
      res.push({ text: items[i].t, host: new URL(p2.url()).host + new URL(p2.url()).pathname, title: await p2.title(), h, nf, emailInUrl: /email=/.test(href) });
      await p2.close();
    }
    const pass = (await panel.isVisible().catch(() => false)) && res.length >= 3 && res.every((r) => !r.nf && (r.h || r.title));
    await rec(page, base({ id: 'TC_E2E_LOG_007', category: 'Positive', priority: 'Medium', title: '"Unable to Log in?" lists reset password, enable account and forgot login ID, and each link opens its page', data: 'E-mail help.check@example.com typed first (nothing is submitted)',
      steps: ['Open the log-in page', 'Type an e-mail', 'Click "Unable to Log in?"', 'Open each "Click here" link (without submitting anything)'],
      expected: 'A help panel offers: reset password, enable the account (inactive), and forgot login ID (UJ-IDR-06; BRD exception flow "Unable to log in?"); each link opens a working page.',
      actual: `Panel shown: ${await panel.isVisible().catch(() => false)}. ` + res.map((r, i) => `${i + 1}) "${r.text.slice(0, 90)}…" → ${r.host} – "${r.h || r.title}"${r.nf ? ' (PAGE NOT FOUND)' : ''}${r.emailInUrl ? ' (link carries the typed e-mail in the URL)' : ''}`).join('; '),
      remarks: res.some((r) => r.emailInUrl) ? 'The "enable your account" link puts the e-mail typed on the log-in page into the URL query string (…?view=enable&email=…); personal data in URLs ends up in browser history and server logs.' : '',
      pass, severity: 'Major', mark: [panel.locator('xpath=..')], markLabel: pass ? 'log-in help links' : 'help link broken' }));
  });

  test('TC_E2E_LOG_008 Google log-in offered', async ({ page }) => {
    await openLogin(page);
    const g = K.google(page);
    const txt = (await g.innerText().catch(() => '')).trim(); const href = (await g.getAttribute('href').catch(() => '')) || '';
    const pass = (await g.isVisible()) && /google/i.test(txt) && /broker\/google/.test(href);
    await rec(page, base({ id: 'TC_E2E_LOG_008', category: 'Positive', priority: 'Low', title: '"Login with Google" is offered on the log-in page (not used)', data: 'N/A (not clicked)',
      steps: ['Open the log-in page', 'Look for the Google option (do not click it)'],
      expected: 'BR-05-06 / UJ-IDR-05 step 1: "Log in with Google" is offered while Google sign-in is switched on (IDR-OP-01).',
      actual: `Button "${txt}" shown: ${await g.isVisible()}; it points to the Keycloak Google broker: ${/broker\/google/.test(href)}.`,
      remarks: 'IDR-OP-01 open: Google needs DPIIT\'s written data-in-India exception. The sign-up page has no Google option (TC_E2E_REG_028).',
      pass, severity: 'Minor', mark: [g], markLabel: pass ? 'Google log-in offered' : 'no Google log-in' }));
  });

  test('TC_E2E_LOG_009 captcha on the log-in page', async ({ page }) => {
    await openLogin(page);
    const n = await page.locator('iframe[src*=captcha], iframe[src*=recaptcha], img[alt*=aptcha], input[name*=aptcha], [id*=aptcha], [class*=aptcha]').count();
    const labels = (await page.locator('form label').allInnerTexts()).map((s) => s.trim());
    const pass = n > 0;
    await rec(page, base({ id: 'TC_E2E_LOG_009', category: 'Positive', priority: 'Medium', title: 'Log-in form asks for a captcha (default visible image, BR-05-05)', data: 'N/A',
      steps: ['Open the log-in page', 'Look for a captcha field'],
      expected: 'UJ-IDR-05 step 1 / IDR-F003: e-mail, password and captcha; BR-05-05 captcha type set by DPIIT, default visible image (BR-IDR-550).',
      actual: `Captcha elements found: ${n}. Form labels: ${labels.join(' | ')}.`,
      remarks: 'Decision "captcha by DPIIT – 13 Nov 2026"; BA to confirm whether DPIIT switched the captcha off for SIT. The 3-attempt lock-out is tested in TC_E2E_LOG_036.',
      pass, severity: 'Major', mark: [K.pw(page), K.submit(page)], markLabel: pass ? 'captcha shown' : 'no captcha on the log-in form' }));
  });

  test('TC_E2E_LOG_010 register link and language', async ({ page }) => {
    await openLogin(page);
    const reg = page.getByRole('link', { name: /^Register$/ }).first();
    const href = await reg.getAttribute('href');
    const lang = page.locator('#kc-current-locale-link');
    const langTxt = (await lang.innerText().catch(() => '')).trim();
    await lang.click().catch(() => {}); await page.waitForTimeout(600);
    const langs = (await page.locator('#kc-locale-dropdown a, [role=menu] a, ul[role=menu] li, #language-switch1 a').allInnerTexts().catch(() => [])).map((s) => s.trim()).filter(Boolean);
    await page.keyboard.press('Escape');
    await reg.click(); await settle(page, 1200);
    const pass = /\/register$/.test(page.url()) && (await R.first(page).count()) > 0;
    await rec(page, base({ id: 'TC_E2E_LOG_010', category: 'Positive', priority: 'Low', title: '"Register" link on the log-in page opens the sign-up form; language selector is offered', data: 'N/A',
      steps: ['Open the log-in page', 'Open the language selector (do not change)', 'Click "Register" under "Don\'t have a Startup India Account?"'],
      expected: 'The sign-up page /register opens; a language selector is offered (current "English").',
      actual: `Register href ${href} → ${page.url()}; sign-up form shown: ${(await R.first(page).count()) > 0}. Language button "${langTxt}", options: ${langs.join(', ') || 'none listed'}.`,
      pass, severity: 'Minor', mark: [page.locator('h1').first()], markLabel: pass ? 'sign-up page opened' : 'register link wrong' }));
  });

  test('TC_E2E_LOG_011 language selector', async ({ page }) => {
    await openLogin(page);
    const lang = page.locator('#kc-current-locale-link');
    await lang.click(); await page.waitForTimeout(700);
    const opts = page.locator('#kc-locale-dropdown a, #language-switch1 a, [role=menu] a').filter({ visible: true });
    const names = (await opts.allInnerTexts()).map((s) => s.trim()).filter(Boolean);
    const codeOnly = names.filter((n) => /^[a-z]{2}(-[A-Z]{2})?$/.test(n));
    const hi = opts.filter({ hasText: /^(hi|हिन्दी|हिंदी|Hindi)$/ }).first();
    let hindi = 'not tried';
    if (await hi.count()) {
      await hi.click(); await settle(page, 1500);
      hindi = `heading "${(await page.locator('h1, h2').first().innerText().catch(() => '')).trim()}", labels ${(await page.locator('form label').allInnerTexts()).map((s) => s.trim()).join(' | ')}`;
      await page.locator('#kc-current-locale-link').click(); await page.waitForTimeout(500);
      await page.locator('#kc-locale-dropdown a, #language-switch1 a, [role=menu] a').filter({ hasText: /English/ }).first().click().catch(() => {});
      await settle(page, 1200);
    }
    await page.locator('#kc-current-locale-link').click(); await page.waitForTimeout(600);
    const pass = names.length >= 2 && !codeOnly.length;
    await rec(page, base({ id: 'TC_E2E_LOG_011', category: 'Positive', priority: 'Low', title: 'Language selector on the log-in page lists each language by its name and switches the page', data: 'Language selector (switched to the second language and back to English)',
      steps: ['Open the log-in page', 'Click the language selector "English" (top right)', 'Read the options', 'Choose the second option, then switch back to English'],
      expected: 'Each language is listed by its name (e.g. "English", "हिन्दी"); choosing one translates the page.',
      actual: `Options shown: ${names.join(', ') || 'none'}${codeOnly.length ? ` – shown as a language code: "${codeOnly.join('", "')}"` : ''}. After choosing it: ${hindi}.`,
      pass, severity: 'Minor', mark: (await hi.count()) ? [hi, opts.first()] : [lang], markLabel: pass ? 'languages listed by name' : 'shows "hi"' }));
  });
});

// =====================================================================================================================
test.describe('Login – MAIN USER U1 (one log-in, session saved)', () => {
  test('TC_E2E_LOG_020-021 U1 logs in with password and OTP', async ({ page, context }) => {
    test.setTimeout(120_000);
    const u = A.U1();
    test.skip(!u.email, 'U1 not registered yet (TC_E2E_REG_047)');
    const who = A.who(u);
    const b1 = (o) => base({ testUser: who, pre: `U1 ${who}: existing Individual account registered on 25 Nov 2026 and never used (a new sign-up was blocked by HTTP 429, TC_E2E_REG_029); not logged in; no persona yet.`, ...o });
    await openLogin(page);
    await K.user(page).fill(u.email); await K.pw(page).fill(L.PW); await K.submit(page).click();
    const otpShown = await K.otp(page).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    await page.waitForTimeout(800);
    const t = await bodyText(page);
    const sent = (t.match(/We sent one code to[^\n]*/) || [''])[0];
    const masked = /\*\*\*/.test(sent) && !sent.includes(u.email) && !sent.includes(u.phone);
    const resend = await page.locator('#kc-resend').count();
    await rec(page, b1({ id: 'TC_E2E_LOG_020', category: 'Positive', priority: 'Critical', screenName: SCREEN.otp,
      title: 'Correct e-mail and password lead to the OTP step: one code sent to the e-mail and the mobile (masked)', data: `${u.email} / test password`,
      steps: ['Open the log-in page', `Type ${u.email} and the password`, 'Click "Log in"'],
      expected: 'BR-05-02: after the password one OTP is sent to the registered e-mail and mobile; the page says where (masked) and offers "Resend code".',
      actual: `OTP page shown: ${otpShown}. Text: "${sent}". E-mail and mobile masked: ${masked}. "Resend code" offered: ${resend > 0}.`,
      pass: otpShown && /e-?mail|@/.test(sent) && masked, severity: 'Critical', mark: [page.getByText(/We sent one code/).first(), K.otp(page)], markLabel: 'one code to e-mail and mobile' }));
    await K.otp(page).fill(L.OTP); await K.submit(page).click();
    await page.waitForURL((x) => !/auth-sit/.test(String(x)), { timeout: 30000 }).catch(() => {});
    await settle(page, 3000);
    const landed = page.url(); const me = await meStatus(page);
    const t2 = await bodyText(page);
    const onb = /\/register\/account-type/.test(landed) && /Choose your persona/.test(t2);
    const later = await page.getByRole('button', { name: /Do it later/ }).count();
    await context.storageState({ path: FILES.authU1 });
    await rec(page, b1({ id: 'TC_E2E_LOG_021', category: 'Positive', priority: 'Critical', screenName: SCREEN.persona,
      title: 'Correct OTP logs U1 in; without a persona the user lands on onboarding (Choose your persona) with "Do it later"', data: `OTP ${L.OTP}`,
      steps: ['On the OTP page type 448844', 'Click "Submit"'],
      expected: 'U1 is logged in (session established); because U1 has no persona yet, onboarding Step "Choose your persona" opens with "Do it later" (BR-05-11, RTM-0698, RTM-0707).',
      actual: `Landed on ${landed}; /api/v1/me → ${me}; "Choose your persona" shown: ${/Choose your persona/.test(t2)}; "Do it later" offered: ${later > 0}. Session saved for the next pages.`,
      pass: me === 200 && onb && later > 0, severity: 'Critical', mark: [page.getByText('Choose your persona').first(), page.getByRole('button', { name: /Do it later/ }).first()], markLabel: 'logged in – onboarding opened' }));
  });
});

// =====================================================================================================================
test.describe('Login – throwaway account U2 (wrong credentials, resend, log-out, lock-out)', () => {
  const u = () => A.U2();
  const b2 = (o) => base({ testUser: A.who(u()), pre: `Throwaway account U2 ${A.who(u())}: existing superseded test account with no persona, re-used because sign-up was blocked by HTTP 429 (TC_E2E_REG_029); not logged in.`, ...o });

  test('TC_E2E_LOG_030 wrong password message', async ({ page }) => {
    test.skip(!u().email, 'U2 not registered yet');
    await openLogin(page);
    await K.user(page).fill(u().email); await K.pw(page).fill('Wrong@Pass99'); await K.submit(page).click(); await settle(page, 1500);
    const e1 = await errText(page); const otp = await K.otp(page).count();
    await K.user(page).fill(`qa.e2e.nosuchuser.${Date.now()}@example.com`); await K.pw(page).fill('Wrong@Pass99'); await K.submit(page).click(); await settle(page, 1500);
    const e2 = await errText(page);
    await K.user(page).fill(u().email); await K.pw(page).fill('Wrong@Pass99'); await K.submit(page).click(); await settle(page, 1500);
    const pass = e1 === GENERIC && e1 === e2 && !otp;
    await rec(page, b2({ id: 'TC_E2E_LOG_030', category: 'Negative', priority: 'High', title: 'Wrong password gives exactly the same message as an unknown e-mail (BR-05-04)', data: `${u().email} / Wrong@Pass99; unknown e-mail / Wrong@Pass99`,
      steps: ['Open the log-in page', `Type ${u().email} with a wrong password, click "Log in"`, 'Type an unregistered e-mail with the same password, click "Log in"', 'Compare the two messages'],
      expected: 'Both attempts are refused with the identical generic message ("Invalid username or password."); no OTP is sent.',
      actual: `Registered e-mail + wrong password: "${e1 || 'none'}" (OTP page: ${otp > 0}). Unknown e-mail: "${e2 || 'none'}". Identical: ${e1 === e2}.`,
      remarks: 'Counts as 2 wrong attempts on U2 (lock-out after 3 is TC_E2E_LOG_036; a successful log-in in TC_E2E_LOG_031 resets the counter).',
      pass, severity: 'Major', mark: [K.err(page).first()], markLabel: pass ? 'same generic message' : 'message reveals which credential was wrong' }));
  });

  test('TC_E2E_LOG_031-034 e-mail case, wrong OTP, resend, correct OTP', async ({ page, context }) => {
    test.skip(!u().email, 'U2 not registered yet');
    test.setTimeout(150_000);
    await openLogin(page);
    const typed = '  ' + u().email.toUpperCase() + '  ';
    await K.user(page).fill(typed); await K.pw(page).fill(L.PW); await K.submit(page).click();
    const otpShown = await K.otp(page).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    await rec(page, b2({ id: 'TC_E2E_LOG_031', category: 'Boundary', priority: 'Medium', screenName: SCREEN.otp, title: 'E-mail typed in capital letters with leading / trailing spaces is accepted as the login ID',
      data: `"${typed}" / test password`, steps: ['Open the log-in page', 'Type the e-mail of U2 in capitals with two spaces before and after, and the right password', 'Click "Log in"'],
      expected: 'The e-mail is matched without regard to case and surrounding spaces; the OTP step opens.', actual: `OTP page shown: ${otpShown}; message "${await errText(page) || 'none'}".`,
      pass: otpShown, severity: 'Minor', mark: [otpShown ? K.otp(page) : K.user(page)], markLabel: otpShown ? 'accepted' : 'case / spaces not tolerated' }));
    test.skip(!otpShown, 'OTP page not reached');
    await K.otp(page).fill('123456'); await K.submit(page).click(); await settle(page, 1500);
    const e = await errText(page); const t = await bodyText(page);
    const still = await K.otp(page).count();
    const left = (t.match(/[^\n|]*attempt[^\n|]*/i) || [''])[0];
    await rec(page, b2({ id: 'TC_E2E_LOG_032', category: 'Negative', priority: 'High', screenName: SCREEN.otp, title: 'Wrong log-in OTP is refused and the attempts left are shown', data: 'OTP 123456',
      steps: ['Reach the OTP page with correct e-mail and password', 'Type 123456', 'Click "Submit"'],
      expected: 'Not logged in; message that the code is wrong with the attempts left (UJ-IDR-05 exception flow); the OTP field stays.',
      actual: `Message "${e || 'none'}"; attempts text "${left || 'none'}"; OTP field still shown: ${still > 0}; URL ${page.url().slice(0, 60)}….`,
      pass: still > 0 && !!e && /attempt/i.test(e + ' ' + left), severity: 'Minor', mark: [K.err(page).first(), K.otp(page)], markLabel: /attempt/i.test(e + ' ' + left) ? 'wrong OTP refused, attempts left shown' : 'no attempts-left information' }));
    // "Resend code" at once (within 30 s) and again after the wait the page asks for
    const before = await bodyText(page);
    await page.locator('#kc-resend').click(); await settle(page, 1500);
    const early = [...new Set((await errText(page)).split(' / '))].join(' / ');
    const waitS = Number((early.match(/Wait (\d+) seconds?/i) || [])[1] || 0);
    let late = 'not needed';
    if (waitS) {
      await page.waitForTimeout((waitS + 2) * 1000);
      await page.locator('#kc-resend').click(); await settle(page, 1500);
      late = [...new Set((await errText(page)).split(' / '))].join(' / ') || A.L.newLines(before, await bodyText(page)).join(' / ');
    }
    const okEarly = !waitS || /wait/i.test(early);
    const okLate = waitS ? !/wait|too many|error/i.test(late) || /sent|new code/i.test(late) : /sent|new code|resent/i.test(early);
    await rec(page, b2({ id: 'TC_E2E_LOG_033', category: 'Positive', priority: 'Medium', screenName: SCREEN.otp, title: '"Resend code" on the OTP page is held for 30 seconds, then sends a new code', data: '-',
      steps: ['On the OTP page click "Resend code" at once', 'Wait the seconds the page asks for', 'Click "Resend code" again'],
      expected: 'BR-01-03 / UJ-IDR-05: a new code only after 30 seconds – an early click says how long to wait; after the wait a new code is sent (confirmation shown, no error) and the OTP field stays.',
      actual: `Early click: "${early || 'no message'}". After waiting ${waitS ? waitS + 2 + ' s' : '-'}: "${late || 'no message'}". OTP field shown: ${(await K.otp(page).count()) > 0}.`,
      pass: (await K.otp(page).count()) > 0 && okEarly && okLate, severity: 'Minor', mark: [page.locator('#kc-resend'), K.err(page).first()], markLabel: okEarly && okLate ? 'resend held 30 s, then sent' : 'resend after the wait failed' }));
    await K.otp(page).fill(L.OTP); await K.submit(page).click();
    await page.waitForURL((x) => !/auth-sit/.test(String(x)), { timeout: 30000 }).catch(() => {});
    await settle(page, 2500);
    const me = await meStatus(page);
    await context.storageState({ path: FILES.authU2 });
    await rec(page, b2({ id: 'TC_E2E_LOG_034', category: 'Positive', priority: 'High', screenName: SCREEN.persona, title: 'Correct OTP after a wrong one and a resend logs the user in', data: `OTP ${L.OTP}`,
      steps: ['After the wrong OTP and "Resend code", type 448844', 'Click "Submit"'], expected: 'User logged in; without a persona onboarding (Choose your persona) opens.',
      actual: `Landed on ${page.url()}; /api/v1/me → ${me}.`, pass: me === 200, severity: 'Critical', mark: [page.locator('h1, h2').first()], markLabel: 'logged in' }));
  });

  test('TC_E2E_LOG_035 log out and back', async ({ browser }) => {
    test.skip(!u().email || !fs.existsSync(FILES.authU2), 'U2 session not available');
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: FILES.authU2 }); await A.guard(ctx);
    const page = await ctx.newPage();
    await page.goto(L.BASE + '/register/account-type'); await settle(page, 2000);
    const me0 = await meStatus(page);
    // 1) the onboarding page itself: is "Log out" offered there? (UJ-IDR-07 step 1)
    const outHere = page.getByRole('button', { name: /Log ?out/i }).or(page.getByRole('link', { name: /Log ?out/i })).first();
    const hasOutHere = await outHere.isVisible().catch(() => false);
    const ctrls = (await page.locator('main button, main a').allInnerTexts()).map((s) => s.split('\n')[0].trim()).filter(Boolean);
    await rec(page, b2({ id: 'TC_E2E_LOG_037', category: 'Negative', priority: 'Medium', screenName: SCREEN.persona, journeyText: 'UJ-IDR-05 / J-IDR-002 step 5 · UJ-IDR-07 step 1 ("Do it later" and "Log out" on every onboarding step)',
      pre: `U2 ${A.who(u())} logged in without a persona – every log-in lands on "Choose your persona".`, title: 'The onboarding step "Choose your persona" offers "Log out"', data: '-',
      steps: ['Log in as a user without a persona', 'Look for "Log out" on "Choose your persona"'],
      expected: 'UJ-IDR-07 main flow 1: the onboarding steps offer "Do it later" and "Log out" (Steps 3 and 4 show "Logout" at the top right).',
      actual: `"Log out" on Choose your persona: ${hasOutHere}. Controls on the page: ${ctrls.join(' | ')}. To log out the user has to click "Do it later" and use the account menu of the landing page.`,
      pass: hasOutHere, severity: 'Minor', mark: [page.getByRole('button', { name: /Do it later/ }).first(), page.getByRole('button', { name: /Save & Continue/ }).first()], markLabel: hasOutHere ? '"Log out" offered' : 'no "Log out" on this onboarding step' }));
    // 2) log out through the landing page's account menu, then Back
    await page.getByRole('button', { name: /Do it later/ }).click(); await settle(page, 3000);
    const landing = page.url();
    const acc = page.getByRole('button', { name: /Open account menu/i }).or(page.getByText(`${u().first} ${u().last}`, { exact: true })).first();
    let how = 'account menu not found';
    if (await acc.isVisible().catch(() => false)) {
      await acc.click(); await page.waitForTimeout(800);
      const out = page.getByRole('menuitem', { name: /Log ?out/i }).or(page.getByRole('menu').getByText(/Log ?out/i)).or(page.getByRole('button', { name: /^Log ?out$/i })).first();
      if (await out.isVisible().catch(() => false)) { await out.click(); how = 'account menu > Log out'; } else how = 'no "Log out" in the account menu';
    }
    await page.waitForTimeout(1200);
    const confirm = page.getByRole('dialog').getByRole('button', { name: /Log ?out|Yes|Confirm/i }).first();
    const hasConfirm = await confirm.isVisible().catch(() => false);
    if (hasConfirm) await confirm.click();
    await settle(page, 3000);
    const urlAfter = page.url(); const me1 = await meStatus(page);
    await page.goBack().catch(() => {}); await settle(page, 2500);
    const backUrl = page.url(); const me2 = await meStatus(page);
    const backText = await bodyText(page);
    const leaks = backText.includes(u().email) || (u().first && backText.includes(`${u().first} ${u().last}`));
    const pass = me0 === 200 && /Log out/.test(how) && me1 !== 200 && me2 !== 200 && !leaks;
    await rec(page, b2({ id: 'TC_E2E_LOG_035', category: 'Positive', priority: 'High', screenName: 'Web (Desktop) – landing page, account menu > Log out', title: 'Log out ends the session; the browser Back button does not show the account again', data: '-',
      pre: `U2 ${A.who(u())} logged in (TC_E2E_LOG_034), on onboarding.`,
      steps: ['On "Choose your persona" click "Do it later"', 'Open the account menu and click "Log out"', 'Confirm if asked', 'Press the browser Back button'],
      expected: 'UJ-IDR-05 step 5: "Log out" > confirm; the session ends (protected calls answer 401) and going Back shows no account data.',
      actual: `Before: /me → ${me0}. Landing page ${landing}; log-out via ${how}; confirmation dialog: ${hasConfirm}. After log-out: ${urlAfter} (/me → ${me1}). After Back: ${backUrl} (/me → ${me2}); name / e-mail visible: ${!!leaks}.`,
      remarks: hasConfirm ? '' : 'No confirmation is asked before log-out (BRD UJ-IDR-05 step 5: "Log out" > confirm).',
      pass, severity: 'Critical', mark: [page.locator('header').first()], markLabel: pass ? 'logged out, Back shows no account' : 'session still active after log-out' }));
    await ctx.close();
  });

  test('TC_E2E_LOG_036 lock-out after 3 wrong attempts', async ({ page }) => {
    test.skip(!u().email, 'U2 not registered yet');
    test.setTimeout(120_000);
    await openLogin(page);
    const msgs = [];
    for (let i = 1; i <= 3; i++) {
      await K.user(page).fill(u().email); await K.pw(page).fill(`Wrong@Pass${i}x`); await K.submit(page).click(); await settle(page, 1500);
      msgs.push(`#${i}: "${await errText(page)}"`);
    }
    await K.user(page).fill(u().email); await K.pw(page).fill(L.PW); await K.submit(page).click(); await settle(page, 2000);
    const otp = await K.otp(page).count(); const e = await errText(page); const t = await bodyText(page);
    const lockText = (t.match(/[^\n|]*(lock|disabled|try again|30 minutes|temporarily)[^\n|]*/i) || [''])[0];
    const pass = !otp && (/lock|30 minutes|temporarily|disabled/i.test(e + ' ' + lockText));
    A.wr(FILES.u2, { ...u(), lockedAt: new Date().toISOString() });
    await rec(page, b2({ id: 'TC_E2E_LOG_036', category: 'Negative', priority: 'Critical', title: 'Three wrong passwords lock the account for 30 minutes; even the right password is then refused with a lock message',
      data: `${u().email}: Wrong@Pass1x, Wrong@Pass2x, Wrong@Pass3x, then the correct password`,
      steps: ['Open the log-in page', 'Type U2\'s e-mail with a wrong password 3 times', 'Type the correct password', 'Click "Log in"'],
      expected: 'BR-05-03: after 3 wrong attempts the login ID is locked for 30 minutes; the correct password does not lead to the OTP step; the user is told the account is locked and pointed to "Unable to log in?" (UJ-IDR-05 exception flow).',
      actual: `${msgs.join('; ')}. Correct password afterwards: OTP page ${otp ? 'SHOWN (not locked)' : 'not shown'}; message "${e || 'none'}"; lock text "${lockText || 'none'}".`,
      remarks: 'Run only on the throwaway account U2, never on U1.',
      pass, severity: 'Critical', mark: otp ? [page.getByText(/We sent one code/).first(), K.otp(page)] : [K.err(page).first(), K.help(page)], markLabel: pass ? 'locked with message' : (otp ? 'not locked after 3 wrong passwords' : 'locked without a lock message') }));
  });
});
