// Step 4 (Declarations and CA certificate) rules with every write blocked.   node tbo-testing/explore/sch-explore-s4.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  const writes = await L.blockWrites(page);
  const yes = () => page.getByRole('radiogroup').getByRole('radio', { name: 'Yes' });
  const no = () => page.getByRole('radiogroup').getByRole('radio', { name: 'No' });
  const ca = () => page.getByLabel(/^CA membership number/);
  const s56 = () => page.getByLabel(/^Earlier Section 56 certificate number/);
  const save = async (label) => {
    const before = await page.locator('main').innerText(); writes.length = 0;
    await S.F.save(page).click(); await page.waitForTimeout(1500);
    console.log(JSON.stringify({ label, step: await S.currentStep(page), msgs: L.newLines(before, await page.locator('main').innerText()), writes: writes.slice(), ca: await ca().inputValue().catch(() => '?'), s56: await s56().inputValue().catch(() => '?') }));
  };
  await S.openApply(page);
  console.log('at', await S.curHeading(page));
  await save('empty');
  await yes().click(); await page.waitForTimeout(800);
  console.log('after Yes, new text:', JSON.stringify(L.newLines('', await page.locator('main section').innerText()).slice(-6)));
  await save('Yes, rest empty');
  await no().click(); await page.waitForTimeout(500);
  for (const v of ['12345', 'abcdef', '12a456', '000000', '1234567', ' 12345', '123456']) { await ca().fill(v); await save(`CA ${JSON.stringify(v)}`); }
  for (const v of ['@@@###$$$', 'S56/TEST-001', ' ', 'x'.repeat(70), '<b>x</b>']) { await s56().fill(v); await save(`S56 ${JSON.stringify(v.length > 20 ? v.slice(0, 10) + '…' + v.length : v)}`); }
  // CA certificate upload negatives
  const g = page.getByRole('group', { name: /CA certificate/ });
  for (const [name, f] of [['wrong type', S.tmpFile('ca-wrong.txt', 'TEST ONLY')], ['jpg', S.FILES.jpg], ['6MB', S.bigPdf(6 * 1024 * 1024, 'ca-6MB.pdf')], ['empty', S.tmpFile('ca-empty.pdf', Buffer.alloc(0))]]) {
    const before = await page.locator('main').innerText(); writes.length = 0;
    await g.locator('input[type=file]').setInputFiles(f); await page.waitForTimeout(1200);
    console.log(JSON.stringify({ upload: name, msgs: L.newLines(before, await page.locator('main').innerText()), writes: writes.slice() }));
  }
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
