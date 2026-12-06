// Prints code around a text in the JavaScript loaded by the 80-IAC form (read-only).
//   node tbo-testing/explore/sch-js-grep.js "<text>" [before] [after]
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const [needle, before = 400, after = 1200] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  const scripts = new Set();
  page.on('response', (r) => { if (/\.js(\?|$)/.test(r.url())) scripts.add(r.url()); });
  await S.openApply(page);
  for (const u of scripts) {
    const t = await (await ctx.request.get(u)).text().catch(() => '');
    let i = t.indexOf(needle); let k = 0;
    while (i >= 0 && k < 4) { console.log(`--- ${u.split('/').pop()} @${i}\n${t.slice(Math.max(0, i - Number(before)), i + Number(after))}\n`); i = t.indexOf(needle, i + 1); k++; }
  }
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
