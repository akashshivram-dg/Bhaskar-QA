// Read-only look at the sign-up form (no OTP requested, nothing submitted): labels, inputs, buttons.
const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto(L.BASE + '/register'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  console.log('URL', page.url());
  const info = await page.evaluate(() => [...document.querySelectorAll('form input, form button, form select, form label, [role=radio]')].map((e) => [e.tagName, e.id || '', e.type || '', e.getAttribute('role') || '', e.getAttribute('autocomplete') || '', (e.innerText || e.getAttribute('aria-label') || e.placeholder || '').replace(/\s+/g, ' ').slice(0, 60), e.disabled ? 'DIS' : ''].join(' | ')));
  console.log(info.join('\n'));
  console.log('Verify buttons:', await page.locator('form').getByRole('button', { name: 'Verify' }).count());
  console.log('Send OTP buttons:', await page.locator('form').getByRole('button', { name: /Send OTP/ }).count());
  console.log('Create Your BHASKAR Account button:', await page.getByRole('button', { name: /Create Your BHASKAR Account/ }).count());
  await b.close();
})();
