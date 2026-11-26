// Select Individual Investor, pass Basic information, dump the Investor Details form (no submit).
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const { dump } = require('./step');
const AUTH = path.join(L.OUT, '.dash-auth.json');
const txt = (p) => p.locator('body').innerText();

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/profile/manage-personas/add'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Individual Investor', exact: true }).click();
  console.log('pressed:', await page.getByRole('button', { name: 'Individual Investor', exact: true }).getAttribute('aria-pressed'), 'continue enabled:', await page.getByRole('button', { name: 'Continue' }).isEnabled());
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  console.log('URL step2', page.url());
  await page.getByRole('button', { name: /Save and continue/ }).click();
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  await dump(page, 'inv_02_details');
  // multi-select option lists
  const n = await page.locator('button[aria-haspopup="listbox"]').count();
  for (let i = 0; i < n; i++) {
    const t = page.locator('button[aria-haspopup="listbox"]').nth(i);
    const label = await t.innerText();
    await t.click(); await page.waitForTimeout(300);
    const opts = (await page.locator('ul[role="listbox"]:visible').innerText().catch(() => '')).split('\n').map((s) => s.trim()).filter(Boolean);
    console.log(`MS${i} "${label}": ${opts.length} opts: ${opts.slice(0, 25).join(' | ')}`);
    if (await page.locator('ul[role="listbox"]:visible').count()) await t.click();
  }
  // empty submit
  const before = await txt(page);
  await L.blockWrites(page);
  await page.getByRole('button', { name: /^(Submit|Save & Publish)$/ }).first().click(); await page.waitForTimeout(1500);
  console.log('EMPTY SUBMIT ->', L.newLines(before, await txt(page)).join(' | '));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'inv_empty.png'), fullPage: true });
  await ctx.storageState({ path: AUTH });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
