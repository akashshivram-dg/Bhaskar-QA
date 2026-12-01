const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  await page.goto(L.BASE + '/register/account-type'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  console.log(page.url()); console.log(await page.locator('body').innerText());
  console.log('RADIOS', await page.getByRole('radio').evaluateAll(els => els.map(e => e.innerText.replace(/\n/g,' | ') + ' [' + e.getAttribute('aria-checked') + ']')));
  console.log('BUTTONS', await page.getByRole('button').evaluateAll(els => els.map(e => e.innerText + ' dis=' + e.disabled + ' aria=' + e.getAttribute('aria-disabled'))));
  await page.screenshot({ path: 'explore/shots/eb3.png', fullPage: true });
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  console.log(page.url()); console.log(await page.locator('body').innerText());
  await b.close();
})();
