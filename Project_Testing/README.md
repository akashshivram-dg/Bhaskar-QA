# BHASKAR SIT – Playwright QA framework (Page Object Model)

End-to-end tests for https://sit.bhaskardev.in: registration, e-mail / mobile OTP, log-in, forgot password / login ID,
persona selection and forms, dashboard, sidebar and full journeys. Every run builds date-wise Excel, Word and HTML reports
with screenshot evidence.

## First time
```
cd Project_Testing
npm install
npx playwright install chromium
copy .env.example .env      # then fill TEST_PASSWORD (and SAFE_TEST_MOBILES when the dev team gives a range)
```

## Run
| Command | What runs |
|---|---|
| `npm test` | everything (browser window visible) |
| `npm run test:e2e` | persona journeys: log-in → dashboard → sidebar → log-out |
| `npm run test:registration` / `test:otp` / `test:login` / `test:forgot` / `test:persona` / `test:dashboard` / `test:sidebar` | one area |
| `npm run test:headless` | everything, browser hidden |
| `npm run test:failed` | only the tests that failed last time |
| `npm run report` | rebuild the reports of the latest run |
| `npm run credentials` | write `Login_Credentials/Login_Credentials.xlsx` (private, git-ignored) |
| `npm run commands-doc` | write `VS_Code_Commands/VS_Code_Execution_Commands.docx` (beginner guide to every command) |

## Output of every run (never overwritten)
```
Execution_Reports/<YYYY-MM-DD>/RUN-<nn>_<HHMMSS>/
  Test_Cases.xlsx           26 columns, one sheet per page (+ Summary)
  Bug_Report.xlsx           23 columns, one sheet per page (+ Triage)
  Execution_Report.html     totals per page, every TC with its screenshot
  Bug_Documents/<Page>_Bugs.docx
  Screenshots/<Page>/<TC ID>_<Page>_<Status>.png
  Playwright_HTML_Report/   Playwright's own report (traces for failures)
```

## Folders
- `Automation_Scripts/pages` – page objects (Registration, Login, Forgot, Persona, Dashboard, Sidebar)
- `Automation_Scripts/tests` – one spec file per area; each test is one test case (`TC_…` ID first in the title)
- `Automation_Scripts/support` – fixture (`qa.check` / `qa.blocked`), sessions, evidence (masking, red boxes), OTP helpers
- `Test_Data/test-cases` – the test case catalogue (titles, steps, expected results) used by tests and reports
- `Test_Data/known-defects.js` – verified defects linked to TCs (a failure becomes a bug only through this list)
- `Test_Data/accounts.local.json` – dummy SIT accounts (git-ignored)
- `report-tools` – run folders and report builders

## Rules built in
- Statuses come only from real execution: Pass / Fail / Blocked (reason given) / Not Executed.
- A failed test is not a bug until checked: unverified failures go to the **Triage** sheet.
- The OTP (TEST_OTP in .env) is the authorised SIT test OTP; OTP and CAPTCHA are never bypassed.
- No mobile number that could belong to a real person: without `SAFE_TEST_MOBILES`, registration and mobile-OTP cases are Blocked.
- One wrong password / OTP per dummy account; log-in OTPs ≥ 42 s apart.
- Passwords only in `.env` and the private `Login_Credentials.xlsx`; e-mails and mobiles are masked in screenshots and reports.
