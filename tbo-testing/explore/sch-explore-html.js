// Prints the (shortened) HTML of the current 80-IAC step's card, writes blocked.   node tbo-testing/explore/sch-explore-html.js
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const AUTH = path.join(__dirname, '..', 'results', '.auth-sch.json');
const mask = (s) => String(s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ storageState: AUTH, viewport: { width: 1366, height: 900 } }); const p = await ctx.newPage();
  const bl = []; await p.route('**/api/**', (r) => { if (r.request().method() === 'GET') return r.continue(); bl.push(r.request().method() + ' ' + r.request().url()); return r.abort(); }); p.on('response', (r) => { if (r.url().includes('/api/') && r.status() >= 400) console.log('HTTP', r.status(), r.request().method(), r.url()); });
  await p.goto(L.BASE + '/recognition-apply/80-iac/apply'); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(3000);
  const html = await p.locator('main').evaluate((m) => {
    const c = m.cloneNode(true);
    c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]'));
    return c.innerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, '');
  });
  console.log(mask(html).slice(0, Number(process.env.MAXLEN || 9000)));
  console.log('blocked:', bl.join(', ') || 'none');
  await b.close();
})();
