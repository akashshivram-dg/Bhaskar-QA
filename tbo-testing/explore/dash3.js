const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const AUTH = path.join(L.OUT, '.dash-auth.json');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  const page = await ctx.newPage();
  const apis = [];
  page.on('response', async (r) => { if (r.url().includes('/api/') && /persona|profile|me\b|notification/i.test(r.url())) apis.push(r.request().method() + ' ' + r.status() + ' ' + new URL(r.url()).pathname); });
  await page.goto(L.BASE + '/profile/manage-personas/add?role=TradBizOwner'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  const t = await page.locator('body').innerText();
  console.log(t.split('\n').filter((l) => l.trim() && !/^(3D|[A-Z][a-z]+ ?&|\d{4}$)/.test(l)).slice(0, 80).join(' | '));
  const vals = await page.evaluate(() => [...document.querySelectorAll('input,select,textarea,button[aria-haspopup=listbox]')].filter((e) => e.offsetParent).map((e) => {
    const lab = (e.labels && e.labels[0] ? e.labels[0].innerText : e.getAttribute('aria-label') || '').split('\n')[0];
    const v = e.tagName === 'SELECT' ? (e.selectedOptions[0] || {}).text : e.tagName === 'BUTTON' ? e.innerText : e.value;
    return lab + ' = ' + v + (e.disabled ? ' [disabled]' : '');
  }));
  console.log('\nVALUES\n' + vals.join('\n'));
  console.log('\nBUTTONS', (await page.getByRole('button').allInnerTexts()).filter(Boolean).join(' | '));
  console.log('\nAPIS', [...new Set(apis)].join('\n'));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'dash_edit.png'), fullPage: true });
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
