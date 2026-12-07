// 80-IAC admin queue – first look (read-only: every non-GET request to SIT is aborted).
//   node tbo-testing/explore/sch-adm-1.js
const U = require('./sch-adm-util');

(async () => {
  const { browser, ctx, page, log, blocked } = await U.open();
  try {
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=queue');
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const d = await U.dump(page, 'queue');
    // side bar and menus
    d.side = await page.evaluate(() => [...document.querySelectorAll('aside a, aside button, nav a, nav button')].map((a) => `${a.tagName}: ${(a.innerText || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()} ${a.getAttribute('href') || ''}`).filter((s) => s.length > 6));
    d.log = log; d.blocked = blocked;
    console.log(U.mask(JSON.stringify(d, null, 1)).slice(0, 20000));
    await page.screenshot({ path: U.OUTDIR + '/q1.png', fullPage: true });
    await ctx.storageState({ path: U.AUTH });
  } finally { await browser.close(); }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
