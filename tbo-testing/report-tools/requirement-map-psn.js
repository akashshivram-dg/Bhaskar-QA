// Requirement references for the all-personas suite (TC_PSN_*, tests/all-personas.spec.js): one Individual BHASKAR ID
// holding all seven Individual personas – sign-up, onboarding with Explorer, every other persona added through
// Manage Personas, dashboard and Manage Personas checks. Taken from BRD.md (IDR R1). Same fields as requirement-map.js:
//   j    → journey / sub-journey IDs
//   rfp  → RFP section and page cited in the BRD (RTM table or "Changes from today's SIH")
//   srs  → SRS v0.9 IDs only where the BRD labels them SRS (FR-EUP-015, FR-EUP-017), then RTM IDs, the form ID and BRD rules
//   dec  → decision ID or dated decision from the BRD ("None specific" when none applies directly)
//   note → remark when the BRD supports a defect or differs from what SIT does
// Every ID below was checked with grep against BRD.md. SIH-FR / SIH-NFR IDs describe today's Hub and are not used as SRS IDs.

const J01 = 'UJ-IDR-01 / J-IDR-001, J-IDR-080';
const J07 = 'UJ-IDR-07 / J-IDR-012';
const J08 = 'UJ-IDR-08 / J-IDR-013';
const J08V = 'UJ-IDR-08 / J-IDR-013, J-IDR-081';
const J09 = 'UJ-IDR-09 / J-IDR-018; UJ-IDR-08 / J-IDR-013';
const RFP_SIGN = 'RFP §8.6.1 (F8.6.1-03); RFP §8.6.1 (F8.6.1-20), p.74';
const RFP_ONB = 'RFP §8.6.1 and §8.6.2, pp.73-75';
const RFP_ADD = 'RFP §8.6.1 and §8.6.2, pp.73-75 (add persona via Manage Personas; RTM area RFP §8.6.1)';
const RFP_HOME = 'RFP §8.6.2, p.75';
const SRS_HOME = 'SRS FR-EUP-015, FR-EUP-017';
const D_ID = 'BHASKAR ID at sign-up - Decided 11 Nov 2026 (Navneet); Prashant, 14 and 20 Nov 2026; no captcha, "Send OTP" caps (DEC-IDR-065)';
const D_ORDER = 'Three steps (today one form per persona) - Decided 4 Nov 2026; 18 Nov 2026 (Prashant)';
const D_VERIFY = 'Per-persona verification - Decided 11 Nov 2026 (Navneet); DEC-IDR-085';
const D_ADD = 'Add persona via Manage Personas (today one role) - Decided 4 and 11 Nov 2026';
const D_PAN = 'DEC-IDR-028 (PAN checked for individuals except Student and Explorer)';
const D_AUTO = 'Auto-verification, limited access - Decided 4 Nov 2026 (Q1, Q5); 11 Nov 2026; DEC-IDR-090';
const D_HOME = 'One view-only dashboard - Decided 11 Nov 2026';
const D_LOCKS = 'Server-enforced locks - Decided 20 Nov 2026 (UJ-IDR-07)';
const N_STATUS = 'BR-08-09 / BR-09-06 / BR-SF12-10 name the persona statuses Verified, Under DPIIT review, Clarification asked, Rejected (UJ-IDR-07 step 7: Verification pending, Clarification sought, Verified); SIT shows "Published" – BA to confirm the labels.';
const N_TIE = 'BR-07-09 / RTM-0725: Mentor and Individual Investor confirm membership with TiE, LetsVenture or a self-declaration (form IDR-F035 Individual verification); SIT asks for none of them and stores verification "not_required" – BA to confirm.';
const N_PANCHECK = 'BR-08-06 / BR-08-08: PAN is checked for this persona and the individual is Verified only when every check passes; SIT shows "Published" with verification "not_required" while the Contact Card PAN status stays "pending" (GET /api/v1/me/contact-card) – BA to confirm whether the PAN check is switched off in SIT.';

const onb = (srs, o = {}) => ({ j: J07, rfp: RFP_ONB, srs, dec: D_ORDER, ...o });
const add = (srs, o = {}) => ({ j: J08, rfp: RFP_ADD, srs: `Form IDR-F036 New persona · ${srs}`, dec: D_ADD, ...o });
const shown = (form, o = {}) => ({ j: J09, rfp: RFP_HOME, srs: `${SRS_HOME} · RTM-0141, RTM-0702, RTM-0173 · ${form} · BRD BR-09-06, BR-08-09`, dec: D_HOME, note: N_STATUS, ...o });
/** (a) form, (b) empty Submit, (c) valid Submit, (d) dashboard / Manage Personas for one added persona. */
const block = (form, o = {}) => [
  add(`${form} · RTM-0145, RTM-0703, RTM-0704, RTM-0705 · BRD BR-08-02, BR-08-04${o.pan ? ', BR-08-06' : ''}`, { dec: `${D_ADD}; ${D_PAN}`, ...(o.noteA ? { note: o.noteA } : {}) }),
  add(`${form} · RTM-0705 · BRD BR-08-02`, o.noteB ? { note: o.noteB } : {}),
  { ...add(`${form} · RTM-0141, RTM-0145, RTM-0150 · BRD BR-08-05, BR-08-08, BR-08-09`, { dec: `${D_ADD}; ${D_AUTO}` }), j: J08V, ...(o.noteC ? { note: o.noteC } : {}) },
  shown(form, o.noteD ? { note: `${N_STATUS} ${o.noteD}` } : {}),
];
const ids = (first) => [0, 1, 2, 3].map((k) => 'TC_PSN_' + String(first + k).padStart(3, '0'));
const pack = (first, arr) => Object.fromEntries(ids(first).map((id, i) => [id, arr[i]]));

const F017 = 'Form IDR-F017 Individual: Startup Founder / Entrepreneur';
const F018 = 'Form IDR-F018 Individual: Traditional Business Owner';
const F019 = 'Form IDR-F019 Individual: Individual Investor';
const F020 = 'Form IDR-F020 Individual: Mentor';
const F021 = 'Form IDR-F021 Individual: Enabler';
const F022 = 'Form IDR-F022 Individual: Explorer';
const F023 = 'Form IDR-F023 Individual: Student';

module.exports = {
  // ------------------------------------------------------------------ Registration
  TC_PSN_001: { j: J01, rfp: RFP_SIGN, srs: 'Form IDR-F001 Signup · RTM-0103, RTM-0119, RTM-0136 · BRD BR-01-05, BR-01-09', dec: D_ID },
  // ------------------------------------------------------------------ Onboarding with Explorer
  TC_PSN_002: onb('RTM-0012, RTM-0707, RTM-0711 · BRD BR-07-02'),
  TC_PSN_003: onb('RTM-0709, RTM-0712 · BRD BR-07-01, BR-07-02'),
  TC_PSN_004: onb('Form IDR-F015 Contact Card, IDR-F016 Common for all Personas · RTM-0713 · BRD BR-07-01', { note: 'Field rules of IDR-F015 / IDR-F016 are not written in the BRD (form pages of the source).' }),
  TC_PSN_005: { j: 'UJ-IDR-07 / J-IDR-012; UJ-IDR-08 / J-IDR-081', rfp: RFP_ONB, srs: 'Form IDR-F015 Contact Card · BRD BR-08-06', dec: D_PAN },
  TC_PSN_006: onb('Form IDR-F015 Contact Card, IDR-F016 Common for all Personas · RTM-0709, RTM-0713 · BRD BR-07-01'),
  TC_PSN_007: onb(`${F022} · RTM-0714, RTM-0738`, { note: 'BRD chapter 7 gives IDR-F022 2 fields (field list not in the BRD); SIT shows one optional field "Possible roles for collaborations" – BA to confirm.' }),
  TC_PSN_008: onb('RTM-0713, RTM-0714, RTM-0717 · BRD BR-07-01', { note: 'BR-07-01 / RTM-0713: the Contact Card and common details are given once. Right after "Save & Continue" SIT shows only the Explorer section (this case). On IN-1126-0001EF the same step opened again by its URL before Submit asked headline, introduction, sector, stakeholder and address again, empty and mandatory – same defect as TC_E2E_PER_005.' }),
  TC_PSN_009: onb(`Form IDR-F016 Common for all Personas, ${F022} · RTM-0717 · BRD BR-07-01`),
  TC_PSN_010: onb(`${F022} · RTM-0717, RTM-0150, RTM-0718 · BRD BR-07-01, BR-07-10`, { dec: `${D_ORDER}; ${D_VERIFY}`, note: 'BR-07-10: an individual whose checks pass is Verified; Explorer has no PAN check (DEC-IDR-028) and SIT stores status PUBLISHED with verification "not_required".' }),
  TC_PSN_011: shown(F022),
  // ------------------------------------------------------------------ Add persona: first visit
  TC_PSN_012: add('RTM-0145, RTM-0703 · BRD BR-08-01, BR-08-02, BR-SF12-11', { note: 'Combination rules are "Not stated" in the BRD (UJ-IDR-08 open points); the persona master sets them (BR-SF12-11). SIT allows every combination.' }),
  TC_PSN_013: add('RTM-0704 · BRD BR-08-04', { note: 'BR-08-04 / RTM-0704 (coverage Full): basic information is read-only in the Add flow and changed only through Edit Profile. SIT lets the user change Year of Birth, Gender, Pin Code, District, the primary e-mail answer and the secondary contacts, and re-saves the Contact Card on "Save and continue".' }),
  TC_PSN_042: add('RTM-0704 · BRD BR-07-07, BR-08-04', { dec: `${D_ADD}; ${D_LOCKS}`, note: 'BR-07-07: a saved PAN cannot change and the server enforces it. SIT shows the saved PAN editable on the Add persona "Basic information" step – same defect as TC_E2E_PRF_002 (Edit Profile) / TC_E2E_PRF_003 (server accepts the change).' }),
  // ------------------------------------------------------------------ Add persona: (a) (b) (c) (d) per persona
  ...pack(14, block(F017, {
    pan: true,
    noteA: 'BRD chapter 7 gives IDR-F017 2 fields and RTM-0715 / DEC-IDR-059 keep company data with the Startup persona (Founder and Startup are separate entities); SIT asks business basics, team, market, funding, IP and engagement details (19 mandatory fields) on the Founder form – BA to confirm.',
    noteC: `BR-07-08: the Founder is verified by PAN only. ${N_PANCHECK}`,
  })),
  ...pack(18, block(F019, { pan: true, noteC: `${N_TIE} ${N_PANCHECK}` })),
  ...pack(22, block(F020, { pan: true, noteC: `${N_TIE} ${N_PANCHECK}` })),
  ...pack(26, block(F021, { pan: true, noteC: N_PANCHECK })),
  ...pack(30, block(F023, { noteA: 'No PAN for Student (DEC-IDR-028, BR-08-06).' })),
  ...pack(34, block(F018, {
    pan: true,
    noteC: 'Same defect as TC_E2E_PER_006: the Traditional Business Owner form sends the business State / District (and PIN) that the server form does not accept (HTTP 400 "is not a field of this form").',
    noteD: 'Not listed because the Submit was refused (TC_PSN_036, same defect as TC_E2E_PER_006).',
  })),
  // ------------------------------------------------------------------ final checks
  TC_PSN_038: { j: J09, rfp: RFP_HOME, srs: `${SRS_HOME} · RTM-0141, RTM-0173 · BRD BR-09-06`, dec: D_HOME, note: N_STATUS },
  TC_PSN_039: { j: 'UJ-IDR-08 / J-IDR-013; UJ-IDR-09 / J-IDR-015', rfp: RFP_ADD, srs: 'RTM-0141, RTM-0702 · BRD BR-09-01', dec: 'New persona removal with reason, soft delete - Prashant with Navneet, 11 Nov 2026 (X-PJ-11)' },
  TC_PSN_040: add('RTM-0703 · BRD BR-08-02'),
  TC_PSN_041: add('RTM-0703 · BRD BR-08-02', { note: 'UJ-IDR-08 alternative flow: with no persona left the page says "No other persona is available for your account" and "Add" is disabled.' }),
};
