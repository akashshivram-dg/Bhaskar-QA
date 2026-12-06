// Phase 1 – inspects the real SIT pages and writes Test_Data/app-map.json: fields (label, id, type, required, max length,
// placeholder), buttons and links of Registration, Log-in, Unable to log in views, Choose Persona, Dashboard sidebar,
// account menu and every sidebar page. Read-only: nothing is submitted.   npm run inspect
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const env = require('../Automation_Scripts/support/env');
const S = require('../Automation_Scripts/support/session');
const A = require('../Automation_Scripts/support/accounts');

const fields = (page, scope = 'body') => page.evaluate((scope) => {
  const root = document.querySelector(scope) || document.body;
  const lab = (el) => { const l = (el.id && document.querySelector(`label[for="${el.id}"]`)) || el.closest('label') || el.closest('div')?.querySelector('label'); return l ? l.innerText.replace(/\s+/g, ' ').trim().slice(0, 90) : ''; };
  return [...root.querySelectorAll('input, select, textarea')].filter((e) => e.type !== 'hidden' && e.offsetParent !== null).map((e) => ({
    label: lab(e), tag: e.tagName.toLowerCase(), type: e.type || '', id: e.id || '', name: e.name || '', placeholder: e.placeholder || '', autocomplete: e.getAttribute('autocomplete') || '',
    required: e.required || /\*/.test(lab(e)), maxLength: e.maxLength > 0 ? e.maxLength : null, disabled: e.disabled,
    options: e.tagName === 'SELECT' ? [...e.options].slice(0, 12).map((o) => o.text.trim()) : undefined }));
}, scope);
const buttons = (page, scope = 'body') => page.evaluate((scope) => [...new Set([...(document.querySelector(scope) || document.body).querySelectorAll('button, [role=button], input[type=submit]')].filter((b) => b.offsetParent !== null).map((b) => (b.innerText || b.value || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim()).filter((t) => t && t.length < 60))], scope);
const links = (page, scope = 'body') => page.evaluate((scope) => [...(document.querySelector(scope) || document.body).querySelectorAll('a[href]')].filter((a) => a.offsetParent !== null).map((a) => ({ text: a.innerText.replace(/\s+/g, ' ').trim().slice(0, 60), href: a.getAttribute('href') })).filter((l) => l.text), scope);

(async () => {
  const b = await chromium.launch({ headless: env.HEADLESS, slowMo: env.SLOW_MO });
  const map = { inspectedAt: new Date().toISOString(), base: env.BASE, pages: {} };
  const pub = await b.newContext({ viewport: { width: 1366, height: 900 } }); const p = await pub.newPage();
  const visit = async (key, url, scope = 'body', before) => { await p.goto(env.BASE + url); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(1500); if (before) await before(p);
    map.pages[key] = { url: p.url().replace(env.BASE, ''), title: (await p.locator('h1, h2').first().innerText().catch(() => '')).trim(), fields: await fields(p, scope), buttons: await buttons(p, scope), links: (await links(p, scope)).slice(0, 40) };
    console.log(`${key}: ${map.pages[key].fields.length} fields, ${map.pages[key].buttons.length} buttons`); };
  await visit('registration', '/register', 'form');
  await visit('login', '/api/v1/auth/login', 'body', async (pg) => { await pg.getByText('Unable to Log in?').first().click().catch(() => {}); await pg.waitForTimeout(600); });
  await visit('enable_account', '/bhaskar-login?view=enable', 'main');
  await visit('forgot_login_id', '/bhaskar-login?view=forgot-login-id', 'main');
  await pub.close();

  for (const [kind, pick] of [['individual', (a) => a.kind === 'Individual' && a.userId === 'IN-1126-1000CF'], ['organisation', (a) => a.kind === 'Organisation' && a.userId === 'OI-1126-1000DC']]) {
    const acc = A.find(pick); if (!acc) continue;
    const { page, ctx, save } = await S.signedIn(b, acc);
    await page.goto(env.BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000);
    const side = await page.evaluate(() => { const nav = document.querySelector('aside') || document.querySelector('nav'); return nav ? [...nav.querySelectorAll('a[href]')].map((a) => ({ text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href') })).filter((l) => l.text) : []; });
    await page.locator('header button').filter({ hasText: /\w/ }).last().click().catch(() => {}); await page.waitForTimeout(700);
    const menu = await page.locator('[role=menuitem], [role=menu] a, [role=menu] button').allInnerTexts().catch(() => []);
    await page.keyboard.press('Escape');
    const sub = {};
    for (const l of side) {
      if (!/^\/profile|^\//.test(l.href) || sub[l.href]) continue;
      await page.goto(env.BASE + l.href); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1200);
      sub[l.href] = { menu: l.text, url: page.url().replace(env.BASE, ''), heading: (await page.locator('main h1, main h2').first().innerText().catch(() => '')).trim(), buttons: (await buttons(page, 'main')).slice(0, 25), fields: (await fields(page, 'main')).length };
    }
    await page.goto(env.BASE + '/profile/manage-personas/add'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1500);
    const add = await buttons(page, 'main');
    map.pages[`dashboard_${kind}`] = { account: acc.userId, sidebar: side, accountMenu: [...new Set(menu.map((s) => s.trim()).filter(Boolean))], sidebarPages: sub, addPersonaOptions: add };
    console.log(`dashboard_${kind}: ${side.length} sidebar links, menu ${menu.length}`);
    await save(); await ctx.close();
  }
  const out = path.join(env.TEST_DATA, 'app-map.json'); fs.writeFileSync(out, JSON.stringify(map, null, 1));
  console.log('written', path.relative(process.cwd(), out)); await b.close();
})();
