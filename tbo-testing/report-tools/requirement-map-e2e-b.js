// Requirement references for the E2E part B cases (Persona Selection page, Individual > Traditional Business Owner).
// Every ID below was checked against BRD.md (IDR R1): UJ-IDR-07 / J-IDR-012, BR-07-01..11, RTM-0687/0690/0692/0695/0698/0707/0709-0714/0717/0718/0720/0723/0738/0764,
// forms IDR-F015, IDR-F016, IDR-F018, DEC-IDR-062, DEC-IDR-085.
// The BRD gives no field lengths, character rules or message texts for these forms; lengths observed on SIT are tested as the field limits.
//   j → journey / sub-journey IDs, rfp → RFP section/page, srs → RTM / form / BRD rule IDs, dec → decision, note → BRD vs SIT remark.

const J07 = 'UJ-IDR-07 / J-IDR-012';
const RFP_ONB = 'RFP §8.6.1, §8.6.2 (pp.73-75)';
const RFP_CHK = 'RFP §8.6.1 (p.73)';
const NONE = 'None specific';
const DEC_ORDER = 'Onboarding order decided 4 Nov 2026; restructured 18 Nov 2026 (Prashant)';
const F_CC = 'Form IDR-F015 Contact Card';
const F_COMMON = 'Form IDR-F016 Common for all Personas';
const F_TBO = 'Form IDR-F018 Individual: Traditional Business Owner';

const step2 = (srs, extra = {}) => ({ j: J07, rfp: RFP_ONB, srs, dec: DEC_ORDER, ...extra });
const cc = (extra = '', more = {}) => ({ j: J07, rfp: RFP_ONB, srs: `${F_CC} · RTM-0713${extra}`, dec: NONE, ...more });
const common = (extra = '', more = {}) => ({ j: J07, rfp: RFP_ONB, srs: `${F_COMMON} · RTM-0713${extra}`, dec: NONE, ...more });
const tbo = (extra = '', more = {}) => ({ j: J07, rfp: RFP_ONB, srs: `${F_TBO} · RTM-0714, RTM-0738${extra}`, dec: 'DEC-IDR-062', ...more });
const pan = { j: J07, rfp: RFP_CHK, srs: `RTM-0583, RTM-0764 · ${F_CC} · BRD BR-07-07`, dec: 'Live PAN check: change log 18 Nov 2026 (Prashant); PAN lock decided 20 Nov 2026' };
const geo = (more = {}) => ({ j: J07, rfp: RFP_ONB, srs: `${F_CC} · RTM-0713, RTM-0687, RTM-0690`, dec: NONE, ...more });
const alt = (extra = '') => ({ j: J07, rfp: RFP_ONB, srs: `${F_CC} · RTM-0713${extra}`, dec: NONE });

const map = {
  // ---- Step 2 Choose Persona
  TC_E2E_PER_010: step2('RTM-0012, RTM-0711 · BRD BR-07-02 (7 individual personas)'),
  TC_E2E_PER_011: step2('RTM-0712 · RTM-0709', { note: 'BRD calls the identifier "BHASKAR ID"; SIT shows "Startup India ID" - BA to confirm the label.' }),
  TC_E2E_PER_012: step2('RTM-0711 · BRD BR-07-02'),
  TC_E2E_PER_013: step2('RTM-0711 · no description text specified in the BRD', { note: 'BRD does not give persona description texts; Student and Explorer showing the same text looks like a content slip.' }),
  TC_E2E_PER_014: step2('RTM-0711 · BRD BR-07-02 (exactly one persona)'),
  TC_E2E_PER_015: step2('RTM-0711 · BRD BR-07-02'),
  TC_E2E_PER_016: step2('RTM-0711 · BRD BR-07-02'),
  TC_E2E_PER_017: step2('RTM-0711 · BRD BR-07-02 (exactly one persona)'),
  TC_E2E_PER_018: step2('RTM-0711 · BRD BR-07-02'),
  TC_E2E_PER_019: step2('RTM-0709 · UJ-IDR-07 main flow step 1 ("Do it later" and "Log out")', { note: 'BRD main flow 1: steps 1-2-3 carry "Do it later" and "Log out"; SIT Step 2 has no Logout button - supports this defect.' }),
  TC_E2E_PER_020: step2('RTM-0720, RTM-0698 · UJ-IDR-07 alternative flow "Do it later"'),
  TC_E2E_PER_021: step2('RTM-0707, RTM-0710 · user must be logged in (UJ-IDR-07 pre-conditions)'),
  TC_E2E_PER_022: step2('RTM-0709, RTM-0713, RTM-0714 · BRD BR-07-01'),
  TC_E2E_PER_023: step2('RTM-0709 · draft kept at each step (UJ-IDR-07 main flow 2)'),
  // ---- Step 3 Contact Card
  TC_E2E_PER_024: cc(', RTM-0709 · BRD BR-07-01'),
  TC_E2E_PER_025: cc(),
  TC_E2E_PER_026: cc(' · BRD BR-07-03 (nationality asked, India default)'),
  TC_E2E_PER_027: cc(' · persona text "above the age of 18"', { note: 'Persona descriptions in the BRD flow state "above the age of 18"; 2008 is the latest year offered in 2026.' }),
  TC_E2E_PER_028: cc(),
  TC_E2E_PER_029: cc(),
  TC_E2E_PER_030: cc(), TC_E2E_PER_031: cc(), TC_E2E_PER_032: cc(', RTM-0583'), TC_E2E_PER_033: geo(), TC_E2E_PER_034: geo(), TC_E2E_PER_035: geo(),
  TC_E2E_PER_036: cc(), TC_E2E_PER_037: common(), TC_E2E_PER_038: common(), TC_E2E_PER_039: common(), TC_E2E_PER_040: common(', RTM-0692'), TC_E2E_PER_041: common(', RTM-0695'),
  TC_E2E_PER_042: cc(' · UJ-IDR-07 main flow 2 (nationality and mandatory data checked at "Next")', { note: 'Question is marked mandatory (red asterisk) on SIT but the form is saved without an answer. BRD does not say whether it is mandatory - BA to confirm; either enforce it or drop the asterisk.' }),
  TC_E2E_PER_043: cc(', RTM-0709 · BRD BR-07-01'),
  TC_E2E_PER_044: geo(), TC_E2E_PER_045: geo({ note: 'BRD RTM-0687: child lists reload when the parent value changes.' }),
  TC_E2E_PER_046: geo(), TC_E2E_PER_047: geo({ note: 'BRD RTM-0687: State and District must follow the PIN value; a State kept from the previous PIN does not.' }),
  TC_E2E_PER_048: geo(), TC_E2E_PER_049: geo(), TC_E2E_PER_050: geo(), TC_E2E_PER_051: geo(),
  TC_E2E_PER_052: geo({ srs: `${F_CC} · RTM-0713, RTM-0687 · UJ-IDR-07 exception flow "PIN not found: type state and district"` }),
  TC_E2E_PER_053: geo(),
  TC_E2E_PER_054: pan, TC_E2E_PER_055: pan, TC_E2E_PER_056: pan, TC_E2E_PER_057: pan, TC_E2E_PER_058: pan, TC_E2E_PER_059: pan, TC_E2E_PER_060: pan, TC_E2E_PER_061: pan,
  TC_E2E_PER_062: alt(), TC_E2E_PER_063: alt(', RTM-0764 (one account per e-mail)'), TC_E2E_PER_064: alt(), TC_E2E_PER_065: alt(), TC_E2E_PER_066: alt(), TC_E2E_PER_067: alt(),
  TC_E2E_PER_068: alt(), TC_E2E_PER_069: alt(), TC_E2E_PER_070: alt(),
  TC_E2E_PER_071: { j: J07, rfp: RFP_ONB, srs: `${F_CC} · RTM-0709 · draft kept at each step (UJ-IDR-07 main flow 2)`, dec: DEC_ORDER },
  TC_E2E_PER_072: { j: J07, rfp: RFP_ONB, srs: `${F_CC} · RTM-0709 · draft kept at each step (UJ-IDR-07 main flow 2)`, dec: DEC_ORDER,
    note: 'BRD main flow 2: draft saved at each Next/Save draft. SIT API /me/contact-card returns the saved values but the page leaves the form empty after a reload.' },
  TC_E2E_PER_073: geo({ srs: `${F_CC} · RTM-0713, RTM-0687 · UJ-IDR-07 exception flow "PIN not found: type state and district"` }),
  TC_E2E_PER_074: { j: J07, rfp: RFP_CHK, srs: 'RTM-0723, RTM-0764 · BRD BR-07-06', dec: 'Decided 4 Nov 2026 (Q3); X-NP-34 (14 Nov 2026)' },
  TC_E2E_PER_075: step2('RTM-0720, RTM-0698 · UJ-IDR-07 alternative flow "Do it later"'),
  TC_E2E_PER_076: { j: J07, rfp: RFP_ONB, srs: `RTM-0709, RTM-0713 · ${F_CC} · BRD BR-07-01`, dec: DEC_ORDER },
  TC_E2E_PER_077: common(), TC_E2E_PER_078: common(), TC_E2E_PER_079: common(), TC_E2E_PER_144: common(), TC_E2E_PER_145: common(),
  // ---- Step 4 Persona Details
  TC_E2E_PER_080: tbo(` · ${F_COMMON}`, { dec: 'DEC-IDR-062; DEC-ALL-005' }),
  TC_E2E_PER_081: { j: J07, rfp: RFP_ONB, srs: `${F_COMMON}; ${F_TBO} · RTM-0713, RTM-0714 · BRD BR-07-01 ("Contact Card and common details once")`, dec: 'DEC-IDR-062',
    note: 'BRD objective: user "gives Contact Card and common details once, then persona form". SIT asks headline, introduction, sector, stakeholder, address and picture on both Step 3 and Step 4 and does not carry the Step 3 values over.' },
  TC_E2E_PER_083: common(), TC_E2E_PER_084: common(), TC_E2E_PER_085: common(', RTM-0692'), TC_E2E_PER_086: common(), TC_E2E_PER_087: common(', RTM-0695'), TC_E2E_PER_088: common(),
  TC_E2E_PER_089: tbo(), TC_E2E_PER_090: tbo(' · BRD BR-07-03'), TC_E2E_PER_091: tbo(', RTM-0687'), TC_E2E_PER_092: tbo(', RTM-0687'), TC_E2E_PER_093: tbo(),
  TC_E2E_PER_094: tbo(` · ${F_COMMON}`, { dec: 'DEC-IDR-062' }),
  TC_E2E_PER_095: common(), TC_E2E_PER_096: common(), TC_E2E_PER_097: common(), TC_E2E_PER_098: common(), TC_E2E_PER_099: common(),
  TC_E2E_PER_100: common(), TC_E2E_PER_101: common(), TC_E2E_PER_102: common(),
  TC_E2E_PER_103: common(', RTM-0692, RTM-0695'), TC_E2E_PER_104: common(', RTM-0692'), TC_E2E_PER_105: common(', RTM-0692'),
  TC_E2E_PER_106: common(', RTM-0695'), TC_E2E_PER_107: common(', RTM-0695'), TC_E2E_PER_108: common(', RTM-0695'),
  TC_E2E_PER_109: common(), TC_E2E_PER_110: tbo('', { note: 'BRD RTM-0714 (Step 3 shows only the chosen persona form) and RTM-0738 (one template per persona). Re-test of earlier BUG_TBO_006.' }),
  TC_E2E_PER_111: common(), TC_E2E_PER_112: common(),
  TC_E2E_PER_113: common(), TC_E2E_PER_114: common(), TC_E2E_PER_115: common(),
  TC_E2E_PER_116: common(), TC_E2E_PER_117: common(), TC_E2E_PER_118: common(), TC_E2E_PER_119: common(), TC_E2E_PER_120: common(), TC_E2E_PER_121: common(),
  TC_E2E_PER_122: common(), TC_E2E_PER_123: common(),
  TC_E2E_PER_124: common(' · picture rule not in BRD'), TC_E2E_PER_125: common(' · picture rule not in BRD'), TC_E2E_PER_126: common(' · picture rule not in BRD'), TC_E2E_PER_127: common(' · square-image rule not in BRD'),
  TC_E2E_PER_128: tbo(), TC_E2E_PER_129: tbo(), TC_E2E_PER_130: tbo(),
  TC_E2E_PER_131: tbo(' · BRD BR-07-03'), TC_E2E_PER_132: tbo(', RTM-0687, RTM-0690'), TC_E2E_PER_133: tbo(', RTM-0687, RTM-0690', { note: 'Contact Card PIN field rejects 000000; the business PIN field on Persona Details has no check.' }), TC_E2E_PER_134: tbo(', RTM-0687'),
  TC_E2E_PER_135: tbo(), TC_E2E_PER_136: tbo(), TC_E2E_PER_137: tbo(), TC_E2E_PER_138: tbo(', RTM-0687'),
  TC_E2E_PER_139: step2('RTM-0709 · draft kept at each step (UJ-IDR-07 main flow 2)'),
  TC_E2E_PER_140: step2('RTM-0720, RTM-0698 · UJ-IDR-07 alternative flow "Do it later"'),
  TC_E2E_PER_141: step2('RTM-0709 · UJ-IDR-07 main flow step 1 ("Log out")'),
  TC_E2E_PER_146: step2('RTM-0709 · UJ-IDR-07 main flow step 1 ("Log out")'),
  TC_E2E_PER_147: { j: J07, rfp: RFP_ONB, srs: `${F_TBO} · RTM-0717 · BRD BR-07-01 (steps submitted together)`, dec: NONE },
  TC_E2E_PER_142: { j: J07, rfp: RFP_ONB, srs: `RTM-0012, RTM-0717, RTM-0718, RTM-0150 · ${F_TBO} · BRD BR-07-10`, dec: 'DEC-IDR-085 (individuals verified automatically)',
    note: 'BRD: an individual persona becomes "Verified" when checks pass (BR-07-10); SIT shows "Published".' },
  TC_E2E_PER_143: { j: J07, rfp: RFP_ONB, srs: 'RTM-0717, RTM-0699 · draft kept (UJ-IDR-07 main flow 2)', dec: NONE },
};
module.exports = map;
