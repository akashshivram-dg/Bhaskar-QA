// Session renewal: the short session cookie (BHASKAR_SESSION, 15 min) is removed while the refresh cookie stays – as after
// 15 idle minutes. Which pages renew the session and which show an error? Writes blocked.   node tbo-testing/explore/sch-expiry.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const L = S.L;
(async () => {
  const browser = await chromium.launch();
  for (const target of [S.URL.apply, S.URL.status, S.URL.services, S.URL.dash]) {
    const { ctx, page } = await S.openSession(browser, S.ACC.main);
    await L.blockWrites(page);
    const cookies = (await ctx.cookies()).filter((c) => c.name !== 'BHASKAR_SESSION');
    await ctx.clearCookies(); await ctx.addCookies(cookies);
    const seen = [];
    page.on('response', (r) => { if (r.url().includes('/api/') && !/fonts|connections\/me/.test(r.url())) seen.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
    await page.goto(target); await S.settle(page, 4000);
    const body = (await page.locator('main').innerText().catch(() => '')).split('\n').filter((l) => /could not|session|log in|Try again/i.test(l));
    console.log(`\n${target}\n url ${page.url().replace(/\?.*/, '')}\n messages ${JSON.stringify(body)}\n heading ${await S.curHeading(page)}\n calls ${seen.slice(0, 12).join(' | ')}`);
    if (body.some((l) => /Try again/.test(l))) {
      await page.getByRole('button', { name: 'Try again' }).click(); await S.settle(page, 3000);
      console.log(' after Try again:', JSON.stringify((await page.locator('main').innerText()).split('\n').filter((l) => /could not|session|Try again/i.test(l))), '| heading', await S.curHeading(page));
      await page.reload(); await S.settle(page, 3000);
      console.log(' after reload:', JSON.stringify((await page.locator('main').innerText()).split('\n').filter((l) => /could not|session|Try again/i.test(l))), '| heading', await S.curHeading(page));
    }
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
