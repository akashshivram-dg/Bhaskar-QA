// Read-only exploration of the dashboard shell with the leftover organisation exploration account (OI-1126-1000CR).
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
const STATE = path.join(L.OUT, '.auth-e2e-a-orgexplore.json');
const acct = JSON.parse(fs.readFileSync(path.join(L.OUT, 'org-users.json'), 'utf8')).find((u) => u.id === 'OI-1126-1000CR');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(STATE) ? { storageState: STATE } : {}) });
  const hits = await A.guard(ctx);
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/profile/dashboard'); await A.settle(page, 2500);
  if ((await A.meStatus(page)) !== 200) {
    await A.openLogin(page); await A.kcLogin(page, acct.email, L.PW); await ctx.storageState({ path: STATE });
    await page.goto(L.BASE + '/profile/dashboard'); await A.settle(page, 3000);
  }
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  console.log('URL', page.url());
  console.log('TEXT', (await A.bodyText(page)).replace(/\n+/g, ' | ').slice(0, 3500));
  const ctl = await page.evaluate(() => [...document.querySelectorAll('a,button,input,select')].filter((e) => e.getBoundingClientRect().width && !e.closest('footer'))
    .map((e) => [e.closest('header') ? 'H' : e.closest('aside,nav') ? 'N' : 'M', e.tagName, e.type || '', (e.innerText || e.getAttribute('aria-label') || e.placeholder || '').replace(/\s+/g, ' ').slice(0, 50), e.getAttribute('aria-label') || '', e.getAttribute('href') || '', e.getAttribute('aria-haspopup') || '', e.disabled ? 'DIS' : ''].join(' | ')));
  console.log(ctl.join('\n'));
  await page.screenshot({ path: __dirname + '/dash-org.png', fullPage: true });
  await ctx.storageState({ path: STATE });
  console.log('blocked external', hits.slice(0, 5));
  await b.close();
})();
