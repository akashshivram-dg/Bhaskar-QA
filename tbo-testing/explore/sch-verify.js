// "Download Certificate" on the Get Recognised card: /verify page and the recognition application detail page
// (read-only, writes blocked; downloads are not kept).   node tbo-testing/explore/sch-verify.js
const { chromium } = require('@playwright/test');
const path = require('path');
const S = require('../tests/scheme-lib');
const OUT = process.env.OUTDIR || __dirname;
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  page.on('response', (r) => { const u = r.url(); if (u.includes('sit.bhaskardev.in') && !/\.(js|css|woff2?|png|svg|ico)(\?|$)/.test(u) && !/notifications|connections\/me|programmes-panel|my-tasks|state-recognition|auth\/session/.test(u)) console.log('  resp', r.status(), r.request().method(), new URL(u).pathname, r.headers()['content-type'] || ''); });
  page.on('download', async (d) => { console.log('  DOWNLOAD', d.suggestedFilename()); await d.cancel().catch(() => {}); });
  await page.goto(S.URL.services); await S.settle(page, 2000);
  const dl = page.getByRole('link', { name: 'Download Certificate' });
  console.log('Download Certificate href:', await dl.getAttribute('href'), 'target:', await dl.getAttribute('target'));
  await dl.click(); await S.settle(page, 3000);
  console.log('after click URL:', page.url());
  const heads = await page.locator('h1, h2, h3').allInnerTexts();
  const ctrls = await page.locator('main input, main select, main button, main a, form input, form select, form button').evaluateAll((a) => a.map((x) => `${x.tagName}[${x.type || ''}] ${x.name || x.id || ''} "${(x.innerText || x.placeholder || x.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 50)}"${x.tagName === 'SELECT' ? ' opts=' + [...x.options].map((o) => o.text).join('/') : ''}`));
  console.log('HEADS', JSON.stringify(heads));
  console.log('CTRLS', JSON.stringify(ctrls, null, 0).slice(0, 2500));
  console.log(S.mask((await page.locator('body').innerText()).replace(/\n{2,}/g, '\n')).slice(0, 2500));
  await page.screenshot({ path: path.join(OUT, 'sch-verify.png'), fullPage: true });
  // the recognition application detail (dashboard "View certificate")
  await page.goto(S.URL.apps); await S.settle(page, 2000);
  const row = page.getByText('Startup recognition').first();
  await row.click().catch(() => {}); await S.settle(page, 2500);
  console.log('\nafter clicking the recognition row:', page.url());
  console.log(S.mask((await page.locator('main').innerText()).replace(/\n{2,}/g, '\n')).slice(0, 2500));
  const links = await page.locator('main a, main button').evaluateAll((a) => a.map((x) => `${x.tagName}:${x.innerText.trim().replace(/\s+/g, ' ')}${x.getAttribute('href') ? '→' + x.getAttribute('href') : ''}${x.getAttribute('download') != null ? ' [download]' : ''}`).filter((s) => !/:$/.test(s)));
  console.log('LINKS', JSON.stringify(links).slice(0, 1500));
  await page.screenshot({ path: path.join(OUT, 'sch-recog-detail.png'), fullPage: true });
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
