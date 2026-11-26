const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle');
  console.log('1', page.url().slice(0, 80));
  await page.getByRole('textbox', { name: 'Email ID' }).fill(L.MAIN_USER.email);
  await page.getByRole('textbox', { name: 'Password' }).fill(L.PW);
  await page.locator('#kc-login').click();
  await page.waitForTimeout(6000);
  console.log('2', page.url().slice(0, 120));
  await page.screenshot({ path: __dirname + '/shots/login_after.png' });
  console.log(await page.evaluate(() => [...document.querySelectorAll('input,button')].map(e => [e.tagName,e.type,e.name,e.id,e.getAttribute('autocomplete'),(e.value||e.innerText||'').slice(0,30)].join(' ')).join(' || ')));
  await b.close();
})();
