// Contact Card (organisation) field rules – writes blocked, nothing saved.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const { dump, print } = require('./orgdump');
const OUT = path.join(__dirname, 'shots');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const role = process.argv[2] || 'Startup';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || /fonts/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 400); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')} res: ${body}`);
  });
  const URL_CC = L.BASE + '/register/basic-information?role=' + role;
  await page.goto(URL_CC); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2500);
  const calls = await L.blockWrites(page);
  const lab = (re) => page.locator('label', { hasText: re }).first();
  const box = (re) => lab(re).locator('xpath=ancestor::div[.//select or .//input or .//button][1]');
  const boxText = async (re) => (await box(re).innerText().catch(() => '')).replace(/\n+/g, ' | ').replace(/YYYY \| 2026 \| .*1900/, 'YYYY..1900');
  const G = (re) => box(re).locator('input, select').first();
  const F = { year: /^Year of Incorporation/, pin: /^Pin \/ Zip code/, state: /^State/, district: /^District/, pan: /^PAN of the registered/, secEmail: /^Secondary Email ID/, secPhone: /^Secondary Phone Number/ };
  // 1. empty submit
  await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, 'org11_cc_empty_submit.png'), fullPage: true });
  for (const [k, re] of Object.entries(F)) console.log('EMPTY', k, '=>', await boxText(re));
  console.log('blocked calls after empty submit:', calls);
  console.log('toasts:', await page.locator('.Toastify__toast').allInnerTexts().catch(() => []));
  // 2. PIN variants
  for (const v of ['12345', '012345', '000000', 'abcdef', '1100a1', '999999', '110001', '560001']) {
    await G(F.pin).fill(''); await G(F.pin).pressSequentially(v); await G(F.pin).blur(); await page.waitForTimeout(2500);
    const st = await G(F.state).evaluate((s) => ({ v: s.value, t: s.options[s.selectedIndex] && s.options[s.selectedIndex].text, dis: s.disabled, n: s.options.length }));
    const di = await G(F.district).evaluate((s) => ({ v: s.value, dis: s.disabled, opts: [...s.options].map((o) => o.text).slice(0, 12) }));
    console.log('PIN', v, '=> value', await G(F.pin).inputValue(), '| state', JSON.stringify(st), '| district', JSON.stringify(di), '| pinbox:', await boxText(F.pin));
  }
  await page.screenshot({ path: path.join(OUT, 'org12_cc_pin.png'), fullPage: true });
  // 3. PAN variants
  for (const v of ['abcde1234f', 'ABCPE1234F', 'ABCCE1234F', 'AAACA1234A', 'ABCFE1234F', 'ABCTE1234F', 'ABCHE1234F', 'ABCGE1234F', 'ABCLE1234F', 'ABCJE1234F', 'ABCBE1234F', 'ABCXE1234F', 'ABCD1234F', 'ABCDE12345', '12345ABCDE', 'ABCCE1234FG', 'ABC E1234F', 'ABCC@1234F']) {
    await G(F.pan).fill(''); await G(F.pan).pressSequentially(v); await G(F.pan).blur(); await page.waitForTimeout(700);
    console.log('PAN', v, '=> value', await G(F.pan).inputValue(), '| box:', await boxText(F.pan));
  }
  // 4. primary email No
  await page.getByRole('button', { name: 'No', exact: true }).first().click(); await page.waitForTimeout(800);
  console.log('AFTER primary=No:', (await page.locator('main').innerText()).split('Is this your primary')[1]?.replace(/\n+/g, ' | ').slice(0, 500));
  await page.screenshot({ path: path.join(OUT, 'org13_cc_primary_no.png'), fullPage: true });
  print((await dump(page)).filter((o) => /Secondary|primary|Verify/i.test(o.label + (o.text || ''))));
  await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForTimeout(1200);
  console.log('AFTER submit with primary=No: secEmail box:', await boxText(F.secEmail));
  await page.getByRole('button', { name: 'Yes', exact: true }).first().click(); await page.waitForTimeout(500);
  // 5. secondary email / phone
  for (const v of ['abc', 'abc@x', 'qa.sec@example.com']) {
    await G(F.secEmail).fill(v); await G(F.secEmail).blur(); await page.waitForTimeout(500);
    console.log('SECEMAIL', v, '=> verify enabled', await box(F.secEmail).getByRole('button', { name: 'Verify' }).isEnabled().catch(() => 'n/a'), '| box:', await boxText(F.secEmail));
  }
  const me = await page.evaluate(() => fetch('/api/v1/me').then((r) => r.json()).catch(() => ({})));
  await G(F.secEmail).fill(me.email || ''); await G(F.secEmail).blur(); await page.waitForTimeout(500);
  console.log('SECEMAIL = primary => verify enabled', await box(F.secEmail).getByRole('button', { name: 'Verify' }).isEnabled().catch(() => 'n/a'), '| box:', await boxText(F.secEmail));
  await G(F.secEmail).fill('');
  for (const v of ['12345', '0123456789', '5123456789', 'ab98@', '9123456789', (me.mobile || {}).number || '']) {
    await G(F.secPhone).fill(''); await G(F.secPhone).pressSequentially(v); await G(F.secPhone).blur(); await page.waitForTimeout(500);
    console.log('SECPHONE', v, '=> value', await G(F.secPhone).inputValue(), '| verify enabled', await box(F.secPhone).getByRole('button', { name: 'Verify' }).isEnabled().catch(() => 'n/a'), '| box:', await boxText(F.secPhone));
  }
  // 6. visibility icons
  const icons = await page.evaluate(() => [...document.querySelectorAll('main [title], main [aria-label]')].map((e) => (e.getAttribute('title') || e.getAttribute('aria-label'))).filter(Boolean));
  console.log('icon titles:', [...new Set(icons)].join(', '));
  console.log('blocked calls total:', calls);
  console.log('\n=== API\n' + api.slice(0, 40).join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
