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
};
