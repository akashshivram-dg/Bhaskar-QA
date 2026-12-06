// Read-only GET of SCM APIs with a saved Scheme Management session (no write is sent; e-mails masked).
//   node tbo-testing/explore/sch-api-get.js [main|applied] /api/v1/scm/80iac/application ...
const { chromium } = require('@playwright/test');
const path = require('path');
const who = process.argv[2] || 'main';
const AUTH = path.join(__dirname, '..', 'results', who === 'applied' ? '.auth-sch-applied.json' : '.auth-sch.json');
const mask = (s) => String(s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ storageState: AUTH }); const p = await ctx.newPage();
  await p.goto('https://sit.bhaskardev.in/profile/services'); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(2000);
  for (const u of process.argv.slice(3)) {
    const r = await ctx.request.get('https://sit.bhaskardev.in' + u);
    const ct = r.headers()['content-type'] || '';
    const body = /json|text/.test(ct) ? await r.text() : `<${(await r.body()).length} bytes>`;
    console.log(`GET ${u} → ${r.status()} ${ct} ${r.headers()['content-disposition'] || ''}\n${mask(body).slice(0, 8000)}\n`);
  }
  await b.close();
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
