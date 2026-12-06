// Step 7 (Signature and self-certification) with EVERY non-GET request to SIT aborted (nothing can be saved or
// submitted): Submit state, empty / invalid fields, self-certification.   node tbo-testing/explore/sch-explore-s7.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;
(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await L.blockWrites(page); // second safety layer
  const calls = await S.blockAll(page);
  await S.openApply(page);
  console.log('at', await S.curHeading(page));
  const nm = page.getByLabel(/^Name of authorised signatory/); const dg = page.getByLabel(/^Designation/); const pl = page.getByLabel(/^Place/);
  const dt = page.getByLabel(/^Date/); const cb = page.getByRole('checkbox');
  const sub = S.F.submit(page);
  console.log('date:', await dt.inputValue(), 'readonly:', await dt.getAttribute('readonly'), '| submit disabled:', await sub.isDisabled(), '| checkbox:', await cb.isChecked());
  const st = async (label) => console.log(label, '→ submit disabled:', await sub.isDisabled());
  await nm.fill('Rohit Sharma'); await dg.fill('Director'); await pl.fill('Bengaluru'); await st('fields filled, no tick');
  await cb.check(); await st('ticked');
  await nm.fill(''); await dg.fill(''); await pl.fill(''); await st('ticked, fields empty');
  const tryIt = async (label, n, d, p, tick = true) => {
    await nm.fill(n); await dg.fill(d); await pl.fill(p); if (tick) await cb.check(); else await cb.uncheck();
    const before = await page.locator('main').innerText(); calls.length = 0;
    const dis = await sub.isDisabled();
    if (!dis) { await sub.click(); await page.waitForTimeout(1500); }
    console.log(JSON.stringify({ label, disabled: dis, step: await S.currentStep(page), msgs: L.newLines(before, await page.locator('main').innerText()), aborted: calls.slice() }));
    if ((await S.currentStep(page)) !== 7) { console.log('moved to another step:', await S.curHeading(page)); }
  };
  await tryIt('all empty, ticked', '', '', '');
  await tryIt('name digits', 'Rohit 123', 'Director', 'Bengaluru');
  await tryIt('name special', '@@@###', 'Director', 'Bengaluru');
  await tryIt('name 1 char', 'R', 'Director', 'Bengaluru');
  await tryIt('name dots ok', 'R. K. Sharma', 'Director', 'Bengaluru');
  await tryIt('designation special', 'Rohit Sharma', '@@@', 'Bengaluru');
  await tryIt('designation hyphen', 'Rohit Sharma', 'Co-Founder', 'Bengaluru');
  await tryIt('place digits', 'Rohit Sharma', 'Director', 'Bengaluru 560001');
  await tryIt('place spaces', 'Rohit Sharma', 'Director', '     ');
  await tryIt('name spaces', '     ', 'Director', 'Bengaluru');
  await tryIt('name 120 chars', 'R'.repeat(120), 'Director', 'Bengaluru');
  await tryIt('valid, not ticked', 'Rohit Sharma', 'Director', 'Bengaluru', false);
  await tryIt('valid ticked (submit aborted)', 'Rohit Sharma', 'Director', 'Bengaluru');
  console.log('aborted calls overall:', JSON.stringify(calls));
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
