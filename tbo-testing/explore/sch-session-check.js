// Is a saved Scheme Management session still valid?   node tbo-testing/explore/sch-session-check.js [main|applied]
const { chromium } = require('@playwright/test');
const path = require('path');
const who = process.argv[2] || 'main';
const AUTH = path.join(__dirname, '..', 'results', who === 'applied' ? '.auth-sch-applied.json' : '.auth-sch.json');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ storageState: AUTH }); const p = await ctx.newPage();
  const seen = [];
  p.on('response', (r) => { if (r.url().includes('/api/v1/me') || r.url().includes('/scm/')) seen.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
  await p.goto('https://sit.bhaskardev.in/profile/dashboard'); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(3000);
  console.log('url', p.url().replace(/\?.*/, ''));
  console.log(seen.join('\n'));
  const r = await p.evaluate(() => fetch('/api/v1/me', { redirect: 'manual' }).then((x) => `${x.status} ${x.type}`).catch((e) => 'ERR ' + e.message));
  console.log('/api/v1/me (manual redirect):', r);
  await b.close();
})();
