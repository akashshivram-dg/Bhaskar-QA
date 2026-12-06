// Test-case catalogue: one entry per TC (unique IDs across the workbook). The specs look their TC up here; the report
// builder lists every TC of every sheet (TCs not run in an execution are reported "Not Executed").
// Columns of Test_Cases.xlsx come from these fields + the run result.
const fs = require('fs');
const path = require('path');

const SHEETS = ['Registration', 'Mobile_Verification', 'Email_Verification', 'Mobile_OTP_Negative_Tests', 'Email_OTP_Negative_Tests', 'Login', 'Forgot_Password', 'Forgot_Login_ID', 'Persona_Selection', 'Individual_Persona_Forms', 'Dashboard', 'Sidebar_Modules', 'E2E_Journey'];
const FOLDER = { Registration: 'Registration', Mobile_Verification: 'Mobile_Verification', Mobile_OTP_Negative_Tests: 'Mobile_Verification', Email_Verification: 'Email_Verification', Email_OTP_Negative_Tests: 'Email_Verification', Login: 'Login', Forgot_Password: 'Forgot_Password', Forgot_Login_ID: 'Forgot_Login_ID', Persona_Selection: 'Persona', Individual_Persona_Forms: 'Persona', Dashboard: 'Dashboard', Sidebar_Modules: 'Sidebar', E2E_Journey: 'E2E_Journey' };
const META = {
  Registration: { module: 'Registration', journey: 'J1 Sign-up', channel: 'Web – /register', persona: 'New Individual user' },
  Mobile_Verification: { module: 'Registration – Mobile OTP', journey: 'J1 Sign-up → mobile verification', channel: 'Web – /register (Mobile Number)', persona: 'New Individual user' },
  Email_Verification: { module: 'Registration – E-mail OTP', journey: 'J1 Sign-up → e-mail verification', channel: 'Web – /register (Email ID)', persona: 'New Individual user' },
  Mobile_OTP_Negative_Tests: { module: 'Registration – Mobile OTP', journey: 'J1 Sign-up → mobile verification', channel: 'Web – /register (Mobile Number)', persona: 'New Individual user' },
  Email_OTP_Negative_Tests: { module: 'Registration – E-mail OTP', journey: 'J1 Sign-up → e-mail verification', channel: 'Web – /register (Email ID)', persona: 'New Individual user' },
  Login: { module: 'Login', journey: 'J2 Log-in', channel: 'Web – Keycloak log-in (auth-sit)', persona: 'Registered Individual user' },
  Forgot_Password: { module: 'Login – Unable to log in', journey: 'J2 Log-in → reset password', channel: 'Web – Keycloak reset-credentials', persona: 'Registered user' },
  Forgot_Login_ID: { module: 'Login – Unable to log in', journey: 'J2 Log-in → forgot login ID', channel: 'Web – /bhaskar-login?view=forgot-login-id', persona: 'Registered user' },
  Persona_Selection: { module: 'Persona Selection', journey: 'J3 Choose persona', channel: 'Web – /register/account-type, /profile/manage-personas/add', persona: 'Registered user' },
  Individual_Persona_Forms: { module: 'Persona Forms', journey: 'J3 Choose persona → Contact Card → Persona Details → Submit', channel: 'Web – /profile/manage-personas/add', persona: 'Registered Individual user' },
  Dashboard: { module: 'Dashboard', journey: 'J4 Dashboard', channel: 'Web – /profile/dashboard', persona: 'Registered Individual user' },
  Sidebar_Modules: { module: 'Sidebar', journey: 'J5 Sidebar navigation', channel: 'Web – signed-in sidebar', persona: 'Registered Individual user' },
  E2E_Journey: { module: 'End-to-end journey', journey: 'J1–J6 Registration → Logout', channel: 'Web', persona: 'Individual user' },
};
const list = [];
let seq = {};
/** T(prefix, sheet, area, title, {pre, data, steps, expected, priority, type, persona}) → TC_<prefix>_<nnn> */
function T(prefix, sheet, area, title, o = {}) {
  seq[prefix] = (seq[prefix] || 0) + 1; const id = `TC_${prefix}_${String(seq[prefix]).padStart(3, '0')}`;
  list.push({ id, sheet, area, title, pre: o.pre || '', data: o.data || '', steps: o.steps || [], expected: o.expected || '', priority: o.priority || 'Medium', type: o.type || 'Functional – Positive', ...META[sheet], persona: o.persona || META[sheet].persona });
  return id;
}
const NEG = 'Functional – Negative'; const VAL = 'Validation – Negative'; const UI = 'UI'; const SEC = 'Security – Negative';
const OPEN_REG = 'Open /register, choose "Individual"';

// ------------------------------------------------------------------ Registration
T('REG', 'Registration', 'Page load', 'Registration page shows every field of the sign-up form', { pre: 'Logged out', steps: ['Open /register'], expected: 'First Name*, Middle Name, Last Name*, Email ID*, Mobile Number*, Password*, Confirm Password*, Terms checkbox, Send OTP (e-mail and mobile), Submit and Log in are shown.', priority: 'High', type: UI });
T('REG', 'Registration', 'Account type', 'Individual and Organisation account types can be chosen', { steps: ['Open /register', 'Click Organisation, then Individual'], expected: 'Both options are offered; the chosen one is applied.', type: UI });
T('REG', 'Registration', 'Submit rule', 'Submit is disabled while mandatory fields are empty', { steps: [OPEN_REG, 'Leave all fields empty', 'Check Submit'], expected: 'Submit is disabled and the rule "Submit is enabled when every mandatory field is valid … both OTPs are verified" is shown.', priority: 'High', type: VAL });
T('REG', 'Registration', 'First Name', 'First Name is mandatory', { steps: [OPEN_REG, 'Type a First Name, clear it, leave the field'], expected: 'A "required" message is shown for First Name.', type: VAL });
T('REG', 'Registration', 'Last Name', 'Last Name is mandatory', { steps: [OPEN_REG, 'Type a Last Name, clear it, leave the field'], expected: 'A "required" message is shown for Last Name.', type: VAL });
T('REG', 'Registration', 'First Name', 'First Name accepts at most 50 characters', { data: '120 × "A"', steps: [OPEN_REG, 'Type 120 characters in First Name'], expected: 'Only 50 characters are kept (or a length message is shown).', type: VAL });
T('REG', 'Registration', 'First Name', 'First Name with special characters and digits is rejected', { data: 'Ravi@#1', steps: [OPEN_REG, 'Type "Ravi@#1" in First Name, leave the field'], expected: 'A message says the name may contain only letters (or the characters are not accepted).', type: VAL });
T('REG', 'Registration', 'Email ID', 'Invalid e-mail format shows an error', { data: 'not-an-email', steps: [OPEN_REG, 'Type "not-an-email" in Email ID, leave the field'], expected: '"Email address is invalid." and e-mail Send OTP stays disabled.', priority: 'High', type: VAL });
T('REG', 'Registration', 'Email ID', 'E-mail Send OTP is enabled only for a valid e-mail', { data: 'dummy example.com address', steps: [OPEN_REG, 'Type First/Last Name', 'Type a valid e-mail'], expected: 'Send OTP next to Email ID becomes enabled.', type: UI });
T('REG', 'Registration', 'Mobile Number', 'Mobile Number accepts digits only', { data: 'abcde', steps: [OPEN_REG, 'Type letters in Mobile Number'], expected: 'Letters are not accepted.', type: VAL });
T('REG', 'Registration', 'Mobile Number', 'Mobile Number shorter than 10 digits is rejected', { data: '12345', steps: [OPEN_REG, 'Type 5 digits, leave the field'], expected: '"Mobile number must be 10 digits long." and mobile Send OTP stays disabled.', priority: 'High', type: VAL });
T('REG', 'Registration', 'Mobile Number', 'Mobile Number must start with 6, 7, 8 or 9', { data: '5555500000', steps: [OPEN_REG, 'Type a 10-digit number starting with 5'], expected: '"Mobile number must start with 6, 7, 8 or 9." and mobile Send OTP stays disabled.', type: VAL });
T('REG', 'Registration', 'Mobile Number', 'Mobile Number accepts at most 10 digits', { data: '12 digits', steps: [OPEN_REG, 'Type 12 digits'], expected: 'Only 10 digits are kept.', type: VAL });
T('REG', 'Registration', 'Password', 'Password shorter than 8 characters is rejected', { data: 'abc', steps: [OPEN_REG, 'Type "abc" in Password, leave the field'], expected: '"Password must be 8-16 characters long."', priority: 'High', type: VAL });
T('REG', 'Registration', 'Password', 'Password accepts at most 16 characters', { data: '20 characters', steps: [OPEN_REG, 'Type 20 characters in Password'], expected: 'Only 16 characters are kept.', type: VAL });
T('REG', 'Registration', 'Password', 'Confirm Password must match Password', { data: 'Abcd@1234 / Abcd@1235', steps: [OPEN_REG, 'Type two different passwords'], expected: '"Passwords do not match."', priority: 'High', type: VAL });
T('REG', 'Registration', 'Password', 'Show password reveals the typed password', { steps: [OPEN_REG, 'Type a password', 'Click Show password, then again'], expected: 'The field switches to text and back to hidden.', type: UI });
T('REG', 'Registration', 'Links', 'Terms & Conditions opens in a new tab and keeps the form data', { steps: [OPEN_REG, 'Type a First Name', 'Click Terms & Conditions'], expected: 'A new tab opens /terms-and-conditions; the form keeps the typed value.', type: UI });
T('REG', 'Registration', 'Links', 'Privacy Policy opens in a new tab', { steps: [OPEN_REG, 'Click Privacy Policy'], expected: 'A new tab opens /privacy-policy.', type: UI, priority: 'Low' });
T('REG', 'Registration', 'Links', 'Log in link opens the log-in page', { steps: ['Open /register', 'Click Log in'], expected: 'The log-in page opens.', type: UI, priority: 'Low' });
T('REG', 'Registration', 'Duplicate e-mail', 'An e-mail already registered cannot be used again', { data: 'e-mail of an existing dummy account (example.com)', steps: [OPEN_REG, 'Type names and the existing e-mail', 'Click Send OTP'], expected: 'The e-mail is refused with an "already registered" message; no OTP step for it.', priority: 'High', type: NEG });
T('REG', 'Registration', 'Duplicate mobile', 'A mobile number already registered cannot be used again', { data: 'mobile of an existing dummy account', steps: [OPEN_REG, 'Type the existing mobile number', 'Click mobile Send OTP'], expected: 'The mobile number is refused with an "already registered" message.', priority: 'High', type: NEG });
T('REG', 'Registration', 'Successful registration', 'Valid registration creates the account and shows the BHASKAR ID', { data: 'dummy names, example.com e-mail, safe test mobile (SAFE_TEST_MOBILES), password from .env', steps: [OPEN_REG, 'Fill every field', 'Verify e-mail OTP and mobile OTP (the SIT test OTP)', 'Tick terms, Submit'], expected: 'Account created; BHASKAR ID shown; the account is saved to the credentials list.', priority: 'Critical' });
T('REG', 'Registration', 'Data persistence', 'The newly registered account can log in and shows its registered name', { pre: 'TC_REG_023 passed', steps: ['Log in with the new account', 'Read the name on the dashboard'], expected: 'Log-in works; the registered name and ID are shown.', priority: 'High' });

// ------------------------------------------------------------------ Mobile / e-mail verification
const MOBILE_PRE = 'SAFE_TEST_MOBILES set in .env (safe test mobile range from the dev team)';
T('MBV', 'Mobile_Verification', 'Send OTP', 'Mobile Send OTP is enabled for a valid 10-digit number', { pre: MOBILE_PRE, steps: [OPEN_REG, 'Type a valid mobile number'], expected: 'Mobile Send OTP becomes enabled.', type: UI });
T('MBV', 'Mobile_Verification', 'Send OTP', 'Send OTP sends the mobile code and shows the OTP boxes', { pre: MOBILE_PRE, steps: [OPEN_REG, 'Type a safe test mobile', 'Click Send OTP'], expected: 'OTP request accepted; 6 OTP boxes and "Code sent" / Resend are shown.', priority: 'High' });
T('MBV', 'Mobile_Verification', 'Verify', 'Correct SIT test OTP verifies the mobile number', { pre: MOBILE_PRE, data: 'SIT test OTP (TEST_OTP in .env)', steps: ['Send mobile OTP', 'Enter the SIT test OTP'], expected: 'Mobile number shows Verified.', priority: 'Critical' });
T('MON', 'Mobile_OTP_Negative_Tests', 'Wrong OTP', 'Incorrect mobile OTP 123456 is refused', { pre: MOBILE_PRE, data: '123456', steps: ['Send mobile OTP', 'Enter 123456'], expected: 'Error shown; mobile not verified.', priority: 'High', type: NEG });
T('MON', 'Mobile_OTP_Negative_Tests', 'Empty OTP', 'Mobile is not verified without an OTP', { pre: MOBILE_PRE, steps: ['Send mobile OTP', 'Enter nothing'], expected: 'No verification; mobile not verified.', type: NEG });
T('MON', 'Mobile_OTP_Negative_Tests', 'Incomplete OTP', 'Incomplete mobile OTP (3 digits) does not verify', { pre: MOBILE_PRE, data: '448', steps: ['Send mobile OTP', 'Enter 3 digits'], expected: 'No verification.', type: NEG });
T('MON', 'Mobile_OTP_Negative_Tests', 'Alphabetic OTP', 'Mobile OTP boxes do not accept letters', { pre: MOBILE_PRE, data: 'abcdef', steps: ['Send mobile OTP', 'Type letters'], expected: 'Letters are not accepted.', type: VAL });
T('MON', 'Mobile_OTP_Negative_Tests', 'Special characters', 'Mobile OTP boxes do not accept special characters', { pre: MOBILE_PRE, data: '@#$%^&', steps: ['Send mobile OTP', 'Type special characters'], expected: 'Special characters are not accepted.', type: VAL });
T('MON', 'Mobile_OTP_Negative_Tests', 'Resend', 'Resend mobile OTP sends a new code after the wait time', { pre: MOBILE_PRE, steps: ['Send mobile OTP', 'Wait until Resend is enabled', 'Click Resend'], expected: 'A new OTP request is accepted.', type: 'Functional – Positive' });
T('MON', 'Mobile_OTP_Negative_Tests', 'Expired OTP', 'Expired mobile OTP is refused', { pre: MOBILE_PRE + '; OTP validity time known', steps: ['Send mobile OTP', 'Wait past the OTP validity', 'Enter the OTP'], expected: 'OTP expired message.', type: NEG, priority: 'Low' });
T('MON', 'Mobile_OTP_Negative_Tests', 'Reuse', 'An OTP already used cannot verify again', { pre: MOBILE_PRE, steps: ['Verify the mobile', 'Try to verify again with the same OTP'], expected: 'Reuse is refused.', type: NEG, priority: 'Low' });
T('MON', 'Mobile_OTP_Negative_Tests', 'Verify without OTP', 'Mobile cannot be verified without requesting / entering an OTP', { pre: MOBILE_PRE, steps: [OPEN_REG, 'Type a mobile', 'Do not click Send OTP'], expected: 'No OTP boxes; Submit stays disabled.', type: NEG });
T('EMV', 'Email_Verification', 'Send OTP', 'E-mail Send OTP sends the code and shows the OTP boxes', { data: 'dummy example.com e-mail', steps: [OPEN_REG, 'Type names and a new example.com e-mail', 'Click Send OTP'], expected: 'POST /registration/email/otp accepted; 6 OTP boxes, "Code sent" and Resend shown.', priority: 'High' });
T('EMV', 'Email_Verification', 'Verify', 'Correct SIT test OTP verifies the e-mail', { data: 'SIT test OTP (TEST_OTP in .env)', steps: ['Send e-mail OTP', 'Enter the SIT test OTP'], expected: 'Verify call accepted; e-mail shows Verified; OTP boxes disappear.', priority: 'Critical' });
T('EMV', 'Email_Verification', 'Verified state', 'After verification the e-mail Send OTP is no longer offered', { steps: ['Verify the e-mail (the SIT test OTP)', 'Check the Email ID field'], expected: 'E-mail marked Verified; Send OTP disabled or hidden.', type: UI });
T('EON', 'Email_OTP_Negative_Tests', 'Wrong OTP', 'Incorrect e-mail OTP 123456 is refused', { data: '123456', steps: ['Send e-mail OTP', 'Enter 123456'], expected: 'Verify call refused with an error message; e-mail not verified.', priority: 'High', type: NEG });
T('EON', 'Email_OTP_Negative_Tests', 'Empty OTP', 'E-mail is not verified when no OTP is entered', { steps: ['Send e-mail OTP', 'Enter nothing and wait'], expected: 'No verify call; e-mail not verified.', type: NEG });
T('EON', 'Email_OTP_Negative_Tests', 'Incomplete OTP', 'Incomplete e-mail OTP (3 digits) does not verify', { data: '448', steps: ['Send e-mail OTP', 'Enter 3 digits'], expected: 'No successful verification.', type: NEG });
T('EON', 'Email_OTP_Negative_Tests', 'Alphabetic OTP', 'E-mail OTP boxes do not accept letters', { data: 'abcdef', steps: ['Send e-mail OTP', 'Type letters'], expected: 'Letters are not accepted.', type: VAL });
T('EON', 'Email_OTP_Negative_Tests', 'Special characters', 'E-mail OTP boxes do not accept special characters', { data: '@#$%^&', steps: ['Send e-mail OTP', 'Type special characters'], expected: 'Special characters are not accepted.', type: VAL });
T('EON', 'Email_OTP_Negative_Tests', 'Resend', 'Resend e-mail OTP sends a new code after the wait time', { steps: ['Send e-mail OTP', 'Wait until Resend is enabled (up to 2 min)', 'Click Resend'], expected: 'A new OTP request is accepted.' });
T('EON', 'Email_OTP_Negative_Tests', 'Expired OTP', 'Expired e-mail OTP is refused', { pre: 'OTP validity time known', steps: ['Send e-mail OTP', 'Wait past the validity', 'Enter the OTP'], expected: 'OTP expired message.', type: NEG, priority: 'Low' });
T('EON', 'Email_OTP_Negative_Tests', 'Reuse', 'An e-mail OTP already used cannot verify again', { steps: ['Verify the e-mail', 'Change the e-mail back and try the same OTP without a new send'], expected: 'Reuse is refused.', type: NEG, priority: 'Low' });
T('EON', 'Email_OTP_Negative_Tests', 'Verify without OTP', 'E-mail cannot be verified without requesting an OTP', { steps: [OPEN_REG, 'Type names and e-mail', 'Do not click Send OTP'], expected: 'No OTP boxes; e-mail not verified; Submit disabled.', type: NEG });
T('EON', 'Email_OTP_Negative_Tests', 'Change after verify', 'Changing a verified e-mail asks for verification again', { steps: ['Verify the e-mail', 'Change the e-mail address'], expected: 'Verified status is removed and Send OTP is offered again.', type: NEG });

// ------------------------------------------------------------------ Login
const LOG_PRE = 'Registered dummy account (credentials in .env / Login_Credentials.xlsx)';
T('LOG', 'Login', 'Page load', 'Log-in page shows Email ID, Password, Log in and Unable to Log in', { steps: ['Open the site log-in'], expected: 'Email ID*, Password*, Show password, Log in, Unable to Log in?, Register Now and Login with Google are shown.', type: UI, priority: 'High' });
T('LOG', 'Login', 'Valid log-in', 'Valid e-mail, password and log-in OTP sign the user in', { pre: LOG_PRE, data: 'SIT test OTP (TEST_OTP in .env)', steps: ['Enter e-mail and password, Log in', 'Enter the SIT test OTP'], expected: 'Dashboard opens; /api/v1/me returns the account.', priority: 'Critical' });
T('LOG', 'Login', 'Wrong password', 'Incorrect password is refused', { pre: LOG_PRE, data: 'wrong password (one attempt)', steps: ['Enter the e-mail and a wrong password', 'Log in'], expected: 'Error "Invalid username or password"; user stays logged out.', priority: 'High', type: NEG });
T('LOG', 'Login', 'Unregistered account', 'Unregistered e-mail is refused', { data: 'unregistered example.com e-mail', steps: ['Enter an unregistered e-mail and any password', 'Log in'], expected: 'Error message; no OTP step.', type: NEG });
T('LOG', 'Login', 'Invalid e-mail', 'Invalid e-mail format is refused', { data: 'abc@', steps: ['Enter "abc@" and a password', 'Log in'], expected: 'Error message; user stays logged out.', type: NEG });
T('LOG', 'Login', 'Blank credentials', 'Log in with empty fields is not possible', { steps: ['Leave both fields empty', 'Click Log in'], expected: 'Required messages / browser validation; no log-in.', type: VAL });
T('LOG', 'Login', 'Wrong OTP', 'Incorrect log-in OTP is refused (one attempt per account)', { pre: LOG_PRE, data: '123456', steps: ['Enter e-mail and password', 'Enter OTP 123456'], expected: 'Error shown; user stays logged out.', priority: 'High', type: NEG });
T('LOG', 'Login', 'Password visibility', 'Show password reveals and hides the password', { steps: ['Type a password', 'Click Show password, then again'], expected: 'Password shown as text, then hidden again.', type: UI });
T('LOG', 'Login', 'Logout', 'Log out signs the user out', { pre: LOG_PRE, steps: ['Log in', 'Account menu → Log out → confirm', 'Open /profile/dashboard'], expected: 'Session ended (/api/v1/me 401); the dashboard opens the log-in page.', priority: 'High' });
T('LOG', 'Login', 'Session', 'The signed-in session is kept in a new tab', { pre: LOG_PRE, steps: ['Log in', 'Open the dashboard in a new tab'], expected: 'The new tab is signed in as the same user.' });
T('LOG', 'Login', 'Session', 'Signed-in pages are not shown without a session', { steps: ['Without logging in, open /profile/dashboard'], expected: 'The log-in page opens.', priority: 'High', type: SEC });
T('LOG', 'Login', 'Session', 'After the session ends, moving inside the open app goes to the log-in', { pre: LOG_PRE, steps: ['Log in, open My Documents', 'End the session (session cookies removed – same as an automatic log-out)', 'Click Worklist in the open page'], expected: 'The log-in page opens; no signed-in data stays on screen.', priority: 'High', type: SEC });
T('LOG', 'Login', 'Links', 'Register Now opens the registration page', { steps: ['Log-in page → Register Now'], expected: '/register opens.', type: UI, priority: 'Low' });

// ------------------------------------------------------------------ Forgot password / login ID
T('FPW', 'Forgot_Password', 'Options', '"Unable to Log in?" shows reset password, enable account and forgot login ID', { steps: ['Log-in page → Unable to Log in?'], expected: 'Three options with "Click here" links are shown.', type: UI, priority: 'High' });
T('FPW', 'Forgot_Password', 'Reset page', 'Reset password page opens with the e-mail field', { steps: ['Unable to Log in? → reset password "Click here"'], expected: 'Reset page with Email / Username field and Submit.', type: UI });
T('FPW', 'Forgot_Password', 'Reset request', 'Reset for a registered e-mail is accepted', { pre: LOG_PRE, data: 'registered dummy example.com e-mail', steps: ['Reset page → enter the e-mail → Submit'], expected: '"You should receive an email shortly with further instructions."', priority: 'High' });
T('FPW', 'Forgot_Password', 'Unregistered e-mail', 'Reset for an unregistered e-mail does not reveal whether the account exists', { data: 'unregistered example.com e-mail', steps: ['Reset page → unregistered e-mail → Submit'], expected: 'Same neutral message as for a registered e-mail (no account enumeration).', type: SEC });
T('FPW', 'Forgot_Password', 'Blank', 'Reset with an empty e-mail is not sent', { steps: ['Reset page → Submit with empty field'], expected: 'Required message; nothing sent.', type: VAL });
T('FPW', 'Forgot_Password', 'Enable account', 'Enable account page explains the steps and links to the helpdesk', { steps: ['Unable to Log in? → enable account "click here"'], expected: '"Enable Your Account" page with a helpdesk link.', type: UI, priority: 'Low' });
T('FLI', 'Forgot_Login_ID', 'Page load', 'Forgot Login ID page shows mobile number, CAPTCHA and Send OTP', { steps: ['Unable to Log in? → forgot login ID "Click here"'], expected: 'Registered mobile number*, Captcha*, Get a new captcha, Send OTP, Back to Login.', type: UI, priority: 'High' });
T('FLI', 'Forgot_Login_ID', 'Mobile validation', 'Mobile number field accepts only 10 digits', { data: 'abc12 / 12 digits', steps: ['Type letters and 12 digits'], expected: 'Letters not accepted; at most 10 digits.', type: VAL });
T('FLI', 'Forgot_Login_ID', 'Captcha', 'Get a new captcha changes the CAPTCHA image', { steps: ['Click Get a new captcha'], expected: 'A different CAPTCHA image is shown.', type: UI });
T('FLI', 'Forgot_Login_ID', 'Send OTP without captcha', 'Send OTP without the CAPTCHA is refused', { data: 'mobile left empty or invalid', steps: ['Leave CAPTCHA empty', 'Click Send OTP'], expected: 'Required messages; no OTP sent.', type: NEG });
T('FLI', 'Forgot_Login_ID', 'Recover login ID', 'Login ID is sent after CAPTCHA and mobile OTP', { pre: 'Registered test mobile + manual CAPTCHA', steps: ['Enter registered mobile and CAPTCHA', 'Send OTP, enter the SIT test OTP'], expected: 'Login ID sent / shown.', priority: 'High' });
T('FLI', 'Forgot_Login_ID', 'Back', 'Back to Login returns to the log-in page', { steps: ['Click Back to Login'], expected: 'Log-in page opens.', type: UI, priority: 'Low' });

// ------------------------------------------------------------------ Persona selection
T('PSL', 'Persona_Selection', 'Choose Persona (onboarding)', 'Choose Persona lists the 7 individual personas', { pre: 'Individual account', steps: ['Open /register/account-type'], expected: 'Startup Founder / Entrepreneur, Traditional Business Owner, Individual Investor, Mentor, Enabler, Explorer, Student.', priority: 'High', type: UI });
T('PSL', 'Persona_Selection', 'Choose Persona (onboarding)', 'Save & Continue needs a persona to be chosen', { steps: ['Open /register/account-type', 'Click Save & Continue without choosing'], expected: 'Not possible (disabled or message).', type: VAL });
T('PSL', 'Persona_Selection', 'Get a new persona', 'Get a new persona offers only personas the user does not hold', { pre: 'Individual account with published persona(s)', steps: ['Manage Personas → Get a new persona'], expected: 'Personas already held are not offered; the others are.', priority: 'High' });
T('PSL', 'Persona_Selection', 'Get a new persona', 'Continue is disabled until a persona is chosen', { steps: ['Get a new persona', 'Check Continue before choosing'], expected: 'Continue disabled.', type: VAL });
T('PSL', 'Persona_Selection', 'Get a new persona', 'Organisation account sees organisation personas only', { pre: 'Organisation account', steps: ['Get a new persona (organisation)'], expected: 'Organisation personas only; individual personas not offered.', type: SEC });
// persona forms – 4 TCs per individual persona
const PERSONAS = ['Startup Founder / Entrepreneur', 'Traditional Business Owner', 'Individual Investor', 'Mentor', 'Enabler', 'Explorer', 'Student'];
for (const p of PERSONAS) {
  const pre = `Dummy Individual account that does not hold "${p}"`;
  T('IPF', 'Individual_Persona_Forms', `${p} – form`, `${p}: form opens with its fields after Basic information`, { pre, persona: p, steps: ['Get a new persona → ' + p + ' → Continue', 'Basic information → Save and continue'], expected: 'The persona details form opens; mandatory fields marked *.', type: UI });
  T('IPF', 'Individual_Persona_Forms', `${p} – mandatory fields`, `${p}: Submit with empty mandatory fields shows field errors`, { pre, persona: p, steps: ['Open the persona form', 'Click Submit without filling'], expected: 'An error for each empty mandatory field; nothing is saved.', type: VAL, priority: 'High' });
  T('IPF', 'Individual_Persona_Forms', `${p} – URL validation`, `${p}: invalid URL in a link field is refused`, { pre, persona: p, data: 'example (no https)', steps: ['Type "example" in the first https link field', 'Leave the field'], expected: 'A URL format message is shown.', type: VAL });
  T('IPF', 'Individual_Persona_Forms', `${p} – submit`, `${p}: complete form is submitted and the data is saved`, { pre, persona: p, data: 'dummy profile data', steps: ['Fill every mandatory field (dropdowns, Yes/No, multi-selects)', 'Submit', 'Read the persona on Home and from the server'], expected: 'Submit accepted; the persona shows on Home (Published / Under review) and the saved headline matches.', priority: 'Critical' });
}

// ------------------------------------------------------------------ Dashboard
T('DSH', 'Dashboard', 'Header', 'Dashboard greets the user and shows the Startup India ID', { pre: LOG_PRE, steps: ['Log in → Dashboard'], expected: 'Greeting with the name; profile card shows the same Startup India ID as the account.', priority: 'High' });
T('DSH', 'Dashboard', 'My personas', 'My personas lists every persona with its status', { pre: LOG_PRE, steps: ['Dashboard → My personas'], expected: 'Each persona of the account is shown with its status.', priority: 'High' });
T('DSH', 'Dashboard', 'Get a new persona', 'Get a new persona link opens the add-persona page', { steps: ['Dashboard → Get a new persona'], expected: '/profile/manage-personas/add opens.', type: UI });
T('DSH', 'Dashboard', 'Cards', 'Active applications count matches My Applications', { steps: ['Read Active applications on Dashboard', 'Open My Applications'], expected: 'Counts match.' });
T('DSH', 'Dashboard', 'Pending actions', 'Pending action links open the right page', { steps: ['Dashboard → first pending action link'], expected: 'The linked page opens without error.' });
T('DSH', 'Dashboard', 'Account menu', 'Account menu lists Startup India Profile, Manage Personas, Change password, Account settings, Log out', { steps: ['Click the name (top right)'], expected: 'All items shown.', type: UI });
T('DSH', 'Dashboard', 'Profile view', 'Startup India Profile shows the same ID as the Dashboard', { steps: ['Account menu → Startup India Profile'], expected: 'Profile page opens with the same Startup India ID.', priority: 'High' });
T('DSH', 'Dashboard', 'Edit profile', 'Profile headline can be edited, saved and restored', { pre: 'Published persona', data: 'headline + " (QA edit)"', steps: ['Open the profile edit', 'Change the headline, Save', 'Reload and check', 'Restore the original'], expected: 'The change is saved and shown after reload.', priority: 'High' });
T('DSH', 'Dashboard', 'Change password', 'Change password page opens (password not changed)', { steps: ['Account menu → Change password'], expected: 'The change password page / form opens.', type: UI });
T('DSH', 'Dashboard', 'Account settings', 'Account settings page opens', { steps: ['Account menu → Account settings'], expected: 'Account settings opens with the account details.', type: UI });
T('DSH', 'Dashboard', 'Search', 'Search bar text and search', { data: 'startup', steps: ['Read the search placeholder', 'Search "startup"'], expected: 'Placeholder "Search..."; results or a no-result message, no error page.' });
T('DSH', 'Dashboard', 'Notifications', 'Notifications bell opens the notification panel', { steps: ['Click the bell'], expected: 'Notification panel / page opens.', type: UI, priority: 'Low' });
T('DSH', 'Dashboard', 'Public profile', 'Public profile /profiles/<ID> opens without log-in', { steps: ['Open /profiles/<Startup India ID> in a logged-out browser'], expected: 'The public profile opens (no Page Not Found).', priority: 'High' });

// ------------------------------------------------------------------ Sidebar (one TC per sidebar item found by "npm run inspect")
const mapFile = path.join(__dirname, '..', 'app-map.json');
const SIDEBAR = (() => { try { const m = JSON.parse(fs.readFileSync(mapFile, 'utf8')); return m.pages.dashboard_individual.sidebar; } catch { return []; } })();
const seenSide = new Set();
for (const s of SIDEBAR) {
  const name = s.text.replace(/\s*\d+$/, '').trim(); if (seenSide.has(name)) continue; seenSide.add(name);
  const group = s.href === '#';
  T('SBR', 'Sidebar_Modules', name, group ? `Sidebar "${name}" expands its submenu and each submenu page opens` : `Sidebar "${name}" opens its page`, { pre: LOG_PRE, data: group ? 'submenu' : s.href, steps: group ? ['Dashboard → click "' + name + '"', 'Open each submenu item', 'Browser Back'] : ['Dashboard → click "' + name + '"', 'Check URL, heading, active highlight, errors', 'Browser Back'], expected: group ? 'The submenu opens; every item opens its page without error.' : `${s.href} opens with its heading, the menu item is highlighted, no error; Back returns to the previous page.`, priority: /Dashboard|Applications|Documents/.test(name) ? 'High' : 'Medium' });
}
T('SBR', 'Sidebar_Modules', 'Access', 'Sidebar pages are not available without log-in', { steps: ['Logged out: open each sidebar URL'], expected: 'Each opens the log-in page.', type: SEC, priority: 'High' });
T('SBR', 'Sidebar_Modules', 'Access', 'Admin portal is not available to a participant', { pre: LOG_PRE, steps: ['As an Individual user open /admin'], expected: 'Access refused (log-in / not authorised); no admin data.', type: SEC, priority: 'High' });
T('SBR', 'Sidebar_Modules', 'Error handling', 'Unknown signed-in URL shows a not-found page', { pre: LOG_PRE, steps: ['Open /profile/qa-unknown-page'], expected: 'A not-found page with a way back; no crash.', type: NEG, priority: 'Low' });

// ------------------------------------------------------------------ E2E journey
T('E2E', 'E2E_Journey', 'Full journey (new user)', 'Registration → mobile OTP → e-mail OTP → log-in → persona → submit → dashboard → sidebar → logout', { pre: MOBILE_PRE, steps: ['Register a new user (both OTPs = SIT test OTP)', 'Log in', 'Choose a persona, fill Contact Card and persona form, Submit', 'Dashboard shows the persona', 'Open every sidebar item', 'Log out'], expected: 'Every step passes.', priority: 'Critical' });
for (const p of PERSONAS) T('E2E', 'E2E_Journey', `Journey – ${p}`, `Journey for "${p}" on its own dummy account: log-in → persona submitted → dashboard → sidebar → logout`, { pre: 'Persona submitted by TC_IPF (same run) on its own account', persona: p, steps: ['Log in', 'Dashboard shows the persona', 'Open the sidebar pages', 'Log out'], expected: 'Every step passes for that account.', priority: 'High' });

const byId = (id) => list.find((t) => t.id === id);
const shotFolder = (sheet) => FOLDER[sheet] || 'Other';
module.exports = { list, byId, SHEETS, shotFolder, PERSONAS, SIDEBAR };
