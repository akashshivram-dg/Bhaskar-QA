// Session cookie (BHASKAR_SESSION, 15 min) runs out while the 80-IAC form is open: what does "Save and continue" do?
// Step 1 is saved again with its own unchanged, valid values (no new data).   node tbo-testing/explore/sch-expiry-save.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const OUT = process.env.OUTDIR || __dirname;
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await S.openApply(page);
  await S.F.stepper(page, 1).click(); await S.stepReady(page, 1).waitFor({ timeout: 15000 });
  const before = { web: await S.F.website(page).inputValue(), foi: await S.F.foi(page).inputValue() };
  console.log('step 1 values unchanged:', before.web, '|', before.foi.slice(0, 30));
  const all = await ctx.cookies();
  await ctx.clearCookies(); await ctx.addCookies(all.filter((c) => c.name !== 'BHASKAR_SESSION'));
  const calls = [];
  page.on('response', (r) => { if (/\/api\/v1\/(scm|me$|auth)/.test(r.url())) calls.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
  for (const k of [1, 2, 3]) {
    await S.F.save(page).click();
    await page.waitForTimeout(700);
    console.log(`click ${k} toasts:`, JSON.stringify(await page.locator('.Toastify__toast').allInnerTexts()), '| heading', (await S.curHeading(page)).slice(0, 25));
    await page.waitForTimeout(4000);
  }
  console.log('calls:', calls.join(' | '));
  console.log('heading now:', await S.curHeading(page));
  console.log('toasts:', JSON.stringify(await page.locator('.Toastify__toast').allInnerTexts()));
  console.log('url:', page.url().replace(/\?.*/, ''));
  await page.screenshot({ path: path.join(OUT, 'sch-expiry-save.png') });
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
