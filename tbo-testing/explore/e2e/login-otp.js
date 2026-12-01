// Dump the Keycloak OTP page (MAIN_USER of the TBO suite, correct OTP only).
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../../tests/lib');
const STATE = path.join(L.OUT, '.auth-e2e-a-explore.json');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/register'); await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Log in', exact: true }).click(); await page.locator('#username').waitFor();
  await page.locator('#username').fill(L.MAIN_USER.email); await page.locator('#password').fill(L.PW); await page.locator('#kc-login').click();
  await page.locator('#otp').waitFor({ timeout: 15000 });
  await page.waitForTimeout(1500);
  console.log('OTP URL', page.url().slice(0, 120));
  console.log('OTP TEXT', (await page.locator('body').innerText()).replace(/\n+/g, ' | '));
  console.log(await page.evaluate(() => [...document.querySelectorAll('input,button,a')].filter((e) => e.getBoundingClientRect().width).map((e) => [e.tagName, e.type, e.id, e.name, e.getAttribute('autocomplete') || '', e.getAttribute('maxlength') || '', e.getAttribute('inputmode') || '', (e.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 50), e.getAttribute('href') || '', e.disabled ? 'DIS' : ''].join(' | ')).join('\n')));
  await page.screenshot({ path: __dirname + '/login-otp.png' });
  await page.waitForTimeout(5000);
  console.log('OTP TEXT after 5s', (await page.locator('form').first().innerText().catch(() => '')).replace(/\n+/g, ' | '));
  await page.locator('#otp').fill(L.OTP); await page.locator('#kc-login').click();
  await page.waitForURL((u) => !/auth-sit/.test(String(u)), { timeout: 30000 }).catch(() => {});
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  console.log('LANDED', page.url());
  await ctx.storageState({ path: STATE });
  await b.close();
})();
