// Server answer for a .txt verification document: lets POST /api/v1/me/documents through, blocks every other write
// (so no verification is submitted). Exploration org account only.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const FIX = path.join(__dirname, '..', 'fixtures');
const STATE = path.join(L.OUT, '.auth-org-explore.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  await page.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const settle = async () => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000); };
  await page.goto(L.BASE + '/profile/entity-verification'); await settle();
  const blocked = [];
  await page.route('**/api/**', (route) => {
    const r = route.request();
    if (r.method() !== 'GET' && !/\/me\/documents$/.test(new URL(r.url()).pathname)) { blocked.push(r.method() + ' ' + new URL(r.url()).pathname + ' ' + (r.postData() || '').slice(0, 300)); return route.abort(); }
    return route.continue();
  });
  const resp = [];
  page.on('response', async (r) => { if (/\/me\/documents/.test(r.url())) resp.push(`${r.request().method()} ${r.status()} ${await r.text().catch(() => '')}`.slice(0, 900)); });
  await page.getByLabel('PAN card', { exact: true }).setInputFiles(path.join(FIX, 'org-wrong-type.txt'));
  await page.getByRole('button', { name: /Submit for verification/ }).click(); await page.waitForTimeout(4000);
  console.log('documents responses:', resp);
  console.log('blocked:', blocked);
  console.log('page:', (await page.locator('main').innerText()).slice(0, 900).replace(/\n+/g, ' | '));
  console.log('toasts:', await page.locator('.Toastify__toast').allInnerTexts().catch(() => []));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'org37_txt_upload.png') });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
