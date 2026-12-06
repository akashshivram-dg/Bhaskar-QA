// Read-only look at Services and the first screen of the 80-IAC application (every non-GET API call is aborted).
//   node tbo-testing/explore/sch-explore-services.js [main|applied]      OUTDIR=<folder> for screenshots
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
// e-mail addresses (the account's own included) are never printed
const _log = console.log; console.log = (...a) => _log(...a.map((x) => (typeof x === 'string' ? x.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>') : x)));

const who = process.argv[2] || 'main';
const AUTH = path.join(__dirname, '..', 'results', who === 'applied' ? '.auth-sch-applied.json' : '.auth-sch.json');
const OUT = process.env.OUTDIR || __dirname;
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ storageState: AUTH, viewport: { width: 1366, height: 900 } });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const blocked = [];
  await page.route('**/api/**', (r) => { if (r.request().method() === 'GET') return r.continue(); blocked.push(r.request().method() + ' ' + new URL(r.request().url()).pathname); return r.abort(); });
  const apis = [];
  page.on('response', (r) => { if (r.url().includes('/api/')) apis.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
  await page.goto(L.BASE + '/profile/services');
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
  console.log('URL', page.url());
  const me = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.status));
  console.log('/api/v1/me', me);
  const schemes = await page.evaluate(() => fetch('/api/v1/scm/me/schemes').then(async (r) => ({ s: r.status, b: await r.text() })));
  console.log('schemes', schemes.s, schemes.b.slice(0, 3000));
  const info = await page.evaluate(() => {
    const main = document.querySelector('main') || document.body;
    return {
      heads: [...main.querySelectorAll('h1,h2,h3,h4,h5')].map((h) => h.tagName + ': ' + h.innerText.trim()),
      links: [...main.querySelectorAll('a')].map((a) => ({ t: a.innerText.trim().replace(/\s+/g, ' '), href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel') })),
      buttons: [...main.querySelectorAll('button')].map((b) => ({ t: (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' '), dis: b.disabled })),
      text: main.innerText,
    };
  });
  console.log(JSON.stringify({ heads: info.heads, links: info.links, buttons: info.buttons }, null, 1));
  console.log('--- text ---\n' + info.text);
  const side = await page.locator('aside a, nav a').evaluateAll((as) => as.map((a) => `${a.innerText.trim()} → ${a.getAttribute('href')}`));
  console.log('side bar:', side.join(' | '));
  await page.screenshot({ path: path.join(OUT, `sch-services-${who}.png`), fullPage: true });
  console.log('APIs:', apis.join('\n'));
  console.log('blocked:', blocked.join(', ') || 'none');
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message.split('\n')[0]); process.exit(1); });
