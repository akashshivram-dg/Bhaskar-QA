// Edit Startup step 2 (entity fields) after submit. Step 1 is saved unchanged (PUT contact-card allowed, same data);
// every other write is blocked. Also follows the Edit buttons on Edit Profile.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const { dump, print } = require('./orgdump');
const OUT = path.join(__dirname, 'shots');
const STATE = path.join(L.OUT, '.auth-org-explore.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  await page.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const settle = async () => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500); };
  const short = (arr) => arr.filter((o) => /^(input|select|textarea)$/.test(o.tag)).map((o) => ({ label: o.label.slice(0, 55), type: o.type, disabled: o.disabled || false, ro: o.readOnly || false, value: o.value }));
  const blocked = [];
  await page.goto(L.BASE + '/profile/manage-personas/add?role=Startup'); await settle();
  await page.route('**/api/**', (route) => {
    const r = route.request();
    if (r.method() !== 'GET' && !/contact-card/.test(r.url())) { blocked.push(r.method() + ' ' + new URL(r.url()).pathname); return route.abort(); }
    return route.continue();
  });
  const putCC = page.waitForRequest((r) => /contact-card/.test(r.url()) && r.method() === 'PUT', { timeout: 15000 }).catch(() => null);
  await page.getByRole('button', { name: /Save and continue/ }).click();
  const req = await putCC; console.log('PUT contact-card body:', req ? req.postData() : 'none');
  await settle();
  console.log('=== EDIT STARTUP step 2', page.url());
  const d2 = await dump(page); const j = d2.findIndex((x) => /^Type of entity/.test(x.label));
  print(short(d2.slice(Math.max(0, j - 1), j + 8)));
  await page.screenshot({ path: path.join(OUT, 'org34_edit_entity_fields.png'), fullPage: true });
  console.log('buttons:', (await page.locator('main button').allInnerTexts()).map((s) => s.trim()).filter(Boolean).slice(-6).join(' | '));
  // Edit Profile buttons
  for (let i = 0; i < 2; i++) {
    await page.goto(L.BASE + '/profile/sih-profile'); await settle();
    const e = page.getByRole('button', { name: 'Edit', exact: true }).nth(i);
    const href = await page.getByRole('link', { name: 'Edit', exact: true }).nth(i).getAttribute('href').catch(() => null);
    if (await e.count()) await e.click(); else await page.getByRole('link', { name: 'Edit', exact: true }).nth(i).click();
    await settle();
    console.log(`EDIT #${i} -> ${page.url()} (href ${href})`);
  }
  console.log('blocked:', blocked.filter((c) => !/site-stats/.test(c)));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
