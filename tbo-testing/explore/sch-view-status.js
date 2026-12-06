// Read-only look at the existing 80-IAC application of the Scheme Management account (every write is blocked):
// Services → Income Tax Exemption (80-IAC) → View status, and My Applications.   node tbo-testing/explore/sch-view-status.js
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');

const OUT = process.env.OUTDIR || __dirname;
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ storageState: path.join(__dirname, '..', 'results', '.auth-sch.json'), viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort())); // nothing can be saved
  const dump = async (label) => {
    await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1500);
    const info = await page.evaluate(() => ({
      url: location.href,
      heads: [...document.querySelectorAll('main h1, main h2, main h3, main h4')].map((h) => h.innerText.trim()).filter(Boolean).slice(0, 25),
      buttons: [...document.querySelectorAll('main button, main a')].map((x) => (x.innerText || x.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 40),
      text: (document.querySelector('main') || document.body).innerText.replace(/\n{2,}/g, '\n').slice(0, 2500),
    }));
    console.log(`\n===== ${label}\n${JSON.stringify({ url: info.url, heads: info.heads, buttons: info.buttons })}\n--- text ---\n${info.text}`);
  };
  await page.goto(L.BASE + '/profile/services'); await dump('Services');
  const card = page.locator('main').filter({ hasText: 'Income Tax Exemption' });
  await page.getByRole('button', { name: 'View status' }).or(page.getByRole('link', { name: 'View status' })).first().click();
  await dump('80-IAC → View status');
  await page.screenshot({ path: path.join(OUT, 'sch-view-status.png'), fullPage: true });
  await page.goto(L.BASE + '/profile/applications'); await dump('My Applications');
  await page.screenshot({ path: path.join(OUT, 'sch-my-applications.png') });
  void card;
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message.split('\n')[0]); process.exit(1); });
