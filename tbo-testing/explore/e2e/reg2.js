// Explore /register (Individual): field rules and messages. No OTP requests.
const { PW: TEST_PW } = require('../../tests/lib'); // SIT test password – kept only in tests/lib.js
const { chromium } = require('@playwright/test');
const box = (loc) => loc.locator('xpath=ancestor::div[.//label][1]');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const open = async () => { await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle'); };
  await open();
  const types = await page.evaluate(() => [...document.querySelectorAll('button')].filter((e) => /Account for/.test(e.innerText)).map((e) => ({ txt: e.innerText.replace(/\s+/g, ' '), role: e.getAttribute('role'), attrs: [...e.attributes].map((a) => a.name + '=' + a.value).join(' ; '), parent: [...e.parentElement.attributes].map((a) => a.name + '=' + a.value).join(' ; ') })));
  console.log('TYPES', JSON.stringify(types, null, 1));
  const F = { first: '#reg-first-name', middle: '#reg-middle-name', last: '#reg-last-name', email: '#reg-email', mobile: '#reg-mobile', pw: '#reg-password', cpw: '#reg-confirm-password' };
  const msg = async (k) => (await box(page.locator(F[k])).innerText()).replace(/\s+/g, ' ');
  // empty blur
  for (const k of Object.keys(F)) { await page.locator(F[k]).click(); }
  await page.locator('h1').click();
  for (const k of Object.keys(F)) console.log('EMPTY-BLUR', k, '=>', await msg(k));
  const tryVal = async (k, v, how = 'fill') => {
    await open();
    if (how === 'type') await page.locator(F[k]).pressSequentially(v); else await page.locator(F[k]).fill(v);
    await page.locator(F[k]).blur(); await page.waitForTimeout(300);
    const val = await page.locator(F[k]).inputValue();
    console.log(`[${k}] ${how} ${JSON.stringify(v.length > 40 ? v.slice(0, 10) + '..x' + v.length : v)} -> value(${val.length})=${JSON.stringify(val.length > 40 ? val.slice(0, 10) + '..' : val)} | box: ${await msg(k)}`);
  };
  for (const k of ['first', 'middle', 'last']) {
    for (const v of ['A', 'Ab', '   ', 'Rahul123', 'Ra@hul#', '<script>alert(1)</script>', 'राहुल', "D'Souza", 'Anne-Marie', 'Mary Jane', '  Rahul  ', 'A'.repeat(60), 'A'.repeat(50), 'A'.repeat(51), 'A'.repeat(100), '123']) await tryVal(k, v, 'type');
  }
  for (const v of ['abc', 'abc@', 'abc@com', 'abc@@x.com', '@example.com', 'abc@example', 'a b@example.com', 'abc@example.com', 'ABC@EXAMPLE.COM', '  abc@example.com  ', 'a'.repeat(110) + '@example.com', 'a'.repeat(64) + '@example.com', 'abc.def+tag@example.co.in']) {
    await tryVal('email', v, 'fill');
    console.log('   send otp enabled:', await box(page.locator(F.email)).getByRole('button', { name: 'Send OTP' }).isEnabled().catch(() => 'n/a'));
  }
  for (const v of ['12345', '987654321', '0123456789', '5123456789', '98ab@#76c5', '98765432101', '6123456789', '9876543210', ' 9876543210']) {
    await tryVal('mobile', v, 'type');
    console.log('   send otp enabled:', await box(page.locator(F.mobile)).getByRole('button', { name: 'Send OTP' }).isEnabled().catch(() => 'n/a'));
  }
  for (const v of ['abc', 'abcdefgh', 'ABCDEFGH1', 'Abcdefgh1', 'Abc@1', 'abcdefg@1', 'Qa@Test 2026', 'Qa@Test2026abcdefXYZ', 'Qa@Te12', 'Qa@Tes12', 'Qa@Test2026abcde', 'Qa@Test2026abcdef', 'QA@TEST2026', 'qa@test2026']) await tryVal('pw', v, 'type');
  // confirm
  await open(); await page.locator(F.pw).fill(TEST_PW); await page.locator(F.cpw).fill((TEST_PW + '9')); await page.locator(F.cpw).blur(); await page.waitForTimeout(300);
  console.log('MISMATCH pw box:', await msg('pw'), '| cpw box:', await msg('cpw'));
  await page.locator(F.cpw).fill(TEST_PW); await page.locator(F.cpw).blur(); await page.waitForTimeout(300);
  console.log('MATCH pw box:', await msg('pw'), '| cpw box:', await msg('cpw'));
  // name in password
  await open(); await page.locator(F.first).fill('Rahul'); await page.locator(F.last).fill('Sharma'); await page.locator(F.email).fill('rsharma@example.com');
  for (const v of ['Rahul@2026x', 'Sharma#2026', 'Rsharma@2026', 'Kx@Mobile2026']) { await page.locator(F.pw).fill(v); await page.locator(F.cpw).fill(v); await page.locator(F.cpw).blur(); await page.waitForTimeout(300); console.log('NAME-IN-PW', v, '=>', await msg('pw')); }
  // show/hide
  const eyes = page.getByRole('button', { name: /Show password|Hide password/ });
  console.log('EYES', await eyes.count());
  await page.getByRole('button', { name: 'Show password' }).first().click(); await page.waitForTimeout(200);
  console.log('after show: pw type', await page.locator(F.pw).getAttribute('type'), 'cpw type', await page.locator(F.cpw).getAttribute('type'), 'labels', await page.getByRole('button', { name: /Show password|Hide password/ }).evaluateAll((a) => a.map((x) => x.getAttribute('aria-label'))));
  // checkbox
  const cb = page.locator('#signup-terms');
  await cb.check({ force: true }); console.log('terms checked', await cb.isChecked()); await cb.uncheck({ force: true }); console.log('terms unchecked', await cb.isChecked());
  // org switch
  await page.getByRole('button', { name: /Organisation/ }).first().click(); await page.waitForTimeout(400);
  console.log('ORG LABELS', (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).join(' || '));
  const types2 = await page.evaluate(() => [...document.querySelectorAll('button')].filter((e) => /Account for/.test(e.innerText)).map((e) => [...e.attributes].map((a) => a.name + '=' + a.value).join(' ; ')));
  console.log('TYPES after org click', types2);
  await page.getByRole('button', { name: /Individual/ }).first().click(); await page.waitForTimeout(400);
  console.log('IND LABELS', (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).join(' || '), 'first=', await page.locator(F.first).inputValue(), 'email=', await page.locator(F.email).inputValue());
  // google?
  console.log('GOOGLE count', await page.getByText(/google/i).count());
  await b.close();
})();
