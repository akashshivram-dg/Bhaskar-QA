// Step 4 (Startup) entity fields: CIN / LLPIN / GSTIN / date rules and empty Save & Publish. Writes blocked.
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
    if (!r.url().includes('/api/') || /fonts|reference\/states|reference\/(sectors|countries)/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 500); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')} res: ${body}`);
  });
  await page.goto(L.BASE + '/register/complete-profile?role=' + role); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  const calls = await L.blockWrites(page);
  const lab = (re) => page.locator('label', { hasText: re }).first();
  const box = (re) => lab(re).locator('xpath=ancestor::div[.//select or .//input or .//textarea or .//button][1]');
  const boxText = async (re) => (await box(re).innerText().catch(() => '')).replace(/\n+/g, ' | ');
  const G = (re) => box(re).locator('input, select, textarea').first();
  // 1. empty Save & Publish
  await page.getByRole('button', { name: /Save & Publish/ }).click(); await page.waitForTimeout(2000);
  const errs = (await page.locator('main').innerText()).split('\n').filter((l) => /required|invalid|must|please (select|enter)|at least/i.test(l) && l.length < 160);
  console.log('EMPTY SUBMIT messages:', JSON.stringify([...new Set(errs)]));
  console.log('toasts:', await page.locator('.Toastify__toast').allInnerTexts().catch(() => []));
  console.log('blocked calls after empty submit:', calls.splice(0));
  await page.screenshot({ path: path.join(OUT, 'org17_step4_empty_submit.png'), fullPage: true });
  // 2. CIN rules for Private Limited Company
  await G(/^Type of entity/).selectOption({ label: 'Private Limited Company' }); await page.waitForTimeout(600);
  const cin = () => G(/^CIN of the registered/);
  console.log('CIN control:', JSON.stringify((await dump(page)).find((o) => /^CIN of/.test(o.label))));
  for (const v of ['U72900DL2020PTC123456', 'u72900dl2020ptc123456', 'U72900DL2020PTC12345', 'U72900DL2020PTC1234567', '172900DL2020PTC123456', 'U7290XDL2020PTC123456', 'U72900D12020PTC123456', 'U72900DL2020XYZ123456', 'U72900DL2020PLC654321', 'L17110MH1973PLC019786X', 'AAB-1234', 'U72900 DL2020PTC12345', 'U72900DL2020PTC@23456']) {
    await cin().fill(''); await cin().pressSequentially(v); await cin().blur(); await page.waitForTimeout(2500);
    const legal = await G(/^Legal name of organisation/).evaluate((e) => ({ v: e.value, ro: e.readOnly, dis: e.disabled }));
    const date = await G(/^Date of incorporation/).evaluate((e) => ({ v: e.value, ro: e.readOnly, dis: e.disabled }));
    const addr = await G(/^Registered address/).evaluate((e) => ({ v: e.value.slice(0, 40), ro: e.readOnly, dis: e.disabled }));
    console.log('CIN', v, '=> value', await cin().inputValue(), '| box:', await boxText(/^CIN of the registered/), '| legal', JSON.stringify(legal), '| date', JSON.stringify(date), '| addr', JSON.stringify(addr));
  }
  await page.screenshot({ path: path.join(OUT, 'org18_cin.png'), fullPage: false });
  // 3. LLP
  await G(/^Type of entity/).selectOption({ label: 'LLP' }); await page.waitForTimeout(600);
  console.log('LLP labels:', (await page.locator('label').allInnerTexts()).filter((l) => /CIN|LLPIN/i.test(l)));
  for (const v of ['AAB-1234', 'AAB1234', 'U72900DL2020PTC123456', 'AA-12345']) {
    await cin().fill(''); await cin().pressSequentially(v); await cin().blur(); await page.waitForTimeout(2000);
    console.log('LLP id', v, '=> value', await cin().inputValue(), '| box:', await boxText(/^CIN of the registered|^LLPIN/));
  }
  // 4. GSTIN
  for (const v of ['07AAACA1234A1Z5', '07ABCDE1234F1Z5', '07AAACA1234A1Z', 'ABCDEFGHIJKLMNO', '07aaaca1234a1z5', '99AAACA1234A1Z5', '07AAACA1234A1Z55']) {
    await G(/^GSTIN/).fill(''); await G(/^GSTIN/).pressSequentially(v); await G(/^GSTIN/).blur(); await page.waitForTimeout(1200);
    console.log('GSTIN', v, '=> value', await G(/^GSTIN/).inputValue(), '| box:', await boxText(/^GSTIN/));
  }
  // 5. Date of incorporation
  for (const v of ['2030-01-01', '1899-12-31', '2019-05-10', '2020-05-10']) {
    await G(/^Date of incorporation/).fill(v); await G(/^Date of incorporation/).blur(); await page.waitForTimeout(600);
    console.log('DATE', v, '=> box:', await boxText(/^Date of incorporation/), '| min/max', await G(/^Date of incorporation/).evaluate((e) => e.min + ' / ' + e.max));
  }
  // 6. Legal name / registered address limits
  await G(/^Legal name of organisation/).fill('X'.repeat(400)); console.log('legal name len', (await G(/^Legal name of organisation/).inputValue()).length, '| box:', await boxText(/^Legal name of organisation/));
  await G(/^Registered address/).fill('Y'.repeat(1200)); console.log('reg addr len', (await G(/^Registered address/).inputValue()).length);
  await G(/^Correspondence address/).fill('Z'.repeat(1200)); console.log('corr addr len', (await G(/^Correspondence address/).inputValue()).length);
  // 7. Founding year Yes / No
  await box(/^Is the founding year the same/).getByRole('button', { name: 'Yes', exact: true }).click(); await page.waitForTimeout(400);
  console.log('founding Yes -> details field visible:', await lab(/^Founding year is different/).isVisible().catch(() => false));
  // 8. HQ country -> state -> city
  await G(/^Country$/).selectOption({ label: 'India' }); await page.waitForTimeout(800);
  console.log('HQ state disabled after India:', await G(/^State$/).isDisabled(), '| city disabled:', await G(/^City$/).isDisabled());
  // 9. employees
  for (const v of ['-5', '0', '12', '1.5', 'abc', '999999999999']) { await G(/^Direct/).fill('').catch(() => {}); await G(/^Direct/).pressSequentially(v).catch(() => {}); await G(/^Direct/).blur(); await page.waitForTimeout(300); console.log('EMP', v, '=>', JSON.stringify(await G(/^Direct/).inputValue()), '| box:', await boxText(/^Direct/)); }
  // 10. add founding member
  await page.getByRole('button', { name: /Add another founding team member/ }).click(); await page.waitForTimeout(500);
  console.log('founding member labels:', (await page.locator('label').allInnerTexts()).filter((l) => /founding team member/i.test(l)).length);
  console.log('remove buttons:', await page.getByRole('button', { name: /Remove|Delete/ }).allInnerTexts());
  console.log('blocked calls total:', calls);
  console.log('\n=== API\n' + api.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
