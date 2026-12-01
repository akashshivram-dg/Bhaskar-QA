const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-state-s4.json' }); const page = await ctx.newPage();
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  console.log(page.url());
  await page.route('**/api/**', r => r.request().method() === 'GET' ? r.continue() : r.abort());
  console.log('FIELDS', JSON.stringify(await page.locator('input,select,textarea,button[aria-haspopup]').evaluateAll(els => els.map(e => { const lab = e.id && document.querySelector(`label[for="${e.id}"]`); return `${e.tagName} type=${e.type||''} id=${e.id} lab=${lab?lab.innerText.replace(/\n/g,' '):''} ph=${e.placeholder||''} max=${e.maxLength>0?e.maxLength:''} dis=${e.disabled} val=${(e.value||'').slice(0,30)} opts=${e.tagName==='SELECT'?e.options.length:''} txt=${e.tagName==='BUTTON'?e.innerText:''}`; })), null, 1));
  const before = await page.locator('body').innerText();
  await page.getByRole('button', { name: /^Submit$/ }).click(); await page.waitForTimeout(1500);
  const after = await page.locator('body').innerText();
  const bs = new Set(before.split('\n').map(s=>s.trim()));
  console.log('EMPTY SUBMIT NEW LINES:', after.split('\n').map(s=>s.trim()).filter(s=>s&&!bs.has(s)));
  console.log('BTNS', await page.getByRole('button').allInnerTexts());
  await page.screenshot({ path: 'explore/shots/eb6.png', fullPage: true });
  await b.close();
})();
