// Replays TC_SCH_142's steps (read-only) and counts the history row match after each step.   node tbo-testing/explore/sch-adm-12.js
const U = require('./sch-adm-util');
(async () => {
  const { browser, ctx, page } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  await page.route('**/*', (r) => (['GET', 'HEAD', 'OPTIONS'].includes(r.request().method()) ? r.fallback() : r.abort()));
  const today = '2026-12-07';
  const link = () => page.locator('main tbody tr').filter({ hasText: `from: ${today}; to: ${today}` }).filter({ hasText: /csv/ }).first().getByRole('link', { name: 'Download' });
  const count = async (label) => console.log(label, 'rows', await page.locator('main tbody tr').count(), 'match', await page.locator('main tbody tr').filter({ hasText: `from: ${today}; to: ${today}` }).count(), 'link', await link().count());
  await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=queue'); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(800);
  await page.locator('main').getByRole('link', { name: 'Reports', exact: true }).first().click();
  await page.getByRole('heading', { name: '80-IAC and Section 56 reports' }).waitFor({ timeout: 30000 }); await page.waitForTimeout(500);
  await count('after tab');
  await page.getByRole('combobox', { name: 'Report' }).selectOption('MONTHLY');
  await page.getByRole('combobox', { name: 'Format' }).selectOption('csv');
  await page.getByLabel('From date').fill(today); await page.getByLabel('To date').fill(today);
  await count('after form');
  const wanted = ['Reference', 'Entity', 'State', 'Applied on', 'Status'];
  for (const c of await page.locator('main input[type=checkbox]').all()) {
    const lbl = ((await c.evaluate((e) => (e.labels && e.labels[0] ? e.labels[0].innerText : ''))) || '').trim();
    if (wanted.includes(lbl)) await c.check(); else await c.uncheck();
  }
  await count('after columns');
  await page.waitForTimeout(3000);
  await count('after 3 s');
  console.log(JSON.stringify(await page.locator('main tbody tr').evaluateAll((a) => a.map((r) => r.textContent.slice(0, 140)))));
  await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close();
})();
