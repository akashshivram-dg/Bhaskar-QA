// Records the verdicts for the "Done" bugs of ABC.xlsx (master sheet "All Bugs by Severity") that are not retested by the
// other scripts: persona submit cases (from add-persona.js / org-persona.js observations) and the cases that need a DPIIT
// admin, a Government Body account or a test mobile (Blocked, with the reason).   node retest/record-done.js
const fs = require('fs'); const path = require('path');
const R = require('./retest-lib');
const rd = (f) => { const p = path.join(R.OUT, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
const sheet = 'All Test Cases';
const ADMIN = 'Needs a DPIIT admin (SIT admin portal) log-in – not available to QA for this retest.';

// ---- persona submit cases (user side)
const fromAdd = (file) => { const o = rd(file); if (!o) return null; const last = o.stages[o.stages.length - 1] || {};
  const ok = o.added && /SUBMITTED|PUBLISHED/.test(o.added.status);
  const mobile = o.stages.some((s) => (s.errors || []).some((e) => /mobile/i.test(e)));
  return { o, ok, mobile, verdict: ok ? 'Fixed' : mobile ? 'Blocked' : 'Not Fixed', calls: o.stages.map((s) => `${s.button}: ${(s.calls || []).join('; ') || 'no call'}`).join(' | '), errors: o.stages.flatMap((s) => s.errors || []).join(' / '),
    status: o.added ? `${o.added.role} ${o.added.status} / ${o.added.verification}` : 'persona not added', shot: last.shot || '', home: o.homeShot, meId: o.meId }; };
const submitCase = (tc, p, file, extra = {}) => { const a = fromAdd(file);
  if (!a) return R.note({ bug: tc, sheet, verdict: 'Blocked', title: `${p}: submit with valid data goes to DPIIT verification`, steps: [], expected: 'Persona submitted, Verification pending.', actual: 'Not run.', account: '—' });
  R.note({ bug: tc, sheet, verdict: a.verdict, title: `${p}: submit with valid data goes to DPIIT verification`,
    steps: ['Published dummy organisation (Startup) → Manage Personas → Get a new persona → ' + p, 'Basic information: fill → Save and continue', 'Details: fill every required field → Submit', 'Check Home / persona status'],
    expected: 'Submit accepted; the persona is under DPIIT review (Verification pending).',
    actual: `${a.calls}.${a.errors ? ' Errors: ' + a.errors.slice(0, 300) + '.' : ''} New persona: ${a.status}.`,
    account: `Dummy organisation ${a.meId}`, shot: a.shot, extraShots: [a.home], remarks: [a.mobile ? 'The form needs a valid mobile number for a contact person – no safe test mobile, not entered.' : '', extra.remarks || ''].filter(Boolean).join(' ') });
  return a; };

const corp = submitCase('TC_ORG_161', 'Corporates', 'add-OI-1126-1000CR.json');
submitCase('TC_ORG_152', 'Accelerator', 'add-OI-1126-1000CT.json');
submitCase('TC_ORG_188', 'Service Enabler', 'add-OI-1126-1000CU.json');
submitCase('TC_ORG_206', 'Academic Institution', 'add-OI-1126-1000CW.json');
const trb = submitCase('TC_ORG_134', 'Traditional Businesses', 'add-OI-1126-1000CX.json', { remarks: 'Filled "Who is the target audience" too (NEW-ORG-01: the server requires it although the form shows it optional). On a new organisation (no persona) Traditional Businesses could not be submitted – NEW-ORG-01 / NEW-ORG-02.' });
const ia = submitCase('TC_ORG_170', 'Industry Association', 'add-OI-1126-1000CZ.json', { remarks: 'Also submitted on a new organisation without persona (OI-1126-0001DF) – see TC-ORG-049.' });
const inc = rd('org-OI-1126-1000CY.json');
R.note({ bug: 'TC_ORG_143', sheet, verdict: inc && /SUBMITTED/.test(JSON.stringify(inc.personasAfter)) ? 'Fixed' : 'Not Fixed', title: 'Incubator: submit with valid data goes to DPIIT verification', steps: ['New organisation (no persona) → Incubator → Contact Card → Step 4 → Submit'], expected: 'Submitted, Verification pending.',
  actual: `Incubator submitted: ${(inc.personasAfter || []).map((p) => `${p.role} ${p.status} / ${p.verification}`).join(', ')} (same retest as TC-ORG-048).`, account: `Dummy organisation ${inc.meId}`, shot: inc.submitShot, extraShots: [inc.homeShot] });
R.note({ bug: 'TC_ORG_197', sheet, verdict: 'Blocked', title: 'Institutional Investor: submit with valid data goes to DPIIT verification', steps: ['Institutional Investor Step 4 → fill → Submit'], expected: 'Submitted, Verification pending.',
  actual: 'Not submitted: "Contact number of the key personnel" needs a valid 10-digit mobile ("Enter a 10-digit mobile number") – see TC-ORG-048 (Institutional Investor part).', account: 'Dummy organisation OI-1126-0001DC', shot: 'shots/ORG_InstitutionalInvestor_submit.png', remarks: 'Needs a safe test mobile number from the dev team.' });
R.note({ bug: 'TC_ORG_179', sheet, verdict: 'Blocked', title: 'Government Bodies: submit with valid data goes to DPIIT verification', steps: ['Government Bodies persona → Submit'], expected: 'Submitted, Verification pending.',
  actual: 'Not retested: no organisation account without a persona is left, "Get a new persona" shows Government Bodies as "Not available with your personas", and a new registration needs a mobile OTP.', account: '—', remarks: 'Needs a new organisation account (safe test mobile for sign-up) or a dev-created one.' });
R.note({ bug: 'TC_ORG_225', sheet, verdict: 'Blocked', title: 'A Government Body account cannot add another persona', steps: ['Verified Government Body → Manage Personas → Get a new persona'], expected: '"No other persona is available for your account"; Continue disabled.',
  actual: 'Not retested: no Government Body account (see TC_ORG_179) and verification needs a DPIIT admin.', account: '—', remarks: ADMIN });

// ---- DEF-04 (add Corporates / Industry Association / Traditional Businesses on a Startup organisation)
const parts = [['Corporates', corp], ['Industry Association', ia], ['Traditional Businesses', trb]];
for (const [p, a] of parts) if (a) R.note({ bug: 'DEF-04', part: p, sheet: 'Bugs', verdict: a.verdict, title: `Adding ${p} persona cannot be submitted; error not shown`,
  steps: ['Startup organisation → Get a new persona → ' + p, 'Fill all fields → Submit'], expected: 'Persona submitted (or a clear error is shown).', actual: `${a.calls}.${a.errors ? ' Errors: ' + a.errors.slice(0, 200) + '.' : ''} New persona: ${a.status}.`, account: `Dummy organisation ${a.meId}`, shot: a.shot, extraShots: [a.home] });

// ---- DPIIT queue / decision / verified (need the admin portal)
const Q = { 'Traditional Businesses': [135, 136, 137], Incubator: [144, 145, 146], Accelerator: [153, 154, 155], Corporates: [162, 163, 164], 'Industry Association': [171, 172, 173], 'Government Bodies': [180, 181, 182], 'Service Enabler': [189, 190, 191], 'Institutional Investor': [198, 199, 200], 'Academic Institution': [207, 208, 209] };
const TITLES = ['case appears in the DPIIT verification queue', 'DPIIT decision - Approve', 'participant sees Verified and locked features open'];
for (const [p, ids] of Object.entries(Q)) ids.forEach((n, i) => R.note({ bug: `TC_ORG_${n}`, sheet, verdict: 'Blocked', title: `${p}: ${TITLES[i]}`, steps: [i === 2 ? 'Needs the case approved by DPIIT first' : 'DPIIT admin portal → Verification queue'], expected: TITLES[i],
  actual: `Not retested: ${i === 2 ? 'needs the persona approved by a DPIIT admin.' : 'needs the DPIIT admin portal.'}${/Government|Investor/.test(p) ? ' The submit step itself is also blocked (see the submit case).' : ' The submit step was retested (see the submit case): the case is "Under DPIIT review" on the participant side.'}`, account: '—', remarks: ADMIN }));

// ---- admin-side and rejection cases
const adminCases = [['TC-IDR-003', 'Admin', 'Admin can view and download documents a user uploads in reply to a clarification request'], ['TC-IDR-005', 'Admin', 'Entity record History tab lists every action on the entity'],
  ['TC-IDR-008', 'Admin', 'When Admin rejects the application, user is not able to see the reason of rejection'], ['TC-IDR-009', 'Admin', 'When Admin rejects the application, user is not able to see the reason of rejection (duplicate)'],
  ['ADMIN-54', 'Admin', 'When user resubmits and edits the details, it is not reflected to the admin'], ['TC-IDR-010', 'Admin', 'Verification case Documents tab lists the documents uploaded at onboarding'],
  ['DEF-01', 'Bugs', 'Admin cannot view or download applicant documents'], ['DEF-06', 'Bugs', 'Admin "End session" does not sign the user out'], ['DEF-10', 'Bugs', 'Access dialog pre-selects "Revoke" for a suspended account'],
  ['TC_ORG_213', 'All Test Cases', 'Documents tab shows the documents uploaded by the applicant'], ['TC_ORG_223', 'All Test Cases', "Rejected persona shows the reason; 'Correct and resubmit' returns it to the queue"]];
for (const [id, sh, t] of adminCases) R.note({ bug: id, sheet: sh, verdict: 'Blocked', title: t, steps: ['Admin portal steps (see ABC.xlsx)'], expected: 'As in ABC.xlsx.',
  actual: /reject|resubmit/i.test(t) ? 'Not retested: needs an application rejected / returned by a DPIIT admin, and the admin view.' : 'Not retested: admin-portal case.', account: '—', remarks: ADMIN + (id === 'DEF-06' ? ' Participant-side Log out is retested in DEF-12 / BUG-006.' : '') });
console.log('recorded');
