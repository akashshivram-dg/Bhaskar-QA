const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
    const page = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
    page.on('response', async r => { if (/otp/i.test(r.url())) console.log(r.request().method(), r.url(), r.status(), (await r.text().catch(()=>'')).slice(0,300), JSON.stringify(r.headers()['retry-after']||'')); });
    await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle');
    const f = page.locator('form');
    await f.getByRole('radio', { name: /Individual/ }).click();
    await f.locator('#reg-first-name').fill('Asha'); await f.locator('#reg-last-name').fill('PerB');
    await f.locator('#reg-email').fill(`qa.perb.${Date.now()}@example.com`);
    await f.getByRole('button', { name: 'Send OTP' }).first().click();
    await page.waitForTimeout(3000);
    const t = await page.locator('body').innerText();
    console.log('limited', /Too many/.test(t));
    if (!/Too many/.test(t)) { console.log(await f.locator('input').evaluateAll(els=>els.map(e=>e.id+'|'+e.autocomplete+'|'+e.maxLength+'|'+e.value))); await page.screenshot({ path: 'explore/shots/eb0.png' }); }
  await b.close();
})();
