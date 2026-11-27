// Onboarding exploration for the exploration org account: Choose Persona (Startup) -> Contact Card dump + empty submit (writes blocked).
// Usage: node org4.js [persona]   (default Startup). Pass "save" as 2nd arg to really save the persona choice (needed to reach Contact Card).
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const { dump, print } = require('./orgdump');
const OUT = path.join(__dirname, 'shots');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const persona = process.argv[2] || 'Startup';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || /fonts/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 700); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')}\n   req: ${(r.request().postData() || '').slice(0, 500)}\n   res: ${body}`);
  });
  await page.goto(L.BASE + '/register/account-type'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  console.log('URL', page.url());
  if (await page.getByRole('textbox', { name: 'Email ID' }).isVisible().catch(() => false)) { console.log('LOGIN PAGE shown - session lost'); await browser.close(); return; }
  // hover a card to see what it unlocks
  await page.getByRole('radio', { name: new RegExp('^' + persona) }).first().hover(); await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, 'org09_hover.png') });
  // Save & Continue with nothing selected
  const save = page.getByRole('button', { name: /Save & Continue/ });
  console.log('Save & Continue disabled with no persona:', await save.isDisabled());
  await page.getByRole('radio', { name: new RegExp('^' + persona) }).first().click(); await page.waitForTimeout(500);
  console.log('aria-checked after click:', await page.getByRole('radio', { name: new RegExp('^' + persona) }).first().getAttribute('aria-checked'));
  // try selecting a second persona (should replace)
  await page.getByRole('radio', { name: /^Incubator/ }).first().click(); await page.waitForTimeout(300);
  const checked = await page.getByRole('radio').evaluateAll((a) => a.filter((x) => x.getAttribute('aria-checked') === 'true').map((x) => x.innerText.split('\n')[0]));
  console.log('checked after 2nd click:', checked);
  await page.getByRole('radio', { name: new RegExp('^' + persona) }).first().click(); await page.waitForTimeout(300);
  await save.click();
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  console.log('URL after Save & Continue:', page.url());
  await page.screenshot({ path: path.join(OUT, 'org10_contact_card.png'), fullPage: true });
  console.log('=== PAGE TEXT\n' + (await page.locator('main').innerText().catch(() => page.locator('body').innerText())));
  console.log('=== CONTROLS'); print(await dump(page));
  await ctx.storageState({ path: STATE });
  console.log('\n=== API\n' + api.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
