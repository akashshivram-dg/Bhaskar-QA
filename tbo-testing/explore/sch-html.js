// HTML of the 80-IAC form card (classes and styles removed), writes blocked. Optional: upload one valid file into the
// first file field first (still blocked) – just to see the markup.   node tbo-testing/explore/sch-html.js [maxlen]
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  const ok = await S.openApply(page);
  console.log('opened:', ok, await S.curHeading(page));
  const html = await page.locator('main').evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return c.innerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log(S.mask(html).slice(0, Number(process.argv[2] || 8000)));
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
