// Read-only: dump Contact Card and TBO Persona Details forms (MAIN_USER of the TBO suite; all writes aborted).
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
const STATE = path.join(L.OUT, '.auth-e2e-a-explore.json');
const dump = (scope) => scope.evaluate((root) => [...root.querySelectorAll('input,select,textarea,button[aria-haspopup],button')].filter((e) => e.getBoundingClientRect().width).map((e) => {
  let lab = (e.id && document.querySelector(`label[for="${e.id}"]`));
  if (!lab) { let n = e; for (let i = 0; i < 6 && n && !lab; i++) { n = n.parentElement; lab = n && n.querySelector('label'); } }
  const opts = e.tagName === 'SELECT' ? ' opts(' + e.options.length + ')=' + [...e.options].slice(0, 15).map((o) => o.text.trim()).join('/') : '';
  return [e.tagName, e.type || '', 'id=' + e.id, 'lab=' + (lab ? lab.innerText.replace(/\s+/g, ' ').slice(0, 80) : ''), 'val=' + String(e.value || '').slice(0, 30), 'ph=' + (e.placeholder || '').slice(0, 40), 'ml=' + (e.maxLength > 0 ? e.maxLength : ''), e.disabled ? 'DIS' : '', e.readOnly ? 'RO' : '', e.required ? 'REQ' : '', e.getAttribute('aria-haspopup') ? 'POPUP' : '', 'txt=' + (e.innerText || '').replace(/\s+/g, ' ').slice(0, 40)].join(' | ') + opts;
}));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  await A.guard(ctx);
  const page = await ctx.newPage();
  const blocked = [];
  await page.route('**/api/**', (r) => { if (r.request().method() === 'GET') return r.continue(); blocked.push(r.request().method() + ' ' + r.request().url()); return r.abort(); });
  for (const [name, url] of [['CC', L.URL_CONTACT], ['TBO', L.URL_TBO]]) {
    await page.goto(url); await A.settle(page, 3500);
    console.log(`\n===== ${name} ${page.url()}`);
    console.log((await page.locator('main').first().innerText().catch(() => A.bodyText(page))).replace(/\n+/g, ' | ').slice(0, 4000));
    console.log((await dump(page.locator('main').first())).join('\n'));
    await page.screenshot({ path: __dirname + `/onb-${name}.png`, fullPage: true });
    // multi-select options
    const ms = page.locator('button[aria-haspopup="listbox"]');
    for (let i = 0; i < await ms.count(); i++) {
      await ms.nth(i).scrollIntoViewIfNeeded(); await ms.nth(i).click(); await page.waitForTimeout(400);
      const opts = await page.locator('ul[role="listbox"]:visible').first().locator('button, li').allInnerTexts().catch(() => []);
      console.log(`MS#${i} (${(await ms.nth(i).innerText()).replace(/\s+/g, ' ').slice(0, 40)}):`, [...new Set(opts.map((s) => s.trim()).filter(Boolean))].join(' / '));
      if (await page.locator('ul[role="listbox"]:visible').count()) await ms.nth(i).click();
    }
    // empty submit
    const btn = page.getByRole('button', { name: /Save & Continue|Save & Publish/ }).first();
    const before = await A.bodyText(page);
    await btn.click().catch(() => {}); await page.waitForTimeout(2000);
    console.log('EMPTY SUBMIT new lines:', L.newLines(before, await A.bodyText(page)).join(' / ').slice(0, 2500));
    await page.screenshot({ path: __dirname + `/onb-${name}-empty.png`, fullPage: true });
  }
  console.log('blocked writes', blocked);
  await b.close();
})();
