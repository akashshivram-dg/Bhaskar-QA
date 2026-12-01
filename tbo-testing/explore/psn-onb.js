// Exploration for the PSN user (results/.auth-psn.json): onboarding Step 2 cards and the role code of each persona,
// Step 3 Contact Card fields and empty "Save & Continue" messages, and the Step 4 form of each persona (read-only).
// Every non-GET /api/ call is aborted; hosts other than SIT are aborted.
// Usage: node tbo-testing/explore/psn-onb.js [step2|step3|step4] [roleCode]
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const A = require('../tests/e2e-a-lib');
// Session file and log-in e-mail: the PSN user by default; PSN_STATE / PSN_EMAIL point to another test account (exploration only).
const AUTH = process.env.PSN_STATE || path.join(L.OUT, '.auth-psn.json');
const fsx = require('fs');
const EMAIL = process.env.PSN_EMAIL || ((fsx.existsSync(path.join(L.OUT, 'psn-users.json')) && JSON.parse(fsx.readFileSync(path.join(L.OUT, 'psn-users.json'), 'utf8'))[0]) || {}).email;
async function login(page, ctx) {
  await page.goto(L.BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
  const me = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.status)).catch(() => 0);
  if (me === 200) return;
  console.log('session ended – one log-in for', EMAIL);
  await A.openLogin(page); await A.kcLogin(page, EMAIL, L.PW);
  await ctx.storageState({ path: AUTH });
}
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
const MODE = process.argv[2] || 'step2';
const ROLE = process.argv[3] || 'Explorer';

async function dumpForm(page) {
  return page.evaluate(() => {
    const out = [];
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const main = document.querySelector('main') || document.body;
    for (const h of main.querySelectorAll('h1,h2,h3,h4')) if (vis(h)) out.push('HEAD ' + h.tagName + ' ' + h.innerText.replace(/\s+/g, ' ').trim());
    for (const lab of main.querySelectorAll('label')) {
      if (!vis(lab)) continue;
      const t = lab.innerText.replace(/\s+/g, ' ').trim();
      const box = lab.closest('div');
      let c = lab.htmlFor ? document.getElementById(lab.htmlFor) : null;
      let wrap = box; for (let i = 0; i < 3 && wrap && !wrap.querySelector('input,select,textarea,button'); i++) wrap = wrap.parentElement;
      if (!c && wrap) c = wrap.querySelector('input:not([type=hidden]),select,textarea,button[aria-haspopup]');
      let d = '';
      if (c) {
        d = `${c.tagName}${c.type ? '/' + c.type : ''} ml=${c.maxLength > 0 && c.maxLength < 100000 ? c.maxLength : ''} req=${c.required || c.getAttribute('aria-required') === 'true'} dis=${c.disabled} ph="${c.placeholder || ''}" val="${(c.value || '').slice(0, 40)}"`;
        if (c.tagName === 'SELECT') d += ` opts(${c.options.length})=${[...c.options].slice(0, 14).map((o) => o.text.trim()).join('/')}`;
        if (c.tagName === 'BUTTON') d += ` btn="${c.innerText.replace(/\s+/g, ' ').slice(0, 60)}"`;
      }
      const yn = wrap ? [...wrap.querySelectorAll('button')].filter((b) => /^(Yes|No)$/.test(b.innerText.trim())).map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('/') : '';
      out.push(`LABEL "${t}" -> ${d}${yn ? ' yn=' + yn : ''}`);
    }
    for (const b of main.querySelectorAll('button')) if (vis(b) && !b.closest('label') && b.innerText.trim() && !/^(Yes|No)$/.test(b.innerText.trim())) out.push(`BUTTON "${b.innerText.replace(/\s+/g, ' ').trim().slice(0, 60)}" dis=${b.disabled}`);
    return out;
  });
}
const errs = (page) => page.evaluate(() => [...new Set([...document.querySelectorAll('.field-error, [role=alert], .text-red-500, .text-red-600, [class*=error]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((s) => s && s.length < 200))]);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, ...(fsx.existsSync(AUTH) ? { storageState: AUTH } : {}) });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const api = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) api.push(`${r.method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`); });
  await login(page, ctx);
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' || /otp|pincode/i.test(r.request().url()) ? r.continue() : r.abort()));
  const settle = async (ms = 2500) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms); };
  await page.goto(L.BASE + '/profile/dashboard'); await settle();
  console.log('dashboard ->', page.url(), 'me', await page.evaluate(() => fetch('/api/v1/me').then((r) => r.status)));
  if (MODE === 'step2') {
    await page.goto(L.BASE + '/register/account-type'); await settle();
    console.log((await page.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 2500));
    const names = (await page.getByRole('radio').allInnerTexts()).map((s) => s.split('\n')[0].trim());
    for (const n of names) {
      await page.goto(L.BASE + '/register/account-type'); await settle(1500);
      await page.getByRole('radio', { name: new RegExp('^' + n.replace(/[/]/g, '\\/')) }).first().click();
      await page.getByRole('button', { name: /Save & Continue/ }).click();
      await page.waitForURL(/basic-information/, { timeout: 15000 }).catch(() => {});
      console.log(`CARD "${n}" -> ${page.url()}`);
    }
    console.log('API', [...new Set(api)].join('\n'));
  }
  if (MODE === 'step3') {
    await page.goto(L.BASE + '/register/basic-information?role=' + ROLE); await settle(3000);
    console.log('URL', page.url());
    console.log((await dumpForm(page)).join('\n'));
    await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForTimeout(2000);
    console.log('ERRORS after empty Save & Continue:', JSON.stringify(await errs(page)));
    console.log('TOASTS', await page.locator('.Toastify__toast').allInnerTexts());
    await page.screenshot({ path: path.join(__dirname, 'shots', `psn-step3-${ROLE}.png`), fullPage: true });
    console.log('API', [...new Set(api)].join('\n'));
  }
  if (MODE === 'step4') {
    await page.goto(L.BASE + '/register/complete-profile?role=' + ROLE); await settle(3000);
    console.log('URL', page.url());
    console.log((await page.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 1500));
    console.log((await dumpForm(page)).join('\n'));
    const sub = page.getByRole('button', { name: /^Submit$/ });
    if (await sub.count()) { await sub.click(); await page.waitForTimeout(2000); console.log('ERRORS after empty Submit:', JSON.stringify(await errs(page))); }
    await page.screenshot({ path: path.join(__dirname, 'shots', `psn-step4-${ROLE}.png`), fullPage: true });
    console.log('API', [...new Set(api)].join('\n'));
  }
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
