const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle'); await page.waitForTimeout(4000);
  console.log(page.url());
  console.log('A step4 values', JSON.stringify(await page.locator('input:not([type=file]),textarea,select').evaluateAll(e=>e.map(x=>(x.value||'').slice(0,15)))));
  console.log('ms', await page.locator('button[aria-haspopup=listbox]').allInnerTexts());
  console.log('pressed yes/no', await page.getByRole('button', { name: /^(Yes|No)$/ }).evaluateAll(e=>e.map(x=>x.innerText+':'+x.getAttribute('aria-pressed')+':'+x.className.slice(0,60))));
  console.log('helper text', await page.getByText(/MB|JPG|PNG/).allInnerTexts());
  await page.screenshot({ path: 'explore/shots/eb14.png', fullPage: true });
  await b.close();
})();
