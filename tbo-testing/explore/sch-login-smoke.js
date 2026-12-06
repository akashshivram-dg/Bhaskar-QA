// Smoke check for the Scheme Management account: log in (timed per step), save the session for later runs,
// list the left side bar and open Services. Read-only: nothing is submitted.
//   node tbo-testing/explore/sch-login-smoke.js            (HEADED=1 to watch)
require('../tests/env');
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const T = require('../tests/step-timer');
const { need } = require('../tests/env');

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED, slowMo: Number(process.env.SLOWMO || 0) });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH-SMOKE', journey: 'Login → Services' });
  await timer.step('Home page', () => page.goto(L.BASE + '/'), { ready: page.getByRole('link', { name: /Login|Register/i }).first() });
  await timer.step('Log-in page', () => page.getByRole('link', { name: /Login|Register/i }).first().click(), { ready: page.locator('#username') });
  await page.locator('#username').fill(need('SCHEME_USER'));
  await page.locator('#password').fill(need('SCHEME_PASS'));
  await timer.step('OTP page', () => page.locator('#kc-login').click(), { ready: page.locator('#otp') });
  await page.locator('#otp').fill(L.OTP);
  await timer.step('Dashboard', () => page.locator('#kc-login').click(), { ready: page.getByRole('link', { name: /^Services$/ }).first(), timeout: 90000 });
  await ctx.storageState({ path: path.join(__dirname, '..', 'results', '.auth-sch.json') });
  const side = await page.locator('aside a, nav a').allInnerTexts().catch(() => []);
  console.log('Side bar:', [...new Set(side.map((s) => s.trim()).filter(Boolean))].join(' | '));
  console.log('Header:', (await page.locator('header').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200));
  await timer.step('Services page', () => page.getByRole('link', { name: /^Services$/ }).first().click(), { ready: page.getByText(/Income Tax Exemption/i).first(), timeout: 60000, soft: true });
  console.log('URL:', page.url());
  const text = (await page.locator('main').innerText().catch(() => '')).replace(/\n{2,}/g, '\n');
  console.log('Services page text (start):\n' + text.slice(0, 1500));
  await page.screenshot({ path: process.env.SHOT || path.join(__dirname, 'sch-smoke.png') });
  await browser.close();
})().catch((e) => { console.error('SMOKE FAILED:', e.message.split('\n')[0]); process.exit(1); });
