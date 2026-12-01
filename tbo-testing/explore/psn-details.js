// Exploration of the Details step of Manage Personas > Add for one persona (PSN user, results/.auth-psn.json).
// Writes are aborted except the unchanged Basic information re-save (PUT /api/v1/me/contact-card and its submit),
// which the Add flow needs to reach the Details step. Prints every field of the persona section with its options,
// then the fields that appear after the given toggles. Usage: node psn-details.js "<persona>" ["Label regex=Value" ...]
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const A = require('../tests/e2e-a-lib');
const AUTH = path.join(L.OUT, '.auth-psn.json');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
const NAME = process.argv[2];
const TOGGLES = process.argv.slice(3).map((s) => { const i = s.lastIndexOf('='); return [new RegExp(s.slice(0, i)), s.slice(i + 1)]; });

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const ok = (req) => req.method() === 'GET' || (req.method() === 'PUT' && new URL(req.url()).pathname === '/api/v1/me/contact-card') || (req.method() === 'POST' && new URL(req.url()).pathname === '/api/v1/me/contact-card/submit');
  const sent = [];
  await page.route('**/api/**', (r) => { if (!ok(r.request())) { sent.push(r.request().method() + ' ' + new URL(r.request().url()).pathname); return r.abort(); } return r.continue(); });
  const settle = async (ms = 2500) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms); };
  if (process.env.STEP4) { // onboarding Step 4 of the same persona template, read-only (no write at all)
    await page.goto(L.BASE + '/register/complete-profile?role=' + process.env.STEP4); await settle(3500);
  } else {
    await page.goto(L.BASE + '/profile/manage-personas/add'); await settle(3000);
    await page.getByRole('button', { name: NAME, exact: true }).click();
    await page.getByRole('button', { name: 'Continue' }).click(); await settle(2500);
    await page.getByRole('button', { name: /Save and continue/ }).click(); await settle(3500);
  }
  const dump = async (tag) => {
    const info = await page.evaluate(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const out = []; let cur = '';
      for (const n of (document.querySelector('main') || document.body).querySelectorAll('h1, h2, h3, label')) {
        if (!vis(n)) continue;
        if (n.tagName !== 'LABEL') { cur = n.innerText.trim(); continue; }
        if (/^(FUNCTIONAL DETAILS|CONTACT DETAILS)$/i.test(cur)) continue;
        const first = [...n.childNodes].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).find(Boolean) || '';
        let wrap = n.closest('div'); for (let i = 0; i < 3 && wrap && !wrap.querySelector('input,select,textarea,button'); i++) wrap = wrap.parentElement;
        const c = n.htmlFor ? document.getElementById(n.htmlFor) : wrap && wrap.querySelector('input:not([type=hidden]),select,textarea,button[aria-haspopup]');
        let d = c ? `${c.tagName}/${c.type || ''}${c.disabled ? ' DIS' : ''}${c.maxLength > 0 && c.maxLength < 100000 ? ' ml=' + c.maxLength : ''} val="${(c.value || '').slice(0, 30)}"` : '';
        if (c && c.tagName === 'SELECT') d += ' opts=' + [...c.options].map((o) => o.text.trim()).slice(0, 25).join('/');
        const yn = wrap ? [...wrap.querySelectorAll('button')].filter((x) => /^(Yes|No)$/.test(x.innerText.trim())).map((x) => x.innerText.trim() + (x.getAttribute('aria-pressed') === 'true' ? '*' : '')).join('/') : '';
        const radios = wrap ? [...wrap.querySelectorAll('input[type=radio]')].map((x) => (x.closest('label') ? x.closest('label').innerText.trim() : x.value) + (x.checked ? '*' : '')).join('/') : '';
        out.push(`[${cur}] "${first}${/\*/.test(n.innerText) ? ' *' : ''}" ${d}${yn ? ' yn=' + yn : ''}${radios ? ' radios=' + radios : ''}`);
      }
      return out;
    });
    console.log(`----- ${tag} (${page.url()})`); console.log(info.join('\n'));
    // options of every multi-select outside the common sections
    const ms = page.locator('main button[aria-haspopup="listbox"]');
    for (let i = 0; i < await ms.count(); i++) {
      const t = ms.nth(i); const txt = (await t.innerText()).replace(/\s+/g, ' ').trim();
      if (/sector of interest|type of stakeholder|stage of startup/i.test(txt)) continue;
      await t.scrollIntoViewIfNeeded(); await t.click(); await page.waitForTimeout(300);
      const o = await page.locator('ul[role="listbox"]:visible').first().locator('button, li, [role=option]').allInnerTexts().catch(() => []);
      console.log(`MULTI "${txt}" options: ${[...new Set(o.map((s) => s.trim()).filter(Boolean))].join(' / ')}`);
      if (await page.locator('ul[role="listbox"]:visible').count()) await t.click();
      await page.waitForTimeout(200);
    }
  };
  await dump('initial');
  for (const [re, v] of TOGGLES) {
    const box = A.fbox(page, re);
    const btn = box.getByRole('button', { name: v, exact: true });
    if (await btn.count()) await btn.first().click();
    else if (await box.getByRole('radio', { name: v }).count()) await box.getByRole('radio', { name: v }).first().check({ force: true });
    else if (await box.locator('select').count()) await box.locator('select').first().selectOption({ label: v });
    else console.log('toggle not found', re, v);
    await page.waitForTimeout(800);
  }
  if (TOGGLES.length) await dump('after toggles');
  await page.getByRole('button', { name: /^Submit$/ }).click(); await page.waitForTimeout(2000);
  const errs = await page.locator('main .field-error').allInnerTexts().catch(() => []);
  console.log('ERRORS after Submit:', JSON.stringify([...new Set(errs.map((s) => s.trim()))]));
  console.log('WRITES BLOCKED:', sent.join(', ') || 'none');
  await page.screenshot({ path: path.join(__dirname, 'shots', `psn-details-${NAME.replace(/\W+/g, '_')}.png`), fullPage: true });
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
