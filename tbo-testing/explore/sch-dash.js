// Dashboard / My Applications / 80-IAC landing text of the main Scheme Management account (writes blocked); saves the
// refreshed session back.   node tbo-testing/explore/sch-dash.js [main|applied]
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const who = process.argv[2] || 'main';
const AUTH = path.join(__dirname, '..', 'results', who === 'applied' ? '.auth-sch-applied.json' : '.auth-sch.json');
const OUT = process.env.OUTDIR || __dirname;
const mask = (s) => String(s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ storageState: AUTH, viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage();
  await p.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  p.on('response', (r) => { if (r.url().includes('/api/') && r.status() >= 400) console.log('HTTP', r.status(), r.request().method(), new URL(r.url()).pathname); });
  for (const [i, route] of ['/profile/dashboard', '/profile/applications', '/recognition-apply/80-iac', '/profile/services'].entries()) {
    await p.goto(L.BASE + route); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(2500);
    const t = await p.locator('main').innerText().catch(() => '');
    const links = await p.locator('main a, main button').evaluateAll((a) => a.map((x) => `${x.tagName}:${x.innerText.trim().replace(/\s+/g, ' ')}${x.getAttribute('href') ? '→' + x.getAttribute('href') : ''}`).filter((s) => !/:$/.test(s)));
    console.log(`\n===== ${route} (${p.url()})\n${mask(t).replace(/\n{2,}/g, '\n').slice(0, 2500)}\nLINKS ${mask(JSON.stringify(links)).slice(0, 1500)}`);
    await p.screenshot({ path: path.join(OUT, `sch-dash-${who}-${i}.png`), fullPage: true });
  }
  await ctx.storageState({ path: AUTH });
  await b.close();
})();
