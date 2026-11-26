const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const OUT = path.join(__dirname, 'shots');
module.exports.dump = async (page, name) => {
  await page.waitForLoadState('networkidle').catch(()=>{}); await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true });
  console.log('==== ', name, page.url());
  console.log((await page.locator('main, body').first().innerText()).slice(0, 4000));
  const ctrls = await page.evaluate(() => [...document.querySelectorAll('input,select,textarea,button,[role=combobox],[role=radio],[role=checkbox]')].filter(e=>e.offsetParent).map(e => {
    const lab = e.labels && e.labels[0] ? e.labels[0].innerText : '';
    return [e.tagName, e.type||'', e.getAttribute('role')||'', e.name||'', e.id||'', e.placeholder||'', (lab||e.getAttribute('aria-label')||e.innerText||'').slice(0,60).replace(/\n/g,' '), e.maxLength>0?e.maxLength:'', e.disabled?'DIS':'', e.required?'REQ':''].join(' | ');
  }));
  console.log(ctrls.join('\n'));
};
module.exports.open = async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: path.join(__dirname, 'state.json') });
  return { browser, ctx, page: await ctx.newPage() };
};
