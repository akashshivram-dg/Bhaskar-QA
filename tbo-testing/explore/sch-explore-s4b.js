// Step 4: "Formed by splitting up or reconstruction" = Yes with everything else valid. The valid PDF upload is allowed,
// the draft save (PUT) is blocked – the answer Yes is never saved.   node tbo-testing/explore/sch-explore-s4b.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  const blocked = [];
  await page.route('**/api/**', (r) => { const q = r.request(); if (q.method() === 'GET' || (q.method() === 'POST' && q.url().includes('/scm/files'))) return r.continue(); blocked.push(q.method() + ' ' + new URL(q.url()).pathname); return r.abort(); });
  await S.openApply(page);
  console.log('at', await S.curHeading(page));
  await page.getByRole('radiogroup').getByRole('radio', { name: 'Yes' }).click();
  await page.getByRole('group', { name: /CA certificate/ }).locator('input[type=file]').setInputFiles(S.FILES.ca); await page.waitForTimeout(2500);
  await page.getByLabel(/^CA membership number/).fill('123456');
  const grpHtml = await page.getByRole('group', { name: /CA certificate/ }).evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return c.outerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log('CA group after upload:', grpHtml);
  const before = await page.locator('main').innerText();
  await S.F.save(page).click(); await page.waitForTimeout(2000);
  console.log('Yes + valid rest → msgs', JSON.stringify(L.newLines(before, await page.locator('main').innerText())), 'blocked', JSON.stringify(blocked), 'toasts', JSON.stringify(await page.locator('.Toastify__toast').allInnerTexts()));
  console.log('section text:', S.mask(await page.locator('main section').innerText()).replace(/\n+/g, ' | '));
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
