// Registry of VERIFIED application defects, each linked to the test case that shows it.
// A defect goes into Bug_Report.xlsx / Bug_Documents only when, in that run, its linked TC FAILED and the recorded Actual
// Result matches `match` (so the same misbehaviour was seen again). Any other failed TC is listed on the "Triage" sheet
// for a person to check – a failed test is not automatically a bug (test/environment issues are possible).
//
// How to add a defect after you have checked a failure by hand:
//   1. Re-run the TC and look at its screenshot to be sure it is an application problem.
//   2. Add an entry below with the TC ID, a short regex that matches the Actual Result, and the bug details.
//   3. Run  npm run report  to rebuild the reports of the latest run.
module.exports = [
  {
    tc: 'TC_LOG_012',
    defectId: 'BUG-PT-LOG-001',
    ref: 'TC-IDR-006 / TC_BUG_ADM_006 (ABC.xlsx) – retest 03-12-2026: Not Fixed',
    title: 'After the session ends, in-app navigation still shows the signed-in frame instead of the log-in page',
    severity: 'High', priority: 'High',
    match: /signed-in frame still shown: true/,
    pre: 'Dummy Individual account signed in; My Documents open.',
    steps: ['Log in and open My Documents from the sidebar', 'End the session (session cookies removed – same effect as an automatic log-out)', 'Click "Worklist" in the sidebar of the open page'],
    expected: 'The log-in page opens; no signed-in data or frame stays on screen.',
    remarks: 'The idle timeout itself was not waited for; the session end is simulated by removing the session cookies. Opening a signed-in URL directly does go to the log-in page (TC_LOG_011).',
  },
  {
    tc: 'TC_SBR_016',
    defectId: 'BUG-PT-SBR-001',
    ref: 'Found 04-12-2026 (Project_Testing run RUN-07, confirmed by a second logged-out check)',
    title: 'My network (/network/connections) opens the signed-in workspace without log-in instead of the log-in page',
    severity: 'Medium', priority: 'High',
    match: /\/network\/connections → \/network\//,
    pre: 'Browser without a session (logged out).',
    steps: ['Without logging in, open https://sit.bhaskardev.in/network/connections', 'Wait for the page to finish loading'],
    expected: 'The log-in page opens, as for every other signed-in page (/profile/dashboard, /profile/worklist, …).',
    remarks: 'The signed-in frame (sidebar, header, "My connections", "Your connections could not be loaded just now.") is shown to an anonymous visitor; no personal data was seen. All other sidebar URLs redirect to log-in.',
  },
  {
    tc: 'TC_IPF_008',
    defectId: 'BUG-PT-IPF-001',
    ref: 'TC_PSN_036 (PSN suite, 01-12-2026)',
    title: 'Traditional Business Owner persona: Submit is refused (HTTP 400) with no message – persona stays Draft',
    severity: 'Critical', priority: 'High',
    match: /refused|→ 400/,
    pre: 'Dummy Individual account without the Traditional Business Owner persona.',
    steps: ['Get a new persona → Traditional Business Owner → Continue', 'Basic information → Save and continue', 'Fill every mandatory field', 'Click Submit'],
    expected: 'The persona is submitted and shown as Published / Under review.',
    remarks: 'The server reply is captured by the test; the page itself shows no message.',
  },
];
