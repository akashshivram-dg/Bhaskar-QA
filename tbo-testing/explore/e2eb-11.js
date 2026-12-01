const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  await page.goto(L.URL_CONTACT); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  await page.getByLabel(/^PAN/).first().fill('ABCDE1234F'); await page.getByLabel(/^PAN/).first().blur();
  await page.getByRole('button', { name: /Save & Continue/ }).click({ force: true }).catch(()=>{});
  await page.waitForTimeout(1000);
  console.log(await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && /4th character|is required/.test(e.textContent)).slice(0,4).map(e => e.tagName + '|' + e.className + '|' + getComputedStyle(e).color + '|' + e.getAttribute('role') + '|' + e.id + '|' + e.textContent.slice(0,40) + '|' + e.parentElement.outerHTML.slice(0,200))));
  await b.close();
})();
