// Report history row locator check (read-only).   node tbo-testing/explore/sch-adm-11.js
const U = require('./sch-adm-util');
(async () => {
  const { browser, ctx, page } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  await page.route('**/*', (r) => (['GET', 'HEAD', 'OPTIONS'].includes(r.request().method()) ? r.fallback() : r.abort()));
  await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=reports');
  await page.getByRole('heading', { name: 'Report history' }).waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
  const rows = page.locator('main tbody tr');
  console.log('rows', await rows.count());
  console.log(JSON.stringify(await rows.evaluateAll((a) => a.map((r) => ({ text: r.textContent.slice(0, 160), links: [...r.querySelectorAll('a,button')].map((e) => `${e.tagName} ${e.textContent.trim()} ${e.getAttribute('href') || ''}`) })))));
  const today = '2026-12-07';
  const l1 = rows.filter({ hasText: `from: ${today}; to: ${today}` });
  console.log('filter by text', await l1.count(), 'and csv', await l1.filter({ hasText: /csv/ }).count(), 'link', await l1.first().getByRole('link', { name: 'Download' }).count(), 'button', await l1.first().getByRole('button', { name: 'Download' }).count());
  await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close();
})();
