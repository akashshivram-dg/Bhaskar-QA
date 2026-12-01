const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch();
  const c1 = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await c1.newPage();
  p.on('response', r => { if (r.url().includes('/api/') ) console.log('  API', r.request().method(), new URL(r.url()).pathname, r.status()); });
  await p.goto(L.BASE + '/register/account-type'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(3000);
  console.log('UNAUTH url', p.url()); console.log((await p.locator('body').innerText()).slice(0, 300).replace(/\n/g,' | '));
  await p.screenshot({ path: 'explore/shots/eb10.png' });
  const c2 = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const q = await c2.newPage();
  await q.goto(L.URL_CONTACT); await q.waitForLoadState('networkidle'); await q.waitForTimeout(6000);
  console.log('A step3 values', JSON.stringify(await q.locator('input:not([type=file]),textarea,select').evaluateAll(e=>e.map(x=>(x.value||'').slice(0,15)))));
  await q.goto(L.URL_TBO); await q.waitForLoadState('networkidle'); await q.waitForTimeout(4000);
  console.log('A step4 values', JSON.stringify(await q.locator('input:not([type=file]),textarea,select').evaluateAll(e=>e.map(x=>(x.value||'').slice(0,15)))));
  await q.getByRole('button', { name: 'Back', exact: true }).click(); await q.waitForTimeout(4000); console.log('after back', q.url());
  console.log('A step3 values after back', JSON.stringify(await q.locator('input:not([type=file]),textarea,select').evaluateAll(e=>e.map(x=>(x.value||'').slice(0,15)))));
  await b.close();
})();
