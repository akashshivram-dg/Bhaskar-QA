// Read-only smoke check of the SIT super admin (Ops → Tax Exemptions): timed log-in, session saved for later runs,
// then the 80-IAC queue is listed with every write blocked.   node tbo-testing/explore/sch-admin-smoke.js  (HEADED=1 to watch)
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const T = require('../tests/step-timer');
const { need } = require('../tests/env');

const SHOT = process.env.SHOT || path.join(__dirname, 'sch-admin-smoke.png');
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH-SMOKE', journey: 'Super admin log-in → Tax Exemptions' });
  await timer.step('Admin URL → log-in page', () => page.goto(L.BASE + '/admin/operations/tax-exemptions?tab=queue'), { ready: page.locator('#username, input[name=username], input[type=email]').first(), timeout: 60000 });
  await page.locator('#username, input[name=username], input[type=email]').first().fill(need('SCHEME_ADMIN_USER'));
  await page.locator('#password, input[name=password], input[type=password]').first().fill(need('SCHEME_ADMIN_PASS'));
  const after = page.locator('#otp').or(page.getByText(/Tax exemptions?/i).first());
  await timer.step('Log-in submitted', () => page.locator('#kc-login, button[type=submit]').first().click(), { ready: after, timeout: 60000 });
  if (await page.locator('#otp').isVisible().catch(() => false)) {
    await page.locator('#otp').fill(L.OTP);
    await timer.step('OTP → admin page', () => page.locator('#kc-login, button[type=submit]').first().click(), { ready: page.getByText(/Tax exemptions?/i).first(), timeout: 90000 });
  }
  await ctx.storageState({ path: path.join(__dirname, '..', 'results', '.auth-sch-admin.json') });
  // from here on nothing can be saved
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000);
  const info = await page.evaluate(() => ({
    url: location.href,
    side: [...document.querySelectorAll('aside a, aside button, nav a')].map((a) => a.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 40),
    heads: [...document.querySelectorAll('main h1, main h2, main h3')].map((h) => h.innerText.trim()).filter(Boolean).slice(0, 10),
    tabs: [...document.querySelectorAll('[role=tab]')].map((t) => t.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean),
    cols: [...document.querySelectorAll('main th')].map((t) => t.innerText.trim()).filter(Boolean),
    rows: [...document.querySelectorAll('main tbody tr')].slice(0, 8).map((r) => r.innerText.replace(/\s+/g, ' ').trim().slice(0, 180)),
    kaveri: /Kaveri Robotics/i.test(document.body.innerText),
  }));
  console.log(JSON.stringify(info, null, 1));
  await page.screenshot({ path: SHOT });
  await browser.close();
})().catch((e) => { console.error('ADMIN SMOKE FAILED:', e.message.split('\n')[0]); process.exit(1); });
