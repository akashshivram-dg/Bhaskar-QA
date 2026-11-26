# BHASKAR SIT – Traditional Business Owner (TBO) testing

Flow tested: Register (Individual) → Choose Persona = Traditional Business Owner → Contact Card → Persona Details → Save & Publish.

## Deliverables (`deliverables/`)
- `TBO_Test_Cases.xlsx` – 63 test cases (positive + negative) in the requested 26 columns, plus a Summary sheet.
- `TBO_Bug_Report.xlsx` – defects found (separate file).
- `TBO_Test_Evidence.docx` – summary, defects with screenshots, then every test case with its screenshot. The element under test is boxed in red.

## Re-run
From the project root:

```powershell
npx playwright test -c tbo-testing/playwright.config.js
```
```powershell
node tbo-testing/report-tools/build-reports.js
```

Before re-running, delete `results/results.jsonl`, `results/s4-user.json` and `results/.auth-state.json`. A fresh user is then registered for the Step 4 tests.

## Notes
- SIT static OTP `448844` is used for email, mobile and login OTP.
- Negative Step 4 tests block all write API calls, so invalid data never reaches the server.
- Keycloak locks an account after many logins in a row. The suite logs in once and reuses the session.
- RFP / SRS / LLD / Decision Ref columns are set to "TBD" because the reference documents were not available.
