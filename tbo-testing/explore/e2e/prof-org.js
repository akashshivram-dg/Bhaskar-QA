// Read-only: account menu, notifications, language, search and the Edit dialogs of /profile/sih-profile (leftover org exploration account).
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
const STATE = path.join(L.OUT, '.auth-e2e-a-orgexplore.json');
const dumpFields = (scope) => scope.evaluate((root) => [...root.querySelectorAll('input,select,textarea,button')].filter((e) => e.getBoundingClientRect().width).map((e) => {
  let lab = (e.id && document.querySelector(`label[for="${e.id}"]`)); if (!lab) { let n = e; for (let i = 0; i < 5 && n && !lab; i++) { n = n.parentElement; lab = n && n.querySelector('label'); } }
  const opts = e.tagName === 'SELECT' ? ' opts(' + e.options.length + ')=' + [...e.options].slice(0, 8).map((o) => o.text.trim()).join('/') : '';
  return [e.tagName, e.type || '', 'lab=' + (lab ? lab.innerText.replace(/\s+/g, ' ').slice(0, 60) : ''), 'val=' + String(e.value || '').slice(0, 30), 'ml=' + (e.maxLength > 0 ? e.maxLength : ''), e.disabled ? 'DIS' : '', e.getAttribute('aria-haspopup') ? 'POPUP' : '', 'txt=' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30)].join(' | ') + opts;
}));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  await A.guard(ctx);
  const page = await ctx.newPage();
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto(L.BASE + '/profile/dashboard'); await A.settle(page, 3000); await A.closeToasts(page);
  await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(800);
  console.log('ACCOUNT MENU:', (await page.getByRole('menu').first().innerText().catch(() => '')).replace(/\n+/g, ' | '));
  console.log(await page.getByRole('menu').first().locator('a, button, [role=menuitem]').evaluateAll((a) => a.map((e) => (e.innerText || '').trim() + ' -> ' + (e.getAttribute('href') || e.tagName))).catch(() => []));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Notifications' }).click(); await page.waitForTimeout(2000);
  console.log('BELL:', (await page.getByRole('dialog').first().innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 600));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const lb0 = await A.bodyText(page); await page.locator('header button[aria-label="Language"]').click({ force: true }); await page.waitForTimeout(800); console.log('LANG new:', L.newLines(lb0, await A.bodyText(page)).join(' | '));
  console.log('LANG:', (await A.bodyText(page)).match(/English[^\n]*|हिन्दी[^\n]*|Hindi[^\n]*/g));
  console.log('LANG items', await page.locator('[role=menu] [role=menuitem], [role=menu] button, [role=listbox] [role=option]').allInnerTexts().catch(() => []));
  await page.keyboard.press('Escape');
  const s = page.locator('header input[type=search]'); await s.fill('mentor'); await s.press('Enter'); await A.settle(page, 2500);
  console.log('SEARCH ->', page.url(), (await A.bodyText(page)).replace(/\n+/g, ' | ').slice(0, 500));
  await page.goto(L.BASE + '/profile/sih-profile'); await A.settle(page, 3000);
  const edits = page.getByRole('button', { name: 'Edit', exact: true });
  const n = await edits.count(); console.log('EDIT buttons', n);
  for (let i = 0; i < n; i++) {
    await page.goto(L.BASE + '/profile/sih-profile'); await A.settle(page, 2500);
    await edits.nth(i).click(); await page.waitForTimeout(3000);
    const dlg = page.locator('[role=dialog]').last();
    console.log(`\n### EDIT #${i}`, (await dlg.innerText()).replace(/\n+/g, ' | ').slice(0, 1200));
    console.log((await dumpFields(dlg)).join('\n'));
    await page.screenshot({ path: __dirname + `/prof-org-edit-${i}.png` });
  }
  await b.close();
})();
