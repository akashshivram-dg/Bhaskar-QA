// Applied account (80-IAC already submitted): session (log-in only when expired), then read-only dumps of the status page,
// the /apply route, /respond, My Applications, Services and the SCM APIs. Every write is blocked after log-in.
//   node tbo-testing/explore/sch-applied.js [applied|main]
const { chromium } = require('@playwright/test');
const path = require('path');
const S = require('../tests/scheme-lib');

const who = process.argv[2] || 'applied';
const OUT = process.env.OUTDIR || __dirname;
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const acc = S.ACC[who];
  const { ctx, page, relogged } = await S.openSession(browser, acc);
  console.log('session:', relogged ? 'logged in again' : 'reused', '| url', page.url());
  console.log('greeting heading:', await S.dashReady(page, acc).count(), await page.locator('h1').allInnerTexts());
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  page.on('response', (r) => { if (r.url().includes('/api/') && r.status() >= 400 && !/connections\/me|programmes-panel|my-tasks|state-recognition/.test(r.url())) console.log('HTTP', r.status(), r.request().method(), new URL(r.url()).pathname); });
  for (const a of [S.API.schemes, S.API.app, S.API.status, S.API.cert]) {
    const r = await S.apiGet(page, a);
    console.log(`\nGET ${a} → ${r.status} ${r.type} ${r.disposition} size=${r.size} head=${JSON.stringify(r.head)}\n${S.mask(r.text).slice(0, 3500)}`);
  }
  for (const [i, u] of [S.URL.status, S.URL.apply, S.URL.respond, S.URL.apps, S.URL.services].entries()) {
    await page.goto(u); await S.settle(page, 2500);
    const t = await page.locator('main').innerText().catch(() => '');
    const links = await page.locator('main a, main button').evaluateAll((a) => a.map((x) => `${x.tagName}${x.disabled ? '(disabled)' : ''}:${x.innerText.trim().replace(/\s+/g, ' ')}${x.getAttribute('href') ? '→' + x.getAttribute('href') : ''}`).filter((s) => !/:$/.test(s)));
    const heads = await page.locator('main h1, main h2, main h3').allInnerTexts();
    console.log(`\n===== ${u} (${page.url()})\nHEADS ${JSON.stringify(heads)}\n${S.mask(t).replace(/\n{2,}/g, '\n').slice(0, 3000)}\nLINKS ${S.mask(JSON.stringify(links)).slice(0, 1500)}`);
    await page.screenshot({ path: path.join(OUT, `sch-${who}-${i}.png`), fullPage: true });
  }
  await ctx.storageState({ path: acc.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
