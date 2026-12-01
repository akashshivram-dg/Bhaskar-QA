// One e-mail OTP request to read the rate-limit response headers (no OTP is used).
const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const page = await (await b.newContext()).newPage();
  page.on('response', async (r) => { if (r.url().includes('/registration/')) { console.log(r.status(), r.url()); console.log(JSON.stringify(r.headers(), null, 1)); console.log(await r.text()); } });
  await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle');
  await page.getByRole('radio', { name: /Individual/ }).click();
  await page.locator('#reg-email').fill(`qa.e2e.rl.${Date.now()}@example.com`);
  await page.locator('xpath=//input[@id="reg-email"]/ancestor::div[.//label][1]').getByRole('button', { name: 'Send OTP' }).click();
  await page.waitForTimeout(3000);
  console.log('toast', await page.locator('.Toastify__toast, [role=status], [role=alert]').allInnerTexts());
  await b.close();
})();
