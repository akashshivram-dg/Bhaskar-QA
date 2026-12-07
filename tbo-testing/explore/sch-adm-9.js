// 80-IAC admin: what a click on a document link does in the browser (new tab / download) – read-only.
//   node tbo-testing/explore/sch-adm-9.js
const U = require('./sch-adm-util');

const REC = '/admin/operations/tax-exemptions?tab=queue&ref=P041226000009&id=845fd397-63e2-40f6-9ad0-dbb9d5cea4ee';
(async () => {
  const { browser, ctx, page } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  await page.route('**/*', (route) => (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) ? route.fallback() : route.abort()));
  try {
    await page.goto(U.BASE + REC); await page.getByRole('heading', { name: 'Audit history' }).waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
    const ev = [];
    ctx.on('page', (p) => { ev.push('page ' + p.url()); p.on('framenavigated', (f) => ev.push('nav ' + f.url().slice(0, 120))); p.on('download', (d) => ev.push('download ' + d.suggestedFilename())); });
    page.on('popup', (p) => ev.push('popup ' + p.url()));
    page.on('download', (d) => ev.push('download(main) ' + d.suggestedFilename()));
    await page.locator('main a[href*="/files/"]').first().click();
    await page.waitForTimeout(5000);
    console.log(ev.join('\n'));
    console.log('pages', ctx.pages().map((p) => p.url().slice(0, 140)));
    // the Report select's accessible name
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=reports'); await page.getByRole('heading', { name: '80-IAC and Section 56 reports' }).waitFor({ timeout: 60000 });
    const names = await page.locator('main select').evaluateAll((a) => a.map((e) => ({ aria: e.getAttribute('aria-label'), label: e.labels && e.labels[0] ? e.labels[0].firstChild && e.labels[0].firstChild.textContent : '', id: e.id })));
    console.log(JSON.stringify(names));
    for (const n of ['Report', 'Format', 'Status (pick one or more)', 'State (pick one or more)']) console.log(n, await page.getByLabel(n, { exact: true }).count(), await page.getByRole('combobox', { name: n }).count(), await page.getByRole('listbox', { name: n }).count());
    const snap = await page.locator('main').ariaSnapshot().catch(() => '');
    console.log(snap.split('\n').filter((l) => /combobox|listbox/.test(l)).slice(0, 8).join('\n'));
  } catch (e) { console.log('FAILED', e.message.split('\n')[0]); } finally { await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close(); }
})();
