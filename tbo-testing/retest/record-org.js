// Records the verdict rows for the organisation persona bugs from the observations of org-persona.js / retest-org-locks.js
// (retest/out/org-<account>.json). No browser: the screenshots were taken during those runs.
//   node retest/record-org.js
const R = require('./retest-lib');
const o = (id) => require(`./out/org-OI-1126-1000${id}.json`);
const TRB = o('CV'); const INC = o('CY'); const INV = o('DB'); const IA = o('DE');
const calls = (x) => (x.s4Writes || []).filter((w) => !/documents|site-stats/.test(w.call)).map((w) => `${w.call} → ${w.status}`).join('; ');
const sheet = 'Organisation';
const acct = (x, p) => `Dummy organisation ${x.meId} (${p}), SIT`;

R.note({ bug: 'TC-ORG-010', sheet, verdict: 'Fixed', title: 'Incorrect Bhaskar ID displayed in the registration form',
  steps: ['Log in as an organisation user without a persona', 'Choose a persona, save the Contact Card', 'Read "Startup India ID" on the Step 4 form', 'Compare with the account ID from /api/v1/me'],
  expected: 'The form shows the Bhaskar (Startup India) ID of the logged-in organisation.',
  actual: `Step 4 form ID = account ID on all 4 accounts: ${[TRB, INC, INV, IA].map((x) => `${x.s4IdShown} = ${x.meId}`).join(', ')}.`,
  account: '4 dummy organisation accounts', shot: INC.ccShot, extraShots: [IA.ccShot],
  remarks: 'Checked on the Step 4 forms of Traditional Businesses, Incubator, Institutional Investor and Industry Association. The Startup "Business Basics" form was not re-opened: all Startup test organisations are already published.' });

R.note({ bug: 'TC-ORG-041', sheet, verdict: 'Fixed', title: 'Incorrect Bhaskar ID displayed after successful registration',
  steps: ['Submit the Step 4 persona form', 'Read the ID shown after the submit', 'Compare with /api/v1/me'],
  expected: 'After submitting, the correct Bhaskar ID of the organisation is shown.',
  actual: `No separate success pop-up is shown any more: Submit goes straight to the Dashboard, whose profile card shows "Startup India ID: ${INC.meId}" (Incubator) and "${IA.meId}" (Industry Association), the same as the account IDs.`,
  account: 'Dummy organisations ' + INC.meId + ', ' + IA.meId, shot: IA.homeShot, extraShots: [INC.homeShot],
  remarks: 'The success screen in the original bug no longer exists (Dashboard instead). The ID shown after submit is correct.' });

R.note({ bug: 'TC-ORG-046', sheet, verdict: 'Fixed', title: "Server rejects 'Types of engagement programs' ('not a field of this form')",
  steps: ['Open Step 4 of a persona that has "What type of engagement programs do you offer…"', 'Fill it and all required fields, Submit'],
  expected: 'Submit is accepted; Home shows Verification pending.',
  actual: `Incubator: ${calls(INC)} – SUBMITTED / under_review. Industry Association: ${calls(IA)} – SUBMITTED / under_review. No "not a field of this form" error.`,
  account: acct(INC, 'Incubator') + '; ' + acct(IA, 'Industry Association'), shot: INC.submitShot, extraShots: [IA.submitShot],
  remarks: 'Traditional Businesses no longer shows this field. Institutional Investor could not be submitted (needs a mobile number – see TC-ORG-048 Investor part).' });

R.note({ bug: 'TC-ORG-047', sheet, verdict: 'Fixed', title: 'Server still requires fields removed from the persona forms on 18 Nov',
  steps: ['Traditional Businesses and Incubator Step 4: fill the fields shown and Submit', 'Read the server errors'],
  expected: 'No error for fields that are not on the form.',
  actual: 'Traditional Businesses: no error for "Date of incorporation" / "Registered address" – they are now filled from Step 2 / MCA and locked. Incubator: submitted (SUBMITTED / under_review) without "Presence in India" / "Type of incorporation". Industry Association submitted too.',
  account: acct(TRB, 'Traditional Businesses') + '; ' + acct(INC, 'Incubator'), shot: TRB.ccShot, extraShots: [INC.homeShot],
  remarks: 'Accelerator, Corporates and Academic Institution were not retested: no more organisation accounts without a persona, and a new registration needs a mobile OTP (no safe test mobile range). Traditional Businesses still cannot be submitted for other reasons – see NEW-ORG-01 and NEW-ORG-02.' });

R.note({ bug: 'TC-ORG-048', part: 'Incubator', sheet, verdict: 'Fixed', title: "Incubator 'Type of collaborations' rejected ('not a field of this form')",
  steps: ['Incubator Step 4: fill "Type of collaborations" and all required fields', 'Submit', 'Read the stored persona'],
  expected: 'Submit accepted and the value is stored.',
  actual: `${calls(INC)}. Stored roleDetails: typeOfCollaborations ["Corporate"], typesOfEngagementPrograms ["mentorship"].`,
  account: acct(INC, 'Incubator'), shot: INC.submitShot, extraShots: [INC.homeShot] });

R.note({ bug: 'TC-ORG-048', part: 'Institutional Investor', sheet, verdict: 'Blocked', title: "Institutional Investor 'Preferred geographical areas' rejected ('not a field of this form')",
  steps: ['Institutional Investor Step 4: fill "Preferred geographical area of interest" (India) and all other fields', 'Submit'],
  expected: 'Submit accepted and the preferred geographical area is stored.',
  actual: 'Not submitted: the form requires "Contact number of the key personnel" as a valid 10-digit mobile ("Enter a 10-digit mobile number"); no server call was made. "Do it later" does not save the persona, so the server answer for the field could not be seen.',
  account: acct(INV, 'Institutional Investor'), shot: 'shots/ORG_InstitutionalInvestor_submit.png', extraShots: [INV.ccShot],
  remarks: 'Needs a safe test mobile number from the dev team (we do not enter numbers that could belong to a real person). The form now shows the field as mandatory with a dropdown.' });

R.note({ bug: 'TC-ORG-049', sheet, verdict: 'Fixed', title: "Industry Association / Government Bodies: 'Pan is required … add the PAN on your contact card' but no PAN field",
  steps: ['Choose Industry Association', 'Contact Card: check for a PAN field, fill it and save', 'Step 4: fill and Submit'],
  expected: 'PAN can be given; Submit accepted; Home shows Verification pending.',
  actual: `Contact Card now has "PAN of the registered / incorporated entity" (saved: ${(IA.ccWrites || []).map((w) => w.call + ' → ' + w.status).join('; ')}). Submit: ${calls(IA)}. Home: Industry Association "Under DPIIT review", "Verification pending".`,
  account: acct(IA, 'Industry Association'), shot: IA.homeShot, extraShots: [IA.submitShot],
  remarks: 'Government Bodies not retested (no more organisation accounts without a persona; a new registration needs a mobile OTP).' });

R.note({ bug: 'TC-ORG-050', sheet, verdict: 'Blocked', title: "Rejected organisation sees only 'Rejected': no reason, no 'Correct and resubmit'",
  steps: ['Needs an organisation rejected by the DPIIT admin'], expected: 'Status Rejected with the reason; Correct and resubmit available.',
  actual: 'Not retested: the rejected organisation OI-1226-0001FK has no stored log-in, and we have no DPIIT admin access to reject a new one.',
  account: '—', remarks: 'Needs a DPIIT admin to reject a test organisation (or the log-in of OI-1226-0001FK).' });

// new findings from this retest (not in ABC.xlsx)
R.note({ bug: 'NEW-ORG-01', sheet, verdict: 'New Bug', severity: 'High', title: 'Traditional Businesses: server requires "Target audiences" but the form shows "Who is the target audience" as optional',
  steps: ['Organisation without persona → Traditional Businesses → Contact Card', 'Step 4: fill every field marked *, leave "Who is the target audience" empty', 'Submit'],
  expected: 'Submit accepted (field optional) – or the field is marked * and checked in the browser.',
  actual: 'PUT /api/v1/me/personas/TraditionalBiz → 400 IDR-VAL-001 "Target audiences is required"; the persona stays DRAFT.',
  account: acct(TRB, 'Traditional Businesses'), shot: 'shots/ORG_TraditionalBusinesses_submit_try1_targetAudience.png' });
R.note({ bug: 'NEW-ORG-02', sheet, verdict: 'New Bug', severity: 'High', title: 'Traditional Businesses: after a failed Submit the form no longer sends Type of entity / CIN – every resubmit fails with "Cin or llpin is required"',
  steps: ['Do NEW-ORG-01 (Submit refused)', 'Fill the missing field, keep / re-type the CIN', 'Submit again'],
  expected: 'Resubmit accepted.',
  actual: `PUT /api/v1/me/personas/TraditionalBiz/verification → 422 IDR-BIZ-003 "Cin or llpin is required for a Private Limited Company, One Person Company or LLP". The request body has no typeOfEntity and no cinOrLlpin although the CIN is on screen. Persona stuck in DRAFT (${(TRB.personasAfter || []).map((p) => p.status).join(',')}).`,
  account: acct(TRB, 'Traditional Businesses'), shot: 'shots/ORG_TraditionalBusinesses_submit_try2_cin.png', extraShots: ['shots/ORG_TraditionalBusinesses_resubmit_entity_section.png'] });
