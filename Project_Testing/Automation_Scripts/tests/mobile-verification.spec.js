// Mobile verification on /register (TC_MBV_001 … 003). Runs only with SAFE_TEST_MOBILES in .env – otherwise Blocked.
const { test, T } = require('../support/fixture');
const RegistrationPage = require('../pages/RegistrationPage');
const data = require('../../Test_Data/test-data');
const { verificationCases } = require('../support/otp-cases');
// TC_MBV_001 only types a number (no OTP is sent): the app's own sample number is used when no safe number is set.
test(T('TC_MBV_001'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.names('Otp', 'Tester');
  const before = await r.sendFor(r.mobile).isEnabled(); await r.type(r.mobile, data.nextSafeMobile() || '9876543210'); const after = await r.sendFor(r.mobile).isEnabled();
  await qa.check(!before && after, `Mobile Send OTP enabled before typing: ${before}; after a valid 10-digit number: ${after}. (Send OTP not clicked – nothing sent.)`, { marks: [r.sendFor(r.mobile)], label: 'Mobile Send OTP enabled' });
});
verificationCases('mobile', ['TC_MBV_002', 'TC_MBV_003', null]);
