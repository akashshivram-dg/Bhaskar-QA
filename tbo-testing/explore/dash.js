// Logs in as the published TBO user and dumps the dashboard.
const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const L = require('../tests/lib');
const { dump } = require('./step');
const AUTH = path.join(L.OUT, '.dash-auth.json');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(AUTH) ? { storageState: AUTH } : {}) });
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/profile/dashboard');
  await page.waitForLoadState('networkidle');
  if (/session has ended/i.test(await page.locator('body').innerText())) {
    await L.openTBO(page); // triggers Keycloak login (password + OTP)
    await page.goto(L.BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  }
  await dump(page, 'dash_01');
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].filter((a) => a.offsetParent).map((a) => (a.innerText.trim().replace(/\s+/g, ' ') || a.getAttribute('aria-label') || '') + ' -> ' + a.getAttribute('href')));
  console.log('LINKS\n' + [...new Set(links)].join('\n'));
  await ctx.storageState({ path: AUTH });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
