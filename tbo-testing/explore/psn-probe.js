// Is a saved session still valid? GET /api/v1/me only (no log-in, no OTP). Usage: node psn-probe.js <state file>
const { chromium } = require('@playwright/test');
const L = require('../tests/lib');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
(async () => {
  const b = await chromium.launch();
  for (const f of process.argv.slice(2)) {
    const ctx = await b.newContext({ storageState: f });
    await ctx.route(SIT_ONLY, (r) => r.abort());
    const p = await ctx.newPage();
    await p.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
    await p.goto(L.BASE + '/'); await p.waitForLoadState('networkidle').catch(() => {});
    const me = await p.evaluate(() => fetch('/api/v1/me').then(async (r) => r.status + ' ' + (await r.text()).slice(0, 300))).catch((e) => 'ERR ' + e.message);
    console.log(f.split(/[\/]/).pop(), '->', me);
    await ctx.close();
  }
  await b.close();
})();
