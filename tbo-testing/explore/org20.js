// Invitations / Join requests tabs of "Users of your organisation" for the exploration account (writes blocked).
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const { dump, print } = require('./orgdump');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  await page.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  for (const u of ['/profile/entity-members/invitations', '/profile/entity-members/join-requests']) {
    await page.goto(L.BASE + u); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    const calls = await L.blockWrites(page);
    console.log(`=== ${u}\n` + (await page.locator('main').innerText()).slice(0, 1500));
    print((await dump(page)).filter((o) => /^(input|select|textarea|button)$/.test(o.tag) && !/^(Search|QE)$/.test(o.text || '')).slice(0, 25));
    await page.screenshot({ path: path.join(__dirname, 'shots', 'org42' + u.split('/').pop() + '.png'), fullPage: true });
    const btn = page.getByRole('button', { name: /Send invite|Invite|Add new user|Add user/ }).first();
    if (await btn.count()) { console.log('invite btn disabled:', await btn.isDisabled()); }
    await page.unroute('**/api/**');
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
