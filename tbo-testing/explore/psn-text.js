// Prints the visible text of one page section (read-only) for the PSN user. Usage: node psn-text.js <url path> <from text> [chars]
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const AUTH = process.env.PSN_STATE || path.join(L.OUT, '.auth-psn.json');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
(async () => {
  const [u, from, n] = process.argv.slice(2);
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const p = await ctx.newPage();
  await p.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await p.goto(L.BASE + u); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(3000);
  const t = (await p.locator('main').innerText().catch(() => p.locator('body').innerText())).replace(/\n+/g, ' | ');
  const i = from ? t.indexOf(from) : 0;
  console.log(p.url()); console.log(t.slice(Math.max(0, i), Math.max(0, i) + Number(n || 3000)));
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
