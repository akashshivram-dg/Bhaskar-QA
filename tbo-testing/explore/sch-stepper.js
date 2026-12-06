// Stepper markup of the 80-IAC form, Back behaviour and the Preview dialog (writes blocked).
//   node tbo-testing/explore/sch-stepper.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;
(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await L.blockWrites(page); const calls = await S.blockAll(page);
  await S.openApply(page);
  const html = await page.evaluate(() => { const n = document.querySelector('nav[aria-label*="Steps" i], aside nav, aside, nav'); const c = n.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return n.tagName + ' ' + (n.getAttribute('aria-label') || '') + '\n' + c.innerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log('STEPPER', html.slice(0, 3000));
  console.log('at', await S.curHeading(page));
  // Back from step 7
  await S.F.back(page).click(); await page.waitForTimeout(1500);
  console.log('after Back:', await S.curHeading(page), 'calls', JSON.stringify(calls));
  const fy = (i) => page.locator('main section section').nth(i);
  console.log('step 6 values:', await fy(0).getByLabel(/^Revenue/).inputValue().catch(() => '?'), await fy(0).getByLabel(/^Profit or loss/).inputValue().catch(() => '?'), (await fy(0).innerText()).replace(/\n+/g, ' | ').slice(0, 400));
  // stepper click to step 1
  const items = page.getByRole('navigation').first();
  const btns = await page.locator('nav button, nav a, aside button, aside a').allInnerTexts();
  console.log('stepper buttons:', JSON.stringify(btns));
  await page.locator('nav, aside').getByText('Entity and innovation', { exact: true }).first().click().catch((e) => console.log('click failed', e.message.split('\n')[0]));
  await page.waitForTimeout(1500);
  console.log('after stepper click:', await S.curHeading(page), '| website:', await S.F.website(page).inputValue().catch(() => '?'), '| foi:', await S.F.foi(page).inputValue().catch(() => '?'));
  // Preview dialog
  await S.F.preview(page).click(); await page.waitForTimeout(1500);
  const dlg = page.locator('[role=dialog]');
  console.log('dialog count:', await dlg.count(), 'aria-modal:', await dlg.first().getAttribute('aria-modal').catch(() => null));
  console.log('PREVIEW', S.mask((await dlg.first().innerText().catch(() => '')).replace(/\n+/g, ' | ')).slice(0, 3000));
  console.log('calls', JSON.stringify(calls));
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
