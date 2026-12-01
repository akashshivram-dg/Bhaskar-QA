const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  const t = page.locator('button[aria-haspopup=listbox]').first();
  await t.click();
  const items = page.locator('ul[role="listbox"]:visible button');
  console.log('first item html', (await items.first().evaluate(e => e.outerHTML)).replace(/class="[^"]*"/g, '').slice(0, 300));
  for (let i = 0; i < 8; i++) {
    const b2 = items.nth(i); const dis = await b2.isDisabled(); const txt = (await b2.innerText()).trim();
    if (!dis) await b2.click();
    console.log(i, txt.slice(0, 20), 'disabled-before', dis, 'listOpen', await page.locator('ul[role="listbox"]:visible').count(), 'label:', (await t.innerText()).replace(/\s+/g, ' ').slice(0, 160));
  }
  await b.close();
})();
