// Exploration for the PSN user (results/.auth-psn.json): dashboard "My personas", Manage Personas "You are onboarded as",
// the Add page and the form of one persona (read-only: every non-GET /api/ call is aborted, other hosts aborted).
// Usage: node tbo-testing/explore/psn-add.js [personaName] [--submit-empty] [--click-through] [--allow-basic-save]
// --allow-basic-save lets the unchanged Basic information be saved again (PUT /api/v1/me/contact-card) to reach the Details step.
const { chromium } = require('@playwright/test');
const path = require('path');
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
const NAME = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '';
const FLAG = (f) => process.argv.includes(f);

async function dumpForm(page) {
  return page.evaluate(() => {
    const out = [];
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const main = document.querySelector('main') || document.body;
    for (const lab of main.querySelectorAll('label')) {
      if (!vis(lab)) continue;
      const t = lab.innerText.replace(/\s+/g, ' ').trim();
      let c = lab.htmlFor ? document.getElementById(lab.htmlFor) : null;
      let wrap = lab.closest('div'); for (let i = 0; i < 3 && wrap && !wrap.querySelector('input,select,textarea,button'); i++) wrap = wrap.parentElement;
      if (!c && wrap) c = wrap.querySelector('input:not([type=hidden]),select,textarea,button[aria-haspopup]');
      let d = '';
      if (c) {
        d = `${c.tagName}${c.type ? '/' + c.type : ''} ml=${c.maxLength > 0 && c.maxLength < 100000 ? c.maxLength : ''} dis=${c.disabled} ph="${c.placeholder || ''}" val="${(c.value || '').slice(0, 40)}"`;
        if (c.tagName === 'SELECT') d += ` opts(${c.options.length})=${[...c.options].slice(0, 16).map((o) => o.text.trim()).join('/')}`;
        if (c.tagName === 'BUTTON') d += ` btn="${c.innerText.replace(/\s+/g, ' ').slice(0, 60)}"`;
      }
      const yn = wrap ? [...wrap.querySelectorAll('button')].filter((b) => /^(Yes|No)$/.test(b.innerText.trim())).map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('/') : '';
      out.push(`LABEL "${t}" -> ${d}${yn ? ' yn=' + yn : ''}`);
    }
    for (const b of main.querySelectorAll('button')) if (vis(b) && b.innerText.trim() && !/^(Yes|No)$/.test(b.innerText.trim())) out.push(`BUTTON "${b.innerText.replace(/\s+/g, ' ').trim().slice(0, 70)}" dis=${b.disabled} role=${b.getAttribute('role') || ''} pressed=${b.getAttribute('aria-pressed') || ''} checked=${b.getAttribute('aria-checked') || ''}`);
    return out;
  });
}
const errs = (page) => page.evaluate(() => [...new Set([...document.querySelectorAll('.field-error, [role=alert]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((s) => s && s.length < 200))]);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, ...(fsx.existsSync(AUTH) ? { storageState: AUTH } : {}) });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const api = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) api.push(`${r.method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`); });
  await login(page, ctx);
  const basicSave = (req) => FLAG('--allow-basic-save') && ((req.method() === 'PUT' && new URL(req.url()).pathname === '/api/v1/me/contact-card') || (req.method() === 'POST' && new URL(req.url()).pathname === '/api/v1/me/contact-card/submit'));
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' || basicSave(r.request()) ? r.continue() : r.abort()));
  const settle = async (ms = 2500) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms); };
  const T = async () => (await page.locator('main').innerText().catch(() => page.locator('body').innerText())).replace(/\n+/g, ' | ');
  await page.goto(L.BASE + '/profile/dashboard'); await settle(3000);
  console.log('DASH', page.url());
  const t = await T();
  const i = t.indexOf('My personas');
  console.log('MY PERSONAS:', i >= 0 ? t.slice(i, i + 900) : '(not found) ' + t.slice(0, 600));
  console.log('LINKS', (await page.locator('a').evaluateAll((a) => a.filter((x) => /persona/i.test(x.innerText + x.getAttribute('href'))).map((x) => `${x.innerText.replace(/\s+/g, ' ').trim()} -> ${x.getAttribute('href')}`))).join(' || '));
  await page.goto(L.BASE + '/profile/manage-personas'); await settle(3000);
  const m = await T(); const j = m.indexOf('You are onboarded as');
  console.log('MANAGE:', j >= 0 ? m.slice(j, j + 900) : m.slice(0, 900));
  console.log('MANAGE BUTTONS', (await page.locator('main button, main a').evaluateAll((a) => a.map((x) => `${x.tagName}:${x.innerText.replace(/\s+/g, ' ').trim().slice(0, 40)}${x.disabled ? '(DIS)' : ''}${x.getAttribute('href') ? '->' + x.getAttribute('href') : ''}`))).slice(0, 40).join(' || '));
  await page.goto(L.BASE + '/profile/manage-personas/add'); await settle(3000);
  console.log('ADD URL', page.url());
  console.log('ADD TEXT', (await T()).slice(0, 2500));
  console.log((await dumpForm(page)).join('\n'));
  if (NAME) {
    const opt = page.getByRole('radio', { name: new RegExp('^' + NAME.replace(/[/]/g, '\\/')) }).or(page.getByRole('button', { name: NAME, exact: true })).first();
    console.log('option count', await opt.count());
    await opt.click(); await page.waitForTimeout(500);
    const cont = page.getByRole('button', { name: /^(Continue|Save & Continue|Next)$/ }).first();
    console.log('continue enabled', await cont.isEnabled().catch(() => 'n/a'));
    await cont.click().catch((e) => console.log('no continue', e.message.slice(0, 80))); await settle(3000);
    console.log('AFTER CONTINUE URL', page.url());
    console.log('TEXT', (await T()).slice(0, 3000));
    console.log((await dumpForm(page)).join('\n'));
    if (FLAG('--click-through')) {
      const next = page.getByRole('button', { name: /Save and continue|Save & Continue|Next/i }).first();
      if (await next.count()) { await next.click(); await settle(3000); console.log('AFTER NEXT URL', page.url()); console.log('TEXT', (await T()).slice(0, 3000)); console.log((await dumpForm(page)).join('\n')); console.log('ERRORS', JSON.stringify(await errs(page))); }
    }
    if (FLAG('--submit-empty')) {
      const sub = page.getByRole('button', { name: /^Submit$/ }).first();
      if (await sub.count()) { await sub.click(); await page.waitForTimeout(2500); console.log('ERRORS after empty Submit', JSON.stringify(await errs(page))); console.log('TOASTS', await page.locator('.Toastify__toast').allInnerTexts()); }
    }
    await page.screenshot({ path: path.join(__dirname, 'shots', `psn-add-${NAME.replace(/\W+/g, '_')}.png`), fullPage: true });
  }
  console.log('API', [...new Set(api)].join('\n'));
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
