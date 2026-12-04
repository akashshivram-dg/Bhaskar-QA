// Read-only exploration of the organisation onboarding screens for one stored account (nothing is saved).
// Usage: node retest/explore-org.js <accountId> <url-path>
const { chromium } = require('@playwright/test');
const R = require('./retest-lib');
(async () => {
  const [id, url] = process.argv.slice(2);
  const acc = R.accounts().find((u) => u.id === id);
  const b = await chromium.launch(); const { page, ctx, save } = await R.asAccount(b, acc);
  await page.goto(R.BASE + '/' + url.replace(/^\/+/, '')); await R.settle(page, 3000);
  const choose = process.argv[4];
  if (choose) { await page.getByRole('radio', { name: new RegExp('^' + choose) }).first().click(); await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForURL(/basic-information/, { timeout: 20000 }).catch(() => {}); await R.settle(page, 3000); }
  console.log('URL', page.url().replace(R.BASE, ''));
  const radios = await page.getByRole('radio').evaluateAll((rs) => rs.map((r) => (r.closest('label') || r.parentElement).innerText.split('\n')[0].trim()));
  if (radios.length) console.log('RADIOS', JSON.stringify(radios));
  const f = await page.evaluate(() => [...document.querySelectorAll('main label')].map((l) => {
    const box = l.closest('div'); const el = box && box.querySelector('input, select, textarea, button[aria-haspopup="listbox"]');
    return { label: l.innerText.replace(/\s+/g, ' ').trim().slice(0, 90), el: el ? `${el.tagName}${el.type ? ':' + el.type : ''}${el.disabled ? ' (locked)' : ''}${el.tagName === 'SELECT' ? ' [' + [...el.options].slice(0, 6).map((o) => o.text).join(' / ') + ']' : ''}` : '-' };
  }));
  for (const x of f) console.log(' -', x.label, '=>', x.el);
  console.log('BUTTONS', JSON.stringify(await page.locator('main button').allInnerTexts().then((a) => [...new Set(a.map((s) => s.trim()).filter((s) => s && s.length < 40))])));
  console.log('TEXT', (await page.locator('main').innerText()).slice(0, 500).replace(/\n+/g, ' | '));
  await save(); await b.close();
})();
