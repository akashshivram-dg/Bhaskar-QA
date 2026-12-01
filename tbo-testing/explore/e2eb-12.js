const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  page.on('response', async r => { if (r.url().includes('/api/v1/') && r.request().method()==='GET' && !/fonts|reference/.test(r.url())) console.log('  API', new URL(r.url()).pathname, r.status(), (await r.text().catch(()=>'')).slice(0,260)); });
  await page.goto(L.URL_CONTACT); await page.waitForLoadState('networkidle'); await page.waitForTimeout(4000);
  await b.close();
})();
