// Step 6 (Accounts and returns) amount rules with every write blocked.   node tbo-testing/explore/sch-explore-s6.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  const writes = await L.blockWrites(page);
  await S.openApply(page);
  console.log('at', await S.curHeading(page));
  const fy = (i) => page.locator('main section section').nth(i);
  const rev = (i) => fy(i).getByLabel(/^Revenue \(INR\)/);
  const pl = (i) => fy(i).getByLabel(/^Profit or loss \(INR\)/);
  let before = await page.locator('main').innerText();
  await S.F.save(page).click(); await page.waitForTimeout(1500);
  console.log('EMPTY →', JSON.stringify(L.newLines(before, await page.locator('main').innerText())), 'writes', JSON.stringify(writes));
  const tryVals = async (label, r0, p0) => {
    await rev(0).fill(r0); await pl(0).fill(p0); await rev(1).fill('1500000'); await pl(1).fill('-250000');
    before = await page.locator('main').innerText(); writes.length = 0;
    await S.F.save(page).click(); await page.waitForTimeout(1200);
    const msgs0 = (await fy(0).innerText()).split('\n').filter((l) => /enter|must|only|up to|between|number|digits|amount|less|more|cannot|valid/i.test(l));
    console.log(JSON.stringify({ label, kept: [await rev(0).inputValue(), await pl(0).inputValue()], fy0msgs: msgs0, newMsgs: L.newLines(before, await page.locator('main').innerText()), writes: writes.slice() }));
  };
  await tryVals('valid 0 / -50000', '0', '-50000');
  await tryVals('rev -100', '-100', '0');
  await tryVals('rev abc', 'abc', '0');
  await tryVals('rev 1,00,000', '1,00,000', '0');
  await tryVals('rev 12.345', '12.345', '0');
  await tryVals('rev 12.34', '12.34', '0');
  await tryVals('rev 1e5', '1e5', '0');
  await tryVals('rev 999999999999999', '999999999999999', '0');
  await tryVals('rev 2500000000 (250 cr)', '2500000000', '0');
  await tryVals('pl abc', '100000', 'abc');
  await tryVals('pl -12.345', '100000', '-12.345');
  await tryVals('profit > revenue', '100000', '500000');
  await tryVals('rev spaces', '   ', '0');
  await tryVals('rev +100', '+100', '0');
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
