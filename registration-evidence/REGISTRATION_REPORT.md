# Test Execution Report – BHASKAR Account Registration (SIT)

## 1. Summary

| Item | Detail |
|---|---|
| Application | DPIIT Startup India – BHASKAR |
| Environment | SIT – https://sit.bhaskardev.in/ |
| Module | User Registration (Individual) |
| Page | https://sit.bhaskardev.in/register |
| Date | 2026-11-25 |
| Browser | Chromium (Claude in-app browser), viewport 1024x768 |
| Overall result | **PASS** – account created |
| **BHASKAR ID created** | **IN-1126-1000AV** |

## 2. Test data (dummy)

| Field | Value |
|---|---|
| Account Type | Individual |
| First Name | Rahul |
| Middle Name | Kumar |
| Last Name | QATest |
| Email ID | rahul.qatest.20261125@example.com |
| Phone Number | +91 9999999999 |
| Password / Confirm Password | Generated test password, stored in `.testpw` in this folder (don't commit it) |
| Email OTP | 448844 (SIT static OTP) |
| Mobile OTP | 448844 (SIT static OTP) |
| Terms & Conditions | Accepted |

## 3. Test steps

| # | Step | Expected result | Actual result | Status | Screenshot |
|---|---|---|---|---|---|
| 1 | Open https://sit.bhaskardev.in/ | Home page loads | Startup India home page loads with "Login / Register" in the header | PASS | `screenshots/01_home_page.jpg` |
| 2 | Click "Login / Register" | Dropdown shows Login and Register | Dropdown shows "Login" and "Register" | PASS | `screenshots/02_login_register_menu.jpg` |
| 3 | Click "Register" | Registration form opens | Goes to `/register`, "Create Your BHASKAR Account" form opens, Individual selected by default, submit button disabled | PASS | `screenshots/03_register_form_empty.jpg` |
| 4 | Enter First/Middle/Last name, Email, Password, Confirm Password | Fields accept the values, password masked | Values accepted, password masked, confirm password shows a match tick | PASS | `screenshots/04_register_form_filled.jpg` |
| 5 | Click "Verify" next to Email ID | Email OTP sent, OTP input shown | `POST /api/v1/registration/email/otp` → 202. Six OTP boxes, "Code sent", 30 s resend timer, OTP valid 300 s | PASS | `screenshots/05_email_otp_sent.jpg` |
| 6 | Enter email OTP 448844 | Email verified | Toast "Email verified successfully.", tick shown on the email field | PASS | `screenshots/06_email_verified.jpg` |
| 7 | Enter Phone Number 9999999999 | Number accepted | Number accepted, "Verify" enabled | PASS | `screenshots/07_phone_entered.jpg` |
| 8 | Click "Verify" next to Phone Number | Mobile OTP sent, OTP input shown | Six OTP boxes, "Code sent", 30 s resend timer | PASS | `screenshots/08_phone_otp_sent.jpg` |
| 9 | Enter mobile OTP 448844 | Mobile verified | Toast "Mobile number verified successfully.", tick shown on the phone field | PASS | `screenshots/09_phone_verified.jpg` |
| 10 | Tick "I Agree to Terms & Conditions" | Submit button turns active | Checkbox ticked, "Create Your BHASKAR Account →" enabled | PASS | `screenshots/10_terms_accepted_ready_to_submit.jpg` |
| 11 | Click "Create Your BHASKAR Account →" | Account created, BHASKAR ID shown | Toast "Your account has been created successfully." Popup "Your BHASKAR ID is Successfully Created!" with **BHASKAR ID: IN-1126-1000AV** and buttons "Complete Your Profile" / "Skip to Dashboard" | PASS | `screenshots/11_account_created_bhaskar_id.jpg` |

## 4. Observations / notes for the team

1. ~~OTP entry doesn't take a paste or continuous typing.~~ **Corrected:** in this manual run, typing "448844" in one go filled only the first box. The later Playwright run (TC_REG_028 / TC_REG_029 in `BHASKAR_Registration_Test_Report.docx`) showed that paste and auto-advance both work. The problem came from the test browser, not the application. Not a defect.
2. When the email OTP expired, the 30 s timer ended and "Resend Code" worked as expected.
3. The SIT static OTP `448844` works for both email and mobile, so no real email or SMS is needed in SIT.
4. Submit stays disabled until both verifications are done and T&C is ticked, which is correct.
5. Next screen after success: "Complete Your Profile" or "Skip to Dashboard". Not covered in this run.

## 5. Screenshots

All screenshots are in `screenshots/`, numbered in step order (01–11).
