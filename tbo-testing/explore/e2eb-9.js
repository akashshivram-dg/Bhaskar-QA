const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-state-s4run1.json' }); const page = await ctx.newPage();
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  await page.route('**/api/**', r => r.request().method() === 'GET' || /pin/i.test(r.request().url()) ? r.continue() : r.abort());
  const body = () => page.locator('body').innerText();
  const diff = (a, b2) => { const s = new Set(a.split('\n').map(x=>x.trim())); return b2.split('\n').map(x=>x.trim()).filter(x=>x&&!s.has(x)); };
  const step = async (label, fn) => { const a = await body(); await fn(); await page.waitForTimeout(1200); console.log(label, '=>', diff(a, await body()).slice(0,25)); };
  const lab = (re) => page.getByLabel(re).first();
  console.log('initial values', JSON.stringify(await page.locator('input:not([type=file]),textarea,select').evaluateAll(e=>e.map(x=>(x.value||'').slice(0,20)))));
  await step('role Others', () => lab(/Current role/).selectOption({ label: 'Others' }));
  await step('Prof No', () => page.getByRole('button', { name: 'No', exact: true }).first().click());
  await step('Prof Yes', () => page.getByRole('button', { name: 'Yes', exact: true }).first().click());
  await step('biz pin 110001', () => lab(/Pin code of the business/).fill('110001'));
  console.log(' biz state', await lab(/State of the business/).evaluate(e=>e.options[e.selectedIndex]?.text), await lab(/District of the business/).locator('option').allInnerTexts());
  await step('biz pin 000000', () => lab(/Pin code of the business/).fill('000000'));
  await step('biz pin 999999', () => lab(/Pin code of the business/).fill('999999'));
  for (const i of [0,1,2]) { const t = page.locator('button[aria-haspopup="listbox"]').nth(i); await t.click(); await page.waitForTimeout(400); console.log('MS', i, await t.innerText(), '=>', (await page.locator('ul[role="listbox"]:visible').innerText()).replace(/\n/g,' | ').slice(0,900)); await t.click(); }
  await step('headline 300', async () => { await lab(/Professional Headline/).fill(''); await lab(/Professional Headline/).pressSequentially('H'.repeat(300), { delay: 0 }); });
  console.log(' len', (await lab(/Professional Headline/).inputValue()).length);
  await page.screenshot({ path: 'explore/shots/eb9.png', fullPage: true });
  await b.close();
})();
