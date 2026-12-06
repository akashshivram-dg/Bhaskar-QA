// Real idle test: the 80-IAC form stays open on Step 1 without any interaction for IDLE_MIN minutes (default 16.5),
// every request the page makes meanwhile is logged, then "Save and continue" is clicked with the unchanged, valid
// Step 1 values (nothing new is saved).   node tbo-testing/explore/sch-idle-save.js      OUTDIR=<folder> for the screenshot
const { chromium } = require('@playwright/test');
const path = require('path');
const S = require('../tests/scheme-lib');

const IDLE = Number(process.env.IDLE_MIN || 16.5) * 60000;
const OUT = process.env.OUTDIR || __dirname;
const t0 = Date.now();
const at = () => `${((Date.now() - t0) / 60000).toFixed(1)} min`;

(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await S.openApply(page);
  if ((await S.currentStep(page)) !== 1) { await S.F.stepper(page, 1).click(); await S.stepReady(page, 1).waitFor({ timeout: 15000 }); }
  const exp = (await ctx.cookies()).filter((c) => /^BHASKAR_/.test(c.name)).map((c) => `${c.name} until ${new Date(c.expires * 1000).toISOString()}`);
  console.log(`[${at()}] form open on Step 1; cookies: ${exp.join(', ')}`);
  page.on('response', (r) => { if (r.url().includes('/api/')) console.log(`[${at()}] ${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
  await page.waitForTimeout(IDLE);
  const exp2 = (await ctx.cookies()).filter((c) => /^BHASKAR_/.test(c.name)).map((c) => `${c.name} until ${new Date(c.expires * 1000).toISOString()}`);
  console.log(`[${at()}] idle over; cookies now: ${exp2.join(', ') || 'none'}`);
  await S.F.save(page).click();
  await page.waitForTimeout(800);
  console.log(`[${at()}] after Save and continue – toasts ${JSON.stringify(await page.locator('.Toastify__toast').allInnerTexts())}; heading ${await S.curHeading(page)}`);
  await page.screenshot({ path: path.join(OUT, 'sch-idle-save.png') });
  await page.waitForTimeout(3000);
  console.log(`[${at()}] heading after 3 s: ${await S.curHeading(page)}`);
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
