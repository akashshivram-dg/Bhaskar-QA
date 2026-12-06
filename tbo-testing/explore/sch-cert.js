// Dashboard "View certificate" (recognition application detail) and My Applications actions – read-only; any download
// is cancelled (not kept).   node tbo-testing/explore/sch-cert.js
const { chromium } = require('@playwright/test');
const path = require('path');
const S = require('../tests/scheme-lib');
const OUT = process.env.OUTDIR || __dirname;
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  page.on('response', (r) => { const u = r.url(); if (u.includes('/api/') && !/notifications|connections\/me|programmes-panel|my-tasks|state-recognition|auth\/session/.test(u)) console.log('  resp', r.status(), r.request().method(), new URL(u).pathname, r.headers()['content-type'] || '', r.headers()['content-disposition'] || ''); });
  page.on('download', async (d) => { console.log('  DOWNLOAD', d.suggestedFilename(), d.url()); await d.cancel().catch(() => {}); });
  await page.goto(S.URL.apps); await S.settle(page, 2500);
  const html = await page.locator('main table, main [role=table], main').first().evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return c.innerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log('APPS HTML', S.mask(html).slice(0, 4000));
  await page.goto(S.URL.dash); await S.settle(page, 2500);
  const vc = page.getByRole('link', { name: 'View certificate' });
  console.log('View certificate href:', await vc.getAttribute('href'));
  await vc.click(); await S.settle(page, 3000);
  console.log('URL', page.url());
  console.log(S.mask((await page.locator('main').innerText()).replace(/\n{2,}/g, '\n')).slice(0, 2500));
  const links = await page.locator('main a, main button').evaluateAll((a) => a.map((x) => `${x.tagName}:${(x.innerText || x.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')}${x.getAttribute('href') ? '→' + x.getAttribute('href') : ''}${x.getAttribute('download') != null ? ' [download]' : ''}`).filter((s) => !/:$/.test(s)));
  console.log('LINKS', JSON.stringify(links).slice(0, 2000));
  await page.screenshot({ path: path.join(OUT, 'sch-cert.png'), fullPage: true });
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
