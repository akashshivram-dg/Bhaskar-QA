const { open, dump } = require('./step');
(async () => {
  const { browser, ctx, page } = await open();
  await page.goto('https://sit.bhaskardev.in/register/account-type');
  await page.getByText('Traditional Business Owner', { exact: true }).click();
  await dump(page, '03_tbo_selected');
  await page.getByRole('button', { name: /Save & Continue/ }).click();
  await dump(page, '04_contact_card');
  await ctx.storageState({ path: require('path').join(__dirname, 'state.json') });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
