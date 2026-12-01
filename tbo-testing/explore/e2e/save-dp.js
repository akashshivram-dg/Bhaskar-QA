// Read-only: which messages keep the Edit Profile dialog open after "Save" (all writes answered by the test, nothing stored).
const { chromium } = require('@playwright/test');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: A.FILES.authDP });
  await A.guard(ctx);
  const page = await ctx.newPage();
  const writes = [];
  await page.route('**/api/**', (r) => {
    const q = r.request(); if (q.method() === 'GET') return r.continue();
    writes.push(`${q.method()} ${new URL(q.url()).pathname} body=${(q.postData() || '').slice(0, 300)}`);
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await page.goto(L.BASE + '/profile/sih-profile'); await A.settle(page, 3000);
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click(); await page.waitForTimeout(2500);
  const dlg = page.locator('[role=dialog]').last();
  await A.fld(dlg, /^Address line 1/).fill('204, Nariman Point Business Centre');
  await dlg.getByRole('button', { name: 'Save', exact: true }).click(); await page.waitForTimeout(3000);
  console.log('WRITES:\n ' + writes.join('\n '));
  const errs = await dlg.evaluate((root) => [...root.querySelectorAll('*')].filter((e) => e.children.length === 0 && /required|must|invalid/i.test(e.textContent) && e.getBoundingClientRect().width)
    .map((e) => { let n = e; let lab = null; for (let i = 0; i < 6 && n && !lab; i++) { n = n.parentElement; lab = n && n.querySelector('label'); } return `${e.textContent.trim()} <- ${lab ? lab.innerText.replace(/\s+/g, ' ').slice(0, 50) : '?'}`; }));
  console.log('VISIBLE ERRORS:', errs);
  const tabSel = await dlg.getByRole('tab').evaluateAll((a) => a.map((t) => `${t.innerText.trim()}${t.getAttribute('aria-selected') === 'true' ? ' [selected]' : ''}`));
  console.log('TABS:', tabSel.join(' | '), '| dialog open:', await dlg.isVisible());
  await page.screenshot({ path: __dirname + '/save-dp.png' });
  await b.close();
})();
