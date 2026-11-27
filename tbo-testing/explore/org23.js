// Clean-up for TC_ORG_080: shows account A's invitations and revokes a still-pending test invitation (own test organisation only).
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: path.join(L.OUT, '.auth-org-a.json') });
  await ctx.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/profile/entity-members/invitations'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
  const txt = () => page.locator('main').innerText().then((t) => t.replace(/\n+/g, ' | '));
  console.log('BEFORE:', (await txt()).split('Invitations (')[1]?.slice(0, 400));
  const rev = page.locator('main').getByRole('button', { name: /^Revoke/ }).first();
  if (await rev.count()) {
    await rev.click(); await page.waitForTimeout(1000);
    const confirm = page.getByRole('dialog').getByRole('button', { name: /Revoke|Confirm|Yes/ }).first();
    if (await confirm.count()) { await confirm.click(); await page.waitForTimeout(1500); }
    console.log('AFTER :', (await txt()).split('Invitations (')[1]?.slice(0, 400));
  }
  await ctx.storageState({ path: path.join(L.OUT, '.auth-org-a.json') });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
