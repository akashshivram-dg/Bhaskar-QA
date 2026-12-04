// Read-only probe for the 03-12-2026 retest of the ABC.xlsx bugs: logs in once to each stored test account (one OTP attempt,
// ≥ 40 s between OTPs) and records what /api/v1/me says (account type, BHASKAR ID, personas and their status). Saves the session
// to results/.auth-retest-<id>.json (git-ignored) so the retests need no further OTPs. Prints no passwords or e-mails.
// Usage: node retest/probe-accounts.js [id ...]
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
const RES = path.join(__dirname, '..', 'results');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const BASE = 'https://sit.bhaskardev.in';
const rd = (f) => JSON.parse(fs.readFileSync(path.join(RES, f), 'utf8'));
const orgs = rd('org-users.json').map((u) => ({ ...u, kind: 'Organisation' }));
const ind = [...rd('e2e-a-users.json'), ...rd('e2e-b-users.json'), ...rd('psn-users.json')].map((u) => ({ ...u, kind: 'Individual' }));
const all = [...orgs, ...ind].filter((u, i, a) => u.email && a.findIndex((x) => x.email === u.email) === i);
const want = process.argv.slice(2);
const list = want.length ? all.filter((u) => want.some((w) => (u.id || '').includes(w))) : all;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STATE = (id) => path.join(RES, `.auth-retest-${id}.json`);
const outFile = path.join(OUT, 'accounts-state.json');
const prev = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : {};

(async () => {
  const b = await chromium.launch(); let lastOtp = 0;
  for (const u of list) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(STATE(u.id)) ? { storageState: STATE(u.id) } : {}) });
    const page = await ctx.newPage(); const rec = { id: u.id, kind: u.kind, label: (u.label || '').slice(0, 90), at: new Date().toISOString() };
    try {
      await page.goto(BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle').catch(() => {});
      let me = await page.evaluate(() => fetch('/api/v1/me').then(async (r) => ({ s: r.status, j: r.status === 200 ? await r.json() : null })));
      if (me.s !== 200) {
        const wait = lastOtp + 42000 - Date.now(); if (wait > 0) await sleep(wait);
        if (!/auth-sit/.test(page.url())) { await page.goto(BASE + '/api/v1/auth/login'); }
        await page.getByRole('textbox', { name: 'Email ID' }).waitFor({ timeout: 30000 });
        await L.loginIfNeeded(page, { email: u.email, password: L.PW }); lastOtp = Date.now();
        const err = await page.locator('#input-error, .kc-feedback-text, .pf-m-danger, #input-error-otp-code').allInnerTexts().catch(() => []);
        me = await page.evaluate(() => fetch('/api/v1/me').then(async (r) => ({ s: r.status, j: r.status === 200 ? await r.json() : null })));
        rec.login = me.s === 200 ? 'OK (new log-in)' : `FAILED: ${err.join(' ').slice(0, 160) || 'no session'} (url ${page.url().split('?')[0]})`;
      } else rec.login = 'OK (saved session)';
      if (me.j) {
        const j = me.j; const flat = JSON.stringify(j);
        rec.me = { accountType: j.accountType || j.type, bhaskarId: j.bhaskarId || (flat.match(/"(OI|IN)-\d{4}-\w+"/) || [''])[0].replace(/"/g, ''), keys: Object.keys(j).slice(0, 40),
          personas: (j.personas || j.roles || []).map((p) => (typeof p === 'string' ? p : `${p.role || p.code || p.name}: ${p.status || p.state || ''}`)), status: j.status || j.verificationStatus || j.entityStatus || '' };
        await ctx.storageState({ path: STATE(u.id) });
        await page.goto(BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
        rec.dashUrl = page.url().replace(BASE, ''); rec.dashText = (await page.locator('main').innerText().catch(() => '')).split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 30).join(' | ').slice(0, 900);
      }
    } catch (e) { rec.login = 'ERROR ' + String(e.message || e).split('\n')[0].slice(0, 160); }
    prev[u.id] = rec; fs.writeFileSync(outFile, JSON.stringify(prev, null, 1));
    console.log(`${u.id} [${u.kind}] ${rec.login} | type ${rec.me ? rec.me.accountType : '-'} | personas ${rec.me ? JSON.stringify(rec.me.personas) : '-'} | ${rec.dashUrl || ''}`);
    await ctx.close();
  }
  await b.close();
})();
