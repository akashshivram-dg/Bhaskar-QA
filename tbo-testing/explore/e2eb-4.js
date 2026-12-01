const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  await page.goto(L.URL_CONTACT); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  const reqs = []; page.on('request', r => { if (r.url().includes('/api/')) reqs.push(r.method() + ' ' + new URL(r.url()).pathname + new URL(r.url()).search); });
  await page.route('**/api/**', r => r.request().method() === 'GET' ? r.continue() : (reqs.push('BLOCKED ' + r.request().method() + ' ' + r.request().url()), r.abort()));
  // DOM of first field group
  console.log(await page.locator('form, main').first().evaluate(f => f.outerHTML.replace(/class="[^"]*"/g,'').replace(/<option[^>]*>[^<]*<\/option>/g,'').slice(0,5000)));
  const before = await page.locator('body').innerText();
  await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForTimeout(1500);
  const after = await page.locator('body').innerText();
  const bs = new Set(before.split('\n').map(s=>s.trim()));
  console.log('EMPTY SUBMIT NEW LINES:', after.split('\n').map(s=>s.trim()).filter(s=>s&&!bs.has(s)));
  console.log('REQS', reqs);
  await page.screenshot({ path: 'explore/shots/eb4.png', fullPage: true });
  await b.close();
})();
