// Step 5 (Evaluation parameters) with every write blocked: empty Save and continue, marks per option, conditional
// proof uploads.   node tbo-testing/explore/sch-explore-s5.js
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
  let before = await page.locator('main').innerText();
  await S.F.save(page).click(); await page.waitForTimeout(1500);
  console.log('EMPTY →', JSON.stringify(L.newLines(before, await page.locator('main').innerText())), 'writes', JSON.stringify(writes));
  const score = async () => (await page.locator('main section').locator('h3, p[role=status]').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).join(' | ');
  console.log('score start:', await score());
  const groups = page.locator('main fieldset');
  const n = await groups.count();
  for (let i = 0; i < n; i++) {
    const g = groups.nth(i);
    const legend = (await g.locator('legend').innerText()).replace(/\s*\*$/, '');
    const opts = await g.getByRole('radio').allInnerTexts();
    for (const o of opts) {
      const b = await page.locator('main section').innerText();
      await g.getByRole('radio', { name: o, exact: true }).click(); await page.waitForTimeout(300);
      const added = L.newLines(b, await page.locator('main section').innerText()).filter((s) => !/of \d+\)|Self-assessed/.test(s));
      const files = await g.locator('xpath=..').locator('input[type=file]').count();
      console.log(`  ${legend} = ${o}: ${await score()}${added.length ? ' | NEW: ' + added.join(' / ') : ''}${files ? ' | file inputs: ' + files : ''}`);
    }
  }
  await page.screenshot({ path: path.join(OUT, 'sch-s5-probe.png'), fullPage: true });
  // all highest options → which proofs are asked?
  before = await page.locator('main').innerText();
  await S.F.save(page).click(); await page.waitForTimeout(1500);
  console.log('SAVE with last options →', JSON.stringify(L.newLines(before, await page.locator('main').innerText())), 'writes', JSON.stringify(writes));
  const html = await page.locator('main section').evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return c.innerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log('HTML (last options):', S.mask(html).slice(0, 9000));
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
