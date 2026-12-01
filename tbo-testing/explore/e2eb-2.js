const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage();
  const u = require('../results/fresh-user.json'); u.password = L.PW;
  await page.goto(L.URL_CONTACT); await page.waitForLoadState('networkidle');
  await L.loginIfNeeded(page, u);
  console.log(page.url());
  if (!page.url().includes('basic-information')) { await page.goto(L.URL_CONTACT); await page.waitForLoadState('networkidle'); }
  await page.waitForTimeout(2000);
  console.log(page.url()); console.log(await page.locator('body').innerText());
  console.log('FIELDS', await page.locator('input,select,textarea').evaluateAll(els => els.map(e => `${e.tagName} type=${e.type||''} id=${e.id} ph=${e.placeholder||''} max=${e.maxLength>0?e.maxLength:''} dis=${e.disabled} val=${e.value}`)));
  await ctx.storageState({ path: 'results/e2eb-explore-state.json' });
  await page.screenshot({ path: 'explore/shots/eb2.png', fullPage: true });
  await b.close();
})();
