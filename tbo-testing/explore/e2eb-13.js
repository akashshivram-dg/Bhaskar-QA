const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  page.on('framenavigated', f => { if (f === page.mainFrame()) console.log('NAV', f.url().slice(0, 100)); });
  page.on('dialog', d => { console.log('DIALOG', d.message()); d.dismiss(); });
  await page.goto(L.URL_CONTACT); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Do it later' }).click();
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(1500); }
  console.log('final', page.url());
  console.log((await Promise.race([page.locator('body').innerText(), new Promise(r => setTimeout(() => r('TIMEOUT innerText'), 8000))])).slice(0, 200));
  await b.close();
})();
