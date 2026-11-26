const { open, dump } = require('./step');
(async () => {
  const { browser, ctx, page } = await open();
  await page.goto('https://sit.bhaskardev.in/register/complete-profile?role=TradBizOwner');
  await page.waitForLoadState('networkidle');
  const txt = async () => (await page.locator('body').innerText());
  let before = await txt();
  await page.getByRole('button', { name: /Save & Publish/ }).click(); await page.waitForTimeout(1500);
  let after = await txt();
  console.log('EMPTY-SUBMIT NEW TEXT:\n', after.split('\n').filter(l => !before.includes(l)).join('\n'));
  await page.screenshot({ path: __dirname + '/shots/08_empty_submit.png', fullPage: true });
  for (const name of ['Select sector of interest', 'Select possible roles', 'Select type of stakeholder', 'Select stage of startup']) {
    before = await txt();
    await page.getByRole('button', { name }).click(); await page.waitForTimeout(800);
    after = await txt();
    console.log('### POPUP', name, '\n', after.split('\n').filter(l => !before.includes(l)).join(' | '));
    const opts = await page.locator('[role=option],[role=menuitemcheckbox],[role=listbox] *,[cmdk-item]').allInnerTexts().catch(()=>[]);
    console.log('OPTS', opts.slice(0,40).join(' | '));
    console.log('HTML', (await page.evaluate(() => { const el = document.activeElement; return (el.closest('[role=dialog],[role=listbox],[data-radix-popper-content-wrapper]') || el.parentElement).outerHTML.slice(0, 1200); })));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  }
  before = await txt();
  await page.getByRole('button', { name: 'Yes', exact: true }).first().click(); await page.waitForTimeout(800);
  console.log('### PROFESSIONAL YES ->', (await txt()).split('\n').filter(l => !before.includes(l)).join(' | '));
  before = await txt();
  await page.locator('#_r_o_').selectOption({ label: 'Others' }).catch(e=>console.log(e.message)); await page.waitForTimeout(800);
  console.log('### ROLE OTHERS ->', (await txt()).split('\n').filter(l => !before.includes(l)).join(' | '));
  await dump(page, '09_after_toggles');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
