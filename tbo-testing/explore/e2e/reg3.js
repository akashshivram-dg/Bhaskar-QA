// Explore /register: when does Send OTP enable; account type; links; Google. No OTP requests.
const { chromium } = require('@playwright/test');
const box = (loc) => loc.locator('xpath=ancestor::div[.//label][1]');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const open = async () => { await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle'); };
  const eBtn = () => box(page.locator('#reg-email')).getByRole('button', { name: /Send OTP|Verify|Resend/ });
  const mBtn = () => box(page.locator('#reg-mobile')).getByRole('button', { name: /Send OTP|Verify|Resend/ });
  const st = async (t) => console.log(t, '| email btn enabled:', await eBtn().isEnabled().catch(() => 'n/a'), '| mobile btn enabled:', await mBtn().isEnabled().catch(() => 'n/a'),
    '| ind:', await page.getByRole('radio', { name: /Individual/ }).getAttribute('aria-checked'), '| org:', await page.getByRole('radio', { name: /Organisation/ }).getAttribute('aria-checked'));
  await open();
  await page.locator('#reg-email').fill('probe.x@example.com'); await page.locator('#reg-mobile').fill('9123456789'); await page.waitForTimeout(500);
  await st('A only email+mobile');
  await page.locator('#reg-first-name').fill('Rahul'); await page.locator('#reg-last-name').fill('Sharma'); await page.waitForTimeout(300);
  await st('B +names');
  await page.getByRole('radio', { name: /Individual/ }).click(); await page.waitForTimeout(300);
  await st('C +Individual clicked');
  console.log('email btn html', await eBtn().evaluate((e) => e.outerHTML.slice(0, 300)));
  await open();
  await page.getByRole('radio', { name: /Individual/ }).click(); await page.waitForTimeout(300);
  await page.locator('#reg-email').fill('probe.y@example.com'); await page.waitForTimeout(300);
  await st('D Individual + email only');
  await page.locator('#reg-email').blur(); await page.waitForTimeout(300); await st('D2 after blur');
  // focus states / title attributes on disabled button
  console.log('btn title', await eBtn().getAttribute('title'), await eBtn().getAttribute('aria-describedby'));
  const tips = await page.evaluate(() => [...document.querySelectorAll('[role=tooltip],[id*=hint],[id*=help]')].map((e) => e.id + ':' + e.innerText).join(' | '));
  console.log('tips', tips);
  // Organisation
  await page.getByRole('radio', { name: /Organisation/ }).click(); await page.waitForTimeout(400);
  console.log('ORG LABELS', (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).join(' || '));
  await st('E org');
  await page.getByRole('radio', { name: /Individual/ }).click(); await page.waitForTimeout(400);
  console.log('IND LABELS', (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).join(' || '), '| email kept=', await page.locator('#reg-email').inputValue());
  console.log('GOOGLE count', await page.getByText(/google/i).count(), await page.locator('img[alt*=oogle], [aria-label*=oogle]').count());
  // keyboard: arrow keys in radiogroup
  await page.getByRole('radio', { name: /Individual/ }).focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); await st('F after ArrowRight');
  // links
  const tc = page.getByRole('link', { name: /Terms & Conditions/ });
  const [pop] = await Promise.all([ctx.waitForEvent('page', { timeout: 6000 }).catch(() => null), tc.click()]);
  if (pop) { await pop.waitForLoadState('load').catch(() => {}); await pop.waitForTimeout(1500); console.log('T&C popup', pop.url(), await pop.title(), (await pop.locator('h1,h2').first().innerText().catch(() => '')).slice(0, 80)); await pop.close(); }
  else console.log('T&C no popup; page url', page.url());
  const pp = page.getByRole('link', { name: /Privacy Policy/ });
  const [pop2] = await Promise.all([ctx.waitForEvent('page', { timeout: 6000 }).catch(() => null), pp.click()]);
  if (pop2) { await pop2.waitForLoadState('load').catch(() => {}); await pop2.waitForTimeout(1500); console.log('PP popup', pop2.url(), await pop2.title(), (await pop2.locator('h1,h2').first().innerText().catch(() => '')).slice(0, 80)); await pop2.close(); }
  console.log('form still filled?', await page.locator('#reg-email').inputValue());
  await page.getByRole('button', { name: 'Log in' }).click(); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1500);
  console.log('LOGIN', page.url().slice(0, 150), await page.title());
  console.log((await page.locator('body').innerText()).slice(0, 1500));
  const dump = await page.evaluate(() => [...document.querySelectorAll('input,button,a')].filter((e) => e.getBoundingClientRect().width).map((e) => [e.tagName, e.type, e.id, e.name, e.getAttribute('aria-label') || '', (e.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 50), e.getAttribute('href') || ''].join(' | ')));
  console.log(dump.join('\n'));
  await page.screenshot({ path: __dirname + '/login1.png', fullPage: true });
  await b.close();
})();
