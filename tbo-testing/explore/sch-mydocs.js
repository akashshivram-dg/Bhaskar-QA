// "Choose from My Documents" picker markup and what a click on a listed file does (EVERY non-GET aborted).
//   node tbo-testing/explore/sch-mydocs.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  const calls = await S.blockAll(page);
  await S.openApply(page);
  await page.locator('aside').getByRole('button', { name: /Documents/ }).click(); await page.waitForTimeout(1500);
  console.log('at', await S.curHeading(page));
  const g = page.getByRole('group', { name: /Board resolution/ });
  await g.getByRole('button', { name: /^Remove/ }).click(); await page.waitForTimeout(500);
  await g.getByRole('button', { name: 'Choose from My Documents' }).click(); await page.waitForTimeout(2000);
  const html = await g.evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return c.outerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log('GROUP HTML', S.mask(html).slice(0, 3000));
  const first = g.getByRole('button', { name: /sch-board-resolution\.pdf/ }).first();
  if (await first.count()) { await first.click(); await page.waitForTimeout(1000); console.log('after pick:', (await g.innerText()).replace(/\n+/g, ' | '), 'calls', JSON.stringify(calls)); }
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
