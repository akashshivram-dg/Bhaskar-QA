// 80-IAC admin: queue APIs, filter panel and the other tabs (read-only: every non-GET request to SIT is aborted).
//   node tbo-testing/explore/sch-adm-2.js
const U = require('./sch-adm-util');

const get = async (page, p) => {
  const r = await page.context().request.get(U.BASE + p, { failOnStatusCode: false });
  const t = await r.text().catch(() => '');
  let j = null; try { j = JSON.parse(t); } catch { /* */ }
  return { status: r.status(), type: r.headers()['content-type'], json: j, text: t.slice(0, 3000) };
};

(async () => {
  const { browser, ctx, page, log, blocked } = await U.open();
  const out = {};
  try {
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=queue');
    await page.getByRole('heading', { name: '80-IAC tax exemption' }).waitFor({ timeout: 60000 });
    await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    out.options = await get(page, '/admin/api/v1/scm/admin/80iac/queue/options');
    out.apps = await get(page, '/admin/api/v1/scm/admin/80iac/applications?status=SUBMITTED&status=UNDER_SCREENING&status=INCOMPLETE&status=UNDER_TECHNICAL_EVALUATION&status=UNDER_IMB_CONSIDERATION&status=OBSERVATION_COMMUNICATED&status=DEFERRED&status=ON_HOLD');
    out.appsAll = await get(page, '/admin/api/v1/scm/admin/80iac/applications');
    // filter panel
    out.filterButtons = await page.getByRole('button', { name: 'Filters' }).evaluateAll((a) => a.map((b) => b.outerHTML.slice(0, 300)));
    await page.locator('main').getByRole('button', { name: 'Filters' }).first().click();
    await page.waitForTimeout(1200);
    out.filters = await U.dump(page, 'filters open');
    await page.screenshot({ path: U.OUTDIR + '/filters.png', fullPage: true });
    // other tabs
    for (const tab of ['Dashboard', 'Reassign', 'Certificate cancellation', 'Reports']) {
      await page.locator('main').getByRole('link', { name: tab, exact: true }).first().click();
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(2000);
      out['tab ' + tab] = await U.dump(page, tab);
      await page.screenshot({ path: `${U.OUTDIR}/tab-${tab.replace(/\W+/g, '_')}.png`, fullPage: true });
    }
    out.log = log; out.blocked = blocked;
    U.save('adm2.json', U.mask(JSON.stringify(out, null, 1)));
    console.log(U.mask(JSON.stringify(out, null, 1)).slice(0, 60000));
  } finally { await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close(); }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
