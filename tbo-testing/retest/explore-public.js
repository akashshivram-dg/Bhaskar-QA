// Read-only exploration of the public screens for the retest (no form is submitted).
const { chromium } = require('@playwright/test');
const BASE = 'https://sit.bhaskardev.in';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); const page = await ctx.newPage();
  // Contact Us
  await page.goto(BASE + '/contact-us'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  const sel = await page.evaluate(() => [...document.querySelectorAll('select, [role=combobox], input')].map((e) => ({ tag: e.tagName, id: e.id, name: e.name, type: e.type, label: (e.labels && e.labels[0] && e.labels[0].innerText) || e.getAttribute('aria-label') || e.placeholder || '', opts: e.tagName === 'SELECT' ? e.options.length : '' })));
  console.log('CONTACT US fields', JSON.stringify(sel));
  console.log('CONTACT text', (await page.locator('main').innerText().catch(() => '')).slice(0, 600).replace(/\n+/g, ' | '));
  // Register page: T&C link
  await page.goto(BASE + '/register'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
  const links = await page.evaluate(() => [...document.querySelectorAll('a')].filter((a) => /terms|privacy/i.test(a.innerText + a.href)).map((a) => ({ t: a.innerText.trim(), href: a.getAttribute('href'), target: a.target, rel: a.rel })));
  console.log('REGISTER T&C links', JSON.stringify(links));
  console.log('REGISTER tabs', (await page.locator('main').innerText()).slice(0, 300).replace(/\n+/g, ' | '));
  // Login page: unable to log in
  await page.goto(BASE + '/api/v1/auth/login'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500);
  const ll = await page.evaluate(() => [...document.querySelectorAll('a, button')].map((a) => ({ t: a.innerText.trim(), href: a.getAttribute('href') })).filter((x) => x.t));
  console.log('LOGIN links', JSON.stringify(ll));
  await b.close();
})();
