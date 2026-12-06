// Mobile OTP negative tests on /register (TC_MON_001 … 009). Need SAFE_TEST_MOBILES in .env – otherwise Blocked
// (except TC_MON_009, which sends nothing).
const { negativeCases } = require('../support/otp-cases');
negativeCases('mobile', ['TC_MON_001', 'TC_MON_002', 'TC_MON_003', 'TC_MON_004', 'TC_MON_005', 'TC_MON_006', 'TC_MON_007', 'TC_MON_008', 'TC_MON_009']);
