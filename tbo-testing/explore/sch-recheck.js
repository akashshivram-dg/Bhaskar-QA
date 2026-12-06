// Re-check of the 80-IAC messages after the SIT update (EVERY non-GET request aborted; saved answers of the step under
// test removed in the browser only).   node tbo-testing/explore/sch-recheck.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;

(async () => {
  const browser = await chromium.launch();
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  const calls = await S.blockAll(page);
  const open = async (n, empty) => {
    const undo = empty ? await S.emptyStepRoute(page, n) : null;
    await S.openApply(page);
    if ((await S.currentStep(page)) !== n) { await S.F.stepper(page, n).click(); await S.stepReady(page, n).waitFor({ timeout: 15000 }); }
    if (undo) await undo();
    await page.waitForTimeout(500);
  };
  const save = async () => { const b = await page.locator('main').innerText(); calls.length = 0; await S.F.save(page).click(); await page.waitForTimeout(1300); return L.newLines(b, await page.locator('main').innerText()); };
  const tbl = (i) => page.locator('main section > div').filter({ has: page.locator('table') }).nth(i);
  const cell = (label, r) => tbl(0).getByLabel(`${label}, row ${r}`, { exact: true });
  // step 3 – other entities
  for (const v of ['', '-1', 'abc', '1000']) {
    await open(3, false);
    await cell('Director or partner elsewhere', 2).selectOption('YES');
    const inp = tbl(0).locator('tbody tr').nth(1).locator('input').last();
    console.log('row 2 last input aria-label:', await inp.getAttribute('aria-label'));
    await inp.fill(v);
    console.log(`S3 other entities ${JSON.stringify(v)} →`, JSON.stringify(await save()), JSON.stringify(calls));
  }
  await open(3, false);
  await cell('Director or partner elsewhere', 1).selectOption('NO');
  console.log('row 1 cells:', JSON.stringify(await tbl(0).locator('tbody tr').first().locator('td').allInnerTexts()));
  // step 3 – the hint texts
  console.log('S3 section text:', S.mask((await page.locator('main section').innerText()).replace(/\n+/g, ' | ')).slice(0, 900));
  // steps 4–7: empty messages and texts
  for (const n of [4, 5, 6, 7]) {
    await open(n, true);
    console.log(`\nS${n} text:`, S.mask((await page.locator('main section').first().innerText()).replace(/\n+/g, ' | ')).slice(0, 1600));
    if (n === 7) { await page.locator('main').getByRole('checkbox').check(); const b = await page.locator('main').innerText(); await S.F.submit(page).click(); await page.waitForTimeout(1300); console.log('S7 empty submit →', JSON.stringify(L.newLines(b, await page.locator('main').innerText())), JSON.stringify(calls)); }
    else console.log(`S${n} empty save →`, JSON.stringify(await save()), JSON.stringify(calls));
  }
  // step 4 formats, step 6 formats, step 7 formats (spot checks)
  await open(4, false); await page.getByLabel(/^CA membership number/).fill('12345'); console.log('S4 CA 12345 →', JSON.stringify(await save()));
  await open(4, false); await page.getByLabel(/^Earlier Section 56/).fill('@@@###'); console.log('S4 S56 @@@ →', JSON.stringify(await save()));
  await open(4, false); await page.locator('main fieldset').filter({ hasText: 'Formed by splitting up' }).getByRole('radio', { name: 'Yes', exact: true }).click(); console.log('S4 splitting Yes →', JSON.stringify(await save()), JSON.stringify(calls));
  await open(6, false); await page.locator('main section section').nth(0).getByLabel(/^Revenue \(INR\)/).fill('-100'); console.log('S6 revenue -100 →', JSON.stringify(await save()));
  await open(6, false); await page.locator('main section section').nth(0).getByLabel(/^Profit or loss \(INR\)/).fill('abc'); console.log('S6 P/L abc →', JSON.stringify(await save()));
  await open(6, false); await page.locator('main section section').nth(1).getByLabel(/^Revenue \(INR\)/).fill('2500000000'); console.log('S6 revenue 250 cr →', JSON.stringify(await save()), JSON.stringify(calls));
  await open(6, false); const g = page.locator('main section section').nth(0).getByRole('group', { name: /^Profit and loss account/ }); await g.getByRole('button', { name: /^Remove / }).click(); console.log('S6 only balance sheet →', JSON.stringify(await save()));
  await open(5, false); await page.locator('main fieldset').filter({ has: page.locator('legend', { hasText: 'Achievements and awards' }) }).getByRole('radio', { name: 'District', exact: true }).click(); console.log('S5 District no doc →', JSON.stringify(await save()));
  await open(1, false); await S.F.foi(page).fill('@@@###$$$%%%'); console.log('S1 FoI specials →', JSON.stringify(await save()), JSON.stringify(calls));
  await open(1, false); await S.F.website(page).fill('https://kaverirobotics'); console.log('S1 website no TLD →', JSON.stringify(await save()), JSON.stringify(calls));
  await open(1, true); console.log('S1 empty →', JSON.stringify(await save()));
  await open(2, true); console.log('S2 empty →', JSON.stringify(await save()));
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
