const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
const H = require('../tests/e2e-persona-lib');
const { S4, fillValidS4, pick, G } = H;
const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: 'results/e2eb-explore-state.json' }); const page = await ctx.newPage();
  await page.goto(L.URL_TBO); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  console.log('initial headline', await S4.headline(page).inputValue());
  page.on('response', async r => { if (r.request().method() !== 'GET' && r.url().includes('/api/')) console.log('API', r.request().method(), new URL(r.url()).pathname, r.status(), '\n  REQ', (r.request().postData() || '').slice(0, 1500), '\n  RES', (await r.text().catch(() => '')).slice(0, 700)); });
  await fillValidS4(page);
  const variant = process.argv[2] || 'min';
  if (variant === 'full') {
    await pick(page, 0, ['Consumer Goods', 'Export']); await pick(page, 2, ['Early Traction']);
    await S4.addr2(page).fill('Block A, Inner Circle'); await S4.addr3(page).fill('Near Metro Gate 2');
    await S4.website(page).fill('https://ravitraders.example.com'); await S4.linkedin(page).fill('https://www.linkedin.com/in/ravi-tbo');
    await S4.file(page).setInputFiles({ name: 'ravi-profile.png', mimeType: 'image/png', buffer: fs.readFileSync(path.join(L.ROOT, 'fixtures', 'square-profile.png')) });
    await page.waitForTimeout(1500);
  }
  await S4.submit(page).click(); await page.waitForTimeout(6000);
  console.log('URL', page.url(), 'errors', await H.pageErrors(page));
  console.log('toast', await H.toastText(page));
  await page.screenshot({ path: 'explore/shots/eb16.png' });
  await b.close();
})();
