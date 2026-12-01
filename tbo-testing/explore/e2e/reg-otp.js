// Explore the OTP part of /register by registering the throwaway account U2 (used later for lock-out tests).
const { PW: TEST_PW } = require('../../tests/lib'); // SIT test password – kept only in tests/lib.js
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path'); const os = require('os');
const OUT = path.join(__dirname, '..', '..', 'results');
const OTP_STAMP = path.join(os.tmpdir(), 'bhaskar-org-otp-last.txt');
async function otpWait(page, gap = 40000) { const last = fs.existsSync(OTP_STAMP) ? Number(fs.readFileSync(OTP_STAMP, 'utf8')) || 0 : 0; const w = last + gap - Date.now(); if (w > 0) { console.log('otpWait', w); await page.waitForTimeout(w); } fs.writeFileSync(OTP_STAMP, String(Date.now())); }
const box = (loc) => loc.locator('xpath=ancestor::div[.//label][1]');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  page.on('response', async (r) => { if (r.url().includes('/api/') && r.request().method() !== 'GET') console.log('  API', r.request().method(), new URL(r.url()).pathname, r.status(), (await r.text().catch(() => '')).slice(0, 200)); });
  await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle');
  await page.getByRole('radio', { name: /Individual/ }).click();
  const ts = Date.now(); const email = `qa.e2e.u2.${ts}@example.com`;
  await page.locator('#reg-first-name').fill('Lockout'); await page.locator('#reg-last-name').fill('Throwaway');
  await page.locator('#reg-email').fill(email);
  const ebox = box(page.locator('#reg-email'));
  await otpWait(page);
  await ebox.getByRole('button', { name: 'Send OTP' }).click(); await page.waitForTimeout(1500);
  console.log('EMAIL BOX after send:', (await ebox.innerText()).replace(/\s+/g, ' '));
  console.log('FORM after send:', (await page.locator('form').innerText()).replace(/\s+/g, ' ').slice(0, 900));
  const otp = page.locator('input[autocomplete="one-time-code"]');
  console.log('OTP inputs', await otp.count(), await otp.evaluateAll((a) => a.map((e) => [e.type, e.getAttribute('inputmode'), e.getAttribute('maxlength'), e.getAttribute('aria-label')].join('/')).join(' ; ')));
  console.log('email disabled/readonly', await page.locator('#reg-email').isDisabled(), await page.locator('#reg-email').getAttribute('readonly'));
  await page.screenshot({ path: __dirname + '/otp-sent.png' });
  await page.waitForTimeout(3000);
  console.log('timer after 3s:', (await page.locator('form').innerText()).match(/Resend[^\n]*|\d+\s*s\b[^\n]*/g));
  // wrong OTP
  for (let i = 0; i < 6; i++) await otp.nth(i).fill('123456'[i]);
  await page.waitForTimeout(2500);
  console.log('WRONG OTP form:', (await page.locator('form').innerText()).replace(/\s+/g, ' ').slice(0, 900));
  console.log('toasts', await page.locator('.Toastify__toast, [role=status], [role=alert]').allInnerTexts());
  await page.screenshot({ path: __dirname + '/otp-wrong.png' });
  console.log('otp values after wrong', await otp.evaluateAll((a) => a.map((e) => e.value).join('')));
  // correct OTP
  for (let i = 0; i < 6; i++) await otp.nth(i).fill('448844'[i]);
  await page.waitForTimeout(2500);
  console.log('RIGHT OTP form:', (await page.locator('form').innerText()).replace(/\s+/g, ' ').slice(0, 900));
  console.log('email disabled/readonly after verify', await page.locator('#reg-email').isDisabled(), await page.locator('#reg-email').getAttribute('readonly'));
  console.log('email box html', (await ebox.innerHTML()).slice(0, 1200));
  await page.screenshot({ path: __dirname + '/otp-right.png' });
  // mobile
  let phone = '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
  await page.locator('#reg-mobile').fill(phone);
  const mbox = box(page.locator('#reg-mobile'));
  await otpWait(page);
  await mbox.getByRole('button', { name: 'Send OTP' }).click(); await page.waitForTimeout(1500);
  console.log('MOBILE BOX after send:', (await mbox.innerText()).replace(/\s+/g, ' '));
  for (let i = 0; i < 6; i++) await otp.nth(i).fill('448844'[i]);
  await page.waitForTimeout(2500);
  console.log('MOBILE after verify:', (await page.locator('form').innerText()).replace(/\s+/g, ' ').slice(0, 900));
  await page.locator('#reg-password').fill(TEST_PW); await page.locator('#reg-confirm-password').fill(TEST_PW);
  const submit = page.getByRole('button', { name: 'Submit' });
  console.log('submit disabled before terms', await submit.isDisabled());
  await page.locator('#signup-terms').check({ force: true });
  console.log('submit disabled after terms', await submit.isDisabled());
  await page.screenshot({ path: __dirname + '/before-submit.png', fullPage: true });
  await submit.click(); await page.waitForTimeout(6000);
  console.log('AFTER SUBMIT url', page.url());
  console.log('BODY', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1500));
  const dlg = page.locator('[role=dialog]');
  console.log('dialog count', await dlg.count(), (await dlg.first().innerText().catch(() => '')).replace(/\s+/g, ' '));
  console.log('dialog buttons', await dlg.first().locator('button,a').evaluateAll((a) => a.map((e) => e.tagName + ':' + e.innerText.trim() + ':' + (e.getAttribute('href') || ''))).catch(() => []));
  await page.screenshot({ path: __dirname + '/popup.png' });
  const m = (await page.locator('body').innerText()).match(/\b(IN|OI)[A-Z0-9]{6,}\b/);
  const u = { email, phone, id: m ? m[0] : '', label: 'U2 throwaway – login negative and lock-out tests' };
  fs.writeFileSync(path.join(OUT, 'e2e-u2.json'), JSON.stringify(u, null, 2));
  console.log('U2', JSON.stringify(u));
  await ctx.storageState({ path: path.join(OUT, '.auth-e2e-u2.json') });
  await b.close();
})();
