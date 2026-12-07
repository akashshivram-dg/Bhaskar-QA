// Does the SIT-only guard (scheme-lib guard) abort the document's redirect to SIT's S3 media bucket? (read-only)
//   node tbo-testing/explore/sch-adm-13.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ storageState: require('path').join(__dirname, '..', 'results', '.auth-sch-admin.json'), acceptDownloads: true });
  await S.guard(ctx);
  const ev = [];
  ctx.on('requestfailed', (r) => ev.push(`FAILED ${r.url().replace(/\?.*/, '').slice(0, 90)} ${r.failure() && r.failure().errorText}`));
  ctx.on('response', (r) => { if (/files\/|amazonaws/.test(r.url())) ev.push(`RESP ${r.status()} ${r.url().replace(/\?.*/, '').slice(0, 90)} ${r.headers()['content-type'] || ''}`); });
  const page = await ctx.newPage();
  page.on('download', (d) => ev.push(`DOWNLOAD ${d.suggestedFilename()}`));
  const href = '/admin/api/v1/scm/admin/80iac/applications/845fd397-63e2-40f6-9ad0-dbb9d5cea4ee/files/doc_c1cc87cc80ea469e80a080ff7217ce8c';
  await page.goto('https://sit.bhaskardev.in' + href).catch((e) => ev.push('GOTO ' + e.message.split('\n')[0].slice(0, 120)));
  await page.waitForTimeout(4000);
  ev.push('URL ' + page.url().replace(/\?.*/, '').slice(0, 100));
  console.log(ev.join('\n'));
  const dir = require('path').join(require('os').tmpdir());
  await browser.close();
})();
