// Shared steps of the registration OTP tests (e-mail and mobile use the same boxes and buttons).
// E-mail uses a new example.com address per test. Mobile uses only SAFE_TEST_MOBILES (nothing is sent otherwise).
const env = require('./env');
const data = require('../../Test_Data/test-data');
const RegistrationPage = require('../pages/RegistrationPage');
const NO_MOBILE = 'Needs a safe test mobile number: SAFE_TEST_MOBILES in .env is empty. Sending a mobile OTP to a generated number could reach a real person (SIT accepts only 6–9 starting numbers). Ask the dev team for a safe test range.';

/** Open /register and request the OTP for kind ('email' | 'mobile'). Returns { r, field, sent, value } or { blocked }. */
async function sendOtp(page, kind) {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.names('Otp', 'Tester');
  let value; let field;
  if (kind === 'email') { value = data.dummyEmail('otp'); field = r.email; }
  else { value = data.nextSafeMobile(); if (!value) return { blocked: NO_MOBILE, r }; field = r.mobile; }
  await r.type(field, value); const sent = await r.sendOtp(field);
  return { r, field, sent, value };
}
/** Wait until "Resend" is enabled (max ms); returns the button or null. */
async function waitResend(page, field, max = 150000) {
  const btn = page.locator('form').getByRole('button', { name: /^Resend/ }).first(); const t0 = Date.now();
  while (Date.now() - t0 < max) { if (await btn.isEnabled().catch(() => false)) return btn; await page.waitForTimeout(3000); }
  return null;
}
module.exports = { sendOtp, waitResend, NO_MOBILE, env };
