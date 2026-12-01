// Read-only: header controls of the landing page for logged-in U2 and what the account control offers.
const { chromium } = require('@playwright/test');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: A.FILES.authU2 });
  await A.guard(ctx);
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/'); await A.settle(page, 3000);
  console.log('me', await A.meStatus(page));
  console.log(await page.evaluate(() => [...document.querySelectorAll('header a, header button, header [role=button]')].filter((e) => e.getBoundingClientRect().width).map((e) => `${e.tagName}|${(e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40)}|aria=${e.getAttribute('aria-label') || ''}|haspopup=${e.getAttribute('aria-haspopup') || ''}|${e.getAttribute('href') || ''}`).join('\n')));
  const acc = page.locator('header').getByText(/Meena|TBOContact|IN-1126/).first();
  if (await acc.count()) {
    const b0 = await A.bodyText(page);
    await acc.click(); await page.waitForTimeout(1200);
    console.log('after click new lines:', L.newLines(b0, await A.bodyText(page)).join(' | '));
    console.log('menu items:', await page.locator('[role=menu] *, [role=menuitem]').evaluateAll((a) => a.filter((e) => !e.children.length).map((e) => e.innerText.trim()).filter(Boolean)));
  }
  await page.screenshot({ path: __dirname + '/home-u2.png' });
  await b.close();
})();
