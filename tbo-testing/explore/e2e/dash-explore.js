// Read-only exploration of the logged-in shell (dashboard, header, menus, profile pages) with the TBO suite's MAIN_USER.
// Writes are aborted; requests to hosts other than SIT are aborted.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../../tests/lib');
const STATE = path.join(L.OUT, '.auth-e2e-a-explore.json');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(STATE) ? { storageState: STATE } : {}) });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const T = async () => (await page.locator('body').innerText()).replace(/\n+/g, ' | ');
  await page.goto(L.BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  const ok = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.status)).catch(() => 0);
  console.log('me status', ok);
  if (ok !== 200) {
    await page.goto(L.URL_PERSONA); await page.waitForLoadState('networkidle');
    await page.getByRole('textbox', { name: 'Email ID' }).waitFor({ timeout: 15000 }).catch(() => {});
    console.log('login page?', page.url().slice(0, 80));
    await L.loginIfNeeded(page, L.MAIN_USER);
    console.log('after login url', page.url());
    await ctx.storageState({ path: STATE });
  }
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto(L.BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  console.log('DASH URL', page.url());
  console.log('DASH TEXT', (await T()).slice(0, 3000));
  const ctl = await page.evaluate(() => [...document.querySelectorAll('header a, header button, header input, aside a, aside button, nav a, nav button, main a, main button, input, select')].filter((e) => e.getBoundingClientRect().width)
    .map((e) => [e.closest('header') ? 'H' : e.closest('aside,nav') ? 'N' : 'M', e.tagName, e.type || '', (e.innerText || e.getAttribute('aria-label') || e.placeholder || '').replace(/\s+/g, ' ').slice(0, 50), e.getAttribute('href') || '', e.getAttribute('aria-haspopup') || '', e.disabled ? 'DIS' : ''].join(' | ')));
  console.log(ctl.join('\n'));
  await page.screenshot({ path: __dirname + '/dash.png', fullPage: true });
  // account menu
  const acc = page.getByRole('button', { name: /account menu/i });
  if (await acc.count()) {
    await acc.first().click(); await page.waitForTimeout(800);
    const items = await page.evaluate(() => [...document.querySelectorAll('[role=menu] a, [role=menu] button, [role=menuitem]')].map((e) => (e.innerText || '').replace(/\s+/g, ' ') + ' -> ' + (e.getAttribute('href') || '')));
    console.log('ACCOUNT MENU', items.join(' || '));
    console.log('ACCOUNT MENU TEXT', (await T()).slice(0, 400));
    await page.screenshot({ path: __dirname + '/dash-acc.png' });
    await acc.first().click().catch(() => {}); await page.waitForTimeout(400);
  } else console.log('no account menu button');
  // notifications
  const bell = page.getByRole('button', { name: /notification/i });
  console.log('bell count', await bell.count());
  if (await bell.count()) { await bell.first().click(); await page.waitForTimeout(1500); console.log('BELL', (await T()).slice(0, 800)); await page.screenshot({ path: __dirname + '/dash-bell.png' }); await page.keyboard.press('Escape'); }
  // language
  const lang = page.getByRole('button', { name: /language|English|हिन्दी/i });
  console.log('lang count', await lang.count(), await lang.allInnerTexts().catch(() => []));
  for (const u of ['/profile/sih-profile', '/profile/manage-personas', '/profile/account-settings', '/profile/settings']) {
    await page.goto(L.BASE + u); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
    console.log('\n=== ', u, '->', page.url()); console.log((await T()).slice(0, 2500));
    await page.screenshot({ path: __dirname + '/pg' + u.replace(/\//g, '_') + '.png', fullPage: true });
  }
  await ctx.storageState({ path: STATE });
  await b.close();
})();
