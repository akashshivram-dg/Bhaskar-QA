// Step 3 (Shareholding) probe with every write blocked: empty Save and continue, Add row markup, field rules.
//   node tbo-testing/explore/sch-explore-s3.js
const { chromium } = require('@playwright/test');
const path = require('path');
const S = require('../tests/scheme-lib');
const L = S.L;
const OUT = process.env.OUTDIR || __dirname;

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  const writes = await L.blockWrites(page);
  await S.openApply(page);
  console.log('at', await S.curHeading(page));
  const tbl = (i) => page.locator('main section > div').filter({ has: page.locator('table') }).nth(i);
  let before = await page.locator('main').innerText();
  await S.F.save(page).click(); await page.waitForTimeout(1500);
  console.log('EMPTY save →', JSON.stringify(L.newLines(before, await page.locator('main').innerText())), 'writes', JSON.stringify(writes));
  await tbl(0).getByRole('button', { name: 'Add row' }).click(); await page.waitForTimeout(500);
  const rowHtml = await tbl(0).locator('tbody tr').first().evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return c.outerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log('ROW HTML', rowHtml);
  const sel = await tbl(0).locator('select').evaluateAll((a) => a.map((s) => [...s.options].map((o) => `${o.value}=${o.text.trim()}`).join(' / ')));
  console.log('ROW SELECTS', JSON.stringify(sel));
  before = await page.locator('main').innerText();
  await S.F.save(page).click(); await page.waitForTimeout(1500);
  console.log('ONE EMPTY ROW save →', JSON.stringify(L.newLines(before, await page.locator('main').innerText())), 'writes', JSON.stringify(writes));
  await page.screenshot({ path: path.join(OUT, 'sch-s3-probe.png'), fullPage: true });
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
