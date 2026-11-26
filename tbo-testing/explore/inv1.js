// Explore adding the Individual Investor persona for the TBO login (IN-1126-1000CI).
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
  await page.goto(L.BASE + '/profile/manage-personas'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  if (!(await page.locator('body').innerText()).includes(L.currentUser().id)) {
    await L.openTBO(page);
    await page.goto(L.BASE + '/profile/manage-personas'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  }
  const addCtl = await page.evaluate(() => [...document.querySelectorAll('a,button')].filter((e) => e.offsetParent && /add|persona|another/i.test(e.innerText + ' ' + (e.getAttribute('aria-label') || ''))).map((e) => e.tagName + ' "' + e.innerText.trim().replace(/\s+/g, ' ') + '" ' + (e.getAttribute('href') || '')));
  console.log('ADD CONTROLS\n' + addCtl.join('\n'));
  await page.goto(L.BASE + '/profile/manage-personas/add'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  await dump(page, 'inv_01_add');
  await ctx.storageState({ path: AUTH });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
