// Maps each test case to requirement references taken from BRD.docx (IDR R1, read 26 Nov 2026).
//   j    → journey / sub-journey IDs (prefixed to "Journey Mapping")
//   rfp  → RFP section and page cited in the BRD
//   srs  → SRS v0.9 IDs where the BRD cites them, then RTM requirement IDs, form spec IDs and BRD business rules
//   dec  → decision ID or dated decision from the BRD ("None specific" when no decision applies directly)
//   note → remark added when the BRD supports a defect or differs from what SIT shows
// SRS v0.9 IDs cited in the BRD for these areas: FR-EUP-015 and FR-EUP-017 (Home dashboard). No LLD is in the BRD.

const J05 = 'UJ-IDR-05 / J-IDR-002';
const J07 = 'UJ-IDR-07 / J-IDR-012';
const J08 = 'UJ-IDR-08 / J-IDR-013';
const J09 = 'UJ-IDR-09 / J-IDR-018';
const J26 = 'UJ-IDR-26 / J-IDR-017';
const RFP_ONB = 'RFP §8.6.1, §8.6.2 (pp.73-75)';
const RFP_CHK = 'RFP §8.6.1 (p.73)';
const RFP_PROF = 'RFP §8.6.2 (p.75)';
const DEC_ORDER = 'Onboarding order decided 4 Nov 2026; restructured 18 Nov 2026 (Prashant)';
const DEC_PERSONAS = 'Add persona via Manage Personas decided 4 and 11 Nov 2026';
const NONE = 'None specific';
const F_CC = 'Form IDR-F015 Contact Card';
const F_COMMON = 'Form IDR-F016 Common for all Personas';
const F_TBO = 'Form IDR-F018 Individual: Traditional Business Owner';
const F_INV = 'Form IDR-F019 Individual: Individual Investor';
const SRS_HOME = 'SRS FR-EUP-015, FR-EUP-017';

const common = (extra = '') => ({ j: J07, rfp: RFP_ONB, srs: `${F_COMMON} · RTM-0713${extra}`, dec: NONE });
const tboForm = (extra = '') => ({ j: J07, rfp: RFP_ONB, srs: `${F_TBO} · RTM-0714, RTM-0738${extra}`, dec: 'DEC-IDR-062' });
const contact = (extra = '') => ({ j: J07, rfp: RFP_ONB, srs: `${F_CC} · RTM-0713${extra}`, dec: NONE });
const pan = { j: J07, rfp: RFP_CHK, srs: `RTM-0583, RTM-0764 · ${F_CC} · BRD BR-07-07`, dec: 'Live PAN check: change log 18 Nov 2026 (Prashant); PAN lock decided 20 Nov 2026' };
const invForm = (extra = '') => ({ j: J08, rfp: RFP_ONB, srs: `${F_INV} · RTM-0705${extra}`, dec: NONE });

// ---- Register as an Organisation (TC_ORG_*): constants
const O = {
  J01: 'UJ-IDR-01 / J-IDR-001', J07: 'UJ-IDR-07 / J-IDR-012', J0711: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-11', J25: 'UJ-IDR-25 / J-IDR-021',
  RFP_SIGN: 'RFP §8.6.1 (F8.6.1-03)', RFP_ID: 'RFP §8.6.1 (F8.6.1-03, F8.6.1-20), p.74', RFP_MOB: 'RFP §8.12.4, p.100', RFP_CHK: 'RFP §8.6.1 (p.73)',
  RFP_ENT: 'RFP §8.6.1 (F8.6.1-04)', RFP_DOC: 'RFP §8.6.1 (F8.6.1-05)', RFP_MCA: 'RFP §8.12.1 (F8.12.1-01); §8.6.1, p.73', RFP_PAN: 'RFP §8.12.2 (N8.12.2-01), p.100',
  F001: 'Form IDR-F001 Signup', F015: 'Form IDR-F015 Contact Card', F016: 'Form IDR-F016 Common for all Personas', F024: 'Form IDR-F024 Startup',
  F034: 'Form IDR-F034 Organisation verification', F049: 'Form IDR-F049 Request to join', F050: 'Form IDR-F050 Join request decision',
  D_OTP: 'DPIIT reply #8 of 6 Nov 2026 (CFG-EUP-002); IDR-OP-35 closed 20 Nov 2026', D_TERMS: 'Terms stored (SIH-FR-14-044); mobile uniqueness - Prashant, 14 Nov 2026',
  D_ID: 'BHASKAR ID at sign-up - Decided 11 Nov 2026 (Navneet); Prashant, 14 and 20 Nov 2026', D_PW: 'Password rules from DPIIT policy - Prashant, 14 Nov 2026 (BR-IDR-068)',
  D_NAT: '"Nationality" - Decided 20 Nov 2026 (feedback #33); DPIIT reply #6 of 6 Nov 2026', D_LIVE: 'Live MCA, PAN, GSTIN checks - 18 Nov 2026',
  D_FORMS: '14 legal forms - Prashant, 19-20 Nov 2026; one list of 14 legal forms decided 11 Nov 2026 (IDR-OP-69)', D_LOCK: 'Server-enforced locks - Decided 20 Nov 2026',
  D_JOIN: 'Request to join - Decided 4 Nov 2026 (Q3); X-NP-34 (14 Nov 2026)', D_VERIF: 'DEC-IDR-085; DEC-IDR-090; per-persona verification decided 11 Nov 2026 (Navneet)',
  D_GST: 'New GSTN validation - integrations check 12-13 Nov 2026; IDR-OP-83 closed', D_MCA: 'DEC-IDR-037; DEC-IDR-010; IDR-OP-23 (third-party CIN fallback) decided 20 Nov 2026',
};
const oSign = (extra = '', dec = NONE) => ({ j: O.J01, rfp: O.RFP_SIGN, srs: 'RTM-0103 · ' + O.F001 + ' · BRD ' + extra, dec });
const oCC = (dec = NONE) => ({ j: O.J07, rfp: RFP_ONB, srs: 'RTM-0713 · ' + O.F015, dec });
const oPan = () => ({ j: 'UJ-IDR-07 / J-IDR-012; SF-IDR-03 / J-IDR-072', rfp: O.RFP_PAN, srs: 'RTM-0583, RTM-0111 · ' + O.F015 + ' · BRD BR-SF03-04', dec: O.D_LIVE });
const oEnt = (extra = '', dec = NONE) => ({ j: O.J0711, rfp: O.RFP_ENT, srs: 'RTM-0104' + extra + ' · ' + O.F024, dec });
const oP4 = () => ({ j: O.J07, rfp: RFP_ONB, srs: 'RTM-0714, RTM-0738 · ' + O.F016 + '; ' + O.F024, dec: 'DEC-IDR-062' });
const oDb = (j, rfp, srs, dec = NONE, note) => ({ j, rfp, srs, dec, ...(note ? { note } : {}) });

module.exports = {
  // ---- Choose Persona (Step 1 in the BRD)
  TC_TBO_001: { j: J07, rfp: RFP_ONB, srs: 'RTM-0012, RTM-0711 · BRD BR-07-02', dec: DEC_ORDER },
  TC_TBO_002: { j: J07, rfp: RFP_ONB, srs: 'RTM-0711 · BRD BR-07-02 (exactly one persona)', dec: DEC_ORDER },
  TC_TBO_003: { j: J07, rfp: RFP_ONB, srs: 'RTM-0711 · BRD BR-07-02', dec: DEC_ORDER },
  TC_TBO_004: { j: J07, rfp: RFP_ONB, srs: 'RTM-0709, RTM-0713 · BRD BR-07-01', dec: DEC_ORDER },
  TC_TBO_005: { j: J07, rfp: RFP_ONB, srs: 'RTM-0709 · draft kept at each step (UJ-IDR-07 main flow 2)', dec: DEC_ORDER },
  // ---- Contact Card (Step 2 in the BRD)
  TC_TBO_006: contact(),
  TC_TBO_007: contact(),
  TC_TBO_008: contact(),
  TC_TBO_009: contact(', RTM-0687, RTM-0690'),
  TC_TBO_010: { ...contact(', RTM-0687'), note: 'BRD RTM-0687: child lists must reload when the parent value changes - supports this defect.' },
  TC_TBO_011: contact(),
  TC_TBO_012: pan,
  TC_TBO_013: pan,
  TC_TBO_014: pan,
  TC_TBO_015: contact(),
  TC_TBO_016: contact(', RTM-0764 (one account per e-mail)'),
  TC_TBO_017: contact(),
  TC_TBO_018: { j: J07, rfp: RFP_ONB, srs: `RTM-0709, RTM-0713 · ${F_CC} · BRD BR-07-01`, dec: DEC_ORDER },
  TC_TBO_019: { j: J07, rfp: RFP_CHK, srs: 'RTM-0723, RTM-0764 · BRD BR-07-06', dec: 'Decided 4 Nov 2026 (Q3); X-NP-34 (14 Nov 2026)' },
  // ---- Persona Details (Step 3 in the BRD)
  TC_TBO_020: { j: J07, rfp: RFP_ONB, srs: `RTM-0714, RTM-0738 · ${F_COMMON}; ${F_TBO}`, dec: 'DEC-IDR-062; DEC-ALL-005',
    note: 'BRD: common details belong to the Contact Card step (RTM-0713, BR-07-01); SIT shows them on the Persona Details step - confirm with BA.' },
  TC_TBO_021: { j: J07, rfp: RFP_ONB, srs: `${F_COMMON}; ${F_TBO} · RTM-0714`, dec: 'DEC-IDR-062' },
  TC_TBO_022: common(), TC_TBO_023: common(), TC_TBO_024: common(), TC_TBO_025: common(), TC_TBO_026: common(), TC_TBO_027: common(),
  TC_TBO_028: common(', RTM-0692, RTM-0695'), TC_TBO_029: common(', RTM-0692'), TC_TBO_030: common(', RTM-0692'), TC_TBO_031: common(', RTM-0692'),
  TC_TBO_032: common(), TC_TBO_033: common(), TC_TBO_034: common(), TC_TBO_035: common(),
  TC_TBO_036: common(', RTM-0695'), TC_TBO_037: common(', RTM-0695'), TC_TBO_038: common(', RTM-0695'),
  TC_TBO_039: common(), TC_TBO_040: common(), TC_TBO_041: common(), TC_TBO_042: common(), TC_TBO_043: common(), TC_TBO_044: common(),
  TC_TBO_045: common(), TC_TBO_046: common(), TC_TBO_047: common(), TC_TBO_048: common(), TC_TBO_049: common(),
  TC_TBO_050: common(), TC_TBO_051: common(), TC_TBO_052: common(),
  TC_TBO_053: tboForm(), TC_TBO_054: tboForm(), TC_TBO_055: tboForm(), TC_TBO_056: tboForm(),
  TC_TBO_057: { j: J07, rfp: RFP_ONB, srs: `${F_COMMON} · no specific requirement in BRD (keyboard accessibility)`, dec: NONE },
  TC_TBO_058: common(', RTM-0123'),
  TC_TBO_059: { j: J07, rfp: RFP_ONB, srs: 'RTM-0720, RTM-0698 · UJ-IDR-07 alternative flow "Do it later"', dec: NONE },
  TC_TBO_060: { j: J07, rfp: RFP_ONB, srs: 'RTM-0012, RTM-0717, RTM-0718, RTM-0150 · BRD BR-07-10', dec: 'DEC-IDR-085 (individuals verified automatically)',
    note: 'BRD: an individual persona becomes "Verified" when checks pass (BR-07-10); SIT shows "Published".' },
  TC_TBO_061: { j: J07, rfp: RFP_ONB, srs: 'RTM-0717, RTM-0699', dec: NONE },
  TC_TBO_062: common(' · square-image rule not in BRD'),
  TC_TBO_063: { j: J07, rfp: RFP_ONB, srs: `RTM-0714, RTM-0738 · ${F_TBO}`, dec: 'DEC-IDR-062',
    note: 'BRD RTM-0714 (Step 3 shows only the chosen persona form) and RTM-0738 (one template per persona) support this defect.' },
  // ---- Dashboard after publish
  TC_TBO_064: { j: J09, rfp: RFP_PROF, srs: `${SRS_HOME} · RTM-0173, RTM-0018 · BRD BR-09-06`, dec: 'View-only dashboard decided 11 Nov 2026 (Navneet)',
    note: 'BRD statuses: Verified / Under DPIIT review / Clarification asked / Rejected (BR-09-06); SIT shows "Published".' },
  TC_TBO_065: { j: 'UJ-IDR-26 / J-IDR-017; SF-IDR-07 / J-IDR-088', rfp: RFP_CHK, srs: 'RTM-0765 · Form IDR-F097 Profile completion brackets · BRD BR-SF07-06', dec: 'None specific (completeness calculation not stated in BRD)' },
  TC_TBO_066: { j: 'SF-IDR-07 / J-IDR-085; UJ-IDR-10 / J-IDR-008', rfp: 'RFP §8.4.1 (p.70)', srs: 'RTM-0107, RTM-0123 · Form IDR-F011 Notification settings · BRD BR-SF07-02', dec: NONE },
  TC_TBO_067: { j: J09, rfp: RFP_PROF, srs: `${SRS_HOME} · RTM-0173 · BRD BR-09-07 (R1 tiles only)`, dec: 'Tiles R1 only - decided 11 Nov 2026' },
  TC_TBO_068: { j: `UJ-IDR-10; ${J08}`, rfp: RFP_ONB, srs: 'RTM-0123, RTM-0145', dec: NONE },
  TC_TBO_069: { j: J05, rfp: 'RFP §8.15.1 req 3 (p.103)', srs: 'RTM-0132, RTM-0125 · BRD BR-05-11', dec: NONE },
  TC_TBO_070: { j: J26, rfp: RFP_PROF, srs: 'RTM-0699, RTM-0177 · Form IDR-F042 Edit Startup India Profile', dec: 'DEC-IDR-062' },
  TC_TBO_071: { j: 'UJ-IDR-10 / J-IDR-109; UJ-IDR-26 / J-IDR-017', rfp: RFP_PROF, srs: 'RTM-0746, RTM-0172 · BRD BR-10-13', dec: 'IDR-OP-51 closed 20 Nov 2026 (Prashant); DEC-IDR-061' },
  TC_TBO_072: { j: `${J08}; UJ-IDR-09 / J-IDR-015`, rfp: RFP_ONB, srs: 'RTM-0702, RTM-0145', dec: DEC_PERSONAS },
  TC_TBO_073: { j: J26, rfp: RFP_PROF, srs: `RTM-0699, RTM-0177 · ${F_COMMON}; ${F_TBO}`, dec: 'DEC-IDR-062' },
  TC_TBO_074: { j: J26, rfp: RFP_PROF, srs: `RTM-0699 · ${F_COMMON}`, dec: NONE },
  TC_TBO_075: { j: J26, rfp: RFP_PROF, srs: `RTM-0699 · ${F_COMMON}`, dec: NONE },
  TC_TBO_076: { j: J26, rfp: RFP_PROF, srs: 'RTM-0699', dec: NONE },
  TC_TBO_077: { j: J26, rfp: RFP_PROF, srs: 'RTM-0699, RTM-0177 · BRD BR-26-03 (no review for individuals; publishes immediately)', dec: 'DEC-IDR-062' },
  TC_TBO_078: { j: J26, rfp: RFP_PROF, srs: `RTM-0699 · ${F_COMMON}`, dec: NONE },
  TC_TBO_079: { j: 'UJ-IDR-10 / J-IDR-007', rfp: 'RFP §8.15.1 req 3 (p.103)', srs: 'RTM-0123, RTM-0126 · BRD BR-10-05', dec: 'Password rules from DPIIT policy - Prashant, 14 Nov 2026' },
  TC_TBO_080: { j: J05, rfp: 'RFP §8.15.1 req 3 (p.103)', srs: 'RTM-0125 (session handling)', dec: NONE },
  // ---- Individual Investor added to the same login
  TC_INV_001: { j: J08, rfp: RFP_ONB, srs: 'RTM-0145, RTM-0702, RTM-0703 · BRD BR-08-02', dec: DEC_PERSONAS },
  TC_INV_002: { j: J08, rfp: RFP_ONB, srs: 'RTM-0704 · Form IDR-F036 New persona · BRD BR-08-04', dec: DEC_PERSONAS },
  TC_INV_003: { j: J08, rfp: RFP_ONB, srs: `RTM-0705, RTM-0704 · ${F_COMMON}; ${F_INV}`, dec: DEC_PERSONAS },
  TC_INV_004: invForm(', RTM-0692, RTM-0695'),
  TC_INV_005: invForm(), TC_INV_006: invForm(),
  TC_INV_010: invForm(), TC_INV_011: invForm(), TC_INV_012: invForm(), TC_INV_013: invForm(), TC_INV_014: invForm(),
  TC_INV_015: invForm(), TC_INV_016: invForm(), TC_INV_017: invForm(), TC_INV_018: invForm(), TC_INV_019: invForm(),
  TC_INV_020: invForm(), TC_INV_021: invForm(), TC_INV_022: invForm(), TC_INV_023: invForm(), TC_INV_024: invForm(),
  TC_INV_025: { j: J08, rfp: RFP_ONB, srs: `RTM-0705, RTM-0714, RTM-0738 · ${F_INV}`, dec: 'DEC-IDR-062',
    note: 'BRD RTM-0705 (Add persona reuses the persona form) and RTM-0714 support this defect.' },
  TC_INV_026: { j: J08, rfp: RFP_ONB, srs: `${F_COMMON} · RTM-0705`, dec: NONE },
  TC_INV_030: { j: J08, rfp: RFP_ONB, srs: 'RTM-0141, RTM-0145, RTM-0150 · Form IDR-F036 New persona · BRD BR-08-08', dec: 'DEC-IDR-085; DEC-IDR-090',
    note: 'BRD: Individual Investor must verify via TiE, LetsVenture or self-declaration (RTM-0725, BR-07-09); no such step was seen on the SIT form - add a test case.' },
  TC_INV_031: { j: J09, rfp: RFP_PROF, srs: `${SRS_HOME} · RTM-0173, RTM-0141`, dec: 'View-only dashboard decided 11 Nov 2026 (Navneet)' },
  TC_INV_032: { j: J08, rfp: RFP_ONB, srs: 'RTM-0702, RTM-0703 · BRD BR-08-02', dec: DEC_PERSONAS },
  TC_INV_033: { j: J26, rfp: RFP_PROF, srs: `RTM-0699 · ${F_INV}`, dec: 'DEC-IDR-062' },
  // ---- Register as an Organisation: sign-up (UJ-IDR-01)
  TC_ORG_001: oSign('BR-01-01'), TC_ORG_002: oSign('BR-01-01'), TC_ORG_003: oSign('BR-01-06'),
  TC_ORG_004: oSign('BR-01-01 (Organisation needs entity name)'), TC_ORG_005: oSign('BR-01-01'), TC_ORG_006: oSign('BR-01-01'),
  TC_ORG_007: oSign('BR-01-01'), TC_ORG_008: oSign('BR-01-01'),
  TC_ORG_009: { ...oSign('BR-01-01'), note: 'BRD BR-01-01 requires an entity name but gives no character rule; the same rule was logged for TBO (TC_TBO_054, name of organisation with special characters only).' },
  TC_ORG_010: { ...oSign('BR-01-01'), note: 'The BRD does not state the allowed character set for organisation names - BA to confirm Hindi / regional-script names (trusts, societies).' },
  TC_ORG_011: oSign('BR-01-08'), TC_ORG_012: oSign('BR-01-03', O.D_OTP),
  TC_ORG_013: { ...oSign('BR-01-03, BR-01-04', O.D_OTP), note: 'UJ-IDR-01 exception flow: "Wrong OTP shows attempts left" - one clear message expected.' },
  TC_ORG_014: oSign('BR-01-08'),
  TC_ORG_015: { ...oSign('BR-01-08', O.D_TERMS), rfp: O.RFP_MOB }, TC_ORG_016: { ...oSign('BR-01-08', O.D_TERMS), rfp: O.RFP_MOB }, TC_ORG_017: { ...oSign('BR-01-08', O.D_TERMS), rfp: O.RFP_MOB },
  TC_ORG_018: oSign('BR-01-06', O.D_PW), TC_ORG_019: oSign('BR-01-06', O.D_PW), TC_ORG_020: oSign('BR-01-06', O.D_PW), TC_ORG_021: oSign('BR-01-06', O.D_PW), TC_ORG_022: oSign('BR-01-06'),
  TC_ORG_108: { ...oSign('BR-01-06', O.D_PW), note: 'The rule "Password must not contain your name, e-mail or mobile number" is not written in the BRD; password rules follow the DPIIT policy (BR-IDR-068) - BA to confirm.' },
  TC_ORG_023: { ...oSign('BR-01-06, BR-01-07', O.D_TERMS), rfp: O.RFP_MOB },
  TC_ORG_024: { ...oSign('BR-01-07', O.D_TERMS), rfp: O.RFP_MOB, note: 'BR-01-07: terms acceptance is mandatory and stored with its version - the user must be able to read the Terms & Conditions; supports this defect (same as TC_REG_009).' },
  TC_ORG_025: { j: 'UJ-IDR-01 / J-IDR-001; UJ-IDR-05 / J-IDR-002', rfp: O.RFP_SIGN, srs: O.F001 + ' · UJ-IDR-01 exception flow ("Log in" link)', dec: NONE },
  TC_ORG_026: oSign('BR-01-03', O.D_OTP), TC_ORG_027: { ...oSign('BR-01-03, BR-01-08', O.D_OTP), rfp: O.RFP_MOB },
  TC_ORG_028: { ...oSign('BR-01-06, BR-01-07', O.D_TERMS), rfp: O.RFP_MOB },
  TC_ORG_029: { j: 'UJ-IDR-01 / J-IDR-001, J-IDR-080', rfp: O.RFP_ID, srs: 'RTM-0103, RTM-0106, RTM-0119, RTM-0136 · ' + O.F001 + ' · BRD BR-01-09, BR-01-11', dec: O.D_ID },
  TC_ORG_030: { j: 'UJ-IDR-01 / J-IDR-001; UJ-IDR-07 / J-IDR-012', rfp: O.RFP_ID, srs: 'RTM-0103, RTM-0012 · UJ-IDR-01 main flow 6', dec: O.D_ID,
    note: 'BRD pop-up buttons are "Update profile" and "Skip for now"; SIT shows "Complete Your Profile" and "Skip to Dashboard" - BA to confirm the labels.' },
  TC_ORG_031: { j: O.J01, rfp: 'RFP §8.6.1 (area of RTM-0764)', srs: 'RTM-0764 (one account per e-mail) · ' + O.F001 + ' · BRD BR-01-08', dec: NONE,
    note: 'UJ-IDR-01 exception flow: "E-mail registered: Log in and Forgot password links" - supports this defect.' },
  TC_ORG_032: { j: O.J01, rfp: 'RFP §8.6.1 (area of RTM-0764)', srs: 'RTM-0764 (one account per e-mail) · ' + O.F001 + ' · BRD BR-01-08', dec: NONE },
  TC_ORG_033: { j: O.J01, rfp: O.RFP_MOB, srs: O.F001 + ' · BRD BR-01-08', dec: O.D_TERMS,
    note: 'BRD message "This mobile number is already registered with BHASKAR"; SIT "This mobile number already has an account. Log in or reset your password." - wording to be aligned.' },
  // ---- Choose persona (UJ-IDR-07 Step 1)
  TC_ORG_034: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0012, RTM-0711 · Forms IDR-F024 to IDR-F033 · BRD BR-07-02', dec: DEC_ORDER,
    note: 'BR-21-01: only the Super Admin creates Government Body accounts (DEC-IDR-092), yet "Government Bodies" is offered at self-service onboarding - BA decision.' },
  TC_ORG_035: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0012, RTM-0711 · BRD BR-07-02', dec: NONE },
  TC_ORG_036: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0711 · BRD BR-07-02 (exactly one persona)', dec: DEC_ORDER },
  TC_ORG_037: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0711 · BRD BR-07-02 (exactly one persona)', dec: DEC_ORDER },
  TC_ORG_038: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0712 (screens headed "Onboard as ...")', dec: DEC_ORDER, note: 'RTM-0712 is In R1 (Full) - supports this defect.' },
  TC_ORG_039: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0698, RTM-0720 · UJ-IDR-07 alternative flow "Do it later"', dec: NONE },
  TC_ORG_040: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0709, RTM-0713 · BRD BR-07-01', dec: DEC_ORDER },
  // ---- Contact Card (UJ-IDR-07 Step 2)
  TC_ORG_041: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0713, RTM-0104 · ' + O.F015 + ' · BRD BR-07-03', dec: O.D_NAT,
    note: 'BR-07-03: "Nationality" is asked and there is no "Country of incorporation"; SIT shows "Country of Registration / Incorporation" (locked to India) - BA decision.' },
  TC_ORG_042: oCC(), TC_ORG_043: oCC(), TC_ORG_044: oCC(), TC_ORG_045: oCC(),
  TC_ORG_046: { ...oCC(), srs: 'RTM-0713 · ' + O.F015 + ' · UJ-IDR-07 exception "PIN not found: type state and district"', dec: 'None specific (hand-typed state: date Not stated in BRD)' },
  TC_ORG_047: oPan(), TC_ORG_048: oPan(), TC_ORG_049: oPan(),
  TC_ORG_050: { ...oPan(), note: 'BR-SF03-04: the 4th character must suit the entity type - an unknown type letter is an invalid PAN, not an individual PAN.' },
  TC_ORG_051: oCC(), TC_ORG_052: oCC(), TC_ORG_053: oCC(), TC_ORG_054: oCC(),
  TC_ORG_055: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0709 · BRD BR-07-01', dec: DEC_ORDER },
  TC_ORG_056: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0709, RTM-0713 · ' + O.F015 + ' · UJ-IDR-07 main flow 2 (draft saved at each Next)', dec: DEC_ORDER },
  TC_ORG_057: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0709, RTM-0713 · ' + O.F015 + ' · UJ-IDR-07 main flow 2 (draft saved at each Next)', dec: DEC_ORDER },
  // ---- Entity details on the Startup form (UJ-IDR-07 Step 3 / UJ-IDR-11)
  TC_ORG_058: { j: O.J0711, rfp: O.RFP_ENT, srs: 'RTM-0104 · ' + O.F024 + ' · BRD BR-07-04', dec: O.D_FORMS,
    note: 'BR-07-04 and SF-IDR-04 ("type of entity one list of 14 legal forms") support this defect; Cooperative Society is also needed for recognition (BR-14-02, DEC-IDR-106).' },
  TC_ORG_059: { j: O.J0711, rfp: O.RFP_MCA, srs: 'RTM-0104, RTM-0579 · ' + O.F024 + ' · BRD BR-07-04', dec: O.D_FORMS },
  TC_ORG_060: { j: O.J0711, rfp: O.RFP_MCA, srs: 'RTM-0104, RTM-0579 · ' + O.F024 + ' · BRD BR-07-04', dec: O.D_FORMS, note: 'BR-07-04: CIN for company, LLPIN for LLP - supports this defect.' },
  TC_ORG_061: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-11; SF-IDR-03 / J-IDR-071', rfp: O.RFP_MCA, srs: 'RTM-0579, RTM-0581, RTM-0723 · ' + O.F024 + ' · BRD BR-07-05, BR-07-06', dec: O.D_LIVE,
    note: 'BR-07-05 (CIN validated with MCA) needs a well-formed CIN; the join page of SIT (form IDR-F049) already checks "A CIN has 21 characters" - supports this defect.' },
  TC_ORG_062: oEnt(), TC_ORG_063: { ...oEnt(), note: 'The BRD gives no length for the legal name (field pages of the forms are not in the BRD) - limit to be confirmed by BA.' },
  TC_ORG_064: { j: O.J0711, rfp: O.RFP_ENT, srs: 'RTM-0104, RTM-0581 · ' + O.F024 + ' · BRD BR-07-05, BR-14-03, BR-15-03', dec: 'DEC-IDR-124 (validity from incorporation date)',
    note: 'The incorporation date drives eligibility (BR-14-03) and certificate validity (BR-15-03, DEC-IDR-124) - a future date must be refused.' },
  TC_ORG_065: { j: O.J0711, rfp: O.RFP_ENT, srs: 'RTM-0104 · ' + O.F015 + '; ' + O.F024, dec: 'IDR-OP-193 (typed incorporation date recommended)', note: 'IDR-OP-193: the incorporation date drives eligibility and validity, so the two values must agree.' },
  TC_ORG_066: { j: 'UJ-IDR-07 / J-IDR-012; SF-IDR-03 / J-IDR-073', rfp: O.RFP_CHK, srs: 'RTM-0111 · ' + O.F024 + ' · BRD BR-SF03-08, BR-SF03-09', dec: O.D_GST,
    note: 'BR-SF03-08 (GSTIN 15 characters, characters 3 to 12 equal the entity PAN) supports this defect.' },
  TC_ORG_067: oEnt(), TC_ORG_068: oEnt(), TC_ORG_069: oEnt(', RTM-0716'),
  TC_ORG_070: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0716 · ' + O.F024, dec: NONE },
  // ---- Persona details - Startup
  TC_ORG_071: oP4(), TC_ORG_072: oP4(), TC_ORG_073: oP4(),
  TC_ORG_074: { ...oP4(), note: 'RTM-0738 (one template per persona) and RTM-0714 (Step 3 shows the chosen persona only) support this defect; the field list of IDR-F016 is not in the BRD - BA to confirm which common fields apply to organisations.' },
  TC_ORG_075: oP4(), TC_ORG_076: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0698, RTM-0720 · UJ-IDR-07 alternative flow "Do it later"', dec: NONE },
  // ---- Submit and after submit
  TC_ORG_077: { j: O.J0711, rfp: RFP_ONB, srs: 'RTM-0104, RTM-0106, RTM-0716, RTM-0717 · ' + O.F024 + ' · BRD BR-07-01, BR-11-01', dec: DEC_ORDER },
  TC_ORG_078: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-08 / J-IDR-081; UJ-IDR-11', rfp: RFP_ONB, srs: 'SRS FR-EUP-015, FR-EUP-017 · RTM-0150, RTM-0159, RTM-0718 · BRD BR-07-10, BR-08-08, BR-09-06, BR-11-05', dec: O.D_VERIF,
    note: 'BR-07-10 / BR-08-08 / RTM-0150: organisation personas always go to DPIIT review - supports this defect. Status labels differ inside the BRD ("Under DPIIT review" vs "Verification pending", 23 Nov 2026).' },
  TC_ORG_079: { j: 'UJ-IDR-09 / J-IDR-018; UJ-IDR-11', rfp: RFP_PROF, srs: 'SRS FR-EUP-015, FR-EUP-017 · RTM-0173, RTM-0106, RTM-0136 · BRD BR-11-01, BR-09-06', dec: 'View-only dashboard decided 11 Nov 2026 (Navneet)',
    note: 'Two BHASKAR IDs are shown for one organisation account (user and entity); RTM-0136 and IDR-OP-147 (BHASKAR ID assigned to the entity) - BA to confirm.' },
  TC_ORG_080: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-12 / J-IDR-020', rfp: 'RFP §8.6.1, pp.73-74', srs: 'RTM-0729, RTM-0718, RTM-0727 · BRD BR-07-11, BR-12-01', dec: 'Multi-user entities - Navneet, 11 Nov 2026',
    note: 'BR-07-11 / BR-12-01 / RTM-0729 support this defect. The role list shows "Co-administrator", which IDR-OP-04 says was dropped (DEC-IDR-066).' },
  TC_ORG_081: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-08 / J-IDR-014; UJ-IDR-14 / J-IDR-023', rfp: O.RFP_CHK, srs: 'RTM-0718, RTM-0727, RTM-0729 · BRD BR-07-11, BR-11-07', dec: 'Auto-verification, limited access - Decided 4 Nov 2026 (Q1, Q5); 11 Nov 2026',
    note: 'BR-07-11 (until Verified, publishing and service applications locked) supports this defect.' },
  TC_ORG_082: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-26 / J-IDR-017', rfp: O.RFP_CHK, srs: 'RTM-0581 · BRD BR-07-07, BR-26-01', dec: O.D_LOCK, note: 'BR-07-07 / BR-26-01 support this defect.' },
  TC_ORG_083: { j: 'UJ-IDR-07 / J-IDR-012; SF-IDR-03 / J-IDR-071', rfp: O.RFP_MCA, srs: 'RTM-0579, RTM-0581, RTM-0111, RTM-0176 · BRD BR-SF03-02, BR-SF03-03, BR-07-05', dec: O.D_MCA,
    note: 'Blocker: on SIT the MCA source is "none (interim)", so BR-07-05 / BR-11-02 (legal name, date and address pre-filled and locked from MCA) cannot be tested; IDR-OP-22 (integration access) is open.' },
  TC_ORG_084: { j: O.J0711, rfp: O.RFP_DOC, srs: 'RTM-0105, RTM-0151 · ' + O.F034 + ' · BRD BR-11-04', dec: NONE,
    note: 'BRD: documents and the authorisation letter belong to onboarding Step 3 (UJ-IDR-07 main flow 3, RTM-0151); SIT asks for them after onboarding on "Entity verification" - BA decision.' },
  TC_ORG_085: { j: O.J0711, rfp: O.RFP_DOC, srs: 'RTM-0105 · ' + O.F034 + ' · BRD BR-11-04', dec: NONE, note: 'The 5 MB limit is not stated in the BRD.' },
  TC_ORG_086: { j: O.J0711, rfp: O.RFP_DOC, srs: 'RTM-0105 · ' + O.F034 + ' · BRD BR-11-04', dec: NONE },
  TC_ORG_087: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-11; UJ-IDR-19 / J-IDR-043', rfp: 'RFP §8.6.1 (F8.6.1-05, F8.6.1-10)', srs: 'RTM-0105, RTM-0110, RTM-0150, RTM-0159 · ' + O.F034 + ' · BRD BR-07-10, BR-11-05', dec: 'DEC-IDR-085; DEC-IDR-090' },
  TC_ORG_088: { j: 'UJ-IDR-08 / J-IDR-014; UJ-IDR-11', rfp: O.RFP_CHK, srs: 'RTM-0718, RTM-0719 · BRD BR-08-09', dec: NONE },
  // ---- Second organisation: duplicates and Ask to join (UJ-IDR-25)
  TC_ORG_089: oSign('BR-01-01'),
  TC_ORG_090: { j: 'UJ-IDR-01 / J-IDR-001; UJ-IDR-07 / J-IDR-012', rfp: RFP_ONB, srs: 'RTM-0707, RTM-0710, RTM-0698 · UJ-IDR-01 main flow 6 ("Skip for now" opens landing page logged in)', dec: NONE,
    note: 'UJ-IDR-09 notes that an empty-state Home may conflict with RTM-0707 / RTM-0710.' },
  TC_ORG_091: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0711 · BRD BR-07-02', dec: DEC_ORDER },
  TC_ORG_092: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-25 / J-IDR-021', rfp: O.RFP_CHK, srs: 'RTM-0723, RTM-0764 · ' + O.F015 + ' · BRD BR-07-06, BR-25-01', dec: O.D_JOIN,
    note: 'BR-07-06 / BR-25-01 / RTM-0723: a duplicate PAN offers "Request to join" - supports this defect.' },
  TC_ORG_093: { j: O.J07, rfp: RFP_ONB, srs: 'RTM-0709 · UJ-IDR-07 main flow 1 ("Do it later" and "Log out")', dec: NONE },
  TC_ORG_094: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-25 / J-IDR-021; UJ-IDR-11', rfp: O.RFP_CHK, srs: 'RTM-0723 · ' + O.F024 + ' · BRD BR-07-06, BR-25-03, BR-11-03', dec: O.D_JOIN + '; IDR-OP-128 (duplicate check at Step 3)',
    note: 'BR-07-06 ("blocked") and BR-25-02 (only draft IDs with no persona may request) support this defect.' },
  TC_ORG_095: { j: O.J25, rfp: O.RFP_CHK, srs: 'RTM-0723 · ' + O.F049 + ' · BRD BR-25-01', dec: 'New request-to-join flow - Decided 4 Nov 2026 (Q3)', note: 'BRD label "Request to join"; SIT "Ask to join the organisation".' },
  TC_ORG_096: { j: O.J25, rfp: O.RFP_CHK, srs: O.F049 + ' · BRD BR-25-01', dec: 'New request-to-join flow - Decided 4 Nov 2026 (Q3)' },
  TC_ORG_097: { j: O.J25, rfp: O.RFP_CHK, srs: 'RTM-0723, RTM-0724 · ' + O.F049 + ' · BRD BR-25-02, BR-25-03', dec: 'New request-to-join flow - Decided 4 Nov 2026 (Q3); DEC-IDR-013' },
  TC_ORG_098: { j: 'UJ-IDR-25 / J-IDR-021; UJ-IDR-12 / J-IDR-020', rfp: O.RFP_CHK, srs: 'RTM-0724 · ' + O.F050 + ' · BRD BR-25-04', dec: 'New request-to-join flow - Decided 4 Nov 2026 (Q3)' },
  TC_ORG_109: { j: O.J25, rfp: O.RFP_CHK, srs: 'RTM-0723, RTM-0724 · ' + O.F049 + ' · BRD BR-25-01, BR-25-02', dec: 'New request-to-join flow - Decided 4 Nov 2026 (Q3); DEC-IDR-013' },
  TC_ORG_110: { j: O.J25, rfp: O.RFP_CHK, srs: O.F049 + ' · UJ-IDR-25 main flow 1 (pending request with "Cancel request")', dec: 'New request-to-join flow - Decided 4 Nov 2026 (Q3)', note: 'BRD button label "Cancel request".' },
  // ---- Database checks (read-only)
  TC_ORG_099: oDb('UJ-IDR-01 / J-IDR-001, J-IDR-080', O.RFP_ID, 'RTM-0103, RTM-0119 · BRD BR-01-01, BR-01-09', O.D_ID),
  TC_ORG_100: oDb(O.J0711, O.RFP_ENT, 'RTM-0104, RTM-0119 · BRD BR-11-07, BR-11-08'),
  TC_ORG_101: oDb(O.J0711, 'RFP §8.6.1 (F8.6.1-06)', 'RTM-0106, RTM-0150 · BRD BR-11-01, BR-07-10', 'DEC-IDR-085',
    'role_master.verification_required = false for the organisation personas contradicts RTM-0150 (organisations to DPIIT) - root cause of TC_ORG_078.'),
  TC_ORG_102: oDb(O.J07, O.RFP_PAN, 'RTM-0713, RTM-0583 · ' + O.F015 + ' · BRD BR-07-07', NONE, 'pan_status "pending": the PAN verification route is still open (IDR-OP-160).'),
  TC_ORG_103: oDb(O.J0711, O.RFP_DOC, 'RTM-0105 · ' + O.F034 + ' · BRD BR-11-04'),
  TC_ORG_104: oDb(O.J01, O.RFP_MOB, O.F001 + ' · BRD BR-01-07', 'Terms stored (SIH-FR-14-044) - Prashant, 14 Nov 2026'),
  TC_ORG_105: oDb(O.J01, O.RFP_SIGN, 'RTM-0103 · ' + O.F001 + ' · BRD BR-01-01'),
  TC_ORG_106: oDb('UJ-IDR-07 / J-IDR-012; UJ-IDR-11; SF-IDR-08 / J-IDR-082', 'RFP §8.6.1 (area of RTM-0764)', 'RTM-0723, RTM-0764 · BRD BR-07-06, BR-11-03, BR-SF08-04', 'X-NP-34 (14 Nov 2026)'),
  // ---- Lock check (server)
  TC_ORG_107: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-26 / J-IDR-017', rfp: O.RFP_CHK, srs: 'RTM-0581 · BRD BR-07-07, BR-26-01', dec: O.D_LOCK, note: 'BR-07-07 ("server enforces") supports this defect.' },
};
