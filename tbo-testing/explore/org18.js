// Duplicate e-mail / mobile messages on the Organisation sign-up form (uses the exploration account's e-mail and mobile;
// the server answers 409 and sends no OTP). Also wrong-OTP messages for a new dummy e-mail.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const OUT = path.join(__dirname, 'shots');
const users = JSON.parse(fs.readFileSync(path.join(L.OUT, 'org-users.json'), 'utf8'));
const ex = users[0];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await page.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const open = async () => { await page.goto(L.BASE + '/register'); await page.waitForLoadState('networkidle'); await page.getByRole('radio', { name: /Organisation/ }).click(); };
  const box = (sel) => page.locator(sel).locator('xpath=ancestor::div[.//label][1]');
  for (const e of [ex.email, ex.email.toUpperCase()]) {
    await open(); await page.locator('#reg-email').fill(e);
    const [r] = await Promise.all([page.waitForResponse((x) => x.url().includes('/registration/email/otp')), page.locator('form').getByRole('button', { name: 'Verify' }).first().click()]);
    await page.waitForTimeout(1500);
    console.log('DUP EMAIL', e, r.status(), (await r.text()).slice(0, 300), '\n  box:', (await box('#reg-email').innerText()).replace(/\n+/g, ' | '), '\n  links:', await box('#reg-email').locator('a, button').allInnerTexts(), '\n  toasts:', await page.locator('.Toastify__toast').allInnerTexts());
    await page.screenshot({ path: path.join(OUT, 'org38_dup_email.png') });
  }
  await open(); await page.locator('#reg-mobile').fill(ex.phone);
  const [r2] = await Promise.all([page.waitForResponse((x) => x.url().includes('/registration/mobile/otp')), page.locator('form').getByRole('button', { name: 'Verify' }).last().click()]);
  await page.waitForTimeout(1500);
  console.log('DUP MOBILE', r2.status(), (await r2.text()).slice(0, 300), '\n  box:', (await box('#reg-mobile').innerText()).replace(/\n+/g, ' | '), '\n  toasts:', await page.locator('.Toastify__toast').allInnerTexts());
  await page.screenshot({ path: path.join(OUT, 'org39_dup_mobile.png') });
  // wrong OTP for a new e-mail
  await open(); await page.locator('#reg-email').fill(`qa.org.otp.${Date.now()}@example.com`);
  await page.locator('form').getByRole('button', { name: 'Verify' }).first().click();
  const d = page.locator('form input[autocomplete="one-time-code"]'); await d.first().waitFor();
  for (let i = 0; i < 6; i++) await d.nth(i).fill('123456'[i]);
  await page.waitForTimeout(2500);
  console.log('WRONG OTP lines:', (await page.locator('body').innerText()).split('\n').filter((l) => /code|attempt|incorrect|not correct/i.test(l)));
  console.log('form text:', (await page.locator('form').innerText()).replace(/\n+/g, ' | ').slice(0, 500));
  await page.screenshot({ path: path.join(OUT, 'org40_wrong_otp.png') });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
