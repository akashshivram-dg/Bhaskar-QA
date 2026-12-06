// Finds which inputs enable the e-mail "Send OTP" on /register (nothing is sent).
const { chromium } = require('@playwright/test'); const env = require('../Automation_Scripts/support/env');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto(env.BASE + '/register'); await p.waitForLoadState('networkidle');
  const st = async (tag) => console.log(tag.padEnd(28), 'email SendOTP:', await p.locator('#reg-email').locator('xpath=following::button[1]').isEnabled(), '| mobile SendOTP:', await p.locator('#reg-mobile').locator('xpath=following::button[1]').isEnabled());
  await st('initial');
  await p.locator('form button', { hasText: 'Individual' }).first().click(); await p.waitForTimeout(400); await st('individual clicked');
  await p.locator('#reg-first-name').pressSequentially('Ravi'); await p.locator('#reg-last-name').pressSequentially('Probe'); await st('names typed');
  await p.locator('#reg-email').pressSequentially(`qa.pt.probe.${Date.now()}@example.com`); await p.waitForTimeout(400); await st('email typed');
  await p.locator('#reg-email').blur(); await p.waitForTimeout(600); await st('email blurred');
  await p.locator('#reg-password').fill('Abcd@1234'); await p.locator('#reg-confirm-password').fill('Abcd@1234'); await p.waitForTimeout(400); await st('passwords');
  await p.locator('#signup-terms').check({ force: true }); await p.waitForTimeout(400); await st('terms ticked');
  await p.locator('#reg-mobile').pressSequentially('5555500000'); await p.waitForTimeout(500); await st('mobile typed (not sent)');
  console.log('messages:', JSON.stringify(await p.locator('form').innerText().then((t) => t.split('\n').filter((l) => /must|invalid|required|enter|valid|use/i.test(l)))));
  await b.close(); })();
