// Read-only: header controls (bell, language, search) and profile Edit dialogs (leftover org exploration account).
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
  const open = async () => { await page.goto(L.BASE + '/profile/dashboard'); await A.settle(page, 3000); await A.closeToasts(page); };
  await open();
  // bell
  let b0 = await A.bodyText(page);
  await page.getByRole('button', { name: 'Notifications' }).click(); await page.waitForTimeout(2500);
  console.log('BELL new:', L.newLines(b0, await A.bodyText(page)).join(' | ').slice(0, 900));
  console.log('dialogs:', await page.locator('[role=dialog]').count());
  await page.screenshot({ path: __dirname + '/bell-org.png' });
  // language
  await open();
  b0 = await A.bodyText(page);
  await page.getByRole('button', { name: 'Language' }).click(); await page.waitForTimeout(1000);
  console.log('LANG new:', L.newLines(b0, await A.bodyText(page)).join(' | ').slice(0, 600));
  console.log('LANG ctl:', await page.locator('[role=menu] *, [role=listbox] *').evaluateAll((a) => a.filter((e) => e.children.length === 0).map((e) => e.innerText).filter(Boolean).slice(0, 20)).catch(() => []));
  await page.screenshot({ path: __dirname + '/lang-org.png' });
  // search
  await open();
  const s = page.locator('header input[type=search]').first(); await s.fill('mentor'); await s.press('Enter'); await A.settle(page, 2500);
  console.log('SEARCH ->', page.url(), (await A.bodyText(page)).replace(/\n+/g, ' | ').slice(0, 400));
  // left menu destinations
  await open();
  const links = await page.locator('aside a, nav a').evaluateAll((a) => a.map((e) => [(e.innerText || '').replace(/\s+/g, ' ').trim(), e.getAttribute('href')]));
  console.log('NAV', JSON.stringify(links));
  for (const [name, href] of links) {
    if (!href || href === '#') continue;
    await page.goto(L.BASE + href); await A.settle(page, 2000);
    const t = await A.bodyText(page);
    console.log(`NAV ${name} -> ${page.url()} | h1="${(await page.locator('main h1, main h2').first().innerText().catch(() => '')).trim()}" | notfound=${/Page not found/i.test(t)} | err=${(t.match(/could not be loaded[^\n]*/) || [''])[0]}`);
  }
  // profile edit dialogs
  await page.goto(L.BASE + '/profile/sih-profile'); await A.settle(page, 3000);
  const edits = page.getByRole('button', { name: 'Edit', exact: true });
  const n = await edits.count(); console.log('EDIT buttons', n);
  for (let i = 0; i < n; i++) {
    await page.goto(L.BASE + '/profile/sih-profile'); await A.settle(page, 2500);
    await edits.nth(i).click(); await page.waitForTimeout(3000);
    const dlg = page.locator('[role=dialog]').last();
    console.log(`\n### EDIT #${i}`, (await dlg.innerText()).replace(/\n+/g, ' | ').slice(0, 1500));
    console.log((await dumpFields(dlg)).join('\n'));
    await page.screenshot({ path: __dirname + `/prof-org-edit-${i}.png` });
  }
  await b.close();
})();
