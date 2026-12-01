const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  await page.goto(L.BASE + '/register/account-type'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(4000);
  console.log(page.url()); console.log((await page.locator('body').innerText()).slice(0, 300).replace(/\n/g, ' | '));
  await b.close();
})();
