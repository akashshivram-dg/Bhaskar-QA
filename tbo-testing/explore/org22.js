// Tooltip element on Choose persona (account A, read-only).
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: path.join(L.OUT, '.auth-org-a.json') });
  await ctx.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/register/account-type'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
  const info = () => page.evaluate(() => [...document.querySelectorAll('[role="tooltip"], [data-tooltip], .tooltip')].map((n) => { const r = n.getBoundingClientRect(); const cs = getComputedStyle(n); return `${n.tagName} role=${n.getAttribute('role')} w=${Math.round(r.width)} h=${Math.round(r.height)} op=${cs.opacity} vis=${cs.visibility} txt=${(n.textContent || '').slice(0, 40)}`; }));
  const bySize = () => page.evaluate(() => [...document.querySelectorAll('body *')].filter((n) => /^Any business activity/.test((n.textContent || '').trim()) && n.getBoundingClientRect().width > 100).map((n) => { const cs = getComputedStyle(n); return `${n.tagName} w=${Math.round(n.getBoundingClientRect().width)} op=${cs.opacity} vis=${cs.visibility} disp=${cs.display}`; }));
  console.log('before', JSON.stringify(await info()), JSON.stringify(await bySize()));
  await page.getByRole('radio', { name: /^Startup/ }).first().hover(); await page.waitForTimeout(800);
  console.log('after ', JSON.stringify(await info()), JSON.stringify(await bySize()));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
