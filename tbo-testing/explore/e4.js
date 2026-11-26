const { open, dump } = require('./step');
(async () => {
  const { browser, ctx, page } = await open();
  await page.goto('https://sit.bhaskardev.in/register/complete-profile?role=TradBizOwner');
  await dump(page, '07_tbo_persona');
  await ctx.storageState({ path: require('path').join(__dirname, 'state.json') });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
