const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/.auth-state.json' }); const page = await ctx.newPage();
  await L.openTBO(page);
  const has0 = await page.getByText('Current Course', { exact: true }).count();
  console.log('on load, Current Course present:', has0);
  await L.fillValidTBO(page, ['org']);
  console.log('after fill (no org):', await page.getByText('Current Course', { exact: true }).count());
  await L.S4.org(page).fill('Ravi');
  console.log('after org:', await page.getByText('Current Course', { exact: true }).count());
  await L.S4.org(page).fill('');
  console.log('org cleared:', await page.getByText('Current Course', { exact: true }).count());
  const cc = page.getByText('Current Course', { exact: true });
  if (await cc.count()) { await cc.evaluate(e => e.scrollIntoView({ block: 'center' })); const box = cc.locator('xpath=ancestor::div[.//select][1]'); console.log((await box.innerText()).replace(/\n/g,' | ')); }
  await page.screenshot({ path: 'explore/shots/current_course.png' });
  await ctx.storageState({ path: 'results/.auth-state.json' });
  await b.close();
})();
