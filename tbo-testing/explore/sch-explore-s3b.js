// Step 3 (Shareholding) field rules with every write blocked: share %, DIN / DPIN, name, other entities, totals.
//   node tbo-testing/explore/sch-explore-s3b.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  const writes = await L.blockWrites(page);
  const tbl = (i) => page.locator('main section > div').filter({ has: page.locator('table') }).nth(i);
  const cell = (t, label, r = 1) => tbl(t).getByLabel(`${label}, row ${r}`, { exact: true });
  const reset = async () => {
    await S.openApply(page);
    for (const t of [0, 1]) { await tbl(t).getByRole('button', { name: 'Add row' }).click(); }
    // valid rows in both tables
    for (const t of [0, 1]) {
      await cell(t, 'Holder type').selectOption('INDIVIDUAL'); await cell(t, 'Name').fill('Rohit Sharma'); await cell(t, 'DIN / DPIN').fill('08123456');
      await cell(t, 'Share %').fill('100'); await cell(t, 'Director or partner elsewhere').selectOption('NO');
    }
  };
  const tryCase = async (label, fn) => {
    await reset(); await fn();
    const before = await page.locator('main').innerText(); writes.length = 0;
    await S.F.save(page).click(); await page.waitForTimeout(1500);
    const n = await S.currentStep(page);
    console.log(JSON.stringify({ label, step: n, msgs: L.newLines(before, await page.locator('main').innerText()), writes: writes.slice(),
      vals: await tbl(0).locator('tbody input').evaluateAll((a) => a.map((x) => x.value)) }));
  };
  await tryCase('valid baseline', async () => {});
  await tryCase('share 150', async () => { await cell(0, 'Share %').fill('150'); });
  await tryCase('share -10', async () => { await cell(0, 'Share %').fill('-10'); });
  await tryCase('share abc', async () => { await cell(0, 'Share %').fill('abc'); });
  await tryCase('share 0', async () => { await cell(0, 'Share %').fill('0'); });
  await tryCase('share 99.999 total', async () => { await cell(0, 'Share %').fill('99.999'); });
  await tryCase('two rows 33.33+66.67', async () => { await tbl(0).getByRole('button', { name: 'Add row' }).click(); await cell(0, 'Share %').fill('33.33'); await cell(0, 'Holder type', 2).selectOption('ENTITY'); await cell(0, 'Name', 2).fill('Kaveri Holdings LLP'); await cell(0, 'Share %', 2).fill('66.67'); await cell(0, 'Director or partner elsewhere', 2).selectOption('NO'); });
  await tryCase('two rows 60+30 (90%)', async () => { await tbl(0).getByRole('button', { name: 'Add row' }).click(); await cell(0, 'Share %').fill('60'); await cell(0, 'Holder type', 2).selectOption('ENTITY'); await cell(0, 'Name', 2).fill('Kaveri Holdings LLP'); await cell(0, 'Share %', 2).fill('30'); await cell(0, 'Director or partner elsewhere', 2).selectOption('NO'); });
  await tryCase('DIN 1234', async () => { await cell(0, 'DIN / DPIN').fill('1234'); });
  await tryCase('DIN ABCDEFGH', async () => { await cell(0, 'DIN / DPIN').fill('ABCDEFGH'); });
  await tryCase('DIN empty for individual', async () => { await cell(0, 'DIN / DPIN').fill(''); });
  await tryCase('DIN 25 digits', async () => { await cell(0, 'DIN / DPIN').fill('1234567890123456789012345'); });
  await tryCase('name spaces', async () => { await cell(0, 'Name').fill('    '); });
  await tryCase('name @@@###', async () => { await cell(0, 'Name').fill('@@@###$$$'); });
  await tryCase('name digits', async () => { await cell(0, 'Name').fill('12345'); });
  await tryCase('name 1 char', async () => { await cell(0, 'Name').fill('R'); });
  await tryCase('name 200 chars', async () => { await cell(0, 'Name').fill('R'.repeat(200)); });
  await tryCase('director yes, others empty', async () => { await cell(0, 'Director or partner elsewhere').selectOption('YES'); });
  await tryCase('director yes, others -1', async () => { await cell(0, 'Director or partner elsewhere').selectOption('YES'); await cell(0, 'Number of other entities').fill('-1'); });
  await tryCase('director yes, others abc', async () => { await cell(0, 'Director or partner elsewhere').selectOption('YES'); await cell(0, 'Number of other entities').fill('abc'); });
  await tryCase('director yes, others 0', async () => { await cell(0, 'Director or partner elsewhere').selectOption('YES'); await cell(0, 'Number of other entities').fill('0'); });
  await tryCase('director yes, others 3', async () => { await cell(0, 'Director or partner elsewhere').selectOption('YES'); await cell(0, 'Number of other entities').fill('3'); });
  await tryCase('director yes, others 1000', async () => { await cell(0, 'Director or partner elsewhere').selectOption('YES'); await cell(0, 'Number of other entities').fill('1000'); });
  await tryCase('entity with DIN empty', async () => { await cell(0, 'Holder type').selectOption('ENTITY'); await cell(0, 'Name').fill('Kaveri Holdings LLP'); await cell(0, 'DIN / DPIN').fill(''); });
  await tryCase('duplicate holder (same name twice 50/50)', async () => { await tbl(0).getByRole('button', { name: 'Add row' }).click(); await cell(0, 'Share %').fill('50'); await cell(0, 'Holder type', 2).selectOption('INDIVIDUAL'); await cell(0, 'Name', 2).fill('Rohit Sharma'); await cell(0, 'DIN / DPIN', 2).fill('08123456'); await cell(0, 'Share %', 2).fill('50'); await cell(0, 'Director or partner elsewhere', 2).selectOption('NO'); });
  await tryCase('remove row → empty table', async () => { await tbl(0).getByRole('button', { name: 'Remove row 1' }).click(); });
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
