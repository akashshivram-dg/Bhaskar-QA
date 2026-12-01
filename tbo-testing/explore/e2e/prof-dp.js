// Read-only: Edit Profile dialog of the dashboard user (all writes aborted): tabs, chip attributes, TBO tab, view page labels.
const { chromium } = require('@playwright/test');
const L = require('../../tests/lib');
const A = require('../../tests/e2e-a-lib');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: A.FILES.authDP });
  await A.guard(ctx);
  const page = await ctx.newPage();
  await page.route('**/api/**', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.goto(L.BASE + '/profile/sih-profile'); await A.settle(page, 3500); await A.closeToasts(page);
  console.log('VIEW:', (await A.bodyText(page)).replace(/\n+/g, ' | ').slice(0, 3000));
  console.log('EDIT buttons:', await page.getByRole('button', { name: 'Edit', exact: true }).count());
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click(); await page.waitForTimeout(3000);
  const dlg = page.locator('[role=dialog]').last();
  const tabs = await dlg.locator('button').allInnerTexts();
  console.log('DIALOG buttons (first 12):', tabs.slice(0, 12).map((s) => s.trim()).join(' | '));
  for (const tab of ['Basic Information', 'Functional Details', 'Contact Details', 'Traditional Business Owner', 'Individual Investor']) {
    const tb = dlg.locator('button, [role=tab]').filter({ hasText: new RegExp('^\\s*' + tab + '\\s*$') }).first(); console.log('tab role', await tb.getAttribute('role').catch(() => 'none'));
    if (!(await tb.count())) { console.log('no tab', tab); continue; }
    await tb.click(); await page.waitForTimeout(2000);
    const info = await dlg.evaluate((root) => {
      const out = [];
      for (const e of root.querySelectorAll('input,select,textarea,button')) {
        if (!e.getBoundingClientRect().width) continue;
        let lab = (e.id && document.querySelector(`label[for="${e.id}"]`)); if (!lab) { let n = e; for (let i = 0; i < 5 && n && !lab; i++) { n = n.parentElement; lab = n && n.querySelector('label'); } }
        const l = lab ? lab.innerText.replace(/\s+/g, ' ').slice(0, 45) : '';
        const v = e.tagName === 'SELECT' ? (e.selectedOptions[0] ? e.selectedOptions[0].text : '') : (e.type === 'radio' || e.type === 'checkbox') ? String(e.checked) : String(e.value || '').slice(0, 40);
        const ap = e.getAttribute('aria-pressed'); const ac = e.getAttribute('aria-checked');
        out.push([e.tagName, e.type || '', l, 'v=' + v, ap !== null ? 'pressed=' + ap : '', ac !== null ? 'checked=' + ac : '', e.disabled ? 'DIS' : '', e.getAttribute('maxlength') ? 'ml=' + e.getAttribute('maxlength') : '', e.tagName === 'BUTTON' ? 'txt=' + e.innerText.trim().slice(0, 30) : ''].filter(Boolean).join(' | '));
      }
      return out;
    });
    const chips = info.filter((x) => /pressed=/.test(x));
    console.log(`\n### TAB ${tab}: ${info.length} controls; chips with aria-pressed: ${chips.length}; pressed=true: ${chips.filter((c) => /pressed=true/.test(c)).map((c) => (c.match(/txt=(.*)$/) || [])[1]).join(', ')}`);
    console.log(info.filter((x) => !/pressed=false/.test(x)).join('\n'));
    await page.screenshot({ path: __dirname + `/dp-tab-${tab.split(' ')[0]}.png` });
  }
  await b.close();
})();
