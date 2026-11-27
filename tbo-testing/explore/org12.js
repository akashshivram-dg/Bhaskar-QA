// Edit flows after submit (writes blocked): Manage Personas > Edit Startup (all steps) and Edit Profile > Basic Information.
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
  await page.goto(L.BASE + '/profile/manage-personas'); await settle();
  print((await dump(page)).filter((o) => /^(a|button)$/.test(o.tag)).map((o) => ({ tag: o.tag, text: o.text || o.label, href: o.href })).slice(0, 30));
  const calls = await L.blockWrites(page);
  await page.goto(L.BASE + '/profile/manage-personas/add?role=Startup'); await settle();
  console.log('=== EDIT STARTUP step 1', page.url()); print(short(await dump(page)));
  console.log('buttons:', (await page.locator('main button').allInnerTexts()).map((s) => s.trim()).filter(Boolean).join(' | '));
  const next = page.getByRole('button', { name: /Save and continue|Save & Continue|Continue|Next/ }).first();
  await next.click(); await settle();
  console.log('=== EDIT STARTUP step 2', page.url(), 'blocked:', calls.splice(0));
  const d2 = await dump(page); const j = d2.findIndex((x) => /^Type of entity/.test(x.label));
  print(short(d2.slice(Math.max(0, j - 1), j + 12)));
  await page.screenshot({ path: path.join(OUT, 'org32_edit_startup_step2.png'), fullPage: true });
  // Edit profile basic info
  await page.goto(L.BASE + '/profile/sih-profile'); await settle();
  const edits = page.getByRole('button', { name: 'Edit', exact: true });
  console.log('Edit buttons:', await edits.count());
  const headings = await page.locator('main h2, main h3').allInnerTexts(); console.log('headings:', headings.join(' | '));
  const basicEdit = page.locator('section, div').filter({ has: page.getByText('Basic Information', { exact: true }) }).getByRole('button', { name: 'Edit', exact: true }).last();
  await basicEdit.click().catch(async () => { await edits.nth(0).click(); }); await settle();
  console.log('=== EDIT BASIC INFO', page.url()); print(short(await dump(page)));
  await page.screenshot({ path: path.join(OUT, 'org33_edit_basic.png'), fullPage: true });
  console.log('blocked calls:', calls.filter((c) => !/site-stats/.test(c)));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
