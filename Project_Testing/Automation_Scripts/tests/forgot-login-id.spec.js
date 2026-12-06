// Forgot Login ID – TC_FLI_001 … TC_FLI_006. The CAPTCHA is never solved or bypassed by automation and no mobile number
// is typed that could belong to a real person, so no OTP is ever sent from here.
const { test, T } = require('../support/fixture');
const ForgotPage = require('../pages/ForgotPage');

test(T('TC_FLI_001'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openForgotId();
  const items = { 'Registered mobile number': f.mobile, Captcha: f.captcha, 'Get a new captcha': f.newCaptcha, 'Send OTP': f.sendOtp, 'Back to Login': f.backToLogin };
  const seen = {}; for (const [k, v] of Object.entries(items)) seen[k] = await v.isVisible().catch(() => false);
  const missing = Object.keys(seen).filter((k) => !seen[k]);
  await qa.check(!missing.length, `Shown: ${Object.keys(seen).filter((k) => seen[k]).join(', ')}.${missing.length ? ' Missing: ' + missing.join(', ') + '.' : ''}`, { marks: [f.mobile, f.captcha, f.sendOtp], label: 'Forgot Login ID page' });
});

test(T('TC_FLI_002'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openForgotId();
  await f.mobile.pressSequentially('abc12', { delay: 30 }); const v1 = await f.mobile.inputValue();
  await f.mobile.fill(''); await f.mobile.pressSequentially('123456789012', { delay: 20 }); const v2 = await f.mobile.inputValue();
  await f.mobile.fill('');
  await qa.check(!/[a-z]/i.test(v1) && v2.replace(/\D/g, '').length <= 10, `Typed "abc12" → kept "${v1}"; typed 12 digits → kept ${v2.length} characters. (Nothing sent.)`, { marks: [f.mobile], label: 'Mobile field rules' });
});

test(T('TC_FLI_003'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openForgotId();
  const img = page.locator('main img, form img').first(); await img.waitFor({ timeout: 10000 }).catch(() => {});
  const shot = async () => (await img.screenshot().catch(() => Buffer.alloc(0))).toString('base64');
  const a = await shot(); const srcA = await img.getAttribute('src').catch(() => '');
  await f.newCaptcha.click(); await page.waitForTimeout(2000);
  const b = await shot(); const srcB = await img.getAttribute('src').catch(() => '');
  const changed = (a && b && a !== b) || (srcA && srcB && srcA !== srcB);
  await qa.check(!!changed, `CAPTCHA image before / after "Get a new captcha": ${changed ? 'different' : 'unchanged'} (image found: ${!!a}).`, { marks: [img, f.newCaptcha], label: 'New CAPTCHA' });
});

test(T('TC_FLI_004'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openForgotId();
  const calls = await f.calls(async () => { await f.sendOtp.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(1500); }, /otp|login-id|forgot/i);
  const msgs = (await f.messages('main')).filter((m) => m.replace(/[*\s]/g, '').length > 1); const disabled = await f.sendOtp.isDisabled().catch(() => false);
  await qa.check(calls.length === 0 && (disabled || msgs.length > 0), `Mobile and CAPTCHA empty, Send OTP clicked: button disabled ${disabled}; messages "${msgs.join(' / ') || 'none'}"; OTP requests made: ${calls.length}.`, { marks: [f.sendOtp, f.captcha], label: 'Send OTP refused' });
});

test(T('TC_FLI_005'), async ({ qa }) => qa.blocked('Needs a registered safe test mobile number from the dev team and the CAPTCHA to be typed by a person. CAPTCHA is not bypassed by automation.'));

test(T('TC_FLI_006'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openForgotId(); await f.backToLogin.click(); await f.settle(2000);
  const login = await page.locator('#username').isVisible().catch(() => false) || f.onLoginPage();
  await qa.check(login, `Back to Login opened ${login ? 'the log-in page' : f.path()}.`, { marks: [page.locator('#username, main').first()], label: 'Back to Login' });
});
