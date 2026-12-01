// Read-only: what happens when a PDF / 6 MB PNG is chosen as profile picture in Edit Profile > Contact Details.
// Writes are answered with HTTP 400 by the test (not aborted), so nothing is stored.
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: A.FILES.authDP });
  await A.guard(ctx);
  const page = await ctx.newPage();
  const log = [];
  page.on('pageerror', (e) => log.push('PAGEERROR ' + e.message.slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') log.push('console ' + m.text().slice(0, 160)); });
  await page.route('**/api/**', (r) => {
    const q = r.request();
    if (q.method() === 'GET') return r.continue();
    log.push(`WRITE ${q.method()} ${new URL(q.url()).pathname} (${(q.postDataBuffer() || Buffer.alloc(0)).length} bytes) → answered 400 by the test`);
    return r.fulfill({ status: 400, contentType: 'application/problem+json', body: '{"detail":"blocked by test","status":400}' });
  });
  for (const f of ['org-certificate.pdf', 'e2e-a-oversize-6MB.png']) {
    await page.goto(L.BASE + '/profile/sih-profile'); await A.settle(page, 3000); await A.closeToasts(page);
    await page.getByRole('button', { name: 'Edit', exact: true }).first().click(); await page.waitForTimeout(2000);
    const dlg = page.locator('[role=dialog]').last();
    await dlg.getByRole('tab', { name: 'Contact Details', exact: true }).click(); await page.waitForTimeout(1500);
    const inp = dlg.locator('input[type=file]').first();
    console.log('accept attr:', await inp.getAttribute('accept'));
    const n0 = log.length;
    await inp.setInputFiles(path.join(L.ROOT, 'fixtures', f)); await page.waitForTimeout(3000);
    const t = await A.bodyText(page);
    console.log(`\n== ${f}: crashed=${/Something went wrong/.test(t)}; toasts=${JSON.stringify(await A.toasts(page))}`);
    console.log('dialog text:', (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 500));
    console.log('events:', log.slice(n0).join('\n  '));
    await page.screenshot({ path: __dirname + `/pic-${f.split('.')[0]}.png` });
  }
  await b.close();
})();
