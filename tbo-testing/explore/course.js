const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/.auth-state.json' }); const page = await ctx.newPage();
  await L.openTBO(page); await L.blockWrites(page);
  await L.fillValidTBO(page, ['org']); await L.S4.org(page).fill('@@@###$$$');
  await L.S4.submit(page).click(); await page.waitForTimeout(1500);
  const info = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && /Current course|This field is required/.test(e.textContent)).map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent, tag: e.tagName, cls: e.className, x: r.x, y: r.y + scrollY, w: r.width, h: r.height, vis: !!e.offsetParent, parent: e.parentElement.innerText.slice(0, 120) }; }));
  console.log(JSON.stringify(info, null, 1));
  await ctx.storageState({ path: 'results/.auth-state.json' });
  await b.close();
})();
