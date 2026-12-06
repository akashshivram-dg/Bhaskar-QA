// Requirement references for the Scheme Management suite (TC_SCH_*, tests/scheme-80iac.spec.js): Services page and the
// Income Tax Exemption (80-IAC) application. Same fields as requirement-map.js:
//   j    → journey / sub-journey IDs
//   rfp  → RFP section and page cited in the BRD (RTM table, RTM index or "Changes from today's SIH")
//   srs  → SRS v0.9 IDs only where the BRD labels them SRS (FR-EUP-015, FR-EUP-017), then RTM IDs, the form ID and BRD rules
//   dec  → decision ID or dated decision from the BRD ("None specific" when none applies directly)
//   note → remark when the BRD supports a defect, differs from what SIT does, or has nothing on the screen
// BRD.md is the IDR release (R1). It has no 80-IAC application form and no Services (Government Schemes) page: the 80-IAC
// steps are "Not in BRD" and expected results come from the SIT screens; related IDR rules are cited where they exist.
// Every ID below was checked with grep against BRD.md. SIH-FR / SIH-NFR IDs describe today's Hub and are not used as SRS IDs.

const NONE = 'None specific';
const NOT = 'Not in BRD';
const J05 = 'UJ-IDR-05 / J-IDR-002';
const J09 = 'UJ-IDR-09 / J-IDR-018';
const J15 = 'UJ-IDR-15 / J-IDR-024';
const RFP_LOGIN = 'RFP §8.6.1 (area of RTM-0137, RTM-0126); RFP §8.15.1 req 2, p.103';
const RFP_HOME = 'RFP §8.6.2, p.75';
const RFP_TRACK = 'RFP §8.6.3, p.75';
const SRS_HOME = 'SRS FR-EUP-015, FR-EUP-017';
const D_HOME = 'One view-only dashboard - Decided 11 Nov 2026; Tiles R1 only - Decided 11 Nov 2026';
const N_IAC = 'The IDR R1 BRD does not describe the 80-IAC application (Scheme Management release); expected results come from the SIT screens. Related IDR items: RTM-0164 (80-IAC auto-rejected after 45 days, DEC-IDR-132), BR-04-02 (80-IAC eligibility certificate type), BR-20-08 / RTM-0843 (cancelling recognition rejects in-process 80-IAC applications), IDR-OP-151 (80-IAC records migrated at parity, SMG-B0-19).';
const N_SERVICES = 'The Services page (Government Schemes) is not described in the IDR R1 BRD; mapped to the Home journey, whose tiles show applications and statuses (RTM-0018).';

// 80-IAC application step (not in the BRD)
const iac = (o = {}) => ({ j: `${NOT} (80-IAC application, Scheme Management release)`, rfp: NOT, srs: `${NOT} · related RTM-0164, BRD BR-04-02`, dec: 'DEC-IDR-132 (45-day rule belongs to 80-IAC)', note: N_IAC, ...o });
const svc = (o = {}) => ({ j: J09, rfp: RFP_HOME, srs: `${SRS_HOME} · RTM-0018, RTM-0173 · BRD BR-09-07`, dec: D_HOME, note: N_SERVICES, ...o });
const login = (srs, o = {}) => ({ j: J05, rfp: RFP_LOGIN, srs: `Form IDR-F003 Login with Credentials · ${srs}`, dec: 'CIN log-in removed (DEC-IDR-002); new OTP step (DEC-IDR-057)', ...o });
const status = (o = {}) => ({ j: `${NOT} (80-IAC status) · related ${J15} (track status and timeline)`, rfp: RFP_TRACK, srs: 'RTM-0182 · BRD BR-15-01', dec: NONE, note: N_IAC, ...o });
const apps = (o = {}) => ({ j: `${J15}; ${J09}`, rfp: `${RFP_TRACK}; ${RFP_HOME}`, srs: `${SRS_HOME} · RTM-0018, RTM-0182 · BRD BR-15-01, BR-09-07`, dec: D_HOME,
  note: 'UJ-IDR-09 tiles show applications and statuses (RTM-0018 "Dashboard: applications, statuses, pending actions"); UJ-IDR-15 lists the applications with status, remarks and date. SIT\'s My Applications says it shows "every application of your organisation across recognition, schemes…" but leaves out the submitted 80-IAC application; the dashboard counter misses it as well.', ...o });

const map = {
  // ------------------------------------------------------------------ Login
  TC_SCH_001: login('RTM-0137, RTM-0697 · BRD BR-05-01, BR-05-02, BR-05-11'),
  // ------------------------------------------------------------------ Services
  TC_SCH_002: svc(),
  TC_SCH_003: svc(),
  TC_SCH_004: svc({ srs: `${SRS_HOME} · RTM-0018 · BRD BR-09-06, BR-09-07` }),
  TC_SCH_005: { j: 'UJ-IDR-14 / J-IDR-023', rfp: 'RFP §8.12.3 (F8.12.3-02)', srs: 'RTM-0586, RTM-0730 · BRD BR-14-01', dec: 'Eligibility checked at "Apply Now" - 11 Nov 2026 (Navneet); IDR-OP-18', note: 'Get Recognised is only opened, never submitted (shared account).' },
  TC_SCH_006: { j: 'UJ-IDR-04 / J-IDR-028', rfp: 'RFP §8.6.3 (F8.6.3-12)', srs: 'Form IDR-F062 Verify certificate · RTM-0191 · BRD BR-04-01, BR-04-02, BR-04-06', dec: 'DEC-IDR-044 (blockchain record kept)' },
  TC_SCH_007: { j: `${J15}; UJ-IDR-04 (owner: My Applications > "Download certificate")`, rfp: RFP_TRACK, srs: 'RTM-0182 · BRD BR-15-09, BR-04-06', dec: 'Certificate shows DPIIT number and QR code - 11 Nov 2026 (Navneet)' },
  TC_SCH_008: { j: `${NOT} (Section 56 declarations) · related UJ-IDR-20`, rfp: NOT, srs: 'RTM-0843 · BRD BR-16-05, BR-20-08 (Section 56 certificates cancelled with the recognition)', dec: 'DEC-IDR-072', note: 'The BRD has no Section 56 journey; IDR-OP-195 lists the Section 56 reasons loaded inactive. SIT shows the scheme as archived and read-only.' },
  TC_SCH_009: { j: 'UJ-IDR-27 / J-IDR-004', rfp: 'RFP §8.6.1 (area of RTM-0133)', srs: 'RTM-0133 · BRD BR-27-01 · integration X-35 Seed Fund portal', dec: 'DEC-IDR-082 (Seed Fund signs in through BHASKAR)' },
  TC_SCH_010: login('RTM-0697 · BRD BR-05-07, BR-05-11', { dec: NONE }),
  TC_SCH_011: login('RTM-0697 · BRD BR-05-11', { dec: NONE, note: 'A protected page without a session should lead to the log-in page, as /profile/services does; SIT\'s 80-IAC pages show "The 80-IAC application could not be opened." instead.' }),
  TC_SCH_012: { j: J05, rfp: 'RFP §8.15.1 req 3, p.103', srs: 'BRD BR-05-10 (idle 30 minutes, warning 1 minute before, absolute 720 minutes) · RTM-0697', dec: 'Expiry and timeouts set in the Security policy (RFP §8.15.1 req 3); one session DEC-IDR-070', note: 'BR-05-10 sets the idle time-out to 30 minutes; on SIT the 80-IAC pages and Services fail ("could not be opened" / "could not be loaded", toast "Your session has ended") once the 15-minute session cookie runs out, although the session is still valid.' },
  // ------------------------------------------------------------------ 80-IAC status page and form
  TC_SCH_013: status(),
  TC_SCH_014: iac(),
  TC_SCH_015: iac({ srs: `${NOT} · related BRD BR-15-07 (DPIIT number, CIN / LLPIN, PAN, entity name and incorporation date read-only, server-enforced)`, dec: 'Identity fields server-enforced - Prashant, 20 Nov 2026' }),
};
for (let n = 16; n <= 75; n++) { const id = `TC_SCH_${String(n).padStart(3, '0')}`; if (!map[id]) map[id] = iac(); }
Object.assign(map, {
  TC_SCH_043: iac({ note: `${N_IAC} DIN / DPIN are 8-digit numbers issued by MCA; the form accepts any text up to 21 characters.` }),
  TC_SCH_054: iac({ srs: `${NOT} for 80-IAC · related BRD BR-14-05 (recognition: not formed by splitting up or reconstructing an existing business – fixed check)`, dec: 'DEC-ALL-005', note: `${N_IAC} BR-14-05 makes "not formed by splitting up or reconstruction" a fixed eligibility check for recognition; the 80-IAC form accepts "Yes" without any check.` }),
  TC_SCH_058: iac({ note: `${N_IAC} The marks per choice are not in the BRD – BA to confirm (e.g. "Funding obtained = None" gives 10 marks).` }),
  TC_SCH_066: iac({ srs: `${NOT} for 80-IAC · related BRD BR-14-04 (turnover in any year since incorporation not above ₹200 crore, DeepTech ₹300 crore)`, dec: 'Limits ₹200 crore / 10 years - Q-EUP-03 (G.S.R. 108(E)); 13 Nov 2026', note: `${N_IAC} BR-14-04 caps the turnover of a startup at ₹200 crore; the 80-IAC form accepts any revenue (₹250 crore and 999999999999999 tested).` }),
  // ------------------------------------------------------------------ Submission
  TC_SCH_076: iac({ srs: `${NOT} · related RTM-0164, BRD BR-04-05 (application statuses)` }),
  TC_SCH_077: status(),
  TC_SCH_078: svc({ srs: `${SRS_HOME} · RTM-0018 · BRD BR-09-06` }),
  TC_SCH_079: apps(),
  TC_SCH_080: iac({ srs: `${NOT} · related BRD BR-14-07 (no new application while one is in progress – recognition)` }),
  // ------------------------------------------------------------------ Applied account
  TC_SCH_081: svc({ srs: `${SRS_HOME} · RTM-0018 · BRD BR-09-06` }),
  TC_SCH_082: status(),
  TC_SCH_083: iac({ srs: `${NOT} · related BRD BR-14-07 (no new application while one is in progress – recognition)` }),
  TC_SCH_084: status(),
  TC_SCH_085: status({ srs: 'RTM-0182 · BRD BR-15-01, BR-04-06 (certificate only for Approved)' }),
  TC_SCH_086: apps(),
  TC_SCH_087: apps(),
  TC_SCH_089: { j: `${J05} · 80-IAC application (${NOT})`, rfp: 'RFP §8.15.1 req 3, p.103', srs: 'BRD BR-05-10 (idle 30 minutes, warning 1 minute before, absolute 720 minutes) · RTM-0697', dec: 'Expiry and timeouts set in the Security policy (RFP §8.15.1 req 3)', note: 'BR-05-10: idle time-out 30 minutes with a warning one minute before (UJ-IDR-05: "Your session will expire in N minutes"). On SIT the 80-IAC form logs the user out after 15 minutes without activity (POST /api/v1/auth/logout) and the step being typed is lost – BA to confirm the time-out value; the warning and keeping the typed step are expected either way.' },
  TC_SCH_088: { j: 'UJ-IDR-04 / J-IDR-028', rfp: 'RFP §8.6.3 (F8.6.3-12)', srs: 'RTM-0191 · BRD BR-04-05, BR-04-02', dec: NONE, note: 'UJ-IDR-04 main flow step 4: status search "by: Application reference number". The 80-IAC application carries the same reference as the startup\'s recognition application (P041226000010 and P041226000009), so the two cannot be told apart.' },
});

module.exports = map;
