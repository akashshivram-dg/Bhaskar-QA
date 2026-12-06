// Phase 1 – probes the interactive parts before the page objects are written (prints what the app does):
//  registration: empty Submit errors, e-mail Send OTP (example.com), wrong / short OTP messages, the SIT test OTP → Verified,
//                invalid mobile format message (no mobile OTP is requested), password rule messages;
//  sidebar groups: submenu items of the "#" entries.        node tools/probe-flows.js
const { chromium } = require('@playwright/test');
const env = require('../Automation_Scripts/support/env');
const S = require('../Automation_Scripts/support/session');
const A = require('../Automation_Scripts/support/accounts');
const errs = (p) => p.evaluate(() => [...new Set([...document.querySelectorAll('[role=alert], .field-error, [class*="error" i], [id$="-error"], .Toastify__toast')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => t && t.length < 200))]);
const near = (p, id) => p.locator(`#${id}`).locator('xpath=ancestor::div[.//button][1]');
(async () => {
  const b = await chromium.launch({ headless: env.HEADLESS, slowMo: env.SLOW_MO });
  const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  await p.goto(env.BASE + '/register'); await p.waitForLoadState('networkidle');
  await p.getByRole('button', { name: /^Individual/ }).first().click().catch(() => {}); await p.waitForTimeout(500);
  console.log('account type buttons pressed:', await p.locator('button[aria-pressed="true"], [role=radio][aria-checked="true"]').allInnerTexts());
  console.log('SUBMIT RULE:', (await p.locator('#signup-submit-rule').innerText().catch(() => '')).replace(/s+/g, ' '));
  console.log('submit disabled?', await p.getByRole('button', { name: /^Submit$/ }).isDisabled());
  await p.locator('#reg-email').fill('not-an-email'); await p.locator('#reg-email').blur(); await p.waitForTimeout(400); console.log('BAD EMAIL:', JSON.stringify(await errs(p)));
  await p.locator('#reg-mobile').fill('12345'); await p.locator('#reg-mobile').blur(); await p.waitForTimeout(400); console.log('BAD MOBILE:', JSON.stringify(await errs(p)));
  await p.locator('#reg-mobile').fill('abcde'); console.log('mobile value after letters:', JSON.stringify(await p.locator('#reg-mobile').inputValue()));
  await p.locator('#reg-mobile').fill('');
  await p.locator('#reg-password').fill('abc'); await p.locator('#reg-password').blur(); await p.waitForTimeout(400); console.log('WEAK PW:', JSON.stringify(await errs(p)));
  console.log('PW rule text:', (await p.locator('#reg-password').locator('xpath=ancestor::div[2]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300));
  await p.locator('#reg-password').fill('Abcd@1234'); await p.locator('#reg-confirm-password').fill('Abcd@1235'); await p.locator('#reg-confirm-password').blur(); await p.waitForTimeout(400); console.log('PW MISMATCH:', JSON.stringify(await errs(p)));
  await p.locator('#reg-first-name').fill('A'.repeat(120)); console.log('first name length kept:', (await p.locator('#reg-first-name').inputValue()).length);
  await p.locator('#reg-first-name').fill('Ravi@#1'); await p.locator('#reg-first-name').blur(); await p.waitForTimeout(400); console.log('NAME SPECIAL:', JSON.stringify(await errs(p)));
  // e-mail OTP with an example.com address
  await p.locator('#reg-first-name').fill('Ravi'); await p.locator('#reg-last-name').fill('Probe'); await p.waitForTimeout(300);
  console.log('send enabled after names?', await near(p, 'reg-email').getByRole('button', { name: /Send OTP/ }).first().isEnabled().catch(() => '?'));
  const email = `qa.pt.probe.${Date.now()}@example.com`; await p.locator('#reg-email').fill(email); await p.locator('#reg-email').blur(); await p.waitForTimeout(500); console.log('email field state:', JSON.stringify(await errs(p)), 'send enabled:', await near(p, 'reg-email').getByRole('button', { name: /Send OTP/ }).first().isEnabled());
  const sendE = near(p, 'reg-email').getByRole('button', { name: /Send OTP|Verify/ }).first();
  console.log('email send button:', await sendE.innerText().catch(() => 'none'));
  const [resp] = await Promise.all([p.waitForResponse((r) => /otp/i.test(r.url()) && r.request().method() === 'POST', { timeout: 15000 }).catch(() => null), sendE.click()]);
  console.log('email OTP request:', resp && `${new URL(resp.url()).pathname} ${resp.status()}`); await p.waitForTimeout(1500);
  const digits = p.locator('input[autocomplete="one-time-code"]'); console.log('otp boxes:', await digits.count(), 'buttons now:', JSON.stringify(await p.locator('form button').allInnerTexts()));
  const fillOtp = async (v) => { const n = await digits.count(); for (let i = 0; i < n; i++) await digits.nth(i).fill(''); for (let i = 0; i < Math.min(n, v.length); i++) await digits.nth(i).fill(v[i]); await p.waitForTimeout(2500); };
  if (await digits.count()) {
    await fillOtp('123456'); console.log('WRONG OTP:', JSON.stringify(await errs(p)), '| text:', (await near(p, 'reg-email').innerText()).replace(/\s+/g, ' ').slice(0, 200));
    await fillOtp('12'); console.log('SHORT OTP:', JSON.stringify(await errs(p)));
    await digits.first().fill('a'); console.log('alpha accepted?', JSON.stringify(await digits.first().inputValue()));
    await fillOtp(env.OTP); console.log('RIGHT OTP:', JSON.stringify(await errs(p)), '| email box:', (await near(p, 'reg-email').innerText()).replace(/\s+/g, ' ').slice(0, 200));
    console.log('mobile send button:', JSON.stringify(await near(p, 'reg-mobile').locator('button').allInnerTexts()));
  }
  // sidebar groups
  const acc = A.byId('IN-1126-1000CF'); const { page, ctx, save } = await S.signedIn(b, acc);
  for (const g of ['My Programmes', 'Host a Programme', 'Forms for me']) {
    const item = page.locator('aside').getByText(g, { exact: true }).first(); await item.click().catch(() => {}); await page.waitForTimeout(800);
    console.log(`GROUP ${g}: url ${page.url().replace(env.BASE, '')}; expanded:`, await item.locator('xpath=ancestor-or-self::*[@aria-expanded][1]').getAttribute('aria-expanded').catch(() => '?'),
      JSON.stringify(await page.locator('aside a[href]').evaluateAll((as) => as.map((a) => a.innerText.trim() + '→' + a.getAttribute('href')))));
  }
  await save(); await ctx.close(); await b.close();
})();
