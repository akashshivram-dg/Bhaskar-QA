// Lists the SCM endpoints named in the JavaScript loaded by the 80-IAC form (read-only; nothing is clicked or sent).
//   node tbo-testing/explore/sch-js-endpoints.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  const scripts = new Set();
  page.on('response', (r) => { if (/\.js(\?|$)/.test(r.url())) scripts.add(r.url()); });
  await S.openApply(page);
  const found = new Map();
  for (const u of scripts) {
    const t = await (await ctx.request.get(u)).text().catch(() => '');
    for (const m of t.matchAll(/["'`]([^"'`]*?(?:80iac|80-iac|scm\/)[^"'`]*?)["'`]/gi)) found.set(m[1], (found.get(m[1]) || 0) + 1);
    const i = t.indexOf('80iac/');
    if (i >= 0 && process.env.CTX) console.log('--- context in', u.split('/').pop(), '\n', t.slice(Math.max(0, i - 600), i + 900));
  }
  console.log([...found.keys()].sort().join('\n'));
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
