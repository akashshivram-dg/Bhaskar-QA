// Saves the Contact Card for the exploration org account (real save) and dumps Step 4 (Persona Details) for the persona.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const { dump, print } = require('./orgdump');
const OUT = path.join(__dirname, 'shots');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const role = process.argv[2] || 'Startup';
const orgPan = () => { const A = () => String.fromCharCode(65 + Math.floor(Math.random() * 26)); return A() + A() + A() + 'C' + A() + String(Math.floor(Math.random() * 9000) + 1000) + A(); };

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || /fonts|reference\/states/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 900); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')}\n   req: ${(r.request().postData() || '').slice(0, 900)}\n   res: ${body}`);
  });
  await page.goto(L.BASE + '/register/basic-information?role=' + role); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  const lab = (re) => page.locator('label', { hasText: re }).first();
  const G = (re) => lab(re).locator('xpath=ancestor::div[.//select or .//input][1]').locator('input, select').first();
  const pan = orgPan();
  await G(/^Year of Incorporation/).selectOption('2020');
  await G(/^Pin \/ Zip code/).fill('110001'); await page.waitForTimeout(3000);
  await G(/^District/).selectOption({ label: 'New Delhi' });
  await G(/^PAN of the registered/).fill(pan);
  await page.getByRole('button', { name: 'Yes', exact: true }).first().click();
  await page.screenshot({ path: path.join(OUT, 'org14_cc_filled.png'), fullPage: true });
  await page.getByRole('button', { name: /Save & Continue/ }).click();
  await page.waitForTimeout(1500);
  console.log('toasts:', await page.locator('.Toastify__toast').allInnerTexts().catch(() => []));
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(3500);
  console.log('PAN used', pan, '| URL now', page.url());
  fs.writeFileSync(path.join(__dirname, 'org-explore-pan.txt'), pan);
  await page.screenshot({ path: path.join(OUT, 'org15_step4.png'), fullPage: true });
  console.log('=== PAGE TEXT\n' + (await page.locator('main').innerText().catch(() => page.locator('body').innerText())).replace(/(\n\d{4}){20,}/g, '\n<years…>'));
  console.log('=== CONTROLS'); print(await dump(page));
  await ctx.storageState({ path: STATE });
  console.log('\n=== API\n' + api.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
