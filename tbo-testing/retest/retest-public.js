// Retest without log-in: TC-ORG-044 (Contact Us city dropdown), BUG-002 (Terms & Conditions in a new tab),
// BUG-004 (Unable to Log in – reset password / enable account / forgot login ID). No Contact-Us form is submitted; the
// forgot-login-ID page needs a CAPTCHA and a mobile OTP, so it is only opened (CAPTCHA is never bypassed, no SMS is sent).
const { chromium } = require('@playwright/test');
const R = require('./retest-lib');
const { BASE, settle, record } = R;

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage();

  // ---------------- TC-ORG-044 – Contact Us: City / District per State
  await page.goto(BASE + '/contact-us'); await settle(page);
  const st = page.locator('#field-state'); const city = page.locator('#field-citydistrict');
  const states = (await st.locator('option').allInnerTexts()).map((s) => s.trim()).filter((s) => s && !/^Select/.test(s));
  const per = [];
  for (const s of states) { await st.selectOption({ label: s }); await page.waitForTimeout(1500); const o = (await city.locator('option').allInnerTexts()).map((x) => x.trim()).filter((x) => x && !/^Select/.test(x)); per.push([s, o.length, o.slice(0, 4).join(', ')]); }
  await st.selectOption({ label: states[0] }); await page.waitForTimeout(1500);
  const n0 = await city.locator('option').count(); await city.evaluate((e, n) => { e.size = Math.min(8, Math.max(2, n)); }, n0);
  const empty = per.filter((x) => !x[1]);
  await record(page, { bug: 'TC-ORG-044', sheet: 'Organisation', title: 'City names are not displayed in the Contact Us City dropdown', verdict: !states.length ? 'Blocked' : empty.length === 0 ? 'Fixed' : empty.length === per.length ? 'Not Fixed' : 'Partially Fixed',
    steps: ['Open Contact Us (no log-in)', 'Select each State in the State dropdown', 'Open City / District and read the options'], expected: 'City / District lists the cities of the selected State.',
    actual: per.map(([s, n, ex]) => `${s}: ${n} cities${n ? ` (${ex}${n > 4 ? ', …' : ''})` : ''}`).join('; ') + '.', account: 'None (public page)',
    remarks: 'Developer note said the City options per State are CMS content on SIT. The Contact Us form was not submitted (no ticket raised).',
    marks: [page.locator('#field-state'), city], markLabel: empty.length ? `City empty for ${empty.length} of ${per.length} states` : 'Cities listed for every state', panel: per.map(([s, n]) => `${s}: ${n} cities`) });

  // ---------------- BUG-002 – Terms & Conditions opens in a new tab, form keeps its data
  await page.goto(BASE + '/register'); await settle(page, 1500);
  const first = page.locator('form input').first(); await first.fill('Retest');
  const link = page.getByRole('link', { name: /Terms & Conditions/ }).first();
  const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null), link.click()]);
  await page.waitForTimeout(1500);
  const sameUrl = /\/register/.test(page.url()); const kept = (await first.inputValue().catch(() => '')) === 'Retest';
  let tabUrl = ''; if (tab) { await tab.waitForLoadState('load').catch(() => {}); tabUrl = tab.url(); }
  const fixed = !!tab && /terms/.test(tabUrl) && sameUrl && kept;
  await page.bringToFront();
  await record(page, { bug: 'BUG-002', sheet: 'Individual', title: 'Terms and Conditions link opens in the same browser tab', verdict: fixed ? 'Fixed' : 'Not Fixed',
    steps: ['Open the Register page', 'Type a First Name', 'Click "Terms & Conditions"', 'Check the tabs and the typed value'], expected: 'Terms & Conditions opens in a new tab; the registration form stays open with the entered data.',
    actual: `${tab ? `New tab opened: ${tabUrl.replace(BASE, '')}` : 'No new tab opened'}; original tab still on ${page.url().replace(BASE, '')}; typed First Name ${kept ? 'kept' : 'lost'}.`, account: 'None (public page)',
    marks: [link, first], markLabel: fixed ? 'Opens in a new tab, form data kept' : 'Opens in the same tab' });
  if (tab) { await R.panel(tab, 'BUG-002 – the new tab', [`URL ${tabUrl.replace(BASE, '')}`, 'Registration form remains open in the first tab'], fixed); await tab.screenshot({ path: require('path').join(R.SHOTS, 'BUG-002_newtab.png') }); await tab.close(); }

  // ---------------- BUG-004 – Unable to Log in
  await page.goto(BASE + '/api/v1/auth/login'); await settle(page, 1500);
  const unable = page.getByText('Unable to Log in?').first(); const links = page.locator('a', { hasText: /click here/i });
  const nLinks = await links.count();
  const hrefs = []; for (let i = 0; i < nLinks; i++) hrefs.push(await links.nth(i).getAttribute('href'));
  // a) reset password (Keycloak) – request a reset e-mail for a dummy example.com account (no password is changed)
  const resetHref = hrefs.find((h) => /reset-credentials/.test(h || ''));
  const acc = R.accounts().find((u) => /Account B/.test(u.label || ''));
  let resetMsg = ''; let resetCaptcha = false;
  if (resetHref) {
    await unable.click().catch(() => {}); await page.waitForTimeout(800);
    await page.screenshot({ path: require('path').join(R.SHOTS, 'BUG-004_options.png') });
    await page.locator(`a[href*="reset-credentials"]`).first().click(); await settle(page, 1500);
    resetCaptcha = await page.locator('iframe[src*="captcha"], [class*="captcha" i], input[name*="captcha" i]').count() > 0;
    const user = page.locator('#username, input[name="username"]').first();
    if (!resetCaptcha && await user.isVisible().catch(() => false)) {
      await user.fill(acc.email); await page.locator('#kc-form-buttons input[type=submit], #kc-form-buttons button, button[type=submit], input[type=submit]').first().click(); await settle(page, 2000);
      resetMsg = (await page.locator('.alert, .pf-c-alert, .kc-feedback-text, #kc-content, main').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 260);
    }
  }
  const resetOk = /should receive an e-?mail|e-?mail.*sent|instructions|check your (e-?mail|inbox)/i.test(resetMsg);
  await record(page, { bug: 'BUG-004', sheet: 'Individual', shotSuffix: 'reset', title: 'Unable to Log In flow is not working – reset password path', verdict: resetOk ? 'Fixed' : resetCaptcha ? 'Blocked' : 'Not Fixed',
    steps: ['Open the log-in page', 'Under "Unable to Log in?" click "Click here" (reset password)', 'Enter the dummy account e-mail and submit'], expected: 'The reset request is accepted with a confirmation message (link sent to the registered e-mail).',
    actual: resetCaptcha ? 'The reset page asks for a CAPTCHA – not bypassed; to be completed manually.' : `Confirmation shown: "${resetMsg || 'none'}"`, account: 'Dummy organisation account B (example.com e-mail; no mailbox – the e-mail itself cannot be opened)',
    remarks: 'The reset link goes to an example.com address, so the last step (open the e-mail link and set a new password) cannot be completed by automation; the password of the account was not changed.',
    marks: [page.locator('.alert, .pf-c-alert, .kc-feedback-text').first()], markLabel: resetOk ? 'Reset request accepted' : 'No confirmation' });
  // b) enable account and c) forgot login ID
  await page.goto(BASE + '/bhaskar-login?view=enable'); await settle(page, 1500);
  const enTxt = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
  const help = page.getByRole('link', { name: /Contact the helpdesk/ }).first(); const helpHref = await help.getAttribute('href').catch(() => '');
  const enableOk = /Enable Your Account/i.test(enTxt) && !!helpHref;
  await record(page, { bug: 'BUG-004', sheet: 'Individual', shotSuffix: 'enable', title: 'Unable to Log In – enable account path', verdict: enableOk ? 'Fixed' : 'Not Fixed', steps: ['Log-in page → "Unable to Log in?" → enable account "click here"'], expected: 'The page explains how to get the account enabled and links to the helpdesk.',
    actual: `${enableOk ? 'Page "Enable Your Account" opens' : 'Page did not open correctly'}; helpdesk link → ${helpHref || 'missing'}.`, account: 'None', marks: [page.getByText('Enable Your Account').first(), help], markLabel: 'Enable account page' });
  await page.goto(BASE + '/bhaskar-login?view=forgot-login-id'); await settle(page, 1500);
  const hasCaptcha = await page.getByText(/Captcha/).count() > 0; const mob = page.locator('#forgot-id-mobile');
  await record(page, { bug: 'BUG-004', sheet: 'Individual', shotSuffix: 'forgotid', title: 'Unable to Log In – forgot login ID path', verdict: 'Blocked',
    steps: ['Log-in page → "Unable to Log in?" → forgot login ID "Click here"'], expected: 'The login ID is sent to the registered mobile and e-mail after OTP.',
    actual: `Page "Forgot Login ID" opens with Registered mobile number${hasCaptcha ? ' and a CAPTCHA' : ''} and "Send OTP". Not completed: the CAPTCHA is not bypassed by automation and a mobile OTP would be sent to a phone number.`, account: 'None',
    remarks: 'Needs a manual check by a tester with a registered test mobile (CAPTCHA + SMS OTP).', marks: [mob, page.getByText(/Captcha/).first()], markLabel: 'Needs CAPTCHA + mobile OTP (manual)' });
  await b.close();
})();
