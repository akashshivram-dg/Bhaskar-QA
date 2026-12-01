// Explore Keycloak login page without touching any real account.
const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const open = async () => { await page.goto('https://sit.bhaskardev.in/profile/dashboard'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500); console.log('URL', page.url().slice(0, 120)); };
  await open();
  const body = async () => (await page.locator('body').innerText()).replace(/\n+/g, ' | ');
  console.log('BODY0', (await body()).slice(0, 600));
  if (!(await page.locator('#username').count())) {
    // maybe dashboard shell; go via register->login
    await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Log in' }).click(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1000);
  }
  const loginUrl = page.url();
  console.log('LOGIN URL', loginUrl.slice(0, 200));
  console.log('attrs', await page.evaluate(() => ['username', 'password'].map((id) => { const e = document.getElementById(id); return id + ': ' + [...e.attributes].map((a) => a.name + '=' + a.value).join(' ; '); })));
  console.log('labels', await page.locator('label').allInnerTexts());
  // empty submit
  await page.locator('#kc-login').click(); await page.waitForTimeout(1500);
  console.log('EMPTY ->', page.url().slice(0, 80), '|', (await body()).slice(300, 900));
  console.log('validity', await page.evaluate(() => ['username', 'password'].map((id) => { const e = document.getElementById(id); return id + ': ' + (e ? e.validationMessage : 'none'); })));
  await page.screenshot({ path: __dirname + '/login-empty.png' });
  // invalid email format
  await page.locator('#username').fill('abc'); await page.locator('#password').fill('Whatever@123'); await page.locator('#kc-login').click(); await page.waitForTimeout(2500);
  console.log('INVALID FORMAT ->', (await body()).slice(300, 1000));
  console.log('alerts', await page.locator('.alert, [role=alert], #input-error, .kc-feedback-text, span[id^=input-error]').allInnerTexts());
  await page.screenshot({ path: __dirname + '/login-invalid.png' });
  // unregistered
  await page.locator('#username').fill('no.such.user.' + Date.now() + '@example.com'); await page.locator('#password').fill('Whatever@123'); await page.locator('#kc-login').click(); await page.waitForTimeout(2500);
  console.log('UNREGISTERED ->', (await body()).slice(300, 1000));
  console.log('alerts', await page.locator('.alert, [role=alert], #input-error, .kc-feedback-text, span[id^=input-error]').allInnerTexts());
  console.log('username kept:', await page.locator('#username').inputValue(), 'password kept len:', (await page.locator('#password').inputValue()).length);
  await page.screenshot({ path: __dirname + '/login-unreg.png' });
  // show password
  await page.locator('#password').fill('Secret@123');
  await page.getByRole('button', { name: 'Show password' }).click(); await page.waitForTimeout(300);
  console.log('after show type', await page.locator('#password').getAttribute('type'), await page.locator('button[aria-label*=password]').evaluateAll((a) => a.map((x) => x.getAttribute('aria-label'))));
  // Unable to log in
  await page.locator('#bk-help-open').click(); await page.waitForTimeout(1200);
  console.log('HELP ->', (await body()).slice(0, 2500));
  const dump = await page.evaluate(() => [...document.querySelectorAll('a,button,[role=dialog]')].filter((e) => e.getBoundingClientRect().width).map((e) => [e.tagName, e.id, e.getAttribute('role') || '', (e.innerText || '').replace(/\s+/g, ' ').slice(0, 60), e.getAttribute('href') || ''].join(' | ')));
  console.log(dump.join('\n'));
  await page.screenshot({ path: __dirname + '/login-help.png' });
  // language selector
  await page.keyboard.press('Escape');
  await b.close();
})();
