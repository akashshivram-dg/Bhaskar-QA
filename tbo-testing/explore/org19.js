// Dumps the "Ask to join an organisation" page for the exploration account (read-only, writes blocked).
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
  await page.goto(L.BASE + '/profile/join-organisation'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
  await L.blockWrites(page);
  console.log((await page.locator('main').innerText()).slice(0, 1500));
  print((await dump(page)).filter((o) => /^(input|select|textarea|button)$/.test(o.tag)).slice(-12));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'org41_join.png'), fullPage: true });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
