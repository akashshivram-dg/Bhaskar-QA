// After-submit exploration for the exploration org account: dashboard, account menu, Manage Users, Apply for recognition,
// Manage personas / Edit (entity field locks). Read-only (writes blocked).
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
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || /fonts|reference\//.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 400); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')} res: ${body}`);
  });
  const settle = async () => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500); };
  await page.goto(L.BASE + '/profile/dashboard'); await settle();
  const calls = await L.blockWrites(page);
  console.log('DASH URL', page.url());
  await page.screenshot({ path: path.join(OUT, 'org22_dashboard.png'), fullPage: true });
  console.log('=== DASH links/buttons'); print((await dump(page)).filter((o) => /^(a|button)$/.test(o.tag)).map((o) => ({ tag: o.tag, text: o.text || o.label, href: o.href, disabled: o.disabled })));
  // account menu
  const avatar = page.locator('header button').filter({ hasText: /^QE$|QA Explore/ }).first();
  if (await avatar.count()) { await avatar.click(); await page.waitForTimeout(800); console.log('ACCOUNT MENU:', (await page.locator('[role="menu"], [role="dialog"], header').last().innerText()).replace(/\n+/g, ' | ')); await page.screenshot({ path: path.join(OUT, 'org23_menu.png') }); await page.keyboard.press('Escape'); }
  // Users of the organisation
  const users = page.getByText('Users of the organisation', { exact: false }).first();
  if (await users.count()) { await users.click(); await settle(); console.log('USERS click URL', page.url(), '|', (await page.locator('main').innerText()).slice(0, 800).replace(/\n+/g, ' | ')); await page.screenshot({ path: path.join(OUT, 'org24_users.png'), fullPage: true }); }
  for (const u of ['/profile/manage-users', '/profile/users', '/profile/manage-personas', '/profile/sih-profile', '/profile/account-settings', '/recognition', '/profile/my-applications']) {
    await page.goto(L.BASE + u); await settle();
    console.log(`\n=== ${u} -> ${page.url()}\n` + (await page.locator('main').innerText().catch(() => page.locator('body').innerText())).slice(0, 1500).replace(/\n+/g, ' | '));
  }
  await page.goto(L.BASE + '/profile/dashboard'); await settle();
  const apply = page.getByRole('button', { name: /Apply for recognition/ }).or(page.getByRole('link', { name: /Apply for recognition/ })).first();
  if (await apply.count()) {
    console.log('Apply for recognition disabled?', await apply.isDisabled().catch(() => 'n/a'));
    await apply.click(); await settle();
    console.log('APPLY -> URL', page.url(), '|', (await page.locator('body').innerText()).slice(0, 1500).replace(/\n+/g, ' | '));
    await page.screenshot({ path: path.join(OUT, 'org25_apply.png'), fullPage: true });
  }
  console.log('blocked calls:', calls);
  console.log('\n=== API\n' + api.join('\n'));
  await ctx.storageState({ path: STATE });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
