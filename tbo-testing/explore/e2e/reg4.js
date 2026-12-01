// /register: type-then-clear messages, Enter key, Organisation entity name field. No OTP requests.
const { PW: TEST_PW } = require('../../tests/lib'); // SIT test password – kept only in tests/lib.js
const { chromium } = require('@playwright/test');
const box = (loc) => loc.locator('xpath=ancestor::div[.//label][1]');
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  const reqs = []; page.on('request', (r) => { if (r.url().includes('/api/') && r.method() !== 'GET') reqs.push(r.method() + ' ' + r.url()); });
  await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle');
  await page.getByRole('radio', { name: /Individual/ }).click();
  for (const [id, v] of [['#reg-first-name', 'Rahul'], ['#reg-middle-name', 'Kumar'], ['#reg-last-name', 'Sharma'], ['#reg-email', 'a@example.com'], ['#reg-mobile', '9876543210'], ['#reg-password', TEST_PW], ['#reg-confirm-password', TEST_PW]]) {
    await page.locator(id).fill(v); await page.locator(id).blur(); await page.locator(id).fill(''); await page.locator(id).blur(); await page.waitForTimeout(300);
    console.log('CLEARED', id, '=>', (await box(page.locator(id)).innerText()).replace(/\s+/g, ' '));
  }
  await page.locator('#reg-confirm-password').press('Enter'); await page.waitForTimeout(1000);
  console.log('after Enter reqs', reqs, 'url', page.url());
  await page.getByRole('radio', { name: /Organisation/ }).click(); await page.waitForTimeout(400);
  console.log('org inputs', await page.locator('form input').evaluateAll((a) => a.map((e) => e.id + ':' + (e.getAttribute('maxlength') || ''))));
  console.log('ORG FORM', (await page.locator('form').innerText()).replace(/\s+/g, ' ').slice(0, 400));
  // radio keyboard
  await page.getByRole('radio', { name: /Organisation/ }).focus(); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(200);
  console.log('after ArrowLeft ind=', await page.getByRole('radio', { name: /Individual/ }).getAttribute('aria-checked'), 'tabindex', await page.getByRole('radio').evaluateAll((a) => a.map((e) => e.getAttribute('tabindex'))));
  await page.keyboard.press('Space'); await page.waitForTimeout(200);
  console.log('after Space ind=', await page.getByRole('radio', { name: /Individual/ }).getAttribute('aria-checked'), 'org=', await page.getByRole('radio', { name: /Organisation/ }).getAttribute('aria-checked'));
  await b.close();
})();
