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

// ------------------------------------------------------------------ Admin review of the 80-IAC application (TC_SCH_101 onwards,
// tests/scheme-80iac-review.spec.js). The IDR R1 BRD has no 80-IAC admin journey; the nearest journeys are UJ-IDR-18 (DPIIT
// review of recognition applications), UJ-IDR-36 (dashboards, reports, exports, audit), UJ-IDR-23 (admin sign-in) and
// UJ-IDR-20 (cancellation). They are cited as "related"; expected results come from the SIT screens.
const N_ADM = 'The IDR R1 BRD has no 80-IAC admin review (Scheme Management release). Nearest journey: UJ-IDR-18 (DPIIT review of recognition applications – tabbed queue with counts, filters, search, Download (Excel); record with Application, Documents, Checks and History tabs; decisions with reasons; reassignment). Expected results come from the SIT screens.';
const J_ADM = `${NOT} (80-IAC admin review) · related UJ-IDR-18 / J-IDR-045, J-IDR-050`;
const adm = (o = {}) => ({ j: J_ADM, rfp: 'RFP §8.6.3, p.75 (area of the recognition review)', srs: `${NOT} · related RTM-0187, RTM-0196 · BRD BR-18-01`, dec: NONE, note: N_ADM, ...o });
const admLogin = (o = {}) => ({ j: 'UJ-IDR-23 / J-IDR-030 (admin sign-in)', rfp: 'RFP §8.15.1 req 2, p.103', srs: 'Form IDR-F065 Admin sign in · RTM-0128 · BRD BR-23-01', dec: 'DEC-IDR-070 (one active session, BR-05-09)', ...o });
const admQueue = (o = {}) => adm({ srs: `${NOT} · related Form IDR-F095 Recognition list search · RTM-0187, RTM-0196 · BRD BR-18-01`, ...o });
const admExport = (o = {}) => adm({ j: `${J_ADM}; UJ-IDR-36 / J-IDR-053`, rfp: 'RFP §8.6.3, p.75; RFP §8.8.14 (UJ-IDR-36: SIH exports rebuilt as reports)', srs: `${NOT} · related RTM-0196, RTM-0683 · BRD BR-18-11 (downloads show only role-permitted columns)`, ...o });
const admDash = (o = {}) => adm({ j: `${NOT} (80-IAC dashboard) · related UJ-IDR-36 / J-IDR-051, J-IDR-053`, srs: `${NOT} · related RTM-0837, RTM-0114, RTM-0196`, note: `${N_ADM} UJ-IDR-36 note: "Recognition/logo/80-IAC/schemes tile links to [DAT] reports"; RTM-0837 asks for applications by status, daily counts and summary downloads.`, ...o });
const admReports = (o = {}) => adm({ j: `${NOT} (80-IAC reports) · related UJ-IDR-36 / J-IDR-053`, rfp: 'RFP §8.8.14 (UJ-IDR-36 note)', srs: `${NOT} · related RTM-0196, RTM-0683 · BRD BR-36-03`, ...o });
const admRecord = (o = {}) => adm({ j: `${NOT} (80-IAC application record) · related UJ-IDR-18 / J-IDR-045 (record tabs Application, Documents, Checks, History)`, rfp: 'RFP §8.6.3, p.75; RFP §8.15.7 req 1, p.106 (audit)', srs: `${NOT} · related RTM-0187, RTM-0660 · BRD BR-18-12 (decisions audited)`, ...o });
const admScreen = (o = {}) => adm({ j: `${NOT} (80-IAC screening) · related UJ-IDR-18 / J-IDR-045 (decision with reasons)`, srs: `${NOT} · related Form IDR-F087 Recognition decision · RTM-0187, RTM-0691 · BRD BR-18-07 (reasons required)`, dec: 'DEC-IDR-132 (Incomplete never auto-rejected; 45-day rule belongs to 80-IAC)', ...o });
const admAgency = (o = {}) => adm({ j: `${NOT} (80-IAC technical agency) · related UJ-IDR-23 (NRDC / TIFAC departments)`, srs: `${NOT} · related IDR-OP-183 (NRDC and TIFAC technical comments on 80-IAC)`, dec: 'DEC-IDR-088 (NRDC and TIFAC departments; Technical Agency Admin and Technical Evaluator roles)', note: `${N_ADM} IDR-OP-183 asks whether NRDC and TIFAC still give technical comments on 80-IAC applications; DEC-IDR-088 creates both departments with Technical Agency Admin and Technical Evaluator roles, inactive until confirmed.`, ...o });
const stStatus = (o = {}) => ({ j: `${NOT} (80-IAC status and re-submission) · related ${J15} (track status, fix and resubmit)`, rfp: RFP_TRACK, srs: 'RTM-0182 · BRD BR-15-01', dec: 'DEC-IDR-132 (Incomplete never auto-rejected)', note: N_IAC, ...o });

Object.assign(map, {
  // ---------------------------------------------------------------- admin log-in and access
  TC_SCH_101: admLogin(),
  TC_SCH_102: admLogin({ srs: 'Forms IDR-F065 Admin sign in, IDR-F066 Admin OTP · RTM-0128 · BRD BR-23-01, BR-SF04-11', note: 'UJ-IDR-23 main flow step 4: "Admin sign-in: official e-mail, password, captcha, Sign in; then 6-digit OTP to mobile and e-mail"; BR-23-01 MFA always on (OTP 5 minutes); BR-SF04-11 admin two-factor cannot be switched off; RTM-0128 admins sign in with password and second factor. On SIT the super admin signs in with e-mail and password only – no captcha, no OTP.' }),
  TC_SCH_103: admLogin({ srs: 'RTM-0128 · BRD BR-23-01', dec: NONE }),
  TC_SCH_104: adm({ note: `${N_ADM} UJ-IDR-18 entry for recognition: Operations > Startup Recognition > "Applications"; on SIT the 80-IAC queue is Ops > Tax Exemptions > "80-IAC tax exemption".` }),
  TC_SCH_105: adm({ note: `${N_ADM} SIT's Tax Exemptions menu also lists SIH reference entries (80-IAC timers and data sharing, 80-IAC landing, Assign reviewers or technical agency, Recommendation and scorecard, IMB meeting and decision) that open "This screen is not built yet."` }),
  // ---------------------------------------------------------------- Applications tab
  TC_SCH_106: admQueue(), TC_SCH_107: admQueue(), TC_SCH_108: admQueue({ note: `${N_ADM} The BRD does not ask for column sorting; UJ-IDR-36 audit search is "newest first".` }),
  TC_SCH_109: admQueue(), TC_SCH_110: admQueue(), TC_SCH_111: admQueue(), TC_SCH_112: admQueue({ srs: `${NOT} · related Form IDR-F095 · RTM-0187 · BRD BR-18-11 (contact data and PAN need permission)` }),
  TC_SCH_113: admQueue(), TC_SCH_114: admQueue(), TC_SCH_115: admQueue(), TC_SCH_116: admQueue(), TC_SCH_117: admQueue(), TC_SCH_118: admQueue({ srs: `${NOT} · related Form IDR-F095 · RTM-0187, RTM-0837 · BRD BR-18-01` }),
  TC_SCH_119: admQueue(), TC_SCH_120: admQueue(), TC_SCH_121: admQueue(), TC_SCH_122: admQueue(), TC_SCH_123: admQueue(),
  TC_SCH_124: admExport(), TC_SCH_125: admExport(), TC_SCH_126: admExport(),
  TC_SCH_127: adm({ srs: `${NOT} · related Form IDR-F096 Recognition bulk action`, dec: 'DEC-IDR-073 (bulk approve and archive not in R1)', note: `${N_ADM} UJ-IDR-18: bulk approve and archive are not in R1 (DEC-IDR-073) – the BRD lists form IDR-F096 although bulk action is not in R1. SIT offers one bulk action, "Assign to technical agency"; it is never applied by this suite.` }),
  TC_SCH_128: adm({ srs: `${NOT} · related Form IDR-F096 Recognition bulk action`, dec: 'DEC-IDR-073 (bulk approve and archive not in R1)' }),
  TC_SCH_129: { j: 'UJ-IDR-04 / J-IDR-028 (status search by application reference) · 80-IAC admin queue (Not in BRD)', rfp: 'RFP §8.6.3 (F8.6.3-12)', srs: 'RTM-0191 · BRD BR-04-05', dec: NONE, note: 'Same cause as TC_SCH_088: the 80-IAC application takes the startup\'s recognition reference, so a startup\'s 80-IAC applications share one number (BNC MOTORS: a cancelled and a new application, both P031226000001).' },
  // ---------------------------------------------------------------- Dashboard, Reassign, Certificate cancellation, Reports
  TC_SCH_130: admDash(), TC_SCH_131: admDash(), TC_SCH_132: admDash(), TC_SCH_133: admDash({ srs: `${NOT} · related RTM-0837 (summary downloads), RTM-0196` }),
  TC_SCH_134: adm({ j: `${NOT} (80-IAC reassign) · related UJ-IDR-18 / J-IDR-048, J-IDR-091`, srs: `${NOT} · related Form IDR-F093 Reassign applications · RTM-0165 · BRD BR-18-12`, dec: 'DEC-IDR-115 (deactivation never waits)' }),
  TC_SCH_135: adm({ j: `${NOT} (80-IAC reassign) · related UJ-IDR-18 / J-IDR-048, J-IDR-091`, srs: `${NOT} · related Form IDR-F093 Reassign applications · RTM-0165 · BRD BR-18-12`, dec: 'DEC-IDR-115 (deactivation never waits)' }),
  TC_SCH_136: adm({ j: `${NOT} (80-IAC certificate cancellation) · related UJ-IDR-20`, srs: `${NOT} · related RTM-0843 · BRD BR-20-08, BR-16-05`, dec: 'DEC-IDR-072 (cancellation cascades to 80-IAC certificates)' }),
  TC_SCH_137: adm({ j: `${NOT} (80-IAC certificate cancellation) · related UJ-IDR-20`, srs: `${NOT} · related RTM-0843 · BRD BR-20-08`, dec: 'DEC-IDR-072' }),
  TC_SCH_138: adm({ j: `${NOT} (80-IAC certificate cancellation) · related UJ-IDR-20`, srs: `${NOT} · related RTM-0843 · BRD BR-20-08, BR-16-05`, dec: 'DEC-IDR-072' }),
  TC_SCH_139: admReports(), TC_SCH_140: admReports(), TC_SCH_141: admReports(), TC_SCH_142: admReports(), TC_SCH_143: admReports(),
  // ---------------------------------------------------------------- Kaveri's record
  TC_SCH_144: admRecord({ srs: `${NOT} · related RTM-0187 · BRD BR-18-11 (contact data and PAN need permission)` }), TC_SCH_145: admRecord(), TC_SCH_146: admRecord(), TC_SCH_147: admRecord(),
  TC_SCH_148: admRecord(), TC_SCH_149: admRecord(), TC_SCH_150: admRecord({ srs: `${NOT} · related RTM-0660, RTM-0662 · BRD BR-18-12, BR-36-05 (audit entries cannot be edited)` }),
  // ---------------------------------------------------------------- screening
  TC_SCH_151: admScreen({ j: `${NOT} (80-IAC screening and technical agency) · related UJ-IDR-18 / J-IDR-045`, note: `${N_ADM} The agency (NRDC / TIFAC – IDR-OP-183, DEC-IDR-088) is assigned only after the documents are verified.` }),
  TC_SCH_152: admScreen(), TC_SCH_153: admScreen(), TC_SCH_154: admScreen(), TC_SCH_155: admScreen(), TC_SCH_156: admScreen(),
  TC_SCH_157: admScreen({ note: `${N_ADM} BR-18-07 asks for at least one reason plus remarks for Reject and Mark Incomplete of a recognition application; SIT's 80-IAC "Archive" removes a submitted application from the startup's page without a reason or a confirmation – BA to confirm the rule for 80-IAC.` }),
  TC_SCH_158: admScreen(),
  TC_SCH_159: admScreen({ srs: `${NOT} · related Form IDR-F087 · RTM-0164 (80-IAC 45-day rule), RTM-0691 (incomplete reasons master) · BRD BR-18-07` }),
  TC_SCH_160: admScreen({ srs: `${NOT} · related RTM-0187, RTM-0660 · BRD BR-18-07, BR-18-12` }),
  TC_SCH_161: admScreen(),
  // ---------------------------------------------------------------- startup: log-in, access, status and re-submission
  TC_SCH_162: login('RTM-0137, RTM-0697 · BRD BR-05-01, BR-05-02, BR-05-11'),
  TC_SCH_163: login('RTM-0697 · BRD BR-05-01', { dec: NONE, note: 'https://auth-sit.bhaskardev.in/ (given as the startup\'s log-in address) opens the Keycloak master-realm administration console sign-in ("Sign in to Keycloak", client security-admin-console), not the BHASKAR log-in of form IDR-F003; the Keycloak account consoles of the bhaskar and bhaskar-admin realms also answer 200. RFP §8.15.1 (security policy) – hardening to be confirmed for UAT / production.' }),
  TC_SCH_164: admLogin({ j: 'UJ-IDR-23 / J-IDR-030 (admin portal) · UJ-IDR-05 / J-IDR-002 (participant log-in)', srs: 'RTM-0128, RTM-0697 · BRD BR-23-01', dec: NONE }),
  TC_SCH_165: svc({ srs: `${SRS_HOME} · RTM-0018 · BRD BR-09-06` }),
  TC_SCH_166: stStatus(), TC_SCH_167: stStatus(), TC_SCH_168: stStatus(), TC_SCH_169: stStatus(), TC_SCH_170: stStatus(),
  TC_SCH_171: stStatus({ srs: `RTM-0182 · BRD BR-15-01 · related RTM-0164 (80-IAC 45-day rule)`, note: `${N_IAC} UJ-IDR-18 step 7 (recognition): corrected applications return as Resubmitted; on SIT the 80-IAC application returns as "Submitted (Edited)".` }),
  TC_SCH_172: stStatus(), TC_SCH_173: stStatus({ srs: 'RTM-0182 · BRD BR-15-01 · related BR-14-07 (no new application while one is in progress – recognition)' }),
  TC_SCH_174: stStatus({ note: `${N_IAC} UJ-IDR-15 lists the status history with dates; after a re-submission the confirmation and the application page show the first submission date (06 Dec 2026) instead of the re-submission date (07 Dec 2026).` }),
  // ---------------------------------------------------------------- admin after the re-submission: verification and NRDC
  TC_SCH_175: admScreen({ srs: `${NOT} · related RTM-0187 · BRD BR-18-01`, note: `${N_ADM} UJ-IDR-18 step 3 has a "Resubmitted" tab for recognition; SIT's 80-IAC queue shows "Submitted (Edited)" and its "Response received" filter does not include a re-submission.` }),
  TC_SCH_176: admScreen({ srs: `${NOT} · related RTM-0187`, note: `${N_ADM} UJ-IDR-18 step 7: "Incomplete or Reject sends reasons; corrected applications return as Resubmitted with a compare view" (recognition). SIT's 80-IAC record shows only the current values – BA to confirm a compare view for 80-IAC.` }),
  TC_SCH_177: admRecord({ note: `${N_ADM} UJ-IDR-18 step 5: record tab Documents (EntityLocker "Verified" flag) for recognition; SIT's 80-IAC "Verify documents" covers all documents at once.` }),
  TC_SCH_178: admScreen({ srs: `${NOT} · related RTM-0187, RTM-0660 · BRD BR-18-12 (decisions audited)` }),
  TC_SCH_179: admAgency(), TC_SCH_180: admAgency(), TC_SCH_181: admAgency(), TC_SCH_182: admAgency(), TC_SCH_183: admAgency({ srs: `${NOT} · related IDR-OP-183 · RTM-0837 (dashboard by status)` }),
  TC_SCH_184: admAgency({ srs: `${NOT} · related IDR-OP-183 · RTM-0660 · BRD BR-18-12 (decisions audited)` }), TC_SCH_185: admAgency(),
  TC_SCH_186: stStatus({ note: `${N_IAC} After the NRDC assignment the startup's status history shows "Under technical evaluation – NRDC; cut-off <date>" – the BRD does not say whether the agency and its cut-off date are meant for the startup (BA to confirm).` }),
});

module.exports = map;
