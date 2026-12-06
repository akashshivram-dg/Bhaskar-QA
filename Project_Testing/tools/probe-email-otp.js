// Probes the registration e-mail OTP with an example.com address (authorised SIT OTP the SIT test OTP): wrong, short, letters, right, resend.
const { chromium } = require('@playwright/test'); const env = require('../Automation_Scripts/support/env');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto(env.BASE + '/register'); await p.waitForLoadState('networkidle');
  const calls = []; p.on('response', (r) => { if (/otp/i.test(r.url()) && r.request().method() !== 'GET') calls.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); });
  const box = () => p.locator('#reg-email').locator('xpath=ancestor::div[.//input[@autocomplete="one-time-code"]][1]');
  const txt = async () => (await p.locator('#reg-email').locator('xpath=ancestor::div[4]').innerText()).replace(/\s+/g, ' ').slice(0, 260);
  await p.locator('form button', { hasText: 'Individual' }).first().click(); await p.waitForTimeout(300);
  await p.locator('#reg-first-name').pressSequentially('Ravi'); await p.locator('#reg-last-name').pressSequentially('Probe');
  await p.locator('#reg-email').pressSequentially(`qa.pt.probe.${Date.now()}@example.com`);
  await p.locator('#reg-email').locator('xpath=following::button[1]').click(); await p.waitForTimeout(2500);
  const d = p.locator('input[autocomplete="one-time-code"]'); console.log('calls', calls, '| boxes', await d.count(), '| text:', await txt());
  console.log('buttons:', JSON.stringify(await p.locator('form button').evaluateAll((bs) => bs.map((x) => x.innerText.trim() + (x.disabled ? '(off)' : '')))));
  const put = async (v) => { for (let i = 0; i < 6; i++) await d.nth(i).fill(''); await d.first().click(); await p.keyboard.type(v, { delay: 60 }); await p.waitForTimeout(2500); };
  await put('123456'); console.log('WRONG:', calls.slice(-1), await txt());
  await put('12'); console.log('SHORT:', calls.slice(-1), await txt());
  await put('ab@#'); console.log('LETTERS: values', JSON.stringify(await d.evaluateAll((x) => x.map((i) => i.value))), await txt());
  await put(env.OTP); console.log('RIGHT:', calls.slice(-1), await txt());
  console.log('email disabled after verify?', await p.locator('#reg-email').isDisabled(), '| buttons:', JSON.stringify(await p.locator('form button').evaluateAll((bs) => bs.map((x) => x.innerText.trim() + (x.disabled ? '(off)' : '')))));
  await b.close(); })();
