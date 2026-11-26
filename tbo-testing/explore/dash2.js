// Explores dashboard widgets, account menu, manage personas and the TBO edit page.
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const { dump } = require('./step');
const AUTH = path.join(L.OUT, '.dash-auth.json');
const txt = (p) => p.locator('body').innerText();
const closeToasts = async (p) => { await p.evaluate(() => document.querySelectorAll('.Toastify__toast').forEach((e) => e.remove())); };
const diff = (a, b) => L.newLines(a, b).join(' | ');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  const page = await ctx.newPage();
  const go = async (u) => { await page.goto(L.BASE + u); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500); };
  await go('/profile/dashboard');

  let t;
  if (process.env.SKIP1) { t = ''; } else { t = await txt(page); }
  await page.getByRole('button', { name: /What is missing/ }).click(); await page.waitForTimeout(1200);
  console.log('### WHAT IS MISSING ->', diff(t, await txt(page)));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'dash_missing.png') });
  await page.keyboard.press('Escape'); await closeToasts(page); await page.waitForTimeout(500);

  t = await txt(page);
  await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(800);
  console.log('### ACCOUNT MENU ->', diff(t, await txt(page)));
  console.log(await page.evaluate(() => [...document.querySelectorAll('[role=menu] *, [role=menuitem]')].filter((e) => e.offsetParent && (e.tagName === 'A' || e.tagName === 'BUTTON' || e.getAttribute('role') === 'menuitem')).map((e) => e.tagName + ' ' + e.innerText.trim() + ' ' + (e.getAttribute('href') || '')).join('\n')));
  await page.keyboard.press('Escape'); await closeToasts(page);

  t = await txt(page);
  await page.getByRole('button', { name: 'Notifications' }).click(); await page.waitForTimeout(800);
  console.log('### NOTIFICATIONS ->', diff(t, await txt(page)));
  await page.keyboard.press('Escape'); await closeToasts(page);
  t = await txt(page);
  await page.getByRole('button', { name: 'Language' }).click(); await page.waitForTimeout(800);
  console.log('### LANGUAGE ->', diff(t, await txt(page)));
  await page.keyboard.press('Escape'); await closeToasts(page);

  for (const n of ['Worklist', 'Services', 'Raise a Query']) {
    const u0 = page.url(); t = await txt(page);
    await page.getByRole('link', { name: n, exact: true }).first().click(); await page.waitForTimeout(1500);
    console.log(`### NAV ${n} -> url changed: ${page.url() !== u0} (${page.url()}); new text: ${diff(t, await txt(page)).slice(0, 200)}`);
  }

  await go('/profile/manage-personas');
  await dump(page, 'dash_manage');
  await go('/profile/sih-profile');
  await dump(page, 'dash_sih');
  await go('/profile/manage-personas/add?role=TradBizOwner');
  await dump(page, 'dash_edit');
  await go('/profile/change-password');
  await dump(page, 'dash_pw');
  await ctx.storageState({ path: AUTH });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
