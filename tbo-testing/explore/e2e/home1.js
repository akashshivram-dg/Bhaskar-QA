const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('https://sit.bhaskardev.in/'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
  console.log('HOME', page.url(), await page.title());
  const dump = await page.evaluate(() => [...document.querySelectorAll('header a, header button, nav a, nav button')].filter((e) => e.getBoundingClientRect().width).map((e) => [e.tagName, (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40), e.getAttribute('href') || ''].join(' | ')));
  console.log(dump.join('\n'));
  const lr = page.getByText(/Login \/ Register|Log in|Login|Register/).first();
  console.log('first login-ish text:', await lr.innerText().catch(() => 'none'));
  await page.screenshot({ path: __dirname + '/home.png' });
  const t = await ctx.newPage(); await t.goto('https://sit.bhaskardev.in/terms-and-conditions'); await t.waitForLoadState('networkidle'); await t.waitForTimeout(1500);
  console.log('T&C', t.url(), await t.title(), (await t.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 500));
  await t.screenshot({ path: __dirname + '/tnc.png' });
  await b.close();
})();
