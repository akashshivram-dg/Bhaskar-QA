// Mentor form (onboarding Step 4 template, read-only): what changes when "Name of current organisation" is typed.
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const A = require('../tests/e2e-a-lib');
const AUTH = path.join(L.OUT, '.auth-psn.json');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto(L.BASE + '/register/complete-profile?role=Mentor'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3500);
  const dump = (tag) => page.evaluate((tag) => {
    const out = [tag];
    for (const l of document.querySelectorAll('main label')) {
      const t = l.innerText.replace(/\s+/g, ' ').trim();
      if (!/organisation|Start year|End year|current role|designation/i.test(t)) continue;
      let wrap = l.closest('div'); for (let i = 0; i < 3 && wrap && !wrap.querySelector('input,select,textarea,button'); i++) wrap = wrap.parentElement;
      const c = wrap && wrap.querySelector('input:not([type=hidden]),select,textarea');
      out.push(`  "${t}" -> ${c ? c.tagName + (c.disabled ? ' DIS' : '') + ' val=' + c.value : 'none'} | wrapControls=${wrap ? wrap.querySelectorAll('input,select,textarea').length : 0}`);
    }
    return out.join('\n');
  }, tag);
  console.log(await dump('initial'));
  await A.fld(page, /^Name of current organisation/).fill('Mehta Edtech Advisory'); await page.waitForTimeout(800);
  console.log(await dump('after org name'));
  const s = A.fld(page, /^Start year of current organisation/);
  console.log('fld(Start year) tag:', await s.evaluate((e) => e.tagName + ' ' + (e.name || e.id || '') + ' disabled=' + e.disabled).catch((e) => 'ERR ' + e.message));
  await page.locator('select', { has: page.locator('option', { hasText: /^Select start year of current organisation$/ }) }).first().selectOption('2019').catch((e) => console.log('select by option text failed', e.message.slice(0, 80)));
  await page.waitForTimeout(600);
  console.log(await dump('after start year 2019'));
  await b.close();
})();
