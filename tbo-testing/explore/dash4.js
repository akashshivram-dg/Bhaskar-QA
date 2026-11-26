const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const AUTH = path.join(L.OUT, '.dash-auth.json');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  const page = await ctx.newPage();
  let persona = null;
  page.on('response', async (r) => { if (r.request().method() === 'GET' && r.url().endsWith('/api/v1/me/personas/TradBizOwner')) persona = await r.text().catch(() => null); });
  await page.goto(L.BASE + '/profile/manage-personas/add?role=TradBizOwner'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  console.log('PERSONA JSON', persona);
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await page.waitForTimeout(4000); await page.waitForLoadState('networkidle');
  console.log('URL', page.url());
  const vals = await page.evaluate(() => [...document.querySelectorAll('input,select,textarea,button[aria-haspopup=listbox],button[aria-pressed]')].filter((e) => e.offsetParent).map((e) => {
    const lab = (e.labels && e.labels[0] ? e.labels[0].innerText : e.getAttribute('aria-label') || '').split('\n')[0];
    const v = e.tagName === 'SELECT' ? (e.selectedOptions[0] || {}).text : e.tagName === 'BUTTON' ? e.innerText + (e.getAttribute('aria-pressed') ? ' pressed=' + e.getAttribute('aria-pressed') : '') : e.type === 'file' ? '(file)' : e.value;
    return lab + ' = ' + v;
  }));
  console.log('\nVALUES\n' + vals.join('\n'));
  console.log('\nBUTTONS', (await page.getByRole('button').allInnerTexts()).filter(Boolean).slice(-6).join(' | '));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'dash_edit_details.png'), fullPage: true });
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
