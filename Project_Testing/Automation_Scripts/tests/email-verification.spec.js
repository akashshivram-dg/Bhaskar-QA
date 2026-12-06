// E-mail verification on /register (TC_EMV_001 … 003) – example.com addresses, SIT test OTP the SIT test OTP.
const { verificationCases } = require('../support/otp-cases');
verificationCases('email', ['TC_EMV_001', 'TC_EMV_002', 'TC_EMV_003']);
