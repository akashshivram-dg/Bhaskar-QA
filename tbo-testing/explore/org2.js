// Field-level behaviour of the Organisation sign-up form (no OTP requested, nothing submitted).
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const BASE = 'https://sit.bhaskardev.in';
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const open = async () => {
    await page.goto(BASE + '/register'); await page.waitForLoadState('networkidle');
    await page.getByRole('radio', { name: /Organisation/ }).click(); await page.waitForTimeout(300);
  };
  const F = {
    org: () => page.locator('#reg-entity-name'), email: () => page.locator('#reg-email'), phone: () => page.locator('#reg-mobile'),
    pw: () => page.locator('#reg-password'), cpw: () => page.locator('#reg-confirm-password'),
    eV: () => page.locator('form').getByRole('button', { name: 'Verify' }).first(), pV: () => page.locator('form').getByRole('button', { name: 'Verify' }).last(),
    submit: () => page.getByRole('button', { name: /Create Your BHASKAR Account/ }),
  };
  const box = (loc) => loc.locator('xpath=ancestor::div[.//label][1]');
  const boxText = async (loc) => (await box(loc).innerText().catch(() => '')).replace(/\n+/g, ' | ');

  await open();
  // 1. touch & leave each field empty
  for (const k of ['org', 'email', 'phone', 'pw', 'cpw']) { await F[k]().click(); await F[k]().blur(); }
  await page.waitForTimeout(500);
  for (const k of ['org', 'email', 'phone', 'pw', 'cpw']) console.log('EMPTY-BLUR', k, '=>', await boxText(F[k]()));
  await page.screenshot({ path: path.join(OUT, 'org03_empty_blur.png'), fullPage: true });

  // 2. org name variants
  const orgVals = ['A', 'Acme Pvt Ltd', '   ', '  Acme Labs  ', 'Acme@#$%Labs!', '12345', 'अक्मे लैब्स', '<script>alert(1)</script>', "O'Neil & Sons (India) Pvt. Ltd.", 'X'.repeat(300)];
  for (const v of orgVals) {
    await open();
    await F.org().fill(v); await F.org().blur(); await page.waitForTimeout(300);
    const val = await F.org().inputValue();
    console.log('ORG', JSON.stringify(v.length > 40 ? v.slice(0, 20) + '…(' + v.length + ')' : v), '=> value len', val.length, JSON.stringify(val.slice(0, 40)), '| box:', await boxText(F.org()));
  }
  // typed char-by-char
  await open(); await F.org().pressSequentially('Acme<>{}123'); await F.org().blur();
  console.log('ORG typed', await F.org().inputValue(), '|', await boxText(F.org()));

  // 3. email
  for (const v of ['abc', 'abc@', 'abc@com', 'abc@@x.com', '@example.com', 'a b@example.com', 'qa.org@example.com', 'QA.ORG@EXAMPLE.COM', 'x'.repeat(250) + '@example.com']) {
    await open(); await F.email().fill(v); await F.email().blur(); await page.waitForTimeout(300);
    console.log('EMAIL', JSON.stringify(v.slice(0, 40)), '=> verify enabled', await F.eV().isEnabled(), '| len', (await F.email().inputValue()).length, '| box:', await boxText(F.email()));
  }
  // 4. phone
  for (const v of ['12345', '987654321', '0123456789', '5123456789', '6123456789', '9876543210', '98ab@#76c5', '98765432101']) {
    await open(); await F.phone().pressSequentially(v); await F.phone().blur(); await page.waitForTimeout(300);
    console.log('PHONE', v, '=> value', await F.phone().inputValue(), '| verify enabled', await F.pV().isEnabled(), '| box:', await boxText(F.phone()));
  }
  // 5. password
  for (const v of ['abc', 'abcdefgh', 'ABCDEFGH1', 'Abcdefgh1', 'Abc@1', 'Qa@Test 2026', 'Abcdefg@1', 'Qa@Test2026abcdefXYZ']) {
    await open(); await F.pw().pressSequentially(v); await F.pw().blur(); await page.waitForTimeout(300);
    console.log('PW', JSON.stringify(v), '=> len', (await F.pw().inputValue()).length, '| box:', await boxText(F.pw()));
  }
  // 6. confirm mismatch / match
  await open(); await F.pw().fill('Abcdefg@1'); await F.cpw().fill('Abcdefg@2'); await F.cpw().blur(); await page.waitForTimeout(300);
  console.log('CPW mismatch box:', await boxText(F.cpw()));
  await F.cpw().fill('Abcdefg@1'); await F.cpw().blur(); await page.waitForTimeout(300);
  console.log('CPW match box:', await boxText(F.cpw()));
  // show/hide
  await page.getByRole('button', { name: 'Show password' }).first().click();
  console.log('PW type after show:', await F.pw().getAttribute('type'), '| button labels now:', (await page.locator('form button[aria-label]').evaluateAll((a) => a.map((b) => b.getAttribute('aria-label')))).join(','));
  await page.locator('form button[aria-label]').first().click();
  console.log('PW type after hide:', await F.pw().getAttribute('type'));
  // 7. switch type keeps data?
  await open(); await F.org().fill('Acme Labs'); await F.email().fill('keep.me@example.com');
  await page.getByRole('radio', { name: /Individual/ }).click(); await page.waitForTimeout(300);
  console.log('SWITCH to Individual labels:', (await page.locator('form label').allTextContents()).join(' | '), '| email kept:', await F.email().inputValue());
  await page.getByRole('radio', { name: /Organisation/ }).click(); await page.waitForTimeout(300);
  console.log('SWITCH back org name kept:', JSON.stringify(await F.org().inputValue()), '| email:', await F.email().inputValue());
  // keyboard on radios
  const r1 = page.getByRole('radio', { name: /Individual/ }); const r2 = page.getByRole('radio', { name: /Organisation/ });
  console.log('aria-checked ind/org:', await r1.getAttribute('aria-checked'), await r2.getAttribute('aria-checked'));
  // 8. T&C link
  const link = page.getByRole('link', { name: 'Terms & Conditions' });
  console.log('T&C href', await link.getAttribute('href'), 'target', await link.getAttribute('target'));
  // all text of form with everything filled except OTPs
  await open(); await F.org().fill('Acme Labs'); await F.email().fill('qa.x@example.com'); await F.phone().fill('9876543210'); await F.pw().fill('Abcdefg@1'); await F.cpw().fill('Abcdefg@1');
  await page.locator('form input[type="checkbox"]').check({ force: true });
  console.log('ALL FILLED (no OTP) submit disabled:', await F.submit().isDisabled());
  await page.screenshot({ path: path.join(OUT, 'org04_filled_no_otp.png'), fullPage: true });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
