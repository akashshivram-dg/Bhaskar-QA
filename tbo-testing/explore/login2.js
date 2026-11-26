const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
(async () => {
  const b = await chromium.launch(); const page = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle');
  await page.getByRole('textbox', { name: 'Email ID' }).fill(L.MAIN_USER.email);
  await page.getByRole('textbox', { name: 'Password' }).fill(L.PW);
  await page.locator('#kc-login').click(); await page.waitForTimeout(4000);
  console.log('A', page.url().slice(0, 100)); console.log((await page.locator('body').innerText()).split('\n').slice(-12).join(' | '));
  if (await page.locator('#otp').count()) { await page.locator('#otp').fill('448844'); await page.locator('#kc-login').click(); await page.waitForTimeout(6000); }
  console.log('B', page.url().slice(0, 100)); console.log((await page.locator('body').innerText()).split('\n').slice(-12).join(' | '));
  await page.screenshot({ path: __dirname + '/shots/login2.png' });
  await b.close();
})();
