// Read-only: open each "Edit" dialog on /profile/sih-profile and dump its fields; then Privacy / Notification settings pages.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../../tests/lib');
const STATE = path.join(L.OUT, '.auth-e2e-a-explore.json');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
const dumpFields = (scope) => scope.evaluate((root) => [...root.querySelectorAll('input,select,textarea,button')].filter((e) => e.getBoundingClientRect().width).map((e) => {
  const lab = (e.id && document.querySelector(`label[for="${e.id}"]`)) || e.closest('label') || e.closest('div')?.querySelector('label');
  const opts = e.tagName === 'SELECT' ? ' opts=' + [...e.options].slice(0, 12).map((o) => o.text.trim()).join('/') + (e.options.length > 12 ? '…(' + e.options.length + ')' : '') : '';
  return [e.tagName, e.type || '', 'id=' + e.id, 'lab=' + (lab ? lab.innerText.replace(/\s+/g, ' ').slice(0, 70) : ''), 'val=' + String(e.value || '').slice(0, 40), 'ph=' + (e.placeholder || ''), 'ml=' + (e.maxLength > 0 ? e.maxLength : ''), e.disabled ? 'DISABLED' : '', e.readOnly ? 'RO' : '', e.getAttribute('aria-haspopup') ? 'POPUP' : '', 'txt=' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 40)].join(' | ') + opts;
}));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto(L.BASE + '/profile/sih-profile'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  const edits = page.getByRole('button', { name: 'Edit', exact: true });
  const n = await edits.count(); console.log('EDIT buttons', n);
  for (let i = 0; i < n; i++) {
    await page.goto(L.BASE + '/profile/sih-profile'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
    const sec = await edits.nth(i).evaluate((e) => (e.closest('section,div')?.querySelector('h2,h3')?.innerText || '').trim());
    await edits.nth(i).click(); await page.waitForTimeout(2500);
    const dlg = page.locator('[role=dialog]').last();
    const scope = (await dlg.count()) ? dlg : page.locator('main');
    console.log(`\n### EDIT #${i} (${sec}) dialog=${await dlg.count()} url=${page.url()}`);
    console.log((await scope.innerText()).replace(/\n+/g, ' | ').slice(0, 1500));
    console.log((await dumpFields(scope)).join('\n'));
    await page.screenshot({ path: __dirname + `/prof-edit-${i}.png`, fullPage: false });
  }
  for (const [name, re] of [['Privacy', /Privacy settings/], ['Notifications', /Notification settings/], ['Consents', /View consents/]]) {
    await page.goto(L.BASE + '/profile/manage-personas'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
    const l = page.getByRole('link', { name: re }).or(page.getByRole('button', { name: re })).first();
    await l.click(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
    console.log(`\n### ${name} url=${page.url()}`);
    console.log((await page.locator('main').innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 2500));
    console.log((await dumpFields(page.locator('main'))).slice(0, 60).join('\n'));
    await page.screenshot({ path: __dirname + `/settings-${name}.png`, fullPage: true });
  }
  await ctx.storageState({ path: STATE });
  await b.close();
})();
