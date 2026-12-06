# Scheme Management – Services and Income Tax Exemption (80-IAC)

Automated test of the BHASKAR SIT portal (https://sit.bhaskardev.in):
log in → left side bar **Services** → **Income Tax Exemption (80-IAC)** → **Apply now** → fill all 7 steps → **Submit**,
with positive and negative test cases (`TC_SCH_*`) and the **load time of every step**.

## Run it (VS Code terminal, project folder `identity-address-playwright`)

| What | Command |
|---|---|
| **Main journey only, in a visible browser** (log-in → Services → 80-IAC → 7 steps → Submit → status, about 10 minutes) – the load time of every step shows at the bottom left of the page and in the terminal | `.\bhaskar schemejourney --watch` |
| All test cases (positive and negative), visible browser | `.\bhaskar scheme --watch` |
| All test cases, hidden browser (faster, about 25 minutes) | `.\bhaskar scheme` |
| Fill all 7 steps but do **not** submit | `$env:SCH_NO_SUBMIT='1'; .\bhaskar scheme` (switch back: `Remove-Item Env:SCH_NO_SUBMIT`) |
| One test case only | `.\bhaskar test TC_SCH_005` |
| Open the load-time report in the browser | `.\bhaskar loadtimes` |
| Open this folder | `.\bhaskar schemefolder` |
| All commands | `.\bhaskar help` |

Without typing: **Terminal → Run Task… → "BHASKAR: Scheme Management – …"**. Stop a run with **Ctrl+C**.

## Files in this folder (refreshed automatically after every run)

| File | Contents |
|---|---|
| `SCH_Test_Cases.xlsx` | all test cases, 26 columns, plus a Summary sheet |
| `SCH_Bug_Report.xlsx` | bug sheet |
| `SCH_Bug_Report.docx` | bug document: what is wrong, impact, steps to reproduce, expected / actual, red-boxed screenshot |
| `SCH_Test_Evidence.docx` | every test case with its screenshot |
| `SCH_Test_Case_Document.docx` | test cases page by page with that page's bugs |
| `SCH_Load_Times.html` / `.xlsx` | load time of every step, per run (Ready, Settled, Page load; Good ≤ 3 s, Slow ≤ 8 s) |

Date-wise copies of every run: `tbo-testing\execution-reports\<date>\`.

## The 7 steps of the 80-IAC form

1. Entity and innovation · 2. Documents · 3. Shareholding · 4. Declarations and CA certificate ·
5. Evaluation parameters · 6. Accounts and returns · 7. Signature and self-certification → Submit

An application can be submitted only once per startup. After the submit, the test checks the status page, the Services
card and My Applications, and that the form cannot be started again; later runs never submit twice.

## Log-in

The accounts and passwords are read from the project's `.env` file (not committed to git):
`SCHEME_USER` / `SCHEME_PASS` – the startup that applies (Kaveri Robotics Private Limited),
`SCHEME_APPLIED_USER` / `SCHEME_APPLIED_PASS` – a startup whose 80-IAC application was already submitted (Nilgiri Healthtech
Private Limited), used for the status and "no second application" checks.
The OTP is the SIT static code 448844. To use other accounts, change those lines in `.env`.
Do not try wrong passwords with these shared accounts – SIT locks an account after repeated failed log-ins.

SIT must be reachable from this PC (office network or VPN).
