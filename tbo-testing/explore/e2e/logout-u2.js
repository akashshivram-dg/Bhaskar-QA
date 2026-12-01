// Read-only: controls on the Choose persona page of U2 (where is "Log out"?).
const { chromium } = require('@playwright/test');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: A.FILES.authU2 });
  await A.guard(ctx);
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/register/account-type'); await A.settle(page, 3000);
  console.log('URL', page.url(), 'me', await A.meStatus(page));
  console.log(await page.evaluate(() => [...document.querySelectorAll('a,button')].filter((e) => e.getBoundingClientRect().width).map((e) => `${e.tagName}|${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)}|${e.getAttribute('href') || ''}`).join('\n')));
  await page.screenshot({ path: __dirname + '/u2-persona.png' });
  await b.close();
})();
