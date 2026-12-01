// Read-only GETs for the PSN user (results/.auth-psn.json): who am I, held / available personas, contact card.
// Usage: node tbo-testing/explore/psn-api.js [extra GET paths...]
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const AUTH = process.env.PSN_STATE || path.join(L.OUT, '.auth-psn.json');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ storageState: AUTH });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const p = await ctx.newPage();
  await p.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await p.goto(L.BASE + '/profile/dashboard'); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(2000);
  const paths = ['/api/v1/me', '/api/v1/me/personas', '/api/v1/me/personas/available', '/api/v1/me/contact-card', '/api/v1/me/home', ...process.argv.slice(2)];
  for (const u of paths) {
    const r = await p.evaluate((u) => fetch(u).then(async (r) => r.status + ' ' + (await r.text())), u).catch((e) => 'ERR ' + e.message);
    console.log('==', u, '\n', r.slice(0, Number(process.env.MAX || 1500)));
  }
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
