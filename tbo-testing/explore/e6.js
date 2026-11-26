const { open, dump } = require('./step');
(async () => {
  const { browser, ctx, page } = await open();
  await page.goto('https://sit.bhaskardev.in/register/complete-profile?role=TradBizOwner');
  await page.waitForLoadState('networkidle');
  const txt = async () => (await page.locator('body').innerText());
  for (const name of ['Select type of stakeholder', 'Select stage of startup', 'Select sector of interest']) {
    const b = page.getByRole('button', { name });
    await b.click(); await page.waitForTimeout(500);
    const lb = page.locator('ul[role=listbox]:visible');
    console.log('###', name, ':', (await lb.innerText()).replace(/\n+/g, ' | ').slice(0, 900));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    console.log('  open after Esc:', await lb.count());
    await page.getByText('FUNCTIONAL DETAILS').click(); await page.waitForTimeout(300);
    console.log('  open after outside click:', await lb.count());
    if (await lb.count()) { await b.click(); }
  }
  // select 6 sectors of interest
  await page.getByRole('button', { name: 'Select sector of interest' }).click();
  const items = page.locator('ul[role=listbox]:visible button');
  for (let i = 0; i < 7; i++) await items.nth(i).click().catch(e => console.log('item', i, 'not clickable'));
  console.log('disabled items after picks:', await page.locator('ul[role=listbox]:visible button:disabled').count());
  console.log('SECTOR LABEL', await page.locator('button[aria-haspopup=listbox]').nth(0).innerText());
  await page.getByText('FUNCTIONAL DETAILS').click();
  let before = await txt();
  await page.getByRole('button', { name: 'Yes', exact: true }).first().click(); await page.waitForTimeout(800);
  console.log('### PROFESSIONAL YES ->', (await txt()).split('\n').filter(l => !before.includes(l)).join(' | '));
  before = await txt();
  await page.locator('select').last().selectOption({ label: 'Others' }); await page.waitForTimeout(800);
  console.log('### ROLE OTHERS ->', (await txt()).split('\n').filter(l => !before.includes(l)).join(' | '));
  await page.getByRole('button', { name: 'Select possible roles' }).click();
  await page.locator('ul[role=listbox]:visible button', { hasText: 'Others' }).click();
  await page.waitForTimeout(500);
  console.log('### POSSIBLE ROLE OTHERS ->', (await txt()).split('\n').filter(l => !before.includes(l)).join(' | '));
  await page.getByText('FUNCTIONAL DETAILS').click();
  await dump(page, '10_after_toggles');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
