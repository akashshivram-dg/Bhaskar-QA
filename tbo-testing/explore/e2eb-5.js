const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch();
  for (const [name, f] of [['s4','results/s4-user.json'],['s4run1','results/s4-user-run1.json'],['probe','results/publish-probe-user.json']]) {
    const u = require('../' + f); u.password = L.PW;
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage();
    await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle');
    await L.loginIfNeeded(page, u);
    await page.waitForTimeout(2500);
    console.log(name, u.email, u.id, page.url(), (await page.locator('body').innerText()).slice(0, 150).replace(/\n/g,' | '));
    await ctx.storageState({ path: `results/e2eb-state-${name}.json` });
    await ctx.close();
  }
  await b.close();
})();
