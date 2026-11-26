const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage();
  page.on('response', async (r) => { if (r.request().method() !== 'GET' && r.url().includes('/me/contact-card')) console.log('RESP', r.request().method(), r.status(), new URL(r.url()).pathname, (await r.text().catch(() => '')).slice(0, 300)); });
  try { await L.newUserToStep4(page); console.log('reached step 4'); } catch (e) { console.log('ERR', e.message.split('\n')[0]); }
  await page.waitForTimeout(1000);
  console.log('toasts:', await page.locator('[data-sonner-toast],[role=alert],[role=status]').allInnerTexts());
  await page.screenshot({ path: __dirname + '/shots/dup_pan.png' });
  await ctx.storageState({ path: __dirname + '/dup-state.json' });
  require('fs').writeFileSync(__dirname + '/dup-url.txt', page.url());
  await b.close();
})();
