// E-mail OTP negative tests on /register (TC_EON_001 … 010).
const { negativeCases } = require('../support/otp-cases');
negativeCases('email', ['TC_EON_001', 'TC_EON_002', 'TC_EON_003', 'TC_EON_004', 'TC_EON_005', 'TC_EON_006', 'TC_EON_007', 'TC_EON_008', 'TC_EON_009', 'TC_EON_010']);
