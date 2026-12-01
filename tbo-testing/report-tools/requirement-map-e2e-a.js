// Requirement references for the E2E functional suite, part A (TC_E2E_REG_*, TC_E2E_LOG_*, TC_E2E_PER_001-009,
// TC_E2E_DSH_*, TC_E2E_PRF_*), taken from BRD.md (IDR R1). Same fields as requirement-map.js:
//   j    → journey / sub-journey IDs
//   rfp  → RFP section and page cited in the BRD (RTM table or "Changes from today's SIH")
//   srs  → SRS v0.9 IDs only where the BRD labels them SRS (FR-EUP-015, FR-EUP-017), then RTM IDs, the form ID and BRD rules
//   dec  → decision ID or dated decision from the BRD ("None specific" when none applies directly)
//   note → remark when the BRD supports a defect or differs from what SIT does
// Every ID below was checked with grep against BRD.md. SIH-FR / SIH-NFR IDs describe today's Hub and are not used as SRS IDs.

const NONE = 'None specific';
const J01 = 'UJ-IDR-01 / J-IDR-001';
const J01ID = 'UJ-IDR-01 / J-IDR-001, J-IDR-080';
const J05 = 'UJ-IDR-05 / J-IDR-002';
const J07 = 'UJ-IDR-07 / J-IDR-012';
const J09 = 'UJ-IDR-09 / J-IDR-018';
const J26 = 'UJ-IDR-26 / J-IDR-017';
const RFP_SIGN = 'RFP §8.6.1 (F8.6.1-03)';
const RFP_ID = 'RFP §8.6.1 (F8.6.1-20), p.74';
const RFP_P100 = 'RFP §8.12.4, p.100';
const RFP_MOB = 'RFP §8.6.1 (F8.6.1-03); RFP §8.12.4, p.100';
const RFP_LOGIN = 'RFP §8.6.1 (area of RTM-0137, RTM-0126)';
const RFP_OTP = 'RFP §8.15.1 req 2, p.103';
const RFP_ONB = 'RFP §8.6.1 and §8.6.2, pp.73-75';
const RFP_HOME = 'RFP §8.6.2, p.75';
const RFP_PROF = 'RFP §8.6.2 (F8.6.2-01, F8.6.2-02), p.75';
const F001 = 'Form IDR-F001 Signup';
const F003 = 'Form IDR-F003 Login with Credentials';
const F015 = 'Form IDR-F015 Contact Card';
const F016 = 'Form IDR-F016 Common for all Personas';
const F018 = 'Form IDR-F018 Individual: Traditional Business Owner';
const F042 = 'Form IDR-F042 Edit Startup India Profile';
const SRS_HOME = 'SRS FR-EUP-015, FR-EUP-017';
const D_OTP = 'OTP 6 digits valid 5 minutes, 30-minute lock - DPIIT reply #8 of 6 Nov 2026 (CFG-EUP-002); IDR-OP-35 closed 20 Nov 2026';
const D_CAPS = 'No captcha; new "Send OTP" caps - Prashant, 17 Nov 2026 (DEC-IDR-065)';
const D_TERMS = 'Terms stored; mobile uniqueness - Prashant, 14 Nov 2026';
const D_ID = 'BHASKAR ID at sign-up - Decided 11 Nov 2026 (Navneet); Prashant, 14 and 20 Nov 2026';
const D_GOOGLE = 'Only e-mail or Google - Decided 6 Nov 2026; IDR-OP-02 closed 20 Nov 2026; IDR-OP-01 open';
const D_PW = 'Password rules from DPIIT policy - Prashant, 14 Nov 2026 (BR-IDR-068)';
const D_CIN = 'CIN log-in removed - Decided 6 Nov 2026; notice 15 Nov 2026 (DEC-IDR-002)';
const D_OTPSTEP = 'New OTP step - Decided 6 and 14 Nov 2026 (DEC-IDR-057)';
const D_LOCK = '30-minute lock - DPIIT reply #8 of 6 Nov 2026 (CFG-EUP-002)';
const D_SESSION = 'One session - DEC-IDR-070';
const D_ORDER = 'Three onboarding steps - Decided 4 Nov 2026; 18 Nov 2026 (Prashant)';
const D_VERIFY = 'Per-persona verification - Decided 11 Nov 2026 (Navneet); DEC-IDR-085';
const D_HOME = 'One view-only dashboard - Decided 11 Nov 2026';
const D_TILES = 'Tiles R1 only - Decided 11 Nov 2026; IDR-OP-79 closed';
const D_LOCKS = 'Identity and MCA fields read-only, enforced on the server - Prashant, 20 Nov 2026; Navneet, 11 Nov 2026';
const D_REVIEW = 'DEC-IDR-062 (R1 review list: none for individuals)';
const D_VIS = 'Visibility with four levels; PAN, turnover, revenue never Public - Prashant, 20 Nov 2026 (IDR-OP-51); DEC-IDR-061';
const NOTE_FIELDS = 'Field rules of IDR-F001 are not written in the BRD (the form page of the source holds them).';

const reg = (srs, o = {}) => ({ j: J01, rfp: RFP_SIGN, srs: `${F001} · ${srs}`, dec: NONE, ...o });
const log = (srs, o = {}) => ({ j: J05, rfp: RFP_LOGIN, srs: `${F003} · ${srs}`, dec: NONE, ...o });
const dsh = (srs, o = {}) => ({ j: J09, rfp: RFP_HOME, srs: `${SRS_HOME} · ${srs}`, dec: NONE, ...o });
const prf = (srs, o = {}) => ({ j: J26, rfp: RFP_PROF, srs, dec: D_REVIEW, ...o });

module.exports = {
  // ------------------------------------------------------------------ Registration
  TC_E2E_REG_001: reg('RTM-0103 · BRD BR-01-01, BR-01-06'),
  TC_E2E_REG_002: reg('RTM-0103 · BRD BR-01-01', { note: 'The BRD does not name a default account type; SIT selects none and keeps both "Send OTP" buttons disabled without any hint until a type is clicked – BA to confirm the default.' }),
  TC_E2E_REG_003: reg('RTM-0103 · BRD BR-01-01'),
  TC_E2E_REG_004: reg('RTM-0103 · BRD BR-01-06'),
  TC_E2E_REG_005: reg('RTM-0103 · BRD BR-01-06'),
  TC_E2E_REG_006: reg('RTM-0103 · BRD BR-01-06', { note: NOTE_FIELDS }),
  TC_E2E_REG_007: reg('RTM-0103 · BRD BR-01-06'),
  TC_E2E_REG_008: reg('RTM-0103 · BRD BR-01-06', { note: NOTE_FIELDS + ' BA to confirm whether names in Indian scripts must be accepted.' }),
  TC_E2E_REG_009: reg('RTM-0103 · BRD BR-01-06', { note: NOTE_FIELDS + ' Names such as D\'Souza or Anne-Marie are changed silently.' }),
  TC_E2E_REG_010: reg('RTM-0103 · BRD BR-01-06', { note: NOTE_FIELDS }),
  TC_E2E_REG_011: reg('RTM-0103 · BRD BR-01-06, BR-01-08'),
  TC_E2E_REG_012: reg('RTM-0103 · BRD BR-01-06, BR-01-08'),
  TC_E2E_REG_013: reg('RTM-0103 · BRD BR-01-06', { note: NOTE_FIELDS }),
  TC_E2E_REG_014: reg('RTM-0103 · BRD BR-01-06, BR-01-08', { rfp: RFP_MOB }),
  TC_E2E_REG_015: reg('RTM-0103 · BRD BR-01-06', { rfp: RFP_MOB }),
  TC_E2E_REG_016: reg('RTM-0103 · BRD BR-01-06, BR-01-08', { rfp: RFP_MOB }),
  TC_E2E_REG_017: reg('RTM-0126 · BRD BR-01-06, BR-10-05', { dec: D_PW, note: 'Password values come from the DPIIT security policy ("Not stated" in the BRD, BR-10-05).' }),
  TC_E2E_REG_018: reg('RTM-0126 · BRD BR-01-06, BR-10-05', { dec: D_PW }),
  TC_E2E_REG_019: reg('RTM-0126 · BRD BR-01-06, BR-10-05', { dec: D_PW, note: 'The space is dropped silently; the password stored differs from the one the user typed.' }),
  TC_E2E_REG_020: reg('RTM-0126 · BRD BR-10-05', { dec: D_PW, note: 'Rule "must not contain your e-mail or name" is not written in the BRD; SIT enforces it.' }),
  TC_E2E_REG_021: reg('RTM-0126 · BRD BR-01-06', { dec: D_PW }),
  TC_E2E_REG_022: reg('RTM-0126 · BRD BR-01-06', { dec: D_PW }),
  TC_E2E_REG_023: reg('RTM-0103 · BRD BR-01-07', { rfp: RFP_P100, dec: D_TERMS, note: 'BR-01-07: terms and privacy acceptance mandatory – the Terms & Conditions the user accepts must be readable; /terms-and-conditions is "Page not found" on SIT.' }),
  TC_E2E_REG_024: reg('RTM-0103 · BRD BR-01-07', { rfp: RFP_P100, dec: D_TERMS }),
  TC_E2E_REG_025: reg('RTM-0103 · BRD BR-01-06'),
  TC_E2E_REG_026: reg('BRD BR-01-06, BR-01-07', { rfp: RFP_P100, dec: D_TERMS }),
  TC_E2E_REG_027: reg('RTM-0137 · UJ-IDR-01 / UJ-IDR-05', { j: `${J01} → ${J05}` }),
  TC_E2E_REG_028: { j: `${J01}; UJ-IDR-02`, rfp: RFP_SIGN, srs: 'Form IDR-F002 Sign up with Google · RTM-0103 · BRD BR-01-02', dec: D_GOOGLE, note: 'IDR-OP-01 (open): Google needs DPIIT\'s data-in-India exception and may be switched off before go-live. SIT offers "Login with Google" but no Google sign-up – BA decision needed.' },
  TC_E2E_REG_029: reg('BRD BR-01-05 (BR-IDR-012)', { dec: D_CAPS, note: 'BRD UJ-IDR-01: "Send OTP" capped; captcha only for over-active network (BR-IDR-012). SIT answers HTTP 429 "Too many codes from this network" for about 5 hours and offers no captcha.' }),
  TC_E2E_REG_040: reg('RTM-0103 · BRD BR-01-03, BR-01-06', { dec: D_OTP }),
  TC_E2E_REG_041: reg('BRD BR-01-03, BR-01-04', { dec: D_OTP }),
  TC_E2E_REG_042: reg('RTM-0103 · BRD BR-01-06', { dec: D_OTP }),
  TC_E2E_REG_043: reg('RTM-0103 · BRD BR-01-03, BR-01-06', { rfp: RFP_MOB, dec: D_OTP }),
  TC_E2E_REG_044: reg('BRD BR-01-03, BR-01-04', { rfp: RFP_MOB, dec: D_OTP }),
  TC_E2E_REG_045: reg('RTM-0103 · BRD BR-01-06', { rfp: RFP_MOB, dec: D_OTP }),
  TC_E2E_REG_046: reg('BRD BR-01-06, BR-01-07', { rfp: RFP_P100, dec: D_TERMS }),
  TC_E2E_REG_047: reg('RTM-0103, RTM-0119, RTM-0136 · BRD BR-01-09, BR-01-11', { j: J01ID, rfp: RFP_ID, dec: D_ID, note: 'SIT names the ID "Startup India ID"; the BRD calls it the BHASKAR ID (format IN/OI, month, year, number, two letters).' }),
  TC_E2E_REG_048: reg('RTM-0119 · BRD BR-01-09 · UJ-IDR-01 step 6', { j: J01ID, rfp: RFP_ID, dec: D_ID }),
  TC_E2E_REG_049: reg('RTM-0720 · UJ-IDR-01 step 6 ("Skip for now")', { j: `${J01} → ${J07}` }),
  TC_E2E_REG_050: reg('RTM-0119 · BRD BR-01-07, BR-01-08, BR-01-09', { j: J01ID, rfp: RFP_P100, dec: D_TERMS }),
  TC_E2E_REG_051: reg('BRD BR-01-03', { dec: D_OTP }),
  TC_E2E_REG_052: reg('BRD BR-01-06'),
  TC_E2E_REG_053: reg('RTM-0103 · BRD BR-01-06', { note: NOTE_FIELDS }),
  TC_E2E_REG_054: reg('BRD BR-01-08 · UJ-IDR-01 exception flow', { note: 'UJ-IDR-01: e-mail registered → "Log in" and "Forgot password" links.' }),
  TC_E2E_REG_055: reg('BRD BR-01-08'),
  TC_E2E_REG_056: reg('BRD BR-01-08 · UJ-IDR-01 exception flow', { rfp: RFP_P100, dec: D_TERMS, note: 'BRD wording: "This mobile number is already registered with BHASKAR".' }),
  TC_E2E_REG_057: reg('BRD BR-01-04 (BR-IDR-053, BR-IDR-057)', { dec: D_OTP }),
  TC_E2E_REG_058: reg('BRD BR-01-03 · UJ-IDR-01 exception flow ("OTP expired, click Resend")', { dec: D_OTP }),

  // ------------------------------------------------------------------ Login
  TC_E2E_LOG_001: log('RTM-0137, RTM-0697 · BRD BR-05-01', { dec: D_CIN }),
  TC_E2E_LOG_002: log('RTM-0697 · BRD BR-05-04'),
  TC_E2E_LOG_003: log('RTM-0137 · BRD BR-05-01, BR-05-04'),
  TC_E2E_LOG_004: log('RTM-0697 · BRD BR-05-04'),
  TC_E2E_LOG_005: log('RTM-0137 · BRD BR-05-01 · Form IDR-F007 Forgot login ID', { j: `${J05}; UJ-IDR-06`, dec: D_CIN }),
  TC_E2E_LOG_006: log('RTM-0697'),
  TC_E2E_LOG_007: { j: `${J05} → UJ-IDR-06`, rfp: RFP_LOGIN, srs: 'Forms IDR-F005 Reset password, IDR-F006 Enable your account, IDR-F007 Forgot login ID · RTM-0126 · BRD BR-06-03, BR-06-07', dec: NONE },
  TC_E2E_LOG_008: log('RTM-0697 · BRD BR-05-06', { j: `${J05}; UJ-IDR-02`, dec: D_GOOGLE }),
  TC_E2E_LOG_009: log('RTM-0697 · BRD BR-05-05 (BR-IDR-550) · integration X-41 CAPTCHA', { dec: 'Captcha by DPIIT - 13 Nov 2026', note: 'BRD UJ-IDR-05 step 1 / IDR-F003 (7 fields): e-mail, password, captcha; BR-05-05 default visible image. SIT log-in has no captcha.' }),
  TC_E2E_LOG_010: log('RTM-0103', { j: `${J05} → ${J01}` }),
  TC_E2E_LOG_011: log('RTM-0697 (language selector not specified in the BRD)'),
  TC_E2E_LOG_020: log('RTM-0697 · BRD BR-05-02', { rfp: RFP_OTP, dec: D_OTPSTEP }),
  TC_E2E_LOG_021: log('RTM-0132, RTM-0698, RTM-0707 · BRD BR-05-11', { j: `${J05} → ${J07}` }),
  TC_E2E_LOG_030: log('RTM-0697 · BRD BR-05-04'),
  TC_E2E_LOG_031: log('RTM-0137 · BRD BR-05-01'),
  TC_E2E_LOG_032: log('BRD BR-05-03 (BR-IDR-057) · UJ-IDR-05 exception flow', { rfp: RFP_OTP, dec: D_LOCK }),
  TC_E2E_LOG_033: log('BRD BR-05-02', { rfp: RFP_OTP, dec: D_OTPSTEP }),
  TC_E2E_LOG_034: log('RTM-0697, RTM-0698 · BRD BR-05-02, BR-05-11', { rfp: RFP_OTP, dec: D_OTPSTEP }),
  TC_E2E_LOG_035: log('RTM-0697 · UJ-IDR-05 step 5 ("Log out" > confirm) · BRD BR-05-09', { dec: D_SESSION }),
  TC_E2E_LOG_036: log('BRD BR-05-03 (BR-IDR-053, BR-IDR-057) · UJ-IDR-05 exception flow ("Unable to log in?")', { dec: D_LOCK, note: 'BR-05-03: 3 wrong password or OTP attempts lock the login ID for 30 minutes; on SIT the correct password still leads to the OTP step after 3 wrong ones.' }),
  TC_E2E_LOG_037: { j: `${J05} step 5; ${J07}`, rfp: RFP_ONB, srs: 'RTM-0698, RTM-0707 · UJ-IDR-07 main flow step 1 ("Do it later" and "Log out")', dec: D_ORDER },

  // ------------------------------------------------------------------ Persona Selection chain (U1)
  TC_E2E_PER_001: { j: J07, rfp: RFP_ONB, srs: 'RTM-0698, RTM-0707, RTM-0711 · BRD BR-05-11, BR-07-02', dec: D_ORDER },
  TC_E2E_PER_002: { j: J07, rfp: RFP_ONB, srs: 'RTM-0709, RTM-0712 · BRD BR-07-01, BR-07-02', dec: D_ORDER },
  TC_E2E_PER_003: { j: J07, rfp: RFP_ONB, srs: `${F015} · RTM-0713 · BRD BR-07-03, BR-07-07`, dec: '"Nationality" - Decided 20 Nov 2026 (feedback #33)' },
  TC_E2E_PER_004: { j: J07, rfp: RFP_ONB, srs: `${F015}, ${F016} · RTM-0713, RTM-0583 · BRD BR-07-01`, dec: D_ORDER },
  TC_E2E_PER_005: { j: J07, rfp: RFP_ONB, srs: `${F018} · RTM-0714, RTM-0738 · BRD BR-07-01`, dec: D_ORDER },
  TC_E2E_PER_006: { j: J07, rfp: RFP_ONB, srs: `${F018} · RTM-0717, RTM-0150 · BRD BR-07-01, BR-07-10`, dec: D_VERIFY },
  TC_E2E_PER_007: { j: `${J07} → ${J09}`, rfp: RFP_HOME, srs: 'SRS FR-EUP-015 · RTM-0150, RTM-0173 · BRD BR-07-10, BR-09-06', dec: 'Status labels decided 23 Nov 2026 (UJ-IDR-07 step 7)', note: 'BRD status words differ between UJ-IDR-07 (Verification pending, Clarification sought) and BR-09-06 (Verified, Under DPIIT review, Clarification asked, Rejected) – open point in UJ-IDR-07.' },
  TC_E2E_PER_008: { j: J07, rfp: RFP_ONB, srs: 'RTM-0150 · UJ-IDR-07 step 6 (bell and e-mail acknowledgement)', dec: NONE },
  TC_E2E_PER_009: { j: J07, rfp: RFP_ONB, srs: `${F015}, ${F018} · RTM-0713, RTM-0717 · BRD BR-07-07, BR-07-10`, dec: NONE },

  // ------------------------------------------------------------------ Dashboard
  TC_E2E_DSH_001: dsh('RTM-0173, RTM-0018 · BRD BR-09-06', { dec: D_HOME }),
  TC_E2E_DSH_002: dsh('RTM-0123, RTM-0699', { j: `${J09}; UJ-IDR-10; ${J26}` }),
  TC_E2E_DSH_003: dsh('RTM-0018 · BRD BR-10-07'),
  TC_E2E_DSH_004: dsh('RTM-0173 (language selector not specified in the BRD)'),
  TC_E2E_DSH_005: dsh('RTM-0173'),
  TC_E2E_DSH_006: dsh('RTM-0018, RTM-0173 · BRD BR-09-07', { dec: D_TILES, note: 'BR-09-07: only R1 tiles. Menu items without a destination (href="#") are shown although nothing opens.' }),
  TC_E2E_DSH_007: dsh('RTM-0173, RTM-0765 · BRD BR-09-06', { dec: D_HOME }),
  TC_E2E_DSH_008: dsh('RTM-0018 · UJ-IDR-09 step 2 ("Complete now" / "Edit")', { dec: D_TILES }),
  TC_E2E_DSH_009: dsh('RTM-0173 · BRD BR-09-07', { dec: D_TILES }),
  TC_E2E_DSH_010: dsh('RTM-0018 · BRD BR-09-06 · UJ-IDR-09 empty state', { dec: D_HOME }),
  TC_E2E_DSH_011: { j: 'UJ-IDR-09 / J-IDR-015', rfp: RFP_HOME, srs: 'Form IDR-F038 Remove persona · RTM-0147 · BRD BR-09-01', dec: 'Persona removal with reason, soft delete - Prashant with Navneet, 11 Nov 2026' },
  TC_E2E_DSH_012: { j: `${J09} → ${J26}`, rfp: RFP_PROF, srs: 'RTM-0699, RTM-0177 · UJ-IDR-26 trigger (account icon > "Startup India Profile")', dec: NONE },
  TC_E2E_DSH_013: { j: `${J09}; ${J05}`, rfp: RFP_LOGIN, srs: 'RTM-0132, RTM-0707 · BRD BR-05-11', dec: NONE },
  TC_E2E_DSH_014: { j: `${J01ID}; ${J09}`, rfp: RFP_ID, srs: `${SRS_HOME} · RTM-0119, RTM-0136 · BRD BR-01-09`, dec: D_ID, note: 'BR-01-09: one BHASKAR ID (IN/OI, month, year, number, two letters); Entity ID and User ID are never shown. After log-in SIT shows the entity record\'s ID (…-0001XX) instead of the ID given at sign-up (…-1000XX).' },
  TC_E2E_DSH_015: dsh('RTM-0018, RTM-0173 · BRD BR-09-07', { dec: D_TILES }),
  TC_E2E_DSH_016: dsh('RTM-0173'),

  // ------------------------------------------------------------------ Profile – Edit and Save
  TC_E2E_PRF_001: prf(`${F042} · RTM-0699, RTM-0701, RTM-0168`, { dec: NONE }),
  TC_E2E_PRF_002: prf(`${F042} · RTM-0699 · BRD BR-07-07, BR-26-01`, { dec: D_LOCKS }),
  TC_E2E_PRF_003: prf(`${F042} · RTM-0583 · BRD BR-07-07, BR-26-01`, { rfp: 'RFP §8.12.2 (N8.12.2-01)', dec: D_LOCKS }),
  TC_E2E_PRF_010: prf(`${F042}, ${F015} · RTM-0170, RTM-0177 · BRD BR-26-03`),
  TC_E2E_PRF_011: prf(`${F042}, ${F016} · RTM-0169, RTM-0177 · BRD BR-26-03`),
  TC_E2E_PRF_012: prf(`${F042}, ${F016} · RTM-0168, RTM-0177 · BRD BR-26-03`),
  TC_E2E_PRF_013: prf(`${F042}, ${F018} · RTM-0701, RTM-0177 · BRD BR-26-03`),
  TC_E2E_PRF_014: prf(`${F015} · RTM-0170`, { dec: NONE }),
  TC_E2E_PRF_015: prf(`${SRS_HOME} · ${F042} · RTM-0699, RTM-0765`, { j: `${J26} → ${J09}`, dec: NONE }),
  TC_E2E_PRF_016: prf(`${F042} · RTM-0168, RTM-0177 · BRD BR-26-03`),
  TC_E2E_PRF_020: { j: `UJ-IDR-10 / J-IDR-109; ${J26}`, rfp: 'RFP §8.6.2, p.75', srs: 'Form IDR-F041 Visibility settings · RTM-0746, RTM-0172 · BRD BR-10-13, BR-26-11', dec: D_VIS },
  TC_E2E_PRF_021: { j: 'UJ-IDR-10 / J-IDR-008', rfp: 'RFP §8.6.1 (area of RTM-0123)', srs: 'Form IDR-F011 Notification settings · RTM-0123 · BRD BR-10-07', dec: NONE },
  TC_E2E_PRF_030: prf(`${F042}, ${F015} · RTM-0170 · UJ-IDR-26 step 1 (nothing saved until all pass)`, { dec: NONE }),
  TC_E2E_PRF_031: prf(`${F042}, ${F016} · RTM-0169 · UJ-IDR-26 step 1`, { dec: NONE }),
  TC_E2E_PRF_032: prf(`${F042}, ${F016} · RTM-0168 · UJ-IDR-26 step 1`, { dec: NONE }),
  TC_E2E_PRF_033: prf(`${F015} · RTM-0170`, { dec: NONE }),
  TC_E2E_PRF_034: prf(`${F042}, ${F018} · RTM-0701 · UJ-IDR-26 step 1`, { dec: NONE }),
  TC_E2E_PRF_035: prf(`${F042} · UJ-IDR-26 step 1 ("Cancel" discards)`, { dec: NONE }),
  TC_E2E_PRF_036: prf(`${F042}, ${F015} · RTM-0170 · UJ-IDR-07 exception flow ("PIN not found: type state and district")`, { dec: 'Server-enforced locks; hand-typed state - Decided 20 Nov 2026' }),
};
