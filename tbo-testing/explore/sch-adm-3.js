// 80-IAC admin: open Kaveri Robotics' application P041226000009 and look at every tab of the record (read-only: every
// non-GET request to SIT is aborted – a "claim on open" or any decision cannot reach the server).
//   node tbo-testing/explore/sch-adm-3.js
const U = require('./sch-adm-util');

const REF = 'P041226000009';
(async () => {
  const { browser, ctx, page, log, blocked } = await U.open();
  const out = {};
  try {
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=queue');
    await page.getByRole('heading', { name: '80-IAC tax exemption' }).waitFor({ timeout: 60000 });
    await page.locator('main tbody tr').first().waitFor({ timeout: 30000 });
    const row = page.locator('main tbody tr', { hasText: REF });
    const t0 = Date.now();
    await row.getByRole('link', { name: 'Open' }).click();
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(2500);
    out.openMs = Date.now() - t0;
    out.record = await U.dump(page, 'record');
    await page.screenshot({ path: U.OUTDIR + '/rec-0.png', fullPage: true });
    // record tabs (role=tab or buttons inside a tab list)
    const tabNames = await page.locator('main [role=tab]').allInnerTexts().catch(() => []);
    out.tabNames = tabNames;
    for (const [i, name] of tabNames.entries()) {
      await page.locator('main [role=tab]').nth(i).click();
      await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1500);
      out['tab ' + name.trim()] = await U.dump(page, name);
      await page.screenshot({ path: `${U.OUTDIR}/rec-tab-${i}.png`, fullPage: true });
    }
    out.log = log; out.blocked = blocked;
    U.save('adm3.json', U.mask(JSON.stringify(out, null, 1)));
    console.log('saved', out.openMs, 'ms; tabs', tabNames);
  } finally { await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close(); }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
