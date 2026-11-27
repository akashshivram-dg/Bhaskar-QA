<!-- Text version of BRD.docx (IDR R1, source read 26 Nov 2026). Same content; used for searching requirement IDs. -->

# 1. Document control

| Item | Detail |
|---|---|
| Document | Business Requirements Document (BRD) - IDR: Identity, profile and recognition |
| Product | BHASKAR - Startup India platform (DPIIT) |
| Release | R1 |
| Source | https://prototype.bhaskardev.in/docs/r/R1/IDR - journey list, Scope, Forms and Open points tabs, and the 44 linked journey pages |
| Source read on | 26 Nov 2026 |
| Version / status | 0.1 - Draft for review, prepared from the source pages for QA and analysis |
| Size of the source | 44 journeys (20 participant, 12 DPIIT admin, 12 system flows) · 120 forms · 55 open points · R1 scope list of requirements (RTM) |
| Not included | The collapsed "Decisions and notes" panel on each journey page (step notes, decision history, open questions, build split) and the field-level pages of the 120 forms - both are on the source pages |

The source pages are updated often (they record decisions dated up to 24 Nov 2026). This BRD is a snapshot of what the pages said on the date above. When in doubt, the source page for the journey is the reference; each journey section in chapter 5 gives its link.

# 2. Introduction

## 2.1 Purpose

This BRD brings the Release R1 requirements of the IDR service group together in one document with a fixed layout. It is meant for testers, analysts and reviewers who need to read the requirements offline, trace them to requirement IDs (RTM), and link test cases to them.

## 2.2 What IDR covers

IDR is the service group for identity, profile and recognition. In R1 it covers three areas:
- **Entity and user management** - sign-up, log-in, accounts, organisations (entities), their users and administrators, and DPIIT administration of entities and users.
- **Profile management** - onboarding with a persona, the common Contact Card, persona forms, verification of personas and organisations, and editing the profile.
- **Startup recognition** - applying for DPIIT recognition (through NSWS), linking an existing recognition, tracking it, certificates, change requests, logo use and the DPIIT approval workflow.

## 2.3 How this BRD was prepared

Every source page was read and restated in the same template (chapter 5). Requirement IDs, decision IDs, RFP references, dates, field names, button labels, status names and short on-screen messages are kept exactly as in the source; the descriptive text is condensed and reworded. Where a page does not give a piece of information, the BRD says "Not stated". The field-by-field specification of each form is on that form's own page in the source and is not repeated here; chapter 7 lists all forms.

Each journey page also has a collapsed "Decisions and notes" panel (step notes, decision history, open questions and the build split). It is not part of this BRD. The decisions that change today's behaviour are still captured in each journey's "Changes from today's Startup India Hub" list, with their dates, owners and RFP references; the rest is on the source page.

## 2.4 Reading guide

| Term | Meaning in this BRD |
|---|---|
| Prototype | State of the clickable prototype: Built or Partly built |
| Existing portal | New = not in today's Startup India Hub (SIH); Modified = exists today and changes in BHASKAR; Existing = kept as today |
| In SIH today | Whether today's Startup India Hub already does it: Yes, Partly or No |
| Coverage (RTM) | Full = the requirement is covered in R1; Partial = only part of it is in R1 (the note says which part) |
| UJ-IDR-nn | User journey |
| SF-IDR-nn | System flow (no user involved) |
| J-IDR-nnn | Sub-journey (a part of a journey with its own code) |
| RTM-nnnn | Requirement in the requirements traceability matrix |
| DEC-... | Recorded decision |
| IDR-OP-nn | Open point still to be decided (chapter 8) |
| IDR-Fnnn | Form (chapter 7) |
| X-nn | External integration (chapter 9) |
| SIH-FR-... | Functional requirement of today's Startup India Hub |
| BR-nn-nn | Business rule, numbered in this BRD per journey (not a source ID) |

## 2.5 Using this BRD for test cases

When writing or reviewing test cases, use the IDs from this BRD in the test case sheet:
- **Journey Mapping** - the journey ID (UJ-IDR-nn) and sub-journey (J-IDR-nnn).
- **Requirement / SRS reference** - the RTM ID(s) from the journey's traceability table or from chapter 10.
- **RFP Ref** - the RFP section and page given in the journey's "Changes from today's SIH" list.
- **Decision Ref** - the decision ID or the decision date and owner given in the same list.
- **Expected Result** - the business rules (BR-nn-nn) and the main flow of the journey.

# 3. Actors

| Actor | Role in IDR | Journeys |
|---|---|---|
| Visitor (not signed in) | Signs up, signs in with Google, checks a recognition certificate or looks up a recognised startup | UJ-IDR-01, UJ-IDR-02, UJ-IDR-04 |
| Portal user (individual or organisation account) | Logs in, recovers access, onboards with a persona, adds personas, uses Home, manages account settings and profile, switches account type, asks to join an entity, uses single sign-on | UJ-IDR-05 to UJ-IDR-10, UJ-IDR-24 to UJ-IDR-27 |
| Entity Administrator | Acts for a startup or other organisation: registers and verifies it, manages its users, links or applies for DPIIT recognition, tracks and updates it, asks to use the Startup India logo | UJ-IDR-11 to UJ-IDR-17 |
| DPIIT officer (admin portal user) | Reviews and decides recognition applications, verifies personas and organisations, acts on recognitions, users and entities, helps users with access, tags, resolves NSWS exceptions, handles state recognition, uses dashboards, reports and the audit trail | UJ-IDR-18 to UJ-IDR-21, UJ-IDR-28 to UJ-IDR-30, UJ-IDR-32, UJ-IDR-33, UJ-IDR-35, UJ-IDR-36 |
| Department admin and platform admin | Manages departments, admin users, roles and role templates | UJ-IDR-23 |
| System (no user) | Certificates and notices, NSWS exchange, government registry checks, reference data, SIH data migration, partner checks, scheduled jobs, automatic persona checks, data feeds and identity services for other groups | SF-IDR-01 to SF-IDR-12 |

# 4. Journey catalogue

All 44 journeys of IDR R1, in ID order. Details are in chapter 5.

| ID | Journey | Actor | Prototype | Existing portal | Integrations |
|---|---|---|---|---|---|
| UJ-IDR-01 | Register as individual or organisation and receive a BHASKAR ID | Unregistered visitor | Built | Modified · In SIH today: Yes | Google sign-in |
| UJ-IDR-02 | Register or log in using a Google account | Visitor or registered user using Google | Built | Modified · In SIH today: Yes | Google sign-in |
| UJ-IDR-04 | Public certificate verification, registry search and application status check | Anyone | Built | Modified · In SIH today: Yes | CAPTCHA |
| UJ-IDR-05 | Log in with e-mail, password and OTP, then reach Home | Registered user | Built | Modified · In SIH today: Yes | Google sign-in |
| UJ-IDR-06 | Account recovery: reset password, re-enable account or find login ID | User who cannot log in | Built | Modified · In SIH today: Partly | CAPTCHA |
| UJ-IDR-07 | Onboarding: choose a persona, then common and persona-specific details | Signed-up user completing the profile | Built | Modified · In SIH today: Yes | EntityLocker |
| UJ-IDR-08 | Add another persona and follow its verification | Participant with a persona | Built | Modified · In SIH today: Partly | TiE |
| UJ-IDR-09 | Combined Home dashboard and persona removal | Logged-in participant | Built | Modified · In SIH today: Partly | DigiLocker |
| UJ-IDR-10 | Manage login details, password, notifications, consents, privacy and account deletion | Any signed-in participant user | Built | Modified · In SIH today: Yes | X-10 EntityLocker |
| UJ-IDR-11 | Register an organisation entity and have DPIIT verify it | Entity Administrator | Built | Modified · In SIH today: Yes | None |
| UJ-IDR-12 | Entity Administrator manages the organisation's users, roles, invitations and join requests | Entity Administrator of a verified organisation | Built | New · In SIH today: No | None |
| UJ-IDR-13 | Link or transfer an existing DPIIT recognition using OTP checks | Signed-in Entity Administrator | Built | Modified · In SIH today: Yes | None |
| UJ-IDR-14 | Check eligibility, then apply for DPIIT recognition through NSWS | Verified Startup persona user | Built | Modified · In SIH today: Yes | NSWS |
| UJ-IDR-15 | Follow recognition status, fix DeepTech applications, download the certificate | Signed-in startup user with a recognition application | Built | Modified · In SIH today: Yes | NSWS |
| UJ-IDR-16 | Request approved changes or self-update recognised startup details | Approved startup: Entity Administrator or role allowed to apply | Built | Modified · In SIH today: Partly | MCA21 |
| UJ-IDR-17 | Apply for Startup India logo use; DPIIT logo team decides | Signed-in user of a recognised startup | Built | Modified · In SIH today: Yes | None |
| UJ-IDR-18 | DPIIT review and decision of recognition applications via approval workflow | DPIIT reviewer or approver | Built | Modified · In SIH today: Yes | MCA21 |
| UJ-IDR-19 | Verify personas and moderate changes to verified profile fields | DPIIT officer | Built | Modified · In SIH today: Partly | None |
| UJ-IDR-20 | Decide recognition change requests, regenerate certificates, correct CIN, cancel | Recognition Reviewer raises, Recognition Approver applies DPIIT actions | Built | Modified · In SIH today: Yes | MCA21 |
| UJ-IDR-21 | Suspend, revoke or re-enable users; create a Government Body account | DPIIT admin | Built | Modified · In SIH today: Yes | None |
| UJ-IDR-23 | Manage departments, admin users, roles and role templates | Super Admin | Built | Modified · In SIH today: Yes | CAPTCHA |
| UJ-IDR-24 | Convert an Individual account to an Organisation, keeping the BHASKAR ID | Individual-account user | Built | Modified · In SIH today: Partly | None |
| UJ-IDR-25 | Ask to join an organisation that is already registered | Requester | Built | New · In SIH today: No | None |
| UJ-IDR-26 | Maintain profile sections, supporting documents, key personnel and expiry reminders | Signed-in participant | Built | Modified · In SIH today: Yes | X-03 MCA21 |
| UJ-IDR-27 | Use the BHASKAR login for Seed Fund, state and partner portals | Seed Fund portal user | Built | Modified · In SIH today: Yes | X-16 State startup portals |
| UJ-IDR-28 | Find an entity or user and open its record | DPIIT admin | Built | Modified · In SIH today: Partly | None |
| UJ-IDR-29 | Act on an entity: correct details, users, administrator, duplicate, CIN remap, delete | DPIIT admin | Built | Modified · In SIH today: Yes | None |
| UJ-IDR-30 | Help a user with access: sessions, unlock, reset link, activation | DPIIT admin | Built | Modified · In SIH today: Yes | None |
| UJ-IDR-32 | Tag startups and users with NSA, ministry, corporate and international tags | DPIIT admin | Built | Modified · In SIH today: Partly | None |
| UJ-IDR-33 | Resolve NSWS intake exceptions and failed outbound messages | Recognition Reviewer | Built | Modified · In SIH today: Yes | NSWS |
| UJ-IDR-35 | Apply for and decide state startup recognition (Goa, Uttar Pradesh) | Startup or Incubator user | Built | Existing · In SIH today: Yes | None |
| UJ-IDR-36 | Dashboards, recognition reports, exports and audit trail | DPIIT admin | Built | Modified · In SIH today: Yes | None |
| SF-IDR-01 | Recognition certificate service with locker exchange and blockchain record | BHASKAR certificate service | Built | Modified · In SIH today: Yes | DigiLocker |
| SF-IDR-02 | Intake of NSWS recognition applications and pre-submission duplicate checks | BHASKAR NSWS inbound API | Built | Modified · In SIH today: Yes | NSWS |
| SF-IDR-03 | Verify entity data with MCA, Income Tax (PAN, ITR) and GSTN | BHASKAR government-check integrations | Built | Modified · In SIH today: Partly | MCA21 |
| SF-IDR-04 | Maintain reference data, eligibility parameters, nationalities and security policy | IDR reference data service, maintained by DPIIT admins via Platform … | Built | Modified · In SIH today: Yes | NSWS |
| SF-IDR-05 | One-time migration of Hub and BHASKAR 1.0 data into BHASKAR 2.0 | One-time migration process at cut-over | Partly built | New · In SIH today: No | Blockchain certificate record |
| SF-IDR-06 | Partner registry, DPIIT-number validation APIs, chatbot status and upGrad certificates | BHASKAR partner API layer for partners, chatbot and upGrad | Built | Modified · In SIH today: Yes | GeM |
| SF-IDR-07 | Identity notifications, reminders and scheduled jobs: archive, expiry, inactivity, timeouts | IDR events and nightly jobs | Built | Modified · In SIH today: Partly | MCA21 |
| SF-IDR-08 | TiE / LetsVenture membership checks and duplicate identifier detection | BHASKAR identity service: membership check at persona verification | Built | Modified · In SIH today: Yes | TiE |
| SF-IDR-09 | Outbound NSWS messages: acknowledgement, status, certificate, retries, daily report | BHASKAR NSWS outbound integration | Built | Modified · In SIH today: Yes | NSWS |
| SF-IDR-10 | Startup Mahakumbh registration API: link existing user or create BHASKAR ID | Startup Mahakumbh portal calling event registration API | Built | Modified · In SIH today: Yes | Event platforms |
| SF-IDR-11 | Aggregate recognition feeds to data.gov.in and TEJAS; PRAYAS push off | Nightly data.gov.in recount and TEJAS API | Built | Modified · In SIH today: Yes | data.gov.in |
| SF-IDR-12 | Internal identity API and shared services: tokens, lookups, audit, masters, statuses | IDR identity service: internal Identity API via gateway, plus shared … | Built | Modified · In SIH today: Partly | None external |


# 5. Detailed requirements

One section per journey, in the template described in 2.3. Business rules (BR) are numbered per journey in this BRD.

## 5.1 Participant journeys - sign-up, log-in, onboarding and Home

### UJ-IDR-01 · Register as individual or organisation and receive a BHASKAR ID

| Item | Detail |
|---|---|
| Actor | Unregistered visitor (Individual or Organisation); ID service (J-IDR-080) |
| Group | Participant journeys |
| Sub-journeys | J-IDR-001 Register and get a BHASKAR ID; J-IDR-080 ID generation |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | Google sign-in |
| Source | https://prototype.bhaskardev.in/docs/n/7ef33435-d2f9-59ec-8f03-ca4cbc24d712 |

**Objective.** Let a visitor register by e-mail or Google with e-mail and mobile OTP-verified and terms accepted. BHASKAR issues a BHASKAR ID (pop-up, e-mail, SMS); one service issues all IDs and never reuses them.

**Trigger and pre-conditions.**
- Visitor clicks "Register" in the public header.
- E-mail and mobile not already registered.
- Google needs DPIIT's written data-in-India exception; switchable off before go-live (IDR-OP-01).

**Main flow.**
1. Choose "Sign up with email" or "Sign up with Google".
2. E-mail route (IDR-F001, 11 fields): Individual or Organisation (entity name), names, email ID, mobile; "Send OTP" for both, enter OTPs; set password, tick terms; no captcha (DEC-IDR-065).
3. "Submit" is active once mandatory fields are valid and both OTPs verified.
4. Google route (IDR-F002, 9 fields): allow on consent screen; e-mail locked; choose type, OTP-verify mobile, "Submit".
5. User and entity created (registering Organisation user becomes Entity Administrator); IDs issued under a lock and logged (BR-IDR-085).
6. BHASKAR ID sent by e-mail and SMS and shown in pop-up: "Update profile" opens onboarding (UJ-IDR-07); "Skip for now" opens landing page logged in. ID unverified until a persona is verified (BR-IDR-088).

**Alternative and exception flows.**
- Wrong OTP shows attempts left; expired: "OTP expired, click Resend"; 3 wrong: 30-minute lock (BR-IDR-053, BR-IDR-057).
- "Send OTP" capped; captcha only for over-active network (BR-IDR-012).
- E-mail registered: "Log in" and "Forgot password" links; mobile registered: "This mobile number is already registered with BHASKAR".
- Duplicate organisations caught by CIN, LLPIN or PAN in onboarding Step 3 (IDR-OP-128).

**Business rules and validations.**
- **BR-01-01** Account type Individual or Organisation; Organisation needs entity name.
- **BR-01-02** Only e-mail or Google sign-up; Facebook, Twitter (X), LinkedIn, MyGov not offered.
- **BR-01-03** OTP 6 digits, valid 5 minutes, resend after 30 seconds.
- **BR-01-04** 3 wrong OTPs lock e-mail or mobile 30 minutes (CFG-EUP-002).
- **BR-01-05** "Send OTP": 5 per address, 30 per network per 24 hours (BR-IDR-012).
- **BR-01-06** "Submit" disabled until mandatory fields valid and both OTPs verified.
- **BR-01-07** Terms and privacy acceptance mandatory, stored with time and version.
- **BR-01-08** One account per e-mail ID; one mobile number per user.
- **BR-01-09** BHASKAR ID: IN or OI, month, year, number, two letters; Entity ID and User ID never shown.
- **BR-01-10** DPIIT number (DPIITXXXXX) continues today's series (BR-IDR-092); DIPP stays valid.
- **BR-01-11** IDs never reused, even after soft delete (BR-IDR-093); sequences start above highest migrated number (BR-IDR-094).

**Changes from today's Startup India Hub (SIH).**
- OTP 6 digits valid 5 minutes (today 10); 30-minute lock (SIH-FR-14-002) - DPIIT reply #8 of 6 Nov 2026 (CFG-EUP-002); IDR-OP-35 closed 20 Nov 2026
- Only e-mail or Google; Facebook, Twitter (X) dropped - Decided 6 Nov 2026; IDR-OP-02 closed (Prashant, 20 Nov 2026)
- No captcha; new "Send OTP" caps - Prashant, 17 Nov 2026
- Terms stored (SIH-FR-14-044); mobile uniqueness - Prashant, 14 Nov 2026 - RFP §8.12.4, p.100
- BHASKAR ID at sign-up; DPIIT number replaces DIPP (SIH-FR-16-056) - Decided 11 Nov 2026 (Navneet); Prashant, 14 and 20 Nov 2026 - RFP §8.6.1, p.74

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0103 | Sign-up as individuals or institutions. | Full | J-IDR-001 |
| RTM-0106 | Entity has primary Entity Administrator. | Full | J-IDR-001 |
| RTM-0116 | Onboarding covers registration, verification, roles. | Partial | J-IDR-001 |
| RTM-0119 | Unique Entity ID and User ID. | Partial | J-IDR-001 |
| RTM-0136 | One BHASKAR ID per user; no switcher. | Partial | J-IDR-001 |
| RTM-0722 | Founder and Startup separate entities (DEC-IDR-059). | Partial | J-IDR-001 |
| RTM-0119 | Unique Entity ID and User ID. | Full | J-IDR-080 |
| RTM-0189 | Unique recognition ID per approved entity. | Partial | J-IDR-080 |

**Open points and notes.**
- IDR-OP-01 (open): Google only with DPIIT exception. IDR-OP-02 and IDR-OP-35 closed 20 Nov 2026.
- IDR-OP-20: DPIIT number for every recognition; status Not stated.
- IDR-OP-128 (14 Nov): duplicate check at onboarding Step 3. DEC-IDR-065, DEC-IDR-059. J-IDR-080: ID type and record in, new ID out (RFP §8.6.1, p.74; §8.6.3, p.76).

### UJ-IDR-02 · Register or log in using a Google account

| Item | Detail |
|---|---|
| Actor | Visitor or registered user using Google |
| Group | Participant journeys |
| Sub-journeys | J-IDR-078 Google sign-in |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | Google sign-in |
| Source | https://prototype.bhaskardev.in/docs/n/680cdf52-daea-5e5b-8c42-37705b5bfa1c |

**Objective.** Register or log in with Google using its verified e-mail and name; after first sign-up a mobile number is OTP-verified.

**Trigger and pre-conditions.**
- "Sign up with Google" or "Log in with Google", shown only while on (BR-IDR-002, IDR-OP-01).
- Log-in needs an active BHASKAR user with that e-mail.

**Main flow.**
1. Click the Google button; pick account, allow access.
2. BHASKAR validates the ID token on the server; Google e-mail used read-only, no e-mail OTP.
3. New e-mail: form opens; accept terms (BR-IDR-011), enter mobile, OTP (BR-IDR-018); account and BHASKAR ID created as in UJ-IDR-01.
4. Active user: log-in with no OTP (DEC-IDR-057); Home opens; sign-in recorded.

**Alternative and exception flows.**
- Cancel/Deny: back with message, nothing created (BR-IDR-019). E-mail not verified: refused (BR-IDR-016).
- E-mail has password account: linked after password and OTP (BR-IDR-017).
- Unknown e-mail on log-in: sent to "Sign up with Google" (BR-IDR-024).
- Disabled, suspended, revoked, deleted: no session (BR-IDR-504, BR-IDR-508).

**Business rules and validations.**
- **BR-02-01** Google is the only social sign-in in R1.
- **BR-02-02** Token checked on server; only Google-verified e-mail accepted (BR-IDR-016).
- **BR-02-03** Mobile mandatory and OTP-verified after first sign-up; one per user (BR-IDR-018).
- **BR-02-04** Terms and privacy accepted on Google sign-up (BR-IDR-011).
- **BR-02-05** Google linked to password account only after password and OTP (BR-IDR-017).
- **BR-02-06** Google log-in of active user has no OTP (DEC-IDR-057).
- **BR-02-07** Unknown e-mail refused (BR-IDR-024); inactive accounts get no session (BR-IDR-504, BR-IDR-508).

**Changes from today's Startup India Hub (SIH).**
- Google only; Facebook, Twitter (X) dropped (SIH-FR-14-010) - Decided 6 Nov 2026; IDR-OP-02 closed 20 Nov 2026
- Mobile OTP after first Google sign-up - Prashant, 14 Nov 2026
- Linking needs password and OTP; server token check - Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0103 | Sign-up as individuals or institutions. | Partial | J-IDR-078 |
| RTM-0697 | Log-in by e-mail, password, OTP, or Google. | Partial | J-IDR-078 |
| RTM-0764 | One account per e-mail ID; unique CIN, PAN. | Partial | J-IDR-078 |

**Open points and notes.**
- IDR-OP-01 (open): Google only with DPIIT exception. IDR-OP-02 closed 20 Nov 2026.
- DEC-IDR-057: Google replaces password plus OTP.

### UJ-IDR-04 · Public certificate verification, registry search and application status check

| Item | Detail |
|---|---|
| Actor | Anyone; logged-in owner for My Applications download |
| Group | Participant journeys |
| Sub-journeys | J-IDR-028 Search registry, check status, verify or download certificate |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | CAPTCHA; Certificate QR codes; Blockchain certificate record |
| Source | https://prototype.bhaskardev.in/docs/n/e09b6f98-aa9d-5c31-a713-53ae25523fdb |

**Objective.** Let anyone search the Recognition Registry, check application status, and verify or download a certificate, also by QR, without log-in.

**Trigger and pre-conditions.**
- User opens "Recognition" > "Verify/Download Certificate".
- Has a DPIIT or DIPP number, entity name, reference or NSWS application ID, or QR code; each search needs captcha.

**Main flow.**
1. IDR-F062 Verify certificate (7 fields): choose Certificate of Recognition or 80-IAC eligibility, enter number and captcha, "Submit".
2. Result Valid, Expired or Cancelled with "Download PDF" and "Blockchain verified" (DEC-IDR-044).
3. Name search: "Search by: Entity name", 3+ characters, up to 50 rows.
4. Status: "Search by: Application reference number" or NSWS ID (DEC-IDR-102); DPIIT number and PDF when Approved.
5. QR scan opens verify page. Owner: Home > My Applications > "Download certificate".

**Alternative and exception flows.**
- No match: "No recognition matches. Check the number or the name."
- Wrong type: "No certificate found for this number and type". Wrong captcha: new captcha.
- Rate limit: "Too many requests, try again later". Over 50 matches: narrow name.

**Business rules and validations.**
- **BR-04-01** No log-in needed; every public search needs captcha and is rate-limited.
- **BR-04-02** Type is Certificate of Recognition or 80-IAC eligibility; number must match.
- **BR-04-03** Only DPIIT numbers issued; DIPP accepted to verify existing recognitions.
- **BR-04-04** Name search: 3+ characters, max 50 rows; only Approved, Expired, Cancelled.
- **BR-04-05** Status: Submitted, Under review, Incomplete, Approved, Rejected, Archived, Expired, Cancelled.
- **BR-04-06** DPIIT number and "Download PDF" only for Approved; Valid only Approved within validity.
- **BR-04-07** QR generated by BHASKAR, valid while certificate valid; blockchain-anchored.

**Changes from today's Startup India Hub (SIH).**
- DPIIT numbers only; DIPP verify-only - Decided 11 Nov 2026 (Navneet; SRS v0.9 CH-12); IDR-OP-20
- Name search lists all matches (today exact, SIH-FR-16-075) - IDR-OP-70 closed 20 Nov 2026
- QR by BHASKAR; blockchain kept - Decided 11 Nov 2026; IDR-OP-65 closed; IDR-OP-84 open
- New captcha and rate limit - Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0189 | Unique recognition ID per approved entity. | Partial | J-IDR-028 |
| RTM-0191 | Registry searchable for status. | Full | J-IDR-028 |
| RTM-0195 | Certificate produced on approval. | Partial | J-IDR-028 |

**Open points and notes.**
- IDR-OP-84 (open): blockchain approach and data in India. DEC-IDR-044 kept.

### UJ-IDR-05 · Log in with e-mail, password and OTP, then reach Home

| Item | Detail |
|---|---|
| Actor | Registered user |
| Group | Participant journeys |
| Sub-journeys | J-IDR-002 Log in and land on the dashboard |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | Google sign-in; CAPTCHA |
| Source | https://prototype.bhaskardev.in/docs/n/95f6fc9e-bfa5-596d-bac9-dbe1bcbb4538 |

**Objective.** Sign in with e-mail, password, captcha and one OTP, or Google, then reach Home, or onboarding without a persona. Failures and inactive, suspended, revoked accounts have defined outcomes.

**Trigger and pre-conditions.**
- User clicks "Login"; e-mail ID is the only login ID.
- DPIIT Security policy sets expiry, timeouts, captcha type; Google while on (IDR-OP-01).

**Main flow.**
1. Enter e-mail, password, captcha (IDR-F003, 7 fields), "Log in"; or "Log in with Google".
2. One OTP to registered e-mail and mobile (DEC-IDR-057); "Verify".
3. Expired password: IDR-F004 Change expired password (4 fields) before Home.
4. No persona: Onboarding with "Do it later"; else Home with all personas, no switcher.
5. "Log out" > confirm; earlier session elsewhere ends; events audit-logged.

**Alternative and exception flows.**
- Wrong OTP shows attempts left; expired: "OTP expired, click Resend". Wrong captcha: new one.
- Google e-mail unknown: "No BHASKAR account uses this Google e-mail".
- CIN: "Log-in with CIN is no longer available." with "Forgot login ID" (UJ-IDR-06).
- "E-mail ID or password is incorrect"; 3 wrong attempts: 30-minute lock, "Unable to log in?".
- Inactive: "Your account is disabled because it was not used for a long time"; suspended: "Account suspended, contact the helpdesk"; revoked: "This account is closed and cannot be used".
- Other login: "You were logged out because you logged in elsewhere" (DEC-IDR-070); idle: "Your session will expire in N minutes".

**Business rules and validations.**
- **BR-05-01** Only registered e-mail is login ID; CIN withdrawn (DEC-IDR-002).
- **BR-05-02** After password, one OTP to e-mail and mobile (DEC-IDR-057).
- **BR-05-03** 3 wrong password or OTP attempts lock 30 minutes (CFG-EUP-002; BR-IDR-053, BR-IDR-057).
- **BR-05-04** Error never reveals which credential was wrong.
- **BR-05-05** Captcha type set by DPIIT, default visible image (BR-IDR-550).
- **BR-05-06** Google replaces password and OTP; only while on (IDR-OP-01).
- **BR-05-07** Inactive, suspended, revoked: no session; revoked never re-enabled; deleted counts as not registered.
- **BR-05-08** Password expiry default 60 days, reminder 7 days before.
- **BR-05-09** One active session (DEC-IDR-070); default ends earlier session, option Refuse the new sign-in.
- **BR-05-10** Defaults: idle 30 minutes, warning 1 minute before, absolute 720 minutes.
- **BR-05-11** No persona routes to Onboarding, otherwise Home.

**Changes from today's Startup India Hub (SIH).**
- CIN log-in removed - Decided 6 Nov 2026; notice 15 Nov 2026 (DEC-IDR-002)
- New OTP step - Decided 6 and 14 Nov 2026 - RFP §8.15.1 req 2, p.103
- Google kept; Facebook, Twitter (X) dropped - Decided 6 Nov 2026; IDR-OP-02 closed
- 30-minute lock (today none, SIH-NFR-SEC-029) - DPIIT reply #8 of 6 Nov 2026
- Expiry and timeouts in Security policy (today fixed) - Not stated - RFP §8.15.1 req 3, p.103
- One session (SIH-NFR-SEC-022) - DEC-IDR-070; captcha by DPIIT - 13 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0126 | Password change, reset, expiry under policy. | Partial | J-IDR-002 |
| RTM-0132 | Correct home page after log-in. | Full | J-IDR-002 |
| RTM-0136 | One BHASKAR ID; no switcher. | Full | J-IDR-002 |
| RTM-0137 | Log-in by e-mail only; CIN withdrawn. | Full | J-IDR-002 |
| RTM-0697 | Log-in by e-mail, password, OTP, or Google. | Partial | J-IDR-002 |
| RTM-0698 | Persona needed; onboarding or Do It Later. | Partial | J-IDR-002 |

**Open points and notes.**
- IDR-OP-01 (open): Google needs DPIIT exception. IDR-OP-02 closed 20 Nov 2026.
- DEC-IDR-002, DEC-IDR-057, DEC-IDR-070.

### UJ-IDR-06 · Account recovery: reset password, re-enable account or find login ID

| Item | Detail |
|---|---|
| Actor | User who cannot log in; NSWS-created startup; DPIIT admin |
| Group | Participant journeys |
| Sub-journeys | J-IDR-003 Reset password, enable account, forgot login ID |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Partly (journey list) |
| Integrations | CAPTCHA; NSWS |
| Source | https://prototype.bhaskardev.in/docs/n/d93cdfd8-bb30-5d4a-a9ef-7fe704d207cb |

**Objective.** Three OTP-confirmed routes for users who cannot log in: reset password, request re-enabling after inactivity, recover login ID by mobile. NSWS startups set their first password here.

**Trigger and pre-conditions.**
- User clicks "Unable to login".
- Reset needs registered e-mail; Forgot login ID registered mobile; NSWS accounts get a set-password e-mail.

**Main flow.**
1. Pick "Reset password", "Enable your account" or "Forgot login ID".
2. Reset (IDR-F005, 6 fields): e-mail, captcha, OTP, new password; all sessions end.
3. Enable (IDR-F006, 4 fields): e-mail, OTP, reason; Vision helpdesk ticket number shown; DPIIT admin re-enables on user record; user told by e-mail and SMS.
4. Forgot login ID (IDR-F007, 4 fields): mobile, captcha, OTP; login e-mail sent by SMS and e-mail, shown masked.
5. NSWS startup: first password via link; NSWS mobile OTP-verified; Startup persona attached.

**Alternative and exception flows.**
- Unregistered e-mail: no OTP; neutral "If this e-mail is registered, an OTP has been sent" (conflict below). Closed account: told closed.
- Enable: suspended "Account suspended, contact the helpdesk"; revoked "This account is closed"; active "Already active, log in".
- Ticket closed without re-enabling: stays disabled, e-mail. Unregistered mobile: neutral message.
- 3 failed OTPs: lock, auto-lifts. Expired NSWS link: use "Reset password".

**Business rules and validations.**
- **BR-06-01** "Unable to login" offers exactly three OTP-confirmed flows.
- **BR-06-02** OTP 6 digits, 5 minutes; 3 wrong lock 30 minutes (CFG-EUP-002; BR-IDR-053, BR-IDR-057).
- **BR-06-03** Reset needs captcha before OTP; no OTP for unregistered e-mail.
- **BR-06-04** New password follows policy, differs from last 3.
- **BR-06-05** Reset ends all sessions (BR-IDR-075).
- **BR-06-06** Enable becomes Vision helpdesk ticket; only DPIIT admin re-enables.
- **BR-06-07** Forgot login ID needs mobile, captcha, OTP; result shown masked.
- **BR-06-08** Nightly job disables accounts unused for Inactivity period (default 365 days) after warning (default 30 days before), set in Platform settings (IDR).
- **BR-06-09** Requests, OTP failures and locks audit-logged.

**Changes from today's Startup India Hub (SIH).**
- Three flows replace FAQ - Decided 11 Nov 2026 (Navneet) - RFP §8.15.6 (14)
- Unregistered e-mail "not registered" with Register link (SIH-FR-14-027) - Prashant, 20 Nov 2026
- New "Enable your account" via ticket - Prashant, 19 Nov 2026 - RFP §8.6.1, p.74
- New "Forgot login ID" - Decided 11 Nov 2026; Prashant, 15 Nov 2026
- OTP 5 minutes, 30-minute lock - DPIIT reply #8 of 6 Nov 2026; IDR-OP-35 closed

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0126 | Password change, reset, expiry under policy. | Partial | J-IDR-003 |
| RTM-0131 | DPIIT manages account lifecycle; re-enable by ticket. | Partial | J-IDR-003 |
| RTM-0134 | Applicant accounts auto-created with set-password link. | Partial | J-IDR-003 |
| RTM-0657 | Several password recovery options. | Full | J-IDR-003 |

**Open points and notes.**
- Conflict: change list (Prashant, 20 Nov 2026) says "not registered" with Register link; step (Decided 20 Nov 2026) keeps neutral reply.
- Account Support queue removed (Decided 19 Nov 2026).

### UJ-IDR-07 · Onboarding: choose a persona, then common and persona-specific details

| Item | Detail |
|---|---|
| Actor | Signed-up user completing the profile |
| Group | Participant journeys |
| Sub-journeys | J-IDR-012 Complete your profile |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | EntityLocker; MCA21; Income Tax Department; TiE; LetsVenture |
| Source | https://prototype.bhaskardev.in/docs/n/c90a7eda-e262-5580-973c-59db2d438c7b |

**Objective.** User picks a persona, gives Contact Card and common details once, then persona form and verification data, and submits together. Individuals auto-verify if checks pass; organisations go to DPIIT review.

**Trigger and pre-conditions.**
- From "Update profile", log-in with no persona, or account icon; user logged in.
- Without a persona Home is unreachable (RTM-0707).

**Main flow.**
1. Steps 1-2-3 with "Do it later" and "Log out". Step 1: one of 7 individual or 10 organisation personas ("Onboard as").
2. Step 2: Contact Card and common details; nationality checked; draft saved at each "Next" and "Save draft".
3. Step 3 organisations: CIN or LLPIN, PAN, documents or EntityLocker, authorisation letter.
4. Step 3 individuals: Founder gives PAN; Mentor, Individual Investor use TiE, LetsVenture (e-mail OTP) or self-declaration.
5. Live checks: MCA, PAN, duplicates, EntityLocker; Founder's startup CIN/LLPIN and DIN information only.
6. "Submit": nationality re-checked; individual Verified if checks pass; organisation "Under DPIIT review"; bell and e-mail acknowledgement.
7. "Go To Dashboard" opens Home with status (Verification pending, Clarification sought, Verified) per persona (23 Nov 2026).

**Alternative and exception flows.**
- "Do it later": landing page logged in; draft kept.
- Nationality not accepted: no Step 3, no submit.
- Duplicate CIN, LLPIN or PAN: blocked; "Request to join" button.
- PAN or MCA failure: message at once. PIN not found: type state and district.
- Under review: Manage Users, publishing, applications locked until Verified.

**Business rules and validations.**
- **BR-07-01** Fixed order: persona, Contact Card and common details, persona form; submitted together.
- **BR-07-02** Step 1 offers 7 individual or 10 organisation personas; exactly one; more via Manage Personas.
- **BR-07-03** "Nationality" asked, no "Country of incorporation"; only accepted nationalities (India default); checked on "Next" and at "Submit".
- **BR-07-04** Entity type from 14 legal forms; CIN for company, LLPIN for LLP.
- **BR-07-05** CIN/LLPIN validated with MCA; legal name, incorporation date, address locked.
- **BR-07-06** CIN, LLPIN, PAN unique; duplicate offers "Request to join" (X-NP-34).
- **BR-07-07** Saved entity type, CIN/LLPIN, legal name, date, PAN, MCA address cannot change; server enforces.
- **BR-07-08** Founder verified by PAN only; startup CIN/LLPIN and DIN not verified.
- **BR-07-09** Mentor, Individual Investor: TiE, LetsVenture or self-declaration; TiE password never collected.
- **BR-07-10** Individual with all checks passing: Verified; failed check or organisation: DPIIT review.
- **BR-07-11** Until Verified, Manage Users, publishing, service applications locked.

**Changes from today's Startup India Hub (SIH).**
- Three steps (today one form per persona) - Decided 4 Nov 2026; 18 Nov 2026 (Prashant)
- Per-persona verification (today TiE / LetsVenture only) - Decided 11 Nov 2026 (Navneet) - RFP §8.6.1 and §8.6.2, pp.73-75
- Live MCA, PAN, GSTIN checks (SIH-FR-16-006) - 18 Nov 2026 - RFP §8.6.1, p.73
- "Nationality" (today SIH-FR-14-035) - Decided 20 Nov 2026 (feedback #33); DPIIT reply #6 of 6 Nov 2026
- 14 legal forms; "Request to join" - Prashant, 19-20 Nov 2026; Decided 4 Nov 2026 (Q3)
- Server-enforced locks; hand-typed state - Decided 20 Nov 2026; last Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0012 | Onboarding wizard with persona choice. | Full | J-IDR-012 |
| RTM-0104 | Registration captures entity details. | Full | J-IDR-012 |
| RTM-0105 | Verification documents uploaded. | Full | J-IDR-012 |
| RTM-0109 | DPIIT sets workflow and documents per type. | Partial | J-IDR-012 |
| RTM-0111 | Details checked against MCA21, GSTN, PAN. | Partial | J-IDR-012 |
| RTM-0150 | Organisations to DPIIT; individuals auto-verify (DEC-IDR-085). | Full | J-IDR-012 |
| RTM-0151 | Documents gathered in onboarding, fixed per persona. | Full | J-IDR-012 |
| RTM-0154 | R1 workflow and checks fixed in service. | Full | J-IDR-012 |
| RTM-0159 | DPIIT queue: organisations, failed individuals. | Partial | J-IDR-012 |
| RTM-0174 | DPIIT profile templates per type. | Partial | J-IDR-012 |
| RTM-0238 | LetsVenture e-mail OTP confirms membership. | Partial | J-IDR-012 |
| RTM-0579 | MCA verifies CIN/LLPIN at registration. | Partial | J-IDR-012 |
| RTM-0581 | CIN/LLPIN validated; name, date locked. | Full | J-IDR-012 |
| RTM-0583 | PAN verified with Income Tax. | Partial | J-IDR-012 |
| RTM-0698 | Persona needed before services; Do It Later. | Full | J-IDR-012 |
| RTM-0707 | No persona: Home blocked, onboarding. | Full | J-IDR-012 |
| RTM-0709 | Order: persona, basic, persona details. | Full | J-IDR-012 |
| RTM-0710 | Onboarding page blocks Home until submit. | Full | J-IDR-012 |
| RTM-0711 | Step 1 personas by account type. | Full | J-IDR-012 |
| RTM-0712 | Screens headed "Onboard as …". | Full | J-IDR-012 |
| RTM-0713 | Step 2: Contact Card, common form. | Full | J-IDR-012 |
| RTM-0714 | Step 3 shows chosen persona only. | Full | J-IDR-012 |
| RTM-0715 | Founder individual; company data with Startup. | Partial | J-IDR-012 |
| RTM-0716 | Startup persona carries company details. | Partial | J-IDR-012 |
| RTM-0717 | Steps 1 to 3 submitted together. | Partial | J-IDR-012 |
| RTM-0718 | Draft until verified; services locked. | Full | J-IDR-012 |
| RTM-0720 | Do It Later: landing page; icon opens onboarding. | Full | J-IDR-012 |
| RTM-0723 | CIN/LLPIN, PAN unique; "Request to join". | Full | J-IDR-012 |
| RTM-0725 | Mentor, Investor: TiE, LetsVenture, self-declare. | Full | J-IDR-012 |
| RTM-0727 | Limited access before verification. | Full | J-IDR-012 |
| RTM-0738 | One template per persona. | Full | J-IDR-012 |

**Open points and notes.**
- Status labels differ: Verification pending, Clarification sought (23 Nov 2026) vs "Under DPIIT review", "Clarification asked" (UJ-IDR-08).
- X-NP-34 (14 Nov 2026). DEC-ALL-005, DEC-IDR-062, DEC-IDR-085.
- Not stated: persona names, legal forms, document lists, IDR-F IDs; GSTN not in integrations.

### UJ-IDR-08 · Add another persona and follow its verification

| Item | Detail |
|---|---|
| Actor | Participant with a persona (Entity Administrator for organisations); Persona Verification Officer |
| Group | Participant journeys |
| Sub-journeys | J-IDR-013 Get a new persona; J-IDR-014 Track verification status and respond; J-IDR-081 Automatic persona checks |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Partly (journey list) |
| Integrations | TiE; LetsVenture |
| Source | https://prototype.bhaskardev.in/docs/n/54c134d2-0ef7-524a-8ca9-f93d44f70857 |

**Objective.** Add another allowed persona under the same BHASKAR ID, reusing basic details. Automatic checks verify individuals; organisations go to DPIIT review; the user tracks status, answers clarifications and resubmits.

**Trigger and pre-conditions.**
- At least one persona; organisations: Entity Administrator only (DEC-IDR-015).
- Account icon > "Manage Personas" > "Add" under "You are onboarded as …".
- Checks (J-IDR-081) run on submit, on change of CIN/LLPIN, PAN, GSTIN, membership, or retry.

**Main flow.**
1. "Add"; pick an unheld persona allowed by combination rules; basic information read-only.
2. IDR-F036 New persona (6 fields): persona details and own verification; entity CIN/LLPIN, PAN, letter not repeated.
3. "Submit": nationality checked; persona attached; bell and e-mail acknowledgement.
4. Checks: MCA, PAN, GSTN; PAN for individuals except Student and Explorer (DEC-IDR-028); TiE/LetsVenture for Mentor, Individual Investor; passed, failed or pending.
5. Individual, all passed: Verified. Organisation or failure: DPIIT review, Persona Verification Officer, one level (DEC-IDR-090).
6. Status: Verified, Under DPIIT review, Clarification asked, Rejected; under review, Manage Users, publishing, applications locked.
7. Approval: Verified; bell, e-mail, SMS; locks open.

**Alternative and exception flows.**
- None to add: "No other persona is available for your account"; "Add" disabled. "Cancel": nothing attached.
- Deleted persona re-added as new, re-verified.
- Integration down: check pending, retried, never failure.
- Clarification: "Respond" (IDR-F037, 4 fields); reminders days 7, 15, 30; auto-reject after 45 days (0 = open overdue).
- Rejected: reason notified; "Correct and resubmit", "Resubmit" returns to review.

**Business rules and validations.**
- **BR-08-01** Adding needs a held persona; organisations: Entity Administrator only (DEC-IDR-015).
- **BR-08-02** Offered: unheld account-type personas allowed by rules; none: "Add" disabled.
- **BR-08-03** Deleted persona re-added only as new, re-verified (X-PJ-11).
- **BR-08-04** Basic information read-only (changes via Edit Profile); entity verification not repeated.
- **BR-08-05** Nationality must be accepted at "Submit"; others personas unaffected.
- **BR-08-06** PAN checked for individuals except Student and Explorer (DEC-IDR-028); results stored with source and date.
- **BR-08-07** Unanswered integration leaves check pending, never failed.
- **BR-08-08** Individual auto-verified only if every check passes; organisation always DPIIT review (DEC-IDR-090).
- **BR-08-09** Status: Verified, Under DPIIT review, Clarification asked, Rejected; locks depend on verification.
- **BR-08-10** Clarifications and decisions by bell, e-mail, SMS.
- **BR-08-11** Reminder days (7, 15, 30), auto-reject (45 days) in Platform settings (IDR); "Respond", "Resubmit" return to review.

**Changes from today's Startup India Hub (SIH).**
- Add persona via Manage Personas (today one role) - Decided 4 and 11 Nov 2026 - RFP §8.6.1 and §8.6.2, pp.73-75
- Deleted persona re-addable - Prashant with Navneet, 11 Nov 2026, X-PJ-11
- Nationality check; no switcher - Decided 11 Nov 2026; Prashant, 20 Nov 2026
- Only Entity Administrator adds - DEC-IDR-015
- Auto-verification, limited access - Decided 4 Nov 2026 (Q1, Q5); 11 Nov 2026 - RFP §8.6.1, p.73
- Clarification loop, PAN and GSTN checks, retry - Not stated - RFP §8.6.1, p.73; §8.12.2, p.100

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0141 | Several personas per participant. | Full | J-IDR-013 |
| RTM-0145 | Add personas via Manage Personas. | Full | J-IDR-013 |
| RTM-0702 | Personas listed under "You are onboarded as …". | Full | J-IDR-013 |
| RTM-0703 | Only unheld account-type personas offered. | Full | J-IDR-013 |
| RTM-0704 | Basic information read-only. | Full | J-IDR-013 |
| RTM-0705 | Reuses Step 3 persona form. | Full | J-IDR-013 |
| RTM-0107 | Track status; clarification alerts. | Full | J-IDR-014 |
| RTM-0135 | Correct and resubmit after rejection. | Full | J-IDR-014 |
| RTM-0718 | Draft until verified; services locked. | Full | J-IDR-014 |
| RTM-0719 | Locks depend on verification. | Full | J-IDR-014 |
| RTM-0726 | Locks open on verification. | Full | J-IDR-014 |
| RTM-0728 | Before verification: status, drafting, chatbot allowed. | Full | J-IDR-014 |
| RTM-0729 | Manage Users, publishing, applications locked. | Full | J-IDR-014 |
| RTM-0110 | Workflow-driven approval of entities and users. | Partial | J-IDR-081 |
| RTM-0150 | Organisations to DPIIT; individuals auto-verify (DEC-IDR-085). | Full | J-IDR-081 |
| RTM-0159 | DPIIT queue: organisations, failed individuals. | Partial | J-IDR-081 |

**Open points and notes.**
- DEC-IDR-015, DEC-IDR-028, DEC-IDR-090, DEC-IDR-085. X-PJ-11.
- Not stated: combination rules. Status labels differ from UJ-IDR-07.

### UJ-IDR-09 · Combined Home dashboard and persona removal

| Item | Detail |
|---|---|
| Actor | Logged-in participant; Entity Administrator for organisation personas |
| Group | Participant journeys |
| Sub-journeys | J-IDR-015 Remove a persona; J-IDR-018 View the unified profile dashboard |
| Prototype | Built (journey list) (removal by Entity Administrator as built, IDR-OP-41) |
| Existing portal | Modified · In SIH today: Partly (journey list) |
| Integrations | DigiLocker; EntityLocker |
| Source | https://prototype.bhaskardev.in/docs/n/8db9765c-521e-57c1-9998-c11557e3669c |

**Objective.** One view-only Home combines all personas with status, completeness, recognition, applications. The user may remove a persona with a reason, unless last or with an application in progress; removal is soft delete.

**Trigger and pre-conditions.**
- Log-in opens Home; removal via account icon > "Manage Personas" (IDR-OP-41).
- Locker push needs consent from recognition application (IDR-OP-131).

**Main flow.**
1. "My personas": status, completeness, "Get a new persona".
2. "Unified profile dashboard" R1 tiles per persona: Recognition, My Applications, status, completeness; "Add to DigiLocker / EntityLocker"; "Complete now" or "Edit".
3. "Remove" under "You are onboarded as …"; warning, reason, confirm (IDR-F038, 4 fields).
4. Persona Deleted (soft delete), unpublished; user and Entity Administrator notified by e-mail and in-app; DPIIT sees audit only.

**Alternative and exception flows.**
- Last persona: "Remove" disabled. Application in progress: blocked, listed, "Confirm" disabled.
- Empty: "Complete your profile"; "You have not applied for any service yet"; under review: "Under DPIIT review".

**Business rules and validations.**
- **BR-09-01** At least one persona remains; "Remove" disabled on last.
- **BR-09-02** Application in progress blocks removal; "Confirm" disabled.
- **BR-09-03** Reason from fixed list (R1, DEC-ALL-005) and confirmation.
- **BR-09-04** Removed persona soft deleted, never restored; re-add only as new (X-PJ-11).
- **BR-09-05** Removal notifies user by e-mail and in-app message; no DPIIT alert.
- **BR-09-06** Home view-only; status Verified, Under DPIIT review, Clarification asked or Rejected.
- **BR-09-07** Only R1 tiles; certificate push uses consent (IDR-OP-131).

**Changes from today's Startup India Hub (SIH).**
- New persona removal with reason, soft delete - Prashant with Navneet, 11 Nov 2026, X-PJ-11; DEC-ALL-005
- One view-only dashboard - Decided 11 Nov 2026 (SRS FR-EUP-015, FR-EUP-017) - RFP §8.6.2, p.75
- Tiles R1 only - Decided 11 Nov 2026; locker push 12-13 Nov 2026; IDR-OP-79 closed

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0147 | No removal while application in progress. | Full | J-IDR-015 |
| RTM-0018 | Dashboard: applications, statuses, pending actions. | Full | J-IDR-018 |
| RTM-0173 | Unified dashboard of participation. | Partial | J-IDR-018 |

**Open points and notes.**
- IDR-OP-41 (to confirm), IDR-OP-131, IDR-OP-79 (closed). DEC-ALL-005; reasons Not stated. X-PJ-11.
- Not stated: completeness calculation. Empty state may conflict with RTM-0707, RTM-0710.

## 5.2 Participant journeys - account, profile and entity

### UJ-IDR-10 · Manage login details, password, notifications, consents, privacy and account deletion

| Item | Detail |
|---|---|
| Actor | Any signed-in participant user (individual or organisation, startups included) |
| Group | Participant journeys |
| Sub-journeys | J-IDR-006 Change e-mail ID; J-IDR-007 Change password; J-IDR-008 Notification settings; J-IDR-009 Change mobile number; J-IDR-010 View and withdraw consents; J-IDR-011 Delete my account; J-IDR-109 Privacy settings |
| Prototype | Built (journey list) (screens: Change Password, e-mail, mobile, Notification settings, Consents, Delete my account) |
| Existing portal | Modified · In SIH today: Partly (consent register and mobile change are new) |
| Integrations | X-10 EntityLocker |
| Source | https://prototype.bhaskardev.in/docs/n/bf19fd77-37a5-53c8-9ea2-e6464a7b5ce3 |

**Objective.** A signed-in user keeps e-mail, mobile and password current, sets notification channels, consents and profile visibility, and can close the account.

**Trigger and pre-conditions.**
- User is signed in and opens account icon > "Account settings"; Privacy is under Account settings > Privacy.
- E-mail change: knows current password; account not linked to Google sign-in (DEC-IDR-005).

**Main flow.**
1. (J-IDR-006) Current e-mail shows masked and read-only. User enters current password and new address, clicks "Send OTP" (password verified first) and keys in the OTP received at the new address.
2. "Save" makes the new address the login ID, closes all sessions and shows "E-mail changed. Log in with `<new e-mail>`." Old and new addresses and the mobile are alerted; audited.
3. (J-IDR-007) User enters current password, new password and confirmation, clicks "Save". Only the hash is kept, all sessions end, "Password changed. Log in with your new password." shows, alerts follow, expiry restarts.
4. Google-only account without password: page is "Create password"; user clicks "Send OTP" and enters the OTP from the registered e-mail instead of a current password.
5. (J-IDR-008) One row per notification group with e-mail, SMS and in-app switches; mandatory messages are fixed on, marked "Always sent". User picks digest (Off, Weekly, Biweekly, Monthly), clicks "Save": "Settings saved". A "Profile visibility" link leads to Privacy.
6. (J-IDR-009) Current number shows masked. User gets an OTP on it, then enters the new number with country code, gets an OTP there and clicks "Save". Entity contact mobile untouched (DEC-IDR-100).
7. (J-IDR-010) Consents lists each consent with status (Active or Withdrawn): terms and privacy policy, PAN verification, DigiLocker fetch, EntityLocker fetch, certificate push, ITR data, promotional communication.
8. "Withdraw" opens Withdraw consent explaining what stops; user may add a reason and clicks "Withdraw". Row turns Withdrawn, e-mail "You withdrew your consent for `<purpose>` on `<date>`." sent; audited.
9. (J-IDR-011) Blockers (last administrator with other users; sole user of recognised or in-application entity, "Contact the helpdesk.") disable the button. User picks a reason, ticks "I understand my account cannot be restored", enters the e-mail OTP and clicks "Delete my account". User becomes Deleted (soft delete); if sole user, entity and personas are Deleted too; "Your account has been deleted." shows; notices and audit follow.
10. (J-IDR-109) Visibility settings lists profile sections, fields and documents; user sets Public, Logged-in users, Connections or Private and saves; public views honour it.

**Alternative and exception flows.**
- Wrong current password: "The current password is not correct" (no OTP). After 3 wrong attempts login ID locks 30 minutes, sessions end, "Account locked" pop-up.
- New e-mail already registered: "This e-mail is already registered."; same as current: "This is your current e-mail."
- Current mobile unavailable: "Can't access this number?" uses e-mail OTP plus password; mobile already used: "This mobile number is already registered."; same number: "This is your current number."

**Business rules and validations.**
- **BR-10-01** Every OTP is 6 digits, valid 5 minutes; 3 wrong attempts lock 30 minutes (BR-IDR-053, BR-IDR-057).
- **BR-10-02** E-mail change needs the current password verified before any OTP, and an OTP only to the new address (DEC-IDR-067).
- **BR-10-03** New e-mail must be unused by any BHASKAR ID and differ from current; Google-linked accounts cannot change it, enforced server-side.
- **BR-10-05** New password follows the DPIIT security policy (values Not stated), differs from current and last 3; hash only stored.
- **BR-10-06** Google-only account creates a first password only after an e-mail OTP (BR-IDR-068).
- **BR-10-07** Notifications per group and channel; digest Off, Weekly, Biweekly, Monthly; OTPs, security changes, lock and application or persona decisions always sent.
- **BR-10-08** Mobile change needs an OTP on current number (or e-mail OTP plus password) and on new number; one mobile per user; new differs from current.
- **BR-10-09** Withdrawal stops further use; fetched data stays under retention policy; terms and privacy end only with the account; each action audited and e-mailed.
- **BR-10-10** Self-deletion is open to all participants, needs reason, confirmation tick and e-mail OTP.
- **BR-10-11** Deletion blocked for the last active Entity Administrator of an entity with other users, and for the sole user of an entity with recognition or application in progress (DEC-IDR-021).
- **BR-10-13** Visibility levels: Public, Logged-in users, Connections, Private; PAN, turnover, revenue never Public; items inherit section level; set only on the Privacy page.

**Changes from today's Startup India Hub (SIH).**
- OTP validity cut from 10 to 5 minutes - DPIIT reply #8, 6 Nov 2026 (CFG-EUP-002); IDR-OP-35 closed 20 Nov 2026
- Password rules from DPIIT policy; first Google-account password needs e-mail OTP (SIH-FR-14-026) - Prashant, 14 Nov 2026 (BR-IDR-068); RFP §8.15.1 req 3, p.103
- Contact and document privacy move to visibility settings, set only on Privacy - Prashant, 20 Nov 2026 (IDR-OP-51); 23 Nov 2026 - RFP §8.6.2, p.75
- New consent register with withdrawal and e-mail confirmation - RFP §8.12.4, p.100; §8.15.10 req 2, p.107; §8.15.7 req 1, p.106
- Self-deletion open to startups (SIH-FR-14-032), soft delete, e-mail OTP - Prashant, 13 Nov 2026; IDR-OP-48 closed

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0123 | Users manage own e-mail, mobile, password, consents, notifications. | Partial · e-mail | J-IDR-006 |
| RTM-0162 | Log-in e-mail change: current password, OTP to new address only. | Full | J-IDR-006 |
| RTM-0123 | Users manage own account details. | Partial · password | J-IDR-007 |
| RTM-0126 | Password set, change, reset, expiry follow DPIIT policy. | Partial | J-IDR-007 |
| RTM-0123 | Users manage own account details. | Partial · notifications | J-IDR-008 |
| RTM-0123 | Users manage own account details. | Partial · mobile | J-IDR-009 |
| RTM-0123 | Users manage own account details. | Partial · consents | J-IDR-010 |
| RTM-0591 | DigiLocker and EntityLocker used only with explicit consent. | Partial | J-IDR-010 |
| RTM-0131 | DPIIT manages account lifecycle: suspend, revoke, re-enable, delete, inactivity. | Partial · self-deletion | J-IDR-011 |
| RTM-0172 | Participants decide which profile parts are public or private. | Partial · named counterparties in FE | J-IDR-109 |
| RTM-0746 | Privacy page: Public, Logged-in users, Connections or Private per profile part. | Full | J-IDR-109 |

**Open points and notes.**
- IDR-OP-21 (open with DPIIT): retention of data fetched under a later-withdrawn consent.

### UJ-IDR-24 · Convert an Individual account to an Organisation, keeping the BHASKAR ID

| Item | Detail |
|---|---|
| Actor | Individual-account user (becomes Entity Administrator); DPIIT verifies |
| Group | Participant journeys |
| Sub-journeys | J-IDR-016 Change my account from Individual to Organisation |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Partly (only switch to Startup) |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/2cb051a4-da72-53af-9bf4-c247a9be078f |

**Objective.** An individual converts the account into an organisation account as Entity Administrator, keeping the BHASKAR ID. DPIIT then verifies the organisation persona.

**Trigger and pre-conditions.**
- Account icon > "Account settings" > "Change to Organisation"; no application or programme in progress; CIN, LLPIN or PAN not yet on BHASKAR.

**Main flow.**
1. (J-IDR-016) User reads the consequences page, types entity name, ticks confirmation, clicks "Continue".
2. User picks an organisation persona, enters CIN, LLPIN or PAN, clicks "Submit".
3. Account becomes Organisation, user Entity Administrator, individual personas Deleted (soft); persona goes to DPIIT; e-mail, SMS, in-app notice and audit follow.

**Alternative and exception flows.**
- Application or programme in progress: refused, items listed.
- Identifier registered: "This organisation is already on BHASKAR."; account stays Individual. Cancelled onboarding: no change.

**Business rules and validations.**
- **BR-24-01** Offered to Individual accounts; BHASKAR ID unchanged.
- **BR-24-02** Refused while any application or programme under an individual persona is in progress.
- **BR-24-03** Any organisation persona may be chosen; duplicate CIN, LLPIN or PAN stops the change.
- **BR-24-04** Nothing changes until the persona is submitted.
- **BR-24-05** On submit individual personas are Deleted (not restorable), profile kept in history; DPIIT verifies; audited.

**Changes from today's Startup India Hub (SIH).**
- Any organisation persona, blocked during open applications, duplicates stopped - Not stated; Prashant, 14 Nov 2026
- Entity Administrator, ID kept, individual personas end - IDR-OP-49 closed (20 Nov 2026); DPIIT verification decided 4 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0839 | Individual can switch to Startup; ID stays, personas end. | Full | Not stated |
| RTM-0103 | Register as individual or institutional entity. | Partial | J-IDR-016 |

**Open points and notes.**
- IDR-OP-49 closed 20 Nov 2026. RTM-0839 has no sub-journey and names Startup only.

### UJ-IDR-25 · Ask to join an organisation that is already registered

| Item | Detail |
|---|---|
| Actor | Requester (organisation user in onboarding, draft ID, no persona); Entity Administrator approves |
| Group | Participant journeys |
| Sub-journeys | J-IDR-021 Request to join an existing entity |
| Prototype | Built (journey list) |
| Existing portal | New · In SIH today: No |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/81e497b6-0c31-5a17-af5a-c8fae077c342 |

**Objective.** When the CIN, LLPIN or PAN is already registered, the user asks to join that entity; the Entity Administrator approves with roles or rejects with a reason.

**Trigger and pre-conditions.**
- "This organisation is already on BHASKAR" with "Request to join"; requester has a draft ID without persona; entity has an active administrator.

**Main flow.**
1. (J-IDR-021) User clicks "Request to join", writes a message, "Submit"; onboarding shows "Request to join `<entity>` pending" with "Cancel request".
2. Administrator opens Manage Users > "Join requests", picks role(s) and approves; requester notified by e-mail, SMS, in-app (MSG-IDR-023, MSG-IDR-094, MSG-IDR-129).
3. Requester's empty draft ID is soft deleted (DEC-IDR-013); next login lands on Home of the entity; audited.

**Alternative and exception flows.**
- No active administrator: "This organisation has no active administrator. Please raise a helpdesk ticket" (RTM-0139).
- "Reject" with reason: requester sees it; identifier stays with the entity.

**Business rules and validations.**
- **BR-25-01** No two entities share a CIN / LLPIN or PAN; "Request to join" offered.
- **BR-25-02** Only draft IDs with no persona may request; no request without an active administrator.
- **BR-25-03** Pending request blocks onboarding the identifier as a new entity.
- **BR-25-04** Approval needs role(s) and confirmation; rejection needs a reason.
- **BR-25-05** Approval soft deletes the draft ID (DEC-IDR-013); one ID remains.
- **BR-25-06** Notifications: approval by e-mail, SMS, in-app; rejection by e-mail, in-app; audited.

**Changes from today's Startup India Hub (SIH).**
- New request-to-join flow - Decided 4 Nov 2026 (Q3); Employee ID added - Navneet, 11 Nov 2026
- Empty own entity discarded on approval - IDR-OP-39 closed (20 Nov 2026); DEC-IDR-013

**Requirements traceability (RTM).**

| RTM ID | Requirement (max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0139 | No administrator: helpdesk ticket; DPIIT changes administrator. | Partial | J-IDR-021 |
| RTM-0723 | No duplicate CIN / LLPIN or PAN; "Request to join". | Partial | J-IDR-021 |
| RTM-0724 | Entity Administrator approves each join request. | Full | J-IDR-021 |

**Open points and notes.**
- Request expiry and Employee ID step Not stated.

### UJ-IDR-26 · Maintain profile sections, supporting documents, key personnel and expiry reminders

| Item | Detail |
|---|---|
| Actor | Signed-in participant; Entity Administrator or role "Edit profile and documents" for key personnel; DPIIT Persona Verification Officer; daily system job |
| Group | Participant journeys |
| Sub-journeys | J-IDR-017 Edit profile, documents and visibility; J-IDR-019 Manage key personnel; J-IDR-087 Document expiry reminders |
| Prototype | Built (journey list) (screens: expiry reminders; Edit Profile dialog; Key personnel: Edit) |
| Existing portal | Modified · In SIH today: Partly (field-level review, clarification loop, reminders are new) |
| Integrations | X-03 MCA21 (APIM); X-05 Income Tax Department |
| Source | https://prototype.bhaskardev.in/docs/n/04b64c66-883c-5c33-83ce-5c750dcb45e2 |

**Objective.** Participants maintain their single Startup India profile by section, manage supporting documents with expiry dates and, for organisations, key personnel. Registry data stays locked, listed fields pass DPIIT review, owners are reminded before expiry.

**Trigger and pre-conditions.**
- Signed in; account icon > "Startup India Profile".

**Main flow.**
1. (J-IDR-017) Profile lists sections, each with "Edit". User updates fields and clicks "Save"; invalid values flagged, nothing saved until all pass; "Cancel" discards.
2. MCA or PAN-verified fields are read-only with "Verified" badge; "Refresh from registry" re-pulls them.
3. Supporting documents: "Add document" with type, title, issuer, issue date, expiry date, file; "Replace" keeps old file in history; "Delete" confirms (soft delete).
4. A change to a DPIIT-listed field shows "Change pending review", old value stays; other changes publish at once.
5. Persona Verification Officer decides in one level (DEC-IDR-090): approve publishes; reject keeps old value with reason; clarification shows "Clarification asked", user replies via "Respond" ("Response received").
6. (J-IDR-019) Key personnel > "Edit": "Add member", edit, delete (soft), reorder with "Save order".
7. (J-IDR-087) Daily job sends e-mail and bell notice to the Entity Administrator (individual: the user) on reminder days from Platform settings (IDR), default 30 and 7 days before and on expiry day (MSG-IDR-026, MSG-IDR-131).
8. Replacing the document stops reminders; past expiry it shows "Expired" (BR-IDR-254).

**Alternative and exception flows.**
- Company or LLP struck off or not found on MCA: flagged for profile and DPIIT, values unchanged.
- Expired document: effect on published profile and verified status awaits DPIIT (IDR-OP-11).

**Business rules and validations.**
- **BR-26-01** Read-only and server-enforced: entity type, CIN / LLPIN, legal name, incorporation date, PAN, MCA address; after recognition also industry, sector, stage, state, PIN code, district, products / services.
- **BR-26-02** Locked fields change via Modify Certificate Details or helpdesk; MCA fields only via "Refresh from registry" (FR-EUP-016).
- **BR-26-03** R1 review list (DEC-IDR-062): organisation brand name(s), website / blog, general contact e-mail ID; none for individuals; rest publishes immediately.
- **BR-26-04** Only the field under review is blocked; officer approves, rejects with reason, or asks clarification (DEC-IDR-090).
- **BR-26-05** Document types: licence, award, recognition, certification, each with title, issuer, issue date, expiry date, file; soft delete.
- **BR-26-06** Reminders by e-mail and bell, default 30 and 7 days before plus expiry day; stop on replacement; logged.
- **BR-26-08** Key personnel for organisations only; editable by Entity Administrator or "Edit profile and documents".
- **BR-26-09** Key personnel photo JPG or PNG up to 5 MB (DEC-IDR-096); gender optional.
- **BR-26-11** Visibility only on Privacy; PAN, turnover, revenue never Public (DEC-IDR-061).

**Changes from today's Startup India Hub (SIH).**
- Visibility with four levels; PAN, turnover, revenue never Public - Prashant, 20 Nov 2026 (IDR-OP-51), 14 Nov 2026 - RFP §8.6.2, p.75
- Identity and MCA fields read-only, enforced on the server; MCA refresh only via registry - Prashant, 20 Nov 2026; Navneet, 11 Nov 2026
- Only listed fields await review, only that field blocked (SIH-FR-15-027, -028) - DEC-IDR-062; IDR-OP-53 closed - RFP §8.6.2, p.75
- Key personnel visibility, soft delete (X-PJ-11), organisations only - IDR-OP-51, IDR-OP-57; 11 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0168 | Participants build and maintain a digital profile. | Full | J-IDR-017 |
| RTM-0169 | Profiles hold structured data: overview, sector focus, products or services. | Full | J-IDR-017 |
| RTM-0170 | Keep address, key personnel, certifications, sector expertise current. | Full | J-IDR-017 |
| RTM-0171 | Licences, awards, certifications uploaded. | Full | J-IDR-017 |
| RTM-0172 | Participants set profile parts public, private or limited. | Partial · counterparties not in R1 | J-IDR-017 |
| RTM-0176 | Real-time MCA21, PAN and registry checks. | Partial · "Refresh from registry" | J-IDR-017 |
| RTM-0177 | Onboarded verified participants manage own profile. | Full | J-IDR-017 |
| RTM-0656 | Profile data pre-fills forms elsewhere. | Partial | J-IDR-017 |
| RTM-0699 | One profile with common and persona sections, edited via Edit Profile. | Full | J-IDR-017 |
| RTM-0701 | One profile per entity; one section per persona. | Full | J-IDR-017 |
| RTM-0746 | Privacy page levels: Public, Logged-in users, Connections, Private. | Partial | J-IDR-017 |
| RTM-0765 | Profile shows completeness; services need a complete profile. | Partial | J-IDR-017 |
| RTM-0170 | Keep key personnel current. | Partial | J-IDR-019 |
| RTM-0171 | Licences and certificates uploaded with expiry dates. | Partial | J-IDR-087 |

**Open points and notes.**
- IDR-OP-11 (awaiting DPIIT): expired document on published profile; verified status.
- IDR-OP-51, -53, -57 closed 20 Nov 2026; DEC-IDR-061, -062, -090, -096; X-PJ-11.

### UJ-IDR-27 · Use the BHASKAR login for Seed Fund, state and partner portals

| Item | Detail |
|---|---|
| Actor | Seed Fund portal user (Startup or Incubator role); partner-portal user; BHASKAR as sign-in provider; Seed Fund server as API client; one-time user-match migration |
| Group | Participant journeys |
| Sub-journeys | J-IDR-004 Seed Fund log-in through BHASKAR 2.0; J-IDR-069 Sign-in provider (Log in with Startup India); J-IDR-098 Match Seed Fund users to BHASKAR accounts; J-IDR-108 Log in to a partner portal |
| Prototype | Built (journey list) (screens: Seed Fund sign-in; Login with Startup India; Match Seed Fund users) |
| Existing portal | Modified · In SIH today: Partly (state portals use it; Seed Fund uses SIH passwords, SIH-FR-14-015) |
| Integrations | X-16 State startup portals; X-35 Seed Fund portal; X-25 Agnii; X-21 Google sign-in |
| Source | https://prototype.bhaskardev.in/docs/n/77bdeffc-3b60-5189-bbc5-b01ddb927544 |

**Objective.** BHASKAR is the R1 sign-in provider ("Log in with Startup India") for Seed Fund (until R2) and state and partner portals, with one log-in and log-out. Seed Fund reads recognition data through a secured server API.

**Trigger and pre-conditions.**
- User opens Seed Fund or clicks "Login with Startup India" on a partner portal; or the Seed Fund server pulls recognition data.
- Portal is a registered, active client with exactly matching return URL.
- Before go-live, Seed Fund users are matched and its log-in removed; switch to redirect before 9 Jan 2027 (DEC-IDR-082).

**Main flow.**
1. (J-IDR-004) Logged-in BHASKAR user following a Seed Fund link arrives logged in; others see the BHASKAR 2.0 log-in (one OTP, or Google) and return to the requested page.
2. (J-IDR-069) Portal redirects with client and return URL: Seed Fund via OpenID Connect with PKCE (BR-IDR-040), state portals on today's hand-over (DEC-IDR-083); unknown client or URL mismatch gives an error, nothing sent.
3. Seed Fund exchanges a single-use code for tokens with claims (BR-IDR-044): subject, e-mail, name, role and DPIIT number if recognised.
4. Seed Fund server calls the client-credentials API for recognition details (name, type, status, dates, DeepTech flag) and selected startups; PAN, mobile and documents never returned.
5. Log-out on either side ends both sessions (back-channel); BHASKAR timeout ends Seed Fund session.
6. (J-IDR-108) Partner clicks "Login with Startup India"; BHASKAR shows "Log in to `<Portal>` with Startup India"; after log-in and one-time consent returns `auth_token` and `refreshToken` to the callback (DEC-IDR-083).
7. Partner calls `get/userDetails`, `get/dpiit`, `token/update`; every partner log-in and call is logged.
8. (J-IDR-098) Seed Fund accounts are matched before go-live (rehearsals, full match 14 to 7 days before, daily changes, final match): e-mail lower-case, trimmed; startup DPIIT number must be on that entity; match saved as link, no password carried; anomalies rejected with rule code.

**Alternative and exception flows.**
- Disabled, suspended, revoked or deleted account: no sign-in (BR-IDR-504, BR-IDR-508).
- Partner problems: unknown client or bad callback ("This portal is not allowed to use Startup India log-in", logged); cancelled log-in returns `access_denied`; no consent, no data; no Seed Fund role: "No Seed Fund access for this account".
- Seed Fund user without BHASKAR account: register and link at first sign-in (IDR-OP-32, open); duplicates go to manual helpdesk review.

**Business rules and validations.**
- **BR-27-01** Seed Fund sign-in only via BHASKAR redirect (OpenID Connect code flow with PKCE), one OTP; Seed Fund log-in not offered (DEC-IDR-082).
- **BR-27-02** Only registered, active clients; exact return URL; Seed Fund PKCE mandatory, code single-use; state portals without PKCE (DEC-IDR-083).
- **BR-27-04** BHASKAR session is master: log-out or timeout ends Seed Fund session.
- **BR-27-05** Seed Fund access needs Startup or Incubator role; blocked accounts cannot sign in.
- **BR-27-06** Claims limited to subject, e-mail, name, role, DPIIT number; no personas; state portals need one-time consent (DEC-IDR-083).
- **BR-27-07** Server API: client-credentials, Seed Fund server only, no PAN, mobile or documents, rate-limited.
- **BR-27-08** Partner clients registered on admin screen with secret rotation; state clients keep signing secrets, encrypted (SIH-NFR-SEC-051; DEC-IDR-129).
- **BR-27-09** Matching: lower-case trimmed e-mail; DPIIT number on user's entity else manual review; shared e-mails never auto-link; anomalies rejected with rule code.
- **BR-27-10** Until R2, BHASKAR pulls Seed Fund's selected startups daily and marks them seed-funded (DEC-IDR-134).

**Changes from today's Startup India Hub (SIH).**
- Seed Fund redirect single sign-on replaces SIH password grant (SIH-FR-14-015); log-in removed, users matched before go-live - Prashant, 11 Nov 2026
- Daily selected-startups pull continues until R2 - DEC-IDR-134

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0133 | R1 single sign-on provider for Seed Fund and state portals (DEC-IDR-082). | Partial · Seed Fund | J-IDR-004 |
| RTM-0133 | R1 single sign-on provider for Seed Fund and state portals. | Full · partner portals | J-IDR-069 |
| RTM-0598 | Authorised state portals read agreed recognition record by DIPP or DPIIT number. | Partial | J-IDR-069 |
| RTM-0133 | R1 single sign-on provider for Seed Fund and state portals. | Partial · from day one | J-IDR-098 |
| RTM-0133 | R1 single sign-on provider for Seed Fund and state portals. | Full · confirmed partners | J-IDR-108 |
| RTM-0593 | Post go-live, SI looks at linking state portals as enhancements. | Partial · R1 is sign-in | J-IDR-108 |

**Open points and notes.**
- IDR-OP-32 (open): Seed Fund users without BHASKAR account; owner of manual review list open.
- Selected-startups exchange described both ways (BHASKAR pulls vs Seed Fund reads); frequency to confirm in LLD; claim names mapped in LLD.

### UJ-IDR-11 · Register an organisation entity and have DPIIT verify it

| Item | Detail |
|---|---|
| Actor | Entity Administrator (registering user); DPIIT verifier |
| Group | Participant journeys |
| Sub-journeys | Not stated (umbrella; steps in UJ-IDR-01, UJ-IDR-07, UJ-IDR-08, UJ-IDR-19) |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/f09dd884-3059-5131-9bb0-e9a14f001c3d |

**Objective.** End-to-end view: onboarding with an organisation persona, then DPIIT verification; details live in the linked journeys.

**Trigger and pre-conditions.**
- Sign-up with an Organisation account (UJ-IDR-01); CIN / LLPIN and PAN not already on BHASKAR, else "Request to join" (RTM-0723).

**Main flow.**
1. Organisation sign-up makes the user Entity Administrator (UJ-IDR-01).
2. User picks the persona and completes the contact card (UJ-IDR-07).
3. Persona form takes CIN / LLPIN, PAN, documents; automatic checks run; submitted (UJ-IDR-07, UJ-IDR-08).
4. DPIIT approves, rejects with remarks or asks clarification (UJ-IDR-19); entity gets its BHASKAR ID.

**Alternative and exception flows.**
- Duplicate CIN / LLPIN or PAN: blocked, "Request to join" (UJ-IDR-25). Other exceptions Not stated.

**Business rules and validations.**
- **BR-11-01** Registering user becomes Entity Administrator (RTM-0106).
- **BR-11-02** CIN / LLPIN validated with MCA; legal name and incorporation date pre-filled, locked (RTM-0581).
- **BR-11-03** CIN / LLPIN and PAN unique across entities (RTM-0723).
- **BR-11-04** Verification documents in prescribed formats (RTM-0105).
- **BR-11-05** Automatic checks then one DPIIT review; DPIIT sets levels in Approval Workflow (RTM-0150, RTM-0159, DEC-IDR-085).
- **BR-11-06** DPIIT approves, rejects with remarks or asks clarification; audited (RTM-0112).
- **BR-11-07** Profile draft and services locked until verified (RTM-0718).
- **BR-11-08** Unique Entity ID and User ID (RTM-0119).

**Changes from today's Startup India Hub (SIH).**
- Not stated (see UJ-IDR-01, UJ-IDR-07, UJ-IDR-08, UJ-IDR-19)

**Requirements traceability (RTM).**

| RTM ID | Requirement (max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0103 | Register as individual or institutional entity. | Partial | Not stated |
| RTM-0104 | Record name, category, structure, contact, sector, location. | Full | Not stated |
| RTM-0105 | Verification documents. | Full | Not stated |
| RTM-0106 | Entity designates an Entity Administrator. | Full | Not stated |
| RTM-0110 | Multi-level approval workflow verifies entities. | Partial | Not stated |
| RTM-0111 | Checks against MCA21, GSTN, PAN registries. | Partial | Not stated |
| RTM-0112 | DPIIT approves or rejects with remarks; audited. | Full | Not stated |
| RTM-0119 | Unique Entity ID and User ID. | Partial | Not stated |
| RTM-0150 | Automatic checks then one DPIIT review (DEC-IDR-085). | Full | Not stated |
| RTM-0159 | Organisation registrations enter DPIIT queue. | Partial | Not stated |
| RTM-0579 | MCA checks CIN or LLPIN, returns details. | Partial | Not stated |
| RTM-0581 | CIN validated; name and date locked. | Full | Not stated |
| RTM-0583 | PAN checked with Income Tax. | Partial | Not stated |
| RTM-0716 | Startup persona holds company details. | Full | Not stated |
| RTM-0718 | Profile draft until DPIIT verifies. | Full | Not stated |
| RTM-0723 | No shared CIN / LLPIN or PAN; "Request to join". | Full | Not stated |

**Open points and notes.**
- Umbrella page: no sub-journeys, forms, integrations or change list. DEC-IDR-085: DPIIT sets approval levels.
- RTM-0111 names GSTN but no GSTN step is described.

### UJ-IDR-12 · Entity Administrator manages the organisation's users, roles, invitations and join requests

| Item | Detail |
|---|---|
| Actor | Entity Administrator of a verified organisation; invited users; (not in R1) a leaving member |
| Group | Participant journeys |
| Sub-journeys | J-IDR-020 Manage users (invite, roles, permissions, deactivate, remove); J-IDR-022 Leave an entity - Not in R1 |
| Prototype | Built (journey list) (screen: Manage Users); J-IDR-022 not built, shows "Coming soon" |
| Existing portal | New · In SIH today: No (accounts single-user) |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/3c1fe733-cde3-5719-a024-d85df46e526e |

**Objective.** The Entity Administrator invites colleagues, gives roles that can only be narrowed, handles join requests, appoints administrators, and deactivates or removes users with a reason. All changes are audited.

**Trigger and pre-conditions.**
- Organisation verified (Manage Users locked before, RTM-0729); user is Entity Administrator; account icon > "Manage Users".
- New invitation: DPIIT user limit for the persona not reached.

**Main flow.**
1. (J-IDR-020) Users list shows name, email, roles, status, last login; "Join requests" tab holds requests.
2. "Add new user": email ID, name, role(s) from DPIIT's entity-type roles, narrowed permissions, optional end date, "Send invite"; e-mail uniqueness and user limit checked.
3. Invites tab shows Pending, Accepted, Expired (Resend, Revoke). Invitee opens link (valid default 72 hours; else "This link has expired or is no longer valid."); entity name and role read-only; enters names, verifies e-mail and mobile OTPs, sets password, clicks "Submit", lands on Home.
4. "Access Control" changes roles and permissions; differing users flagged "Customised".
5. "Deactivate" with reason ends sessions and e-mails user; "Reactivate" reverses. End date deactivates automatically with notices.
6. "Make admin" needs no approval (DEC-IDR-066); "Remove admin" leaves default role Viewer with notice (DEC-IDR-075).
7. "Remove" with reason: soft delete, history kept, account closed (DEC-IDR-101); audited in IDR audit log (F8.6.1-12).

**Alternative and exception flows.**
- Limit reached: "Add new user" disabled, "Your organisation has reached its user limit."
- E-mail on another BHASKAR ID: "This e-mail already belongs to another BHASKAR ID."
- J-IDR-022 Leave an entity (Not in R1, "Coming soon"): Account settings > "Leave `<entity name>`"; sets status Left, ends roles, closes account (DEC-IDR-101); last administrator sees "Make another user the administrator first."

**Business rules and validations.**
- **BR-12-01** Manage Users only for verified-organisation Entity Administrators; locked before (RTM-0729).
- **BR-12-02** Roles from DPIIT template; permissions only removed, never added (RTM-0152).
- **BR-12-04** User cap per persona set by DPIIT; "Add new user" disabled at cap.
- **BR-12-07** End date ends access automatically; user and administrator notified.
- **BR-12-08** Deactivate and Remove need a reason; removal soft, closes account (DEC-IDR-101).
- **BR-12-09** Several administrators allowed; no approval (DEC-IDR-066); one always remains; else DPIIT changes (RTM-0139).

**Changes from today's Startup India Hub (SIH).**
- Multi-user entities with invitations, roles, join requests, deactivate and remove (today single-user) - Navneet, 11 Nov 2026; DPIIT replies #14, #15 - RFP §8.6.1, pp.73-74
- Leaving an entity new, not in R1 - IDR list audit, 13 Nov 2026; not in RFP

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0106 | Entity designates Entity Administrator to manage users. | Full | J-IDR-020 |
| RTM-0108 | Verified entity adds, manages, deactivates users with configurable permissions. | Full | J-IDR-020 |
| RTM-0117 | Secure auditable onboarding with fitting roles and permissions. | Partial | J-IDR-020 |
| RTM-0152 | Administrator only removes permissions from role defaults. | Full | J-IDR-020 |
| RTM-0153 | Several administrators; appointed without approval; one always active; else DPIIT (RTM-0139). | Full | J-IDR-020 |
| RTM-0729 | Until verification, Manage Users, publishing and applying stay locked. | Partial | J-IDR-020 |

**Open points and notes.**
- DEC-IDR-066, DEC-IDR-075, DEC-IDR-101; Q6 closed 10 Nov 2026.
- J-IDR-022 not in R1, not in RFP, no RTM line; user limit values Not stated.

## 5.3 Startup recognition journeys

### UJ-IDR-13 · Link or transfer an existing DPIIT recognition using OTP checks

| Item | Detail |
|---|---|
| Actor | Signed-in Entity Administrator (DEC-IDR-015) |
| Group | Participant journeys |
| Sub-journeys | J-IDR-027 Link existing DPIIT recognition |
| Prototype | Built (journey list) · Screen: Link my DPIIT recognition |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/7b40d4a6-9fcf-54af-8ff9-6cc6403e83b2 |

**Objective.** An Entity Administrator proves control of an earlier DPIIT/DIPP recognition by OTPs to the e-mail and mobile on record, then joins the recognised entity or takes it over from another account.

**Trigger and pre-conditions.**
- Signed in as Entity Administrator; recognition missing from My Applications.
- Entry: Home > My Applications or Menu "Recognition" > "Link my DPIIT recognition".
- User can receive OTPs on the contacts on record.

**Main flow.**
1. The user opens form IDR-F061 and enters DPIIT (or DIPP) number, CIN or LLPIN, and PAN, then "Check"; all required (DEC-IDR-072, RTM-0841).
2. On one match, BHASKAR shows entity name, masked e-mail and mobile, and sends an OTP to each.
3. The user enters both OTPs and clicks "Link", or "Move to my account" if another account holds it (BR-IDR-053, BR-IDR-057).
4. Link: user becomes Entity Administrator of the recognised entity; own empty entity is soft-deleted for audit (option A, 14 Nov).
5. Move: recognition, certificate, applications and change requests pass to the user's entity with the CIN / LLPIN; earlier entity flagged to correct its CIN.
6. My Applications shows the recognition with "Download certificate"; user, contacts on record and (on a move) earlier administrators are notified; audit entry written.

**Alternative and exception flows.**
- 2a. No match: "No recognition matches this DPIIT number, CIN / LLPIN and PAN." and "Check them and try again."
- 2b. Different CIN, LLPIN or PAN on user's entity: "This recognition belongs to a different organisation."
- 2c. Another active account holds it: moved after OTPs (RTM-0842); refused if user's organisation has a recognition, application in progress, or different legal name.
- 2d. No active user but own entity not empty: refused, helpdesk (DEC-IDR-014).
- 4a. Contacts unreachable: "Can't access these?" leads to a helpdesk ticket.

**Business rules and validations.**
- **BR-13-01** Only the Entity Administrator can link or move (DEC-IDR-015).
- **BR-13-02** DPIIT/DIPP number, CIN or LLPIN, and PAN must all match one recognition before details show (DEC-IDR-072).
- **BR-13-03** A different CIN, LLPIN or PAN on the user's entity refuses the link.
- **BR-13-04** Both e-mail and mobile OTPs must be confirmed first (BR-IDR-053, BR-IDR-057).
- **BR-13-05** A move is refused if the organisation has a recognition, an application in progress, or a different legal name.
- **BR-13-06** With no active user, link needs the user's own entity empty; else helpdesk (DEC-IDR-014).
- **BR-13-07** After a link, BHASKAR ID and DPIIT number stay; user's empty entity soft-deleted.

**Changes from today's Startup India Hub (SIH).**
- Number entered with CIN, LLPIN or PAN (today DIPP number with CIN and PAN) - Not stated
- User joins the recognised entity; own empty entity discarded - Prashant, 14 Nov 2026 (option A); IDR-OP-40 closed
- Only Entity Administrator can link - DEC-IDR-015; contacts on record informed by e-mail and SMS (new) - Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0841 | Link existing recognition using number, CIN, PAN and OTPs, as today | Full | J-IDR-027 |
| RTM-0842 | Transfer recognition to another startup account after OTP confirmation | Full | J-IDR-027 |

**Open points and notes.**
- IDR-OP-40 closed (20 Nov 2026) with option A; DEC-IDR-072, DEC-IDR-014 underpin matching and helpdesk routing.
- Inconsistency: change list and sub-journey title say one of CIN, LLPIN or PAN, but step 1, 2a and RTM-0841 require CIN / LLPIN and PAN together.
- Fallback: DPIIT journey "Correct a recognition-to-account mapping (DPIIT number, CIN)"; form IDR-F061 (8 fields) is elsewhere.

### UJ-IDR-14 · Check eligibility, then apply for DPIIT recognition through NSWS

| Item | Detail |
|---|---|
| Actor | Verified Startup persona user; Entity Administrator or role allowed to apply for services |
| Group | Participant journeys |
| Sub-journeys | J-IDR-023 Apply for DPIIT recognition on NSWS |
| Prototype | Built (journey list) · Screen: Apply for DPIIT Recognition |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | NSWS; MCA21 (APIM) |
| Source | https://prototype.bhaskardev.in/docs/n/4e622ec6-8805-5693-af2c-52e767e68ec9 |

**Objective.** Show eligibility, pre-check the profile on "Apply Now", and send the user to NSWS. BHASKAR re-checks the returned application, ties it to the Startup entity and lists it in My Applications.

**Trigger and pre-conditions.**
- Startup persona Verified; Entity Administrator or role allowed to apply.
- Entry: Menu "Recognition" > "Apply for DPIIT Recognition".
- Applicants starting directly on NSWS are covered by the intake check (3b).

**Main flow.**
1. The landing page shows eligibility, benefits and guidelines (PDF), built from parameter values in force.
2. On "Apply Now", the Rules service evaluates the profile against the rule version of that day.
3. If all pass, nsws.gov.in opens in a new tab with entity name, type, CIN or registration number, PAN and e-mail.
4. On NSWS the user fills the form, uploads documents and submits; NSWS sends it to BHASKAR ("NSWS inbound API").
5. BHASKAR re-runs the checks using the version in force on receipt, and attaches it to the Startup entity (CIN or LLPIN, then PAN) or creates entity, user and application and e-mails the applicant to set a password.
6. It appears in My Applications as "Submitted", then goes to reviewer-then-approver, or auto-approval for a passing Private Limited or LLP (DEC-IDR-090).

**Alternative and exception flows.**
- Step 2: profile data missing, user told to update; a rule not met, error lists reasons; no NSWS redirect.
- 3a. Recognition or application in progress for same CIN, LLPIN or PAN: "Your startup already has a recognition or an application in progress"; no redirect.
- 3b. Direct NSWS applicant failing rules goes to the review queue flagged "Eligibility failed".
- A known NSWS reference is acknowledged, not recreated (BR-EUP-015).
- Re-apply at once after cancellation; after rejection once archived (15 days) (DEC-IDR-125, DEC-IDR-130).

**Business rules and validations.**
- **BR-14-01** "Apply Now" is open only to a Verified Startup persona user who is Entity Administrator or has a role allowed to apply.
- **BR-14-02** Entity types: Private limited company, LLP, registered partnership firm, Cooperative Society (by registration number, DEC-IDR-106); configurable.
- **BR-14-03** Age since incorporation: 10 years normal, 20 years DeepTech, with sector exceptions.
- **BR-14-04** Turnover in any financial year since incorporation must not exceed ₹200 crore (DeepTech ₹300 crore).
- **BR-14-05** Not formed by splitting up or reconstructing an existing business; fixed check (DEC-ALL-005).
- **BR-14-06** A company or LLP must be active on MCA on the application date (FR-EUP-009, BR-EUP-016).
- **BR-14-07** New application blocked while same CIN, LLPIN or PAN has an active recognition, application in progress, or unarchived rejection; no 90-day wait (DEC-IDR-071, 073, 125, 130).
- **BR-14-09** Eligibility values are Reference data with effective dates (DEC-IDR-086; DEC-IDR-030).
- **BR-14-10** A failing intake application is never auto-approved; only passing Private Limited or LLP may be (DEC-IDR-090).

**Changes from today's Startup India Hub (SIH).**
- Eligibility checked at "Apply Now" using DPIIT-set dated values (today in code) - 11 Nov 2026 (Navneet; Q-CLR-03); IDR-OP-64; Prashant, 20 Nov (IDR-OP-18)
- Limits ₹200 crore / 10 years, DeepTech ₹300 crore / 20 years (today ₹100 crore) - Q-EUP-03 (G.S.R. 108(E)); 13 Nov 2026
- Every NSWS application re-checked at intake - IDR-OP-63 closed; X-NP-16
- Existing recognition, application or unarchived rejection blocks a new one (SIH-FR-16-009, 16-010, 16-055) - Prashant, 19 Nov 2026; DEC-IDR-071, DEC-IDR-073
- Returned application attached to existing entity - 19 Nov 2026 (Prashant, option B)

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0180 | Startups file recognition application online with entity details | Partial - via NSWS | J-IDR-023 |
| RTM-0181 | Startups attach supporting documents in prescribed formats | Partial | J-IDR-023 |
| RTM-0185 | DPIIT sets eligibility parameters: entity type, turnover, age, innovation | Partial | J-IDR-023 |
| RTM-0450 | Age check against configured maximum, with sector exceptions | Partial | J-IDR-023 |
| RTM-0586 | Startups use NSWS to apply for recognition and incentives | Partial | J-IDR-023 |
| RTM-0587 | NSWS applications pass to BHASKAR; startup gets acknowledgement | Full | J-IDR-023 |
| RTM-0730 | Applied on NSWS only, no BHASKAR form; BHASKAR processes it | Full | J-IDR-023 |
| RTM-0735 | NSWS application creates or links Startup entity, login and application | Partial | J-IDR-023 |

**Open points and notes.**
- IDR-OP-63 closed (20 Nov 2026); IDR-OP-64 (18 Nov 2026) detail not given; X-NP-16 content not stated.
- DEC-IDR-030, 086 / DEC-ALL-005, 106, 071 / 073, 125 / 130 underpin sources, configurable checks, Cooperative Society, re-application.
- DPIIT replies Q-CLR-03, Q-EUP-03 underpin eligibility.

### UJ-IDR-15 · Follow recognition status, fix DeepTech applications, download the certificate

| Item | Detail |
|---|---|
| Actor | Signed-in startup user with a recognition application (role not stated) |
| Group | Participant journeys |
| Sub-journeys | J-IDR-024 Track recognition status; J-IDR-025 Edit a DeepTech recognition application |
| Prototype | Built (journey list) · Screens: Track recognition status; Edit Your Expired Application |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | NSWS |
| Source | https://prototype.bhaskardev.in/docs/n/408d94e5-a130-5e08-bc59-8bd7e5e9a190 |

**Objective.** Startups see status, timeline and DPIIT remarks, get alerts and download the certificate. Incomplete DeepTech applications and expired recognitions reopened as DeepTech are corrected on BHASKAR; others on NSWS.

**Trigger and pre-conditions.**
- Logged in; startup has an NSWS application or a recognition.
- Tracking: Home > "My Applications" or Menu "Recognition" > "Track recognition status".
- Edit (a): Incomplete DeepTech via "Edit"; (b): expired recognition via "Edit your expired application" with DPIIT number.

**Main flow.**
1. [J-IDR-024] My Applications rows show status, remarks, date; one list shared with NSWS: Submitted, Under review, Incomplete, Approved, Rejected, Archived, Expired, Cancelled.
2. [J-IDR-024] Each stage sends bell, e-mail and SMS; the row opens a timeline of stages and remarks.
3. [J-IDR-024] Incomplete DeepTech: "Edit" opens BHASKAR; other Incomplete: remarks and "Go to NSWS"; resubmission returns to "Under review".
4. [J-IDR-024] Approved: certificate (DPIIT number, QR code), "Download certificate". Rejected: reason notified; after Auto-archive (default 15 days) Archived and re-apply allowed. Expired or Cancelled: certificate no longer verifies.
5. [J-IDR-025] DeepTech application opens in SIH sections (Entity Details, Deeptech Category, Address, Authorized Representative, Directors / Partners, Information Required, Startup Activities, Self Certification) with all NSWS values (DEC-IDR-123).
6. [J-IDR-025] "Save" per section; "Submit" enabled only when all valid; both versions kept; returns to DPIIT as "Edited application", "Under review"; shared with NSWS.

**Alternative and exception flows.**
- Private Limited or LLP may be auto-approved (Submitted to Approved).
- Non-DeepTech edit attempt: message that it cannot be edited on BHASKAR.
- Incomplete: no time limit, never auto-rejected (DEC-IDR-132); reminders on Clarification reminder days (default 7, 15, 30).
- New application before rejection is archived is refused with the earliest date (DEC-IDR-125).
- Route (b) outcome and status undecided (IDR-OP-14).

**Business rules and validations.**
- **BR-15-01** Statuses exactly as listed, same as NSWS; On Hold not used.
- **BR-15-03** Validity ends incorporation date + 10 years − 1 day (DeepTech 20) (DEC-IDR-124); then Expired.
- **BR-15-04** Rejected becomes Archived after Auto-archive (default 15 days; DEC-IDR-125); new application refused until then.
- **BR-15-05** Incomplete never auto-rejected; reminders on days 7, 15, 30 (DEC-IDR-132).
- **BR-15-06** Only DeepTech applications (category fixed Yes) are edited on BHASKAR.
- **BR-15-07** DPIIT number, CIN or LLPIN, PAN, entity name and incorporation date are read-only, server-enforced.
- **BR-15-08** "Submit" disabled until every section is valid; resubmission keeps both versions, "Under review".
- **BR-15-09** Certificate shows DPIIT number (DPIITXXXXX), QR code; DIPP stays valid.
- **BR-15-10** Expired non-DeepTech recognition can be reopened as DeepTech once (DEC-IDR-130).

**Changes from today's Startup India Hub (SIH).**
- Under review added; On Hold not used - IDR-OP-12, open with DPIIT
- Certificate shows DPIIT number and QR code - 11 Nov 2026 (Navneet; SRS v0.9 CH-12); Prashant, 20 Nov; DPIIT mail 16 Nov item 7; IDR-OP-20
- Reminder days and auto-archive are DPIIT settings; Incomplete never auto-rejected - DEC-IDR-125; DEC-IDR-132
- Only DeepTech edited on BHASKAR; Incomplete and expired-reopen one journey - 11-12 Nov 2026 (Navneet; DPIIT reply #3); X-04; DEC-IDR-130 - RFP §8.6.3
- Multi-level approval, startup alerted at each stage - 19 Nov 2026 (Prashant, IDR-OP-62) - RFP §8.6.3, p.75
- Identity fields now server-enforced (today browser-only, SIH-FR-16-033) - Prashant, 20 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0164 | Incomplete recognition applications never auto-rejected, as today (DEC-IDR-132) | Partial | J-IDR-024; J-IDR-025 |
| RTM-0182 | Startups track status, get alerts, download certificate once approved | Full | J-IDR-024 |
| RTM-0194 | Certificate lapses when validity ends | Partial | J-IDR-024 |
| RTM-0588 | Startups view status and outcome on NSWS | Partial | J-IDR-024 |
| RTM-0732 | NSWS and BHASKAR show same status from one record | Full | J-IDR-024 |
| RTM-0149 | Only incomplete DeepTech applications edited, on BHASKAR, pushed to NSWS | Partial | J-IDR-025 |
| RTM-0181 | Startups attach supporting documents in prescribed formats | Partial | J-IDR-025 |

**Open points and notes.**
- IDR-OP-12 On Hold still open with DPIIT; IDR-OP-14 route (b) undecided; IDR-OP-20 DPIIT number for all; IDR-OP-62 decided 19 Nov 2026.
- DEC-IDR-085 / 090 (RFP §8.6.3, p.75); DEC-IDR-123; X-04.
- DEC-IDR-132 is contradicted by step 7 of J-IDR-045 in UJ-IDR-18; RTM-0164 listed under both sub-journeys, merged.
- Forms IDR-F052 to IDR-F059 on separate pages; "Decisions and notes" is only a heading.

### UJ-IDR-16 · Request approved changes or self-update recognised startup details

| Item | Detail |
|---|---|
| Actor | Approved startup: Entity Administrator or role allowed to apply; DPIIT reviewer and approver |
| Group | Participant journeys |
| Sub-journeys | J-IDR-026 Request a change to recognised details |
| Prototype | Built (journey list) · Screen: Request a change |
| Existing portal | Modified · In SIH today: Partly (journey list) |
| Integrations | MCA21 (APIM); DigiLocker; EntityLocker; NSWS |
| Source | https://prototype.bhaskardev.in/docs/n/968b6d7d-4c8b-5ef6-bf34-78f077ac1028 |

**Objective.** A recognised startup requests DPIIT-approved changes (name, PAN, CIN / LLPIN with conversion, entity type, cancellation); identity changes regenerate the certificate under the same DPIIT number. Other details change through "Update details" after an e-mail OTP, with no approval.

**Trigger and pre-conditions.**
- Recognition Approved; user is Entity Administrator or role allowed to apply.
- At most one pending request per type.
- Entry: Menu "Recognition" > "Access/Modify Certificate Details", or My Applications > "Request a change".

**Main flow.**
1. On form IDR-F060 the user selects name change, PAN update, entity conversion or cancellation (no "Other details", IDR-OP-67); new values are validated as at onboarding, against latest MCA data.
2. The user uploads documents, ticks the declaration and clicks "Submit"; the request is decided reviewer then approver (DEC-IDR-090): approve, reject with reason, or clarify.
3. On approval, profile updates; name, PAN or entity type change regenerates the certificate with the same DPIIT number; cancellation also cancels dependent 80-IAC and Section 56 certificates (DEC-IDR-072).
4. A regenerated certificate goes to NSWS (DEC-IDR-113); locker updated with consent; audit entry written.
5. "Update details": OTP to the registered e-mail, then a prefilled form (address, representative, directors, employees, industry, sector, IPR answers, PDF replacements).
6. "Save updates" shows "Your details have been updated"; stays Approved, no new certificate; changes logged as "Details updated"; DPIIT officers get a bell notice (MSG-IDR-403, DEC-IDR-053).

**Alternative and exception flows.**
- 4a. Clarification: user answers, uploads and clicks "Respond"; request returns to DPIIT.
- 4b. Rejected: reason notified (bell, e-mail, SMS); details unchanged; new request allowed.
- New representative e-mail or mobile: own OTP each; earlier contact told.
- Approved changes other than a regenerated certificate are not sent to NSWS (IDR-OP-163).

**Business rules and validations.**
- **BR-16-01** Only for Approved recognition, by Entity Administrator or role allowed to apply.
- **BR-16-02** One pending request per request type.
- **BR-16-03** "Submit" requires the declaration ticked and supporting documents (new PAN card, old and new incorporation certificates, director letter).
- **BR-16-05** Approved cancellation marks certificate and dependent 80-IAC and Section 56 certificates cancelled (DEC-IDR-072).
- **BR-16-06** Only a regenerated certificate goes to NSWS (DEC-IDR-113).
- **BR-16-07** Update details opens only after OTP to registered e-mail is verified, checked on the server.
- **BR-16-08** In Update details, entity type, CIN / LLPIN, name, incorporation date, PAN and products / services are read-only.
- **BR-16-09** Industry and sector changes follow the 365-day / 3-times rule (DEC-IDR-078); replacement documents PDF (BR-IDR-957, BR-IDR-958, DEC-IDR-133).
- **BR-16-10** "Save updates" applies at once and is logged (MSG-IDR-403).

**Changes from today's Startup India Hub (SIH).**
- Online change request replaces e-mail; types name, PAN, CIN / LLPIN, entity type, cancellation; clarification loop - IDR decisions 4 Nov 2026
- Update details mirrors SIH approved-application edit, placed in Modify Certificate Details - 21 Nov and 20 Nov 2026, Prashant
- OTPs and save checked on the server (SIH: browser-only) - DPIIT 6 Nov 2026; earlier contact told - security (20 Nov 2026)
- Industry / sector request type withdrawn; done in Update details - 21 Nov 2026, Prashant; update history shown to startup (new) - DEC-IDR-133

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0188 | Recognition process runs in line with department policies | Partial | J-IDR-026 |

**Open points and notes.**
- IDR-OP-67 no "Other details" type; IDR-OP-163 only regenerated certificate goes to NSWS.
- DEC-IDR-085 / 090: DPIIT side is admin journey "Update recognised startup details and regenerate the certificate" (RFP §8.6.3, p.75-76).
- Inconsistency: summary and change list include an "entity type" request, but step 1 lists only name, PAN, conversion, cancellation.
- Form IDR-F060 (33 fields) on a separate page; "Decisions and notes" is only a heading.

### UJ-IDR-17 · Apply for Startup India logo use; DPIIT logo team decides

| Item | Detail |
|---|---|
| Actor | Signed-in user of a recognised startup (J-IDR-104); Logo Officer, DPIIT Logo team (J-IDR-105) |
| Group | Participant journeys |
| Sub-journeys | J-IDR-104 Apply for and track logo use; J-IDR-105 Review logo applications |
| Prototype | Built (journey list) · Screens: Track logo application; Startup Logos (to be redesigned) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/fe892339-a977-59db-b4a2-3f31044b9b03 |

**Objective.** A signed-in user of a recognised startup applies to use the Startup India logo and tracks it in My logo applications; the Logo team approves or rejects with reasons.

**Trigger and pre-conditions.**
- Entry: Footer > Use Startup India Logo, or About > Apply for Startup India Logo.
- User logged in; BHASKAR ID has an active DPIIT recognition.
- Officer: Forms > Startup Logos, worklist task, or Request Manager.

**Main flow.**
1. [J-IDR-104] User logs in (no guest) and opens form IDR-F115, prefilled; "Save as draft" keeps one private draft, "Discard the draft" deletes it.
2. [J-IDR-104] User gives use details and at least one supporting link or document, ticks self-certification and clicks Submit; application number, e-mail and SMS follow, status Submitted, "Logo application" workflow starts (DEC-IDR-145).
3. [J-IDR-104] User follows it in My logo applications (form IDR-F116) with notices per status.
4. [J-IDR-105] Officer opens Forms > Startup Logos (form IDR-F117) or the task, filters Submitted, opens the application.
5. [J-IDR-105] On form IDR-F118: Approve sets Approved and e-mails the logo kit; Reject needs remarks, sets Rejected, e-mail and SMS with reason.
6. [J-IDR-104] Approved kit downloadable; Rejected reason shown, new application allowed. [J-IDR-105] CSV export; decisions audited.

**Alternative and exception flows.**
- No active recognition: 'Available to DPIIT-recognised startups.'; journey ends.
- Validation errors appear per field; nothing submitted.
- Decided application: 'This application has already been decided.'
- If DPIIT adds a level, approval below the last level stays Pending (DEC-IDR-085, DEC-IDR-145).
- Undecided 14 days: daily reminder only; cut-over pending applications arrive as pending (DEC-IDR-131).

**Business rules and validations.**
- **BR-17-01** Only signed-in users with an active DPIIT recognition apply; no guest or captcha (DEC-IDR-049, DEC-IDR-110).
- **BR-17-02** One private open draft per applicant (BR-IDR-801, RTM-0747).
- **BR-17-03** At least one supporting link or document is mandatory.
- **BR-17-04** Event date at least one month ahead, no upper limit; narratives 5 to 500 characters (DEC-IDR-110).
- **BR-17-06** Officer can only approve or reject; no clarification, no letter (WRF-OP-33).
- **BR-17-07** Rejection needs remarks and reasons from the reason master.
- **BR-17-08** Workflow: one level, 14 days, daily reminder, no automatic action (DEC-IDR-145).
- **BR-17-09** Decisions audited; CSV export (SIH-FR-22-008, 22-009).

**Changes from today's Startup India Hub (SIH).**
- Only signed-in recognised users; guest and captcha dropped - 11 Nov 2026 (Navneet; IDR-OP-137) - RFP §8.6.3
- Approve or reject only, as today - 22 Nov 2026, WRF-OP-33; form keeps today's fields - 23 Nov 2026
- One draft per applicant; tracking with notices; task in worklist - BR-IDR-801, RTM-0747; BRD 5.5
- Rejection reasons from reason master (new); cut-over pending applications migrate - Not stated; DEC-IDR-131

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0183 | Recognised startups request logo use with declaration and documents | Full | J-IDR-104; J-IDR-105 |
| RTM-0184 | Startups follow logo application status with alerts | Full (J-IDR-104); Partial (J-IDR-105) | J-IDR-104; J-IDR-105 |
| RTM-0432 | Forms support conditional display, dependent fields, inline validation | Partial | J-IDR-104 |
| RTM-0747 | Applicants can save a draft and resume | Partial | J-IDR-104 |
| RTM-0434 | Forms integrate with Business Process, Rules and Document services | Partial | J-IDR-105 |

**Open points and notes.**
- IDR-OP-137; WRF-OP-33 (22 Nov 2026); DEC-IDR-145, 085, 131, 049 / 110 as above.
- RTM-0183 and RTM-0184 listed under both sub-journeys; merged.
- Forms IDR-F115 to IDR-F118 are on separate pages.

### UJ-IDR-18 · DPIIT review and decision of recognition applications via approval workflow

| Item | Detail |
|---|---|
| Actor | DPIIT reviewer or approver; Super Admin (or Department Admin) for deactivation and reassignment; Rules service |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-045 Review a recognition application; J-IDR-048 Evaluator reassignment; J-IDR-050 Work the recognition lists; J-IDR-084 Rules service; J-IDR-091 Reassign a deactivated officer's applications |
| Prototype | Built (journey list) · Screens: Applications; Admin users; Reassign applications; Eligibility parameters; Application record |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | MCA21 (APIM); NSWS |
| Source | https://prototype.bhaskardev.in/docs/n/5129eedf-74d4-5f3d-a831-a9f6c0f66e2d |

**Objective.** Give officers one tabbed queue for every NSWS recognition application, decided through the multi-level workflow. A versioned rules service auto-approves only passing Private Limited and LLP applications; an inactive officer's open work is reassigned.

**Trigger and pre-conditions.**
- An application or resubmission arrives from NSWS ("NSWS inbound API"), or a DeepTech edit is resubmitted on BHASKAR.
- Officer holds a reviewer or approver role; entry: Operations > Startup Recognition > "Applications".
- Reassignment: Super Admin (or Department Admin) deactivates an officer or removes the reviewer role in Admin users.
- Rule changes: values saved in "Configure eligibility parameters".

**Main flow.**
1. [J-IDR-084] At intake each application is evaluated against the rule version in force on receipt, the MCA check of CIN / LLPIN and the EntityLocker flag; per-rule result (passed / failed / pending, reason) is stored.
2. [J-IDR-084] A passing Private Limited or LLP is approved automatically; any other stays Submitted with flags in the "Recognition application review" workflow.
3. [J-IDR-045 / 050] Tabs New, Under review, Resubmitted, Incomplete, Approved, Rejected, Archived, Expired, Cancelled, All with counts; filters (status, entity type, DeepTech, state, sector, days waiting, flags); search (form IDR-F095); "Download (Excel)".
4. [J-IDR-045] Opening a Submitted application claims it: Under review, officer named ("Assigned to me"); others read-only until decided, "Release", or moved by a Super Admin.
5. [J-IDR-045] Record tabs: Application, Documents (EntityLocker "Verified" flag), Checks, History; edits (form IDR-F086) audited, not sent to NSWS (DEC-IDR-116, DEC-IDR-113).
6. [J-IDR-045] At each level the officer uses form IDR-F087: "Approve", "Mark Incomplete", "Reject" or "Archive", with DeepTech tag; decisions audited.
7. [J-IDR-045] Approve generates the DPIIT number and certificate (PDF, QR code), sets Approved, updates the Recognition Registry, notifies NSWS and startup. Incomplete or Reject sends reasons; corrected applications return as Resubmitted with a compare view.
8. [J-IDR-050 / 091 / 048] "Download list" exports the filtered tab (role-visible columns); "Download documents" gives a ZIP with PDF summary. Deactivation returns open items to the shared queue (MSG-IDR-510, 511, 512); "Evaluator reassignment" (form IDR-F093) lets a Super Admin "Reassign" to an active reviewer.

**Alternative and exception flows.**
- [3a] CIN / LLPIN not matched with MCA data: flagged; "Verify with MCA" calls the MCA API in real time, then the admin can approve.
- [5a-5d] Reject or Incomplete: reasons from the reason master (38 active options) plus remarks; Archive manual or automatic for rejections over 15 days (DEC-IDR-125, DEC-IDR-055).
- Expired and Cancelled rows open read-only.
- Not in R1: bulk approve and archive (DEC-IDR-073), automatic assignment.

**Business rules and validations.**
- **BR-18-01** Statuses: Submitted, Under review, Incomplete, Approved, Rejected, Archived, Expired, Cancelled, as on NSWS; On Hold not used.
- **BR-18-02** Rule version: "Apply Now" that day; NSWS application and resubmission on receipt date (DEC-IDR-080); saving values creates a dated version.
- **BR-18-03** Auto-approval only for Private Limited and LLP passing completeness, all eligibility rules, MCA check, and no active recognition on same CIN, LLPIN or PAN.
- **BR-18-04** Otherwise (other type, failed or pending check) stays Submitted with flags; the service never rejects.
- **BR-18-05** Opening a Submitted application sets Under review and assigns it; others read-only until decided, released or reassigned.
- **BR-18-06** Reviewer then approver, different persons (DEC-IDR-090, DEC-IDR-093); Super Admin changes levels (DEC-IDR-092).
- **BR-18-07** Reject and Mark Incomplete need at least one reason plus remarks; 14 days per level, reminders only (DEC-IDR-114).
- **BR-18-09** Approval immediately generates DPIIT number and certificate (PDF, QR code), sent to NSWS.
- **BR-18-10** Rejected auto-archive after 15 days (DEC-IDR-125, 055); approval refused past age limit (DEC-IDR-130); past incorporation + 10 years − 1 day (DeepTech 20) is Expired (DEC-IDR-124).
- **BR-18-11** Downloads show only role-permitted columns (contact data, PAN need permission).
- **BR-18-12** Deactivation never waits (DEC-IDR-115); reassignment only to active officers with the matching role; all decisions, edits, evaluations, downloads, moves audited (RFP §8.15.7 req 1, p.106).

**Changes from today's Startup India Hub (SIH).**
- Multi-level approval replaces one admin (SIH-FR-16-053); auto-approval only for passing Private Limited and LLP - 19 Nov 2026 (Prashant, IDR-OP-62); 20 Nov - RFP §8.6.3, p.75
- One tabbed queue replaces separate lists and Saved, Archived, Expired, Cancellation screens - Prashant, 13 Nov 2026
- Eligibility at "Apply Now" and intake; MCA check at intake, "Verify with MCA" - IDR-OP-63 closed; 11 Nov 2026; IDR-OP-66 open (DPIIT reply #5)
- Claim and release of applications (new); reasons from a DPIIT reason master - 12 Nov 2026 (row 31, Navneet)
- DPIIT-number certificate; archive 15 days; Incomplete never auto-rejected; On Hold unused - 11 Nov 2026; IDR-OP-20, 12; DEC-IDR-125, 132, 130
- Dated eligibility values in Reference data; audited rule evaluations; automatic release on deactivation - IDR-OP-18; IDR-OP-74 closed (20 Nov 2026); RFP §8.15.7 req 1, p.106

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0164 | Incomplete recognition applications never auto-rejected, as today (DEC-IDR-132) | Partial | J-IDR-045 |
| RTM-0187 | DPIIT examines applications, approves or rejects recognition and logo requests | Full (J-IDR-045); Partial (J-IDR-050) | J-IDR-045; J-IDR-050 |
| RTM-0188 | Recognition process runs in line with department policies | Partial | J-IDR-045; J-IDR-084 |
| RTM-0189 | Every approved entity receives a unique recognition ID | Partial | J-IDR-045 |
| RTM-0198 | R1 runs on reviewer-then-approver workflow; passing Private Limited and LLP auto-approved | Full | J-IDR-045; J-IDR-084 |
| RTM-0587 | NSWS applications pass to BHASKAR; startup gets acknowledgement | Full | J-IDR-045 |
| RTM-0691 | Business masters maintained, incl. rejection and incomplete reasons | Partial - reason master | J-IDR-045 |
| RTM-0165 | Open applications of a deactivated evaluator move to other officers | Full | J-IDR-048; J-IDR-091 |
| RTM-0196 | DPIIT gets recognition reports and exports, as today | Partial | J-IDR-050 |
| RTM-0450 | Age check against configured maximum, with sector exceptions | Partial | J-IDR-084 |

**Open points and notes.**
- IDR-OP-62 decided 19 Nov 2026; IDR-OP-66 and IDR-OP-12 open; IDR-OP-18 / 20 / 74 decided or closed.
- IDR-OP-63 closure: J-IDR-084 note says 13 Nov, UJ-IDR-14 says "review of 20 Nov 2026".
- Conflict: J-IDR-045 step 7 says unanswered Incomplete applications are auto-rejected, contradicting DEC-IDR-132 and the change list.
- Conflict: summary names access end date as a trigger, but J-IDR-091 says R1 has none (DEC-IDR-073); form IDR-F096 bulk action listed though not in R1.
- DEC-IDR-085 / 090 / 092 / 093 / 114 / 115 (RFP §8.6.3, p.75-76; §8.8.3, p.90).

## 5.4 DPIIT admin journeys

### UJ-IDR-19 · Verify personas and moderate changes to verified profile fields

| Item | Detail |
|---|---|
| Actor | DPIIT officer (default approver: Persona Verification Officer, DEC-IDR-090); participant gets the outcome |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-043 Verify an organisation's persona; J-IDR-044 Review changes to verified profile fields |
| Prototype | Built - Verification queue; Profile update review queue |
| Existing portal | Modified · In SIH today: Partly (publish or reject only) |
| Integrations | None (MCA, PAN, duplicate, EntityLocker results shown; [WRF] Approval Workflow, DEC-IDR-085) |
| Source | https://prototype.bhaskardev.in/docs/n/616f1209-e24c-5417-be74-b31d5b0b4d64 |

**Objective.** One queue verifies organisation personas (and individuals whose automatic checks failed); another moderates changes to a fixed set of verified profile fields. Each item is decided in one step and audited.

**Trigger and pre-conditions.**
- Organisation submits a persona, an individual's automatic checks fail, or a participant answers a clarification or resubmits.
- Participant changes Brand name(s), Website / blog or General contact e-mail ID of a verified organisation persona.
- Officer signed in with two-factor verification and holds the workflow level.

**Main flow.**
1. (J-IDR-043) Officer opens Operations > Entities and Users > "Verification queue": counts by state (New, Response received, Resubmitted) and persona; filters; search by BHASKAR ID, name, e-mail, CIN or PAN.
2. Rows show check results (MCA, PAN, duplicate, EntityLocker), days waiting and the officer who opened it; returned items come back oldest first.
3. Officer opens the record (tabs Details, Documents, Checks, History); entity items (CIN / LLPIN, PAN, certificate) appear only with the entity's first persona.
4. Officer completes Persona verification decision (IDR-F083): "Approve", "Ask for clarification" (remarks, documents) or "Reject" (reason, remarks).
5. Approve sets Verified; clarification sets "Clarification asked"; Reject sets Rejected. Participant notified by bell, e-mail, SMS; decision audited.
6. (J-IDR-044) Officer opens Operations > Profiles > "Profile update review queue" and an update showing old and new values side by side.
7. Officer completes Profile update decision (IDR-F084): Approve publishes; Ask for clarification holds the change; Reject (reason, remarks) keeps the old value.

**Alternative and exception flows.**
- Individuals pass automatic verification; only failed checks reach DPIIT.
- A field not on the review list publishes immediately.
- A second change to a field under review is blocked; other fields stay editable.
- Turnaround exceeded (7 days per level persona, 5 days field change): reminders only, no automatic decision (DEC-IDR-114).

**Business rules and validations.**
- **BR-19-01** Admin sign-in requires two-factor verification.
- **BR-19-02** Queue holds every organisation persona submission and only individuals with failed automatic checks.
- **BR-19-03** Organisation personas are verified one at a time; entity items are verified once, with the first persona.
- **BR-19-04** Persona statuses: Under DPIIT review, Clarification asked, Verified, Rejected.
- **BR-19-05** Reject needs a reason from the reason master plus remarks; Ask for clarification needs remarks and documents requested.
- **BR-19-06** One workflow level by default; turnaround 7 days (persona), 5 days (field change); timeout sends reminders only.
- **BR-19-07** Review list fixed in R1 (DEC-IDR-062): Brand name(s), Website / blog (https), General contact e-mail ID; none for individuals; shown read only in IDR-F085.
- **BR-19-08** A field under review cannot be changed again; other fields stay editable.
- **BR-19-09** Approve publishes the new value; Reject keeps the old; clarification holds the change.
- **BR-19-12** Each decision audits officer, date and time, decision, reason, remarks.

**Changes from today's Startup India Hub (SIH).**
- One verification queue with counts and filters - admin design principle, Prashant, 13 Nov 2026
- Check results shown; "Ask for clarification" added - RFP §8.6.1, p.73
- Individuals verified automatically; failed checks only to DPIIT - Decided 4 Nov 2026 (Q5); 11 Nov 2026 (Navneet)
- Admin log-in with two-factor verification - RFP §8.15.1 req 2, p.103
- Only review-list fields moderated; only the field under review blocked - Prashant, 20 Nov 2026; DEC-IDR-062; IDR-OP-53 closed - RFP §8.6.2, p.75

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0110 | Entities and users verified through multi-level workflow approval. | Partial · one level in R1 | J-IDR-043 |
| RTM-0112 | DPIIT approves or rejects registrations with remarks; onboarding decisions audited. | Full | J-IDR-043 |
| RTM-0117 | Onboarding is verified, auditable, secure, with suitable roles. | Partial · auditable onboarding | J-IDR-043 |
| RTM-0150 | Organisations get automatic checks then one DPIIT review; individuals only on failed checks (DEC-IDR-085). | Full | J-IDR-043 |
| RTM-0154 | Registration workflow, documents and checks per persona fixed in R1. | Partial · checks fixed | J-IDR-043 |
| RTM-0159 | Queue holds all organisations plus individuals with failed checks. | Full | J-IDR-043 |
| RTM-0384 | Admins award one-time 'SIH Verified' badge to enabler profiles. | Partial · badge from verified persona (DEC-IDR-036) | J-IDR-043 |
| RTM-0146 | Sensitive profile field list fixed in code. | Partial | J-IDR-044 |
| RTM-0157 | Verified-field changes reviewed on workflow service, one level (DEC-IDR-090); list fixed in R1. | Partial · one review step | J-IDR-044 |
| RTM-0175 | DPIIT verifies updated profile data via configurable workflow review. | Full | J-IDR-044 |

**Open points and notes.**
- DEC-IDR-062: review list fixed in R1, configurable once builders arrive.
- DEC-IDR-085 / 090 / 092: pre-built workflows, one level; Super Admin sets levels (RFP §8.6.1 p.73; §8.6.2 p.75; §8.8.3 p.90).

### UJ-IDR-20 · Decide recognition change requests, regenerate certificates, correct CIN, cancel

| Item | Detail |
|---|---|
| Actor | Recognition Reviewer raises, Recognition Approver applies DPIIT actions (DEC-IDR-008); startup raises requests |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-046 Update recognised startup details and regenerate the certificate |
| Prototype | Screen: Change requests; record actions build status Not stated |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | MCA21; NSWS |
| Source | https://prototype.bhaskardev.in/docs/n/d46b585a-e8a2-5394-8ea9-8a92f038e09b |

**Objective.** DPIIT decides startups' requests to change recognised details or cancel, and can act directly. Approved changes regenerate the certificate under the same DPIIT number; cancellation cascades to 80-IAC and Section 56 records.

**Trigger and pre-conditions.**
- Startup requests name, PAN, CIN / LLPIN (entity conversion), entity type change or cancellation.
- Cancellation needs status Approved.

**Main flow.**
1. Officer opens Operations > Startup Recognition > "Change requests"; counts, filters, search by DPIIT number, CIN or name.
2. Officer opens a request: current and proposed values, documents, latest MCA data.
3. Change request decision (IDR-F088): "Approve", "Ask for clarification" or "Reject" (reason, remarks); startup notified by bell, e-mail, SMS.
4. Approval updates details, regenerates the certificate under the same DPIIT number, supersedes the old one, informs NSWS and lockers.
5. Direct name change: "Regenerate certificate" opens Regenerate COR (IDR-F089); enter new name and "Submit".
6. "Update incorporation number" (IDR-F124): enter new CIN (LLPIN for LLP) and remarks, "Submit"; certificate regenerated.
7. "Cancel recognition" (IDR-F090): choose COR, COE or both, reason, effective date; cancellation notice generated; from that date status shows Cancelled; NSWS and startup notified.
8. Every action is audited and shown in History.

**Alternative and exception flows.**
- New CIN / LLPIN not on MCA or held by another entity: refused; remap first (UJ-IDR-29).
- DIPP-only recognition receives a DPIIT number; DIPP number stays valid.
- Cancelling only 80-IAC eligibility leaves Section 56 unchanged.
- Turnaround exceeded (14 days per level): reminders only (DEC-IDR-114).

**Business rules and validations.**
- **BR-20-01** Industry, sector, stage, state are edited by the startup, not requested (DEC-IDR-078, DEC-IDR-053).
- **BR-20-02** Request types: name, PAN, CIN / LLPIN, entity type, cancellation.
- **BR-20-03** Regenerated certificate keeps the DPIIT number; old one superseded, its QR / number leads to the new.
- **BR-20-04** A name entered by DPIIT must match the latest MCA data.
- **BR-20-05** New CIN / LLPIN must exist on MCA and not belong to another entity; audit keeps old and new.
- **BR-20-07** Cancellation needs scope, reason, effective date today or later.
- **BR-20-08** Cancelling recognition cancels the 80-IAC certificate, rejects in-process 80-IAC applications and cancels Section 56 declarations (DEC-IDR-072).

**Changes from today's Startup India Hub (SIH).**
- Online change requests reach a DPIIT queue (today e-mail) - Decided 11 Nov 2026 (Navneet)
- Industry, sector, stage, state via Update details - DEC-IDR-078, DEC-IDR-053
- Same DPIIT number kept; old certificate superseded - Decided 13 Nov 2026 (Navneet; SRS v0.9 CH-12); IDR-OP-20, Prashant, 20 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0843 | DPIIT cancels a recognition with a reason; dependent 80-IAC and Section 56 certificates cancelled. | Full | Not stated |
| RTM-0844 | DPIIT regenerates certificate with changed name, same number; updates incorporation number. | Full | Not stated |
| RTM-0189 | Each approved entity gets a unique recognition ID. | Partial · same number kept | J-IDR-046 |
| RTM-0195 | Certificate generated upon approval. | Partial · regenerated | J-IDR-046 |

**Open points and notes.**
- IDR-OP-20: DPIIT number for all; DIPP number stays valid.
- Conflict: this page says NSWS is notified of cancellation; UJ-IDR-33 (DEC-IDR-113) says Cancelled is not sent; to reconcile.

### UJ-IDR-21 · Suspend, revoke or re-enable users; create a Government Body account

| Item | Detail |
|---|---|
| Actor | DPIIT admin (Super Admin, DEC-IDR-092) |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-031 Create a Government Body account and publish its profile; J-IDR-032 Suspend (disable), revoke or re-enable user access |
| Prototype | Built - screens: Create Government Body; Suspend, revoke or re-enable access |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/57a09f3f-9c28-5c93-8ee1-a66ee1347943 |

**Objective.** DPIIT creates a Government Body account with administrator after a duplicate check, and manages user access (suspend, revoke, re-enable) with reasons. Inactive accounts are disabled automatically.

**Trigger and pre-conditions.**
- Admin with permission creates a ministry, department, state or local body account.
- Admin finds a user or entity in the registry to change access.
- Inactivity-disabled user raises an enable request.

**Main flow.**
1. (J-IDR-031) Operations > Entities and Users > "Create Government Body"; fill IDR-F070: authorised person, designation, official e-mail, mobile, persona details; no PAN.
2. Duplicate check on e-mail, mobile, body name; on a match nothing is created.
3. "Create and publish": entity, Entity Administrator, BHASKAR ID created; mobile marked "DPIIT admin attested"; profile published without verification queue.
4. One-time activation link e-mailed; "Resend activation link" on the entity record; Government Body logs in with password and OTP.
5. (J-IDR-032) Registry > record > tab "Access": "Suspend", "Revoke" or "Re-enable" (IDR-F071) with reason and remarks.
6. Sessions end at once; login shows the reason; user notified by e-mail and SMS; suspending an entity blocks all its users.
7. "Re-enable" for Suspended or Disabled-for-inactivity accounts; enable requests arrive as Vision helpdesk tickets (VH-...).
8. Nightly job disables inactive accounts after a warning e-mail; every action is audited in the Access tab.

**Alternative and exception flows.**
- Link expired or not received: resend; old link stops working.
- Revoke asks a second confirmation; revoked accounts are never re-enabled.
- Suspension with auto-enable date: daily job re-enables and notifies.

**Business rules and validations.**
- **BR-21-01** Only the Super Admin creates a Government Body account (DEC-IDR-092).
- **BR-21-02** Duplicate check covers e-mail, mobile and body name.
- **BR-21-03** Government Body persona only; no other persona can be added (DPIIT reply #9).
- **BR-21-05** Reason from master (policy violation, security concern, other) plus remarks.
- **BR-21-06** Suspension has optional auto-enable date after today (DEC-IDR-070); otherwise lasts until re-enabled.
- **BR-21-07** Revoke is a soft delete, never restored; e-mail, mobile, PAN stay blocked; after Delete they can register again.
- **BR-21-08** Login messages: "Account suspended, contact the helpdesk"; "This account is closed and cannot be used" (MSG-IDR-208).
- **BR-21-09** Enable requests come only from accounts disabled for inactivity.
- **BR-21-10** Inactivity days and warning days are set in Platform settings (IDR); status "Disabled for inactivity".

**Changes from today's Startup India Hub (SIH).**
- Full account with Entity Administrator (today profile only, SIH-FR-15-006) - Decided 11 Nov 2026 (Navneet); DEC-IDR-074
- Duplicate check; one-time link; separate permission - Decided 11 Nov 2026 (Navneet)
- Revoke added - Decided 11-12 Nov 2026 (Navneet); Prashant, 14 Nov 2026 (X-NP-20)
- No suspension end date required (today optional, SIH-FR-14-071) - Decided 12 Nov 2026
- Inactivity disabling - RFP §8.6.1, p.74
- Enable requests as Vision tickets - Prashant, 19 Nov 2026 (IDR-OP-46)

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0106 | Entity nominates a primary user as Entity Administrator. | Partial · created by DPIIT | J-IDR-031 |
| RTM-0692 | Persona fields use masters; Government Bodies pick ministry then department. | Partial · ministry and department masters | J-IDR-031 |
| RTM-0845 | DPIIT admin creates a Government Body account and publishes its profile, as today. | Full | J-IDR-031 |
| RTM-0115 | DPIIT revokes or suspends access for violation, inactivity or security. | Full | J-IDR-032 |
| RTM-0131 | DPIIT administers account lifecycle: suspend, auto-enable, revoke, re-enable, delete, inactivity; helpdesk ticket for re-enabling. | Full | J-IDR-032 |

**Open points and notes.**
- Default inactivity and warning days: referenced as an open question; values Not stated.

### UJ-IDR-28 · Find an entity or user and open its record

| Item | Detail |
|---|---|
| Actor | DPIIT admin (Super Admin only, DEC-IDR-092) |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-033 Search the Entity and User Registry; J-IDR-034 View an entity's full record |
| Prototype | Built - screens: Entity and User Registry; Entity record |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/8522e06e-065a-5103-8d88-f109b99f78fd |

**Objective.** Admin finds any entity or user from one search box, filters with counts, exports or tags rows, and opens a tabbed entity record from which all entity actions are taken.

**Trigger and pre-conditions.**
- Admin opens Operations > "Entities and Users".
- Record also opens from a queue or by typing a BHASKAR ID in the header search.

**Main flow.**
1. Registry opens with status counts; choose tab "Entities" or "Users".
2. Search by BHASKAR ID, name, e-mail, mobile, CIN / LLPIN, PAN or DPIIT number; results after 3 characters.
3. Narrow with Registry search (IDR-F073) filters: persona, entity type, verification status, account status, state, tag, registered between; sort columns.
4. Click a row to open the record; going back keeps search and filters.
5. List actions: "Export" (Excel or CSV), "Add tag", "Suspend" on one entity at a time; every export is audited.
6. Record header (IDR-F074): name, BHASKAR ID, status badges, Entity Administrator, how created; buttons "Edit details", "Change Entity Administrator", "Suspend" / "Revoke" / "Re-enable", "Close as duplicate", "Delete", "Add tag".
7. Tabs: Overview, Personas and verification, Recognition, Users, Documents, Tags, History.
8. Opening a record is audited; no data changes.

**Alternative and exception flows.**
- No match: "No entity or user found" with link to search the other tab.
- Revoked, deleted or closed-duplicate entity: read only with banner; only view and export remain.

**Business rules and validations.**
- **BR-28-01** Only the Super Admin opens the Registry (DEC-IDR-092).
- **BR-28-03** No bulk suspend (DEC-IDR-073); suspend one entity at a time.
- **BR-28-04** Contact data masked in reports and exports unless role needs it (DEC-IDR-091, DEC-IDR-094).
- **BR-28-05** Export audit logs admin, filters, row count, time.
- **BR-28-07** Closed duplicate shows status Deleted with reason "Duplicate of <BHASKAR ID>".
- **BR-28-08** "Invite user" and merging are not in R1.

**Changes from today's Startup India Hub (SIH).**
- One registry search replaces separate lists - RFP §8.6.1, p.74
- Filters with counts - RFP §8.15.6 req 8, p.105
- Bulk tagging - Decided 12 Nov 2026 (Navneet)
- Export of selected rows (new)
- One tabbed entity record; actions from the record - Prashant, 13 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0118 | Central Entity and User Registry is master record of participants, roles, verification, hierarchy. | Full (J-IDR-033); Partial (J-IDR-034) | J-IDR-033; J-IDR-034 |
| RTM-0119 | Unique Entity ID per entity and User ID per user. | Partial · searchable IDs | J-IDR-033 |

**Open points and notes.**

### UJ-IDR-29 · Act on an entity: correct details, users, administrator, duplicate, CIN remap, delete

| Item | Detail |
|---|---|
| Actor | DPIIT admin (Super Admin, DEC-IDR-092) |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-035 Correct an entity's details on its behalf; J-IDR-036 Manage an entity's users; J-IDR-037 Change the Entity Administrator; J-IDR-038 Add a user on its behalf or resend an invitation (Not in R1); J-IDR-041 Close a duplicate entity; J-IDR-042 Delete a user or entity account; J-IDR-047 Correct a recognition-to-account mapping |
| Prototype | Partly built - J-IDR-038 not built (option shows Coming soon); screens: Close duplicate entity, Link DPIIT number, Edit details on behalf, Change Entity Administrator, Entity user action, Delete account |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | None (MCA data used for CIN remap) |
| Source | https://prototype.bhaskardev.in/docs/n/d380f9f8-0b95-540b-90ef-708e44fc156c |

**Objective.** From an entity record, DPIIT corrects details, manages users and the Entity Administrator, closes duplicates, soft deletes accounts and fixes DPIIT-number and CIN mappings, always with a reason, notice and history.

**Trigger and pre-conditions.**
- Helpdesk ticket or written request from the entity or participant.
- Admin is Super Admin (DEC-IDR-092) on the entity or user record.
- Administrator change needs a letter from an authorised signatory.

**Main flow.**
1. Edit details (J-IDR-035): "Edit details"; MCA-fetched and recognised values locked; fill IDR-F075 (reason, reference, remarks); "Save" applies at once; Entity Administrator notified.
2. Users (J-IDR-036): tab "Users"; "Deactivate in this entity", "Reactivate" or "End membership" with reason (IDR-F076); user and Entity Administrator notified.
3. Change administrator (J-IDR-037): "Change Entity Administrator"; pick active user, join requester or "Invite a new person"; set current administrator's fate; upload letter; "Confirm".
4. Close duplicate (J-IDR-041): filter "Possible duplicates", "Compare" two entities, choose the duplicate, reason; "Close duplicate"; type BHASKAR ID to confirm.
5. Duplicate becomes Deleted, reason "Duplicate of <kept BHASKAR ID>"; both Entity Administrators and closed entity's users notified.
6. Delete (J-IDR-042): impact panel; fill IDR-F082; "Delete"; type BHASKAR ID; account Deleted, sessions end, user notified.
7. Link DPIIT number (J-IDR-047): "Link DPIIT number" (IDR-F091); checks; choose role; user joins the recognised entity; empty own entity discarded.
8. Remap CIN: "Remap CIN" (IDR-F092) names target entity, reason, ticket; "Confirm" moves CIN, MCA data, recognition; both administrators notified.

**Alternative and exception flows.**
- Validation failure on edit: error on field; nothing saved. Pending change to the same field: warning links to it.
- Entity Administrator row: actions disabled, "Change the Entity Administrator first"; suspended, revoked or deleted chosen person: not allowed.
- Invited administrator: current one stays until acceptance; on expiry admin restarts.
- Closing blocked if entity holds active DPIIT recognition; deletion blocked for active recognition, applications in progress, or only Entity Administrator of an entity with other users.
- Link refused if user belongs to another entity, recognition not Approved, or a check fails.
- Remap blocked if target holds another CIN / LLPIN or name mismatches MCA.

**Business rules and validations.**
- **BR-29-01** Every action needs a reason; ticket reference mandatory for a participant's delete request.
- **BR-29-02** Edit applies at once, one officer; MCA-fetched and recognised fields locked.
- **BR-29-03** Deactivate keeps roles; Reactivate restores them; End membership is soft deleted and closes the user's account (DEC-IDR-101).
- **BR-29-04** The entity keeps at least one active Entity Administrator (DEC-IDR-066).
- **BR-29-05** Former administrator gets default role Viewer or is deactivated (DEC-IDR-075).
- **BR-29-06** Duplicate closed by soft delete, never restored; merge not in R1; confirmed by typing the BHASKAR ID.
- **BR-29-07** Closing blocked when entity holds an active DPIIT recognition.
- **BR-29-08** Deleted account: sign-in blocked, hidden from search, partner APIs, public pages; e-mail, mobile, PAN can re-register; PAN or CIN on another active entity cannot.
- **BR-29-09** Deletion blocked while applications are in progress (DEC-IDR-101).
- **BR-29-10** Link DPIIT number needs an Approved recognition; user must not already belong to another entity (IDR-OP-126).
- **BR-29-11** Remap needs target without another CIN and name matching MCA; recognition moves with CIN.
- **BR-29-12** Administrator change needs letter, ticket reference, remarks; warning if current administrator still reachable.

**Changes from today's Startup India Hub (SIH).**
- DPIIT edits general profile details with reason (today recognition data only, SIH-FR-16-051) - RFP §8.6.1, p.74
- Entity user management and Entity Administrator change (new) - RFP §8.6.1, pp.73-74; decision 10 Nov 2026
- Duplicate closed by soft delete; merge later - Prashant, 13 Nov 2026; IDR-OP-47, 20 Nov 2026
- Soft delete replaces removal; impact panel - Prashant, 13 Nov 2026; IDR-OP-48 closed; RFP §8.15.10 req 2 and 4, p.107
- DPIIT-number mapping and CIN remap in one journey; option A - Prashant, 14 Nov 2026 (X-NP-27) - RFP §8.15.7 req 1, p.106

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0118 | Central Entity and User Registry is master record of participants, roles, verification, hierarchy. | Partial · corrected by DPIIT (J-IDR-035); duplicate-free (J-IDR-041) | J-IDR-035; J-IDR-041 |
| RTM-0108 | Verified entities manage and deactivate additional users. | Partial | J-IDR-036 |
| RTM-0139 | No in-product escalation if administrator unavailable; helpdesk ticket, DPIIT changes administrator. | Full | J-IDR-037 |
| RTM-0131 | DPIIT administers account lifecycle: suspend, revoke, re-enable, delete, inactivity disabling. | Partial · Delete by DPIIT | J-IDR-042 |
| RTM-0166 | DPIIT moves a CIN and its recognition between accounts (CIN remap), as today. | Full | J-IDR-047 |

**Open points and notes.**
- J-IDR-038 not in R1; resending invitations on behalf not in R1.

### UJ-IDR-30 · Help a user with access: sessions, unlock, reset link, activation

| Item | Detail |
|---|---|
| Actor | DPIIT admin; Super Admin for reset, unlock, activation |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-039 View a user's record and sessions; J-IDR-040 Reset a participant's password or unlock an account |
| Prototype | Built - screens: Reset password or unlock; User record |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/5b154c41-9e0c-574f-a6e5-ff6819c8b79e |

**Objective.** One user record page shows entities, roles, sign-in history, sessions and actions; admin ends sessions, and a Super Admin sends a reset link, unlocks a login ID or resends activation, all audited with the user notified.

**Trigger and pre-conditions.**
- Helpdesk ticket or admin need to inspect a user.
- Reset, unlock and activation need the Super Admin (DEC-IDR-092).

**Main flow.**
1. Open the user record from the Registry, an entity's Users tab, a queue or ticket link; header shows sign-in method and last log-in.
2. Tabs: "Entities and roles", "Sign-in and sessions" (device, IP, started, last active; results success, wrong password, wrong OTP, locked), "History" (filter, export).
3. "End session" or "End all sessions" (IDR-F079); user signed out on next request and e-mailed.
4. "Reset password or unlock"; choose "Send password reset link", "Unlock login ID" or "Resend activation e-mail" (IDR-F080) with reason and ticket reference.
5. Click "Confirm"; re-enter own password (asked again if last confirmation older than 10 minutes).
6. Link goes to the registered e-mail; sessions end when the password is set; user notified by e-mail and SMS; audit entry written.

**Alternative and exception flows.**
- No active session: End sessions button disabled.
- Google-only user: reset link not offered.
- Suspended, revoked or deleted account: no action offered; use "Re-enable".
- Login ID not locked or account activated: unlock or resend disabled.
- Wrong own password: error; admin lock-out rule applies.

**Business rules and validations.**
- **BR-30-01** Reset, unlock, resend shown only to a Super Admin.
- **BR-30-02** Own password re-entered; asked again after 10 minutes.
- **BR-30-03** Reset is a one-time link to the registered e-mail, never a default password.
- **BR-30-04** All user sessions end when the new password is set.
- **BR-30-05** Unlock ends the 30-minute lock (after 3 wrong OTP or password attempts) at once.
- **BR-30-06** Resend sends a new activation link; the earlier one stops working.

**Changes from today's Startup India Hub (SIH).**
- One user record page replaces e-mail look-up - RFP §8.6.1, p.74; Prashant, 13 Nov 2026
- New tabs and history export - RFP §8.15.7 req 1 and 4, p.106
- Reset by one-time link; unlock and activation resend are new

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0838 | DPIIT resets password by reset link; no default password. | Full | Not stated |
| RTM-0118 | Central Entity and User Registry is master record. | Partial · user record | J-IDR-039 |
| RTM-0131 | DPIIT administers account lifecycle incl. inactivity; helpdesk re-enable. | Partial · unlock and activation | J-IDR-040 |
| RTM-0657 | Multiple password recovery options offered. | Partial | J-IDR-040 |

**Open points and notes.**
- Not stated.

### UJ-IDR-32 · Tag startups and users with NSA, ministry, corporate and international tags

| Item | Detail |
|---|---|
| Actor | DPIIT admin |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-052 Create tags and tag profiles |
| Prototype | Built (screen: Beneficiary Tags) |
| Existing portal | Modified · In SIH today: Partly (four fixed tags) |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/c1b50c09-c2cb-5741-9357-38b7bb076830 |

**Objective.** An admin creates tag types and assigns them to users or entities, singly or in bulk, with programme or event and year. Tags feed admin views, report filters and exports and are never hard-deleted.

**Trigger and pre-conditions.**
- DPIIT admin opens Operations > Beneficiary Tags > "Tags".
- Starting tag types NSA, International engagement, Ministry, Corporate are migrated with their data.

**Main flow.**
1. Open the list of tag types.
2. "Create tag": name, details held (programme or event, year, country/ministry/corporate), active; "Save".
3. Assign: search and select users or entities (or upload a list), choose tag, programme or event and year; "Save".
4. Remove a tag from an entity (Tags tab, with remarks) or make a tag type inactive.
5. Tags show on the entity, in report filters and exports; changes go to tag history and audit log.

**Alternative and exception flows.**
- Second National Startup Awards Winner tag for one startup is refused (MSG-IDR-425); Finalist of another year is allowed.
- Inactive tag type: no new assignments; existing tags and history stay.
- Rule-based automatic tags: pending decision (IDR-OP-76).

**Business rules and validations.**
- **BR-32-01** A startup holds the National Startup Awards Winner tag only once (DEC-IDR-077).
- **BR-32-02** Tags are never hard-deleted; inactive tag types keep earlier assignments and history.
- **BR-32-03** Tag removal from an entity needs remarks.
- **BR-32-04** Every tag change is written to tag history and the audit log; no notification is sent.

**Changes from today's Startup India Hub (SIH).**
- DPIIT can create new tag types (today four fixed) - Decided 12 Nov 2026, IDR review row 30, Navneet; DPIIT reply #11 / Q-CLR-11.
- Bulk tagging by list upload - Decided 12 Nov 2026, Navneet.
- Tag history kept, tags made inactive not deleted - 12 Nov 2026; soft-delete rule X-PJ-11 (Prashant with Navneet, 11 Nov 2026).

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0197 | DPIIT assigns beneficiary tags to startups | Full | J-IDR-052 |
| RTM-0282 | NSA Winner/Finalist tags by year, bulk upload, confirmed removal | Full | J-IDR-052 |
| RTM-0315 | Admins create badges, assign or remove in bulk by e-mail | Partial | J-IDR-052 |
| RTM-0383 | Users see badge definitions on profiles | Partial | J-IDR-052 |
| RTM-0384 | One-time 'SIH Verified' badge for Incubator, Accelerator, Service Provider | Partial | J-IDR-052 |
| RTM-0693 | Tag masters served read-only, locale-aware; CMS and platform consistent | Partial | J-IDR-052 |

**Open points and notes.**
- IDR-OP-76: rule-based tags (by persona, completeness, activity), possibly for rating, await Prashant.

### UJ-IDR-33 · Resolve NSWS intake exceptions and failed outbound messages

| Item | Detail |
|---|---|
| Actor | Recognition Reviewer (Super Admin can also act) |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-074 NSWS outbound with retries |
| Prototype | Built (screen: Failed outbound messages) |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | NSWS |
| Source | https://prototype.bhaskardev.in/docs/n/d9a08e1c-d608-5737-b3e6-d956662fb667 |

**Objective.** BHASKAR sends NSWS the acknowledgement, status changes, clarifications, DPIIT number, certificate and regenerated certificate for NSWS-filed applications. Failed messages are retried, then listed for a Recognition Reviewer to re-send.

**Trigger and pre-conditions.**
- Application taken in from NSWS (acknowledgement).
- Status received, Incomplete, approved or rejected; certificate generated or regenerated.
- Archived, Expired, Cancelled are not sent (DEC-IDR-113).

**Main flow.**
1. Recognition > "NSWS intake exceptions": tabs "Intake exceptions" and "Failed outbound messages" with counts.
2. Intake exception (applicant e-mail is login of a user of an entity in use, no entity match; DEC-IDR-098): choose "Match to an existing entity" or "Create a new entity", then "Retry".
3. Application is created and goes to the review queue; each retry is audited.
4. Failed message (not accepted after last retry): fix cause, click "Re-send".
5. Result: exception Resolved or message Sent; audit entry with officer, date, result.

**Alternative and exception flows.**
- A later message of the same application waits until the earlier one is accepted.
- Other DPIIT roles cannot resolve exceptions or re-send (DEC-IDR-112).

**Business rules and validations.**
- **BR-33-01** Retries after 1, 5, 15 and 60 minutes, then hourly for 24 hours (DEC-IDR-098).
- **BR-33-02** Messages for one application go in event order.
- **BR-33-03** NSWS application ID is the key, so re-sends create no duplicate record.
- **BR-33-04** Only Recognition Reviewer or Super Admin resolves/re-sends (DEC-IDR-112).
- **BR-33-05** NSWS error codes are stored and shown in the failed-message list.
- **BR-33-06** Daily report of statuses NSWS has not accepted goes to recognition officers.

**Changes from today's Startup India Hub (SIH).**
- Statuses as today; archive, expiry, cancellation not sent - Decided 19 Nov 2026, Prashant (NSWS contract unchanged).
- Failed messages retried with back-off and listed for admin re-send (today resent ~5 times, no list).
- New daily report of statuses NSWS did not accept.

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0182 | Startups track status, get stage alerts, download certificate | Partial | J-IDR-074 |
| RTM-0585 | BHASKAR connects with NSWS | Partial | J-IDR-074 |
| RTM-0586 | Startups apply for recognition and incentives from NSWS | Partial | J-IDR-074 |
| RTM-0587 | NSWS applications reach BHASKAR; startup gets acknowledgement | Partial | J-IDR-074 |
| RTM-0588 | Startups see status and outcome on NSWS | Full | J-IDR-074 |
| RTM-0732 | Status shown on NSWS and BHASKAR from one record | Partial | J-IDR-074 |

**Open points and notes.**
- NSWS spec v2.3 version to confirm with NSWS; field and error-code mapping in the LLD.
- Source: RFP §8.12.3, p.100; integrations check 12-13 Nov (I-1).

### UJ-IDR-35 · Apply for and decide state startup recognition (Goa, Uttar Pradesh)

| Item | Detail |
|---|---|
| Actor | Startup or Incubator user (apply); State Recognition Officer (decide) |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-106 Apply for state startup recognition; J-IDR-107 Decide state startup recognition applications |
| Prototype | Built (State recognition queue, own state only; State recognition) |
| Existing portal | Existing · In SIH today: Yes |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/939510e7-3f52-5d55-8eef-bcbebef0700f |

**Objective.** A startup or incubator in a participating state applies for state recognition. State administrators decide applications in the admin portal.

**Trigger and pre-conditions.**
- Logged-in user with Startup or Incubator persona, registered office in Goa or Uttar Pradesh.
- Once per log-in: 'Are you already recognised by your state government?' (Yes / No / Apply now).
- Officer: named user of the State's department, created by its Department Admin (DEC-IDR-088, 089, 095).

**Main flow.**
1. Home > State recognition > 'Apply for <State> startup recognition' (or incubator); server checks eligibility.
2. Form opens as accordion sections, pre-filled from profile (entity type, name, CIN/LLPIN, dates, DPIIT number).
3. 'Save and continue' validates and saves a Drafted draft; returns at last saved section.
4. Upload documents, tick declaration, 'Submit': status Pending, applicant and State Recognition Officers notified; workflow "State recognition" starts (DEC-IDR-139).
5. Officer (e-mail, password, OTP) opens State recognition queue: tabs All, Drafted, Pending, Accepted, Incomplete, Rejected with counts and search.
6. Officer opens Pending application and decides: Accept, Reject, or Mark incomplete.
7. Bulk: Accept selected, Reject selected or Mark incomplete; summary shows successes. Download CSV by status.
8. Every decision audited (user, time, application, old/new status, comment).

**Alternative and exception flows.**
- Not Startup/Incubator: 'State recognition is available to startups and incubators only'.
- State mismatch: 'This form is for entities registered in <State>'.
- Existing Pending, Accepted or Rejected application opens read-only.
- CIN/LLPIN not in MCA: 'Please enter a valid CIN or LLPIN'.
- Already decided: 'This application has already been decided'.

**Business rules and validations.**
- **BR-35-01** Eligibility is checked on the server: persona and registered state.
- **BR-35-02** Reject and Mark incomplete require a comment.
- **BR-35-03** Accept assigns the next state recognition number per state and type (format to confirm); status Accepted.
- **BR-35-04** Incomplete reopens form editable; applicant resubmits. Rejected/Accepted forms are read-only.
- **BR-35-05** Workflow: one level, State's officers, 14 days, daily reminder, no auto-action on timeout (DEC-IDR-139).
- **BR-35-06** If DPIIT adds a level, Accept forwards to the next level; stays Pending (DEC-IDR-085).

**Changes from today's Startup India Hub (SIH).**
- No change; editable until submitted and again when Incomplete - Decided 20 Nov 2026, Prashant.
- No change; admin log-in through BHASKAR.

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0595 | Once-per-login prompt; sectioned state application with drafts, status | Full | J-IDR-106 |
| RTM-0598 | State portal fetches agreed recognition subset by DIPP/DPIIT number | Partial | J-IDR-106 |
| RTM-0597 | State admins list, view, accept (bulk), reject, mark incomplete | Full | J-IDR-107 |

**Open points and notes.**
- Whether a rejected applicant may reapply for the same state: open question.

### UJ-IDR-36 · Dashboards, recognition reports, exports and audit trail

| Item | Detail |
|---|---|
| Actor | DPIIT admin; Super Admin or admin with audit permission |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-051 Monitor registration volumes and verification timelines; J-IDR-053 Recognition reports and exports for policy makers; J-IDR-054 Search the audit trail |
| Prototype | Built (Registration dashboards; Recognition; Audit of entity or user) |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | None |
| Source | https://prototype.bhaskardev.in/docs/n/3fad1186-45d4-5a50-a2e4-a1c58fb0a1e6 |

**Objective.** Admins monitor registration, onboarding and verification dashboards, recognition trends and standard reports with Excel/CSV downloads. Authorised users search and export the audit trail.

**Trigger and pre-conditions.**
- Home > Dashboard > "Registration dashboards"; Insights > Reports and Analytics > "Recognition"; Insights > "Audit trail".
- Audit trail: Super Admin, or Department Admin for own department (DEC-IDR-091); or History tab of a record.

**Main flow.**
1. Filter dashboards: date range, persona, entity type, state, status, use case; view depends on role.
2. Tiles: users onboarded, profile completion brackets, personas added, verification per use case, approval metrics; click tile, "Download (Excel)".
3. Recognition counters and monthly trend charts (state/district, sector, stage, entity type, founders' gender, DeepTech); figure opens filtered Recognition > Applications.
4. Standard reports (CBDT, incomplete, SUI monthly, job creation etc.): fill Recognition report, "Generate"; download Excel or CSV.
5. Configure brackets and "Target verification time" in Platform Admin > Platform Settings > "Dashboards" (Super Admin, DEC-IDR-092).
6. Audit search: period, actor, target, module, event type, result, IP; click row for full event.
7. "Audit report": Summary or Detailed; export PDF, Excel or CSV.

**Alternative and exception flows.**
- CBDT report without dates: "Start and end date are required".
- No records: "No records for the chosen filters"; no events: "No audit events for the chosen filters".
- Large report (SUI over 6 months, huge audit result): background; bell and e-mail; kept in "Report history".
- Limited role: contact details and PAN columns left out.

**Business rules and validations.**
- **BR-36-01** Default completion brackets: 0-25%, 26-50%, 51-75%, 76-99%, 100%.
- **BR-36-02** Brackets and target verification time set per use case by Super Admin only.
- **BR-36-03** Previous three months of SUI and monthly details reports are ready to download.
- **BR-36-05** Audit entries cannot be edited or deleted.
- **BR-36-06** Viewing and exporting audit logs is itself audited.

**Changes from today's Startup India Hub (SIH).**
- Completion brackets, verification turnaround per use case, DPIIT-configurable - RFP §8.6.1, p.74; Decided 12 Nov 2026, row 26, Navneet.
- New trend charts with drill-down - RFP §8.6.3, p.76.
- Background large reports, report history; restricted columns for limited roles.
- More audit filters; PDF/Excel/CSV reports - RFP §8.15.7 req 4-6, p.106.
- Audit viewing/export logged - RFP §8.15.7 req 1, 3; History tab entry - Prashant, 13 Nov 2026.

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0837 | Dashboard shows applications by status, daily counts; summary downloads | Full | Not stated |
| RTM-0114 | Dashboards show registrations, verification timelines, approval metrics | Full | J-IDR-051 |
| RTM-0192 | Recognition trends by region, sector, stage, founder gender | Full | J-IDR-053 |
| RTM-0196 | Recognition reports and exports for DPIIT, as today | Full | J-IDR-053 |
| RTM-0683 | Downloadable reports by type and date range | Partial | J-IDR-053 |
| RTM-0117 | Verified, auditable, secure onboarding with roles | Partial | J-IDR-054 |
| RTM-0660 | Audit logs capture all events by users, admins, systems | Partial | J-IDR-054 |
| RTM-0662 | Only authorised personnel access audit logs | Partial | J-IDR-054 |
| RTM-0663 | Search and filter audit logs by several parameters | Partial | J-IDR-054 |
| RTM-0664 | Summary and detailed audit reports | Partial | J-IDR-054 |
| RTM-0665 | Audit reports exportable in standard formats | Partial | J-IDR-054 |
| RTM-0682 | Audit search by user, module, date range, newest first | Partial | J-IDR-054 |

**Open points and notes.**
- Recognition/logo/80-IAC/schemes tile links to [DAT] reports; SIH exports rebuilt as [DAT] reports, mapped to RFP §8.8.14.

### UJ-IDR-23 · Manage departments, admin users, roles and role templates

| Item | Detail |
|---|---|
| Actor | Super Admin; Department Admin; DPIIT admin (own account, templates) |
| Group | DPIIT admin journeys |
| Sub-journeys | J-IDR-029 Administer back-office users and roles; J-IDR-030 Admin's own account; J-IDR-055 Role and permission templates and limits per entity type |
| Prototype | Built (Admin Login Page; Admin Users and Departments; Departments; Entity roles and permissions) |
| Existing portal | Modified · In SIH today: Partly |
| Integrations | CAPTCHA |
| Source | https://prototype.bhaskardev.in/docs/n/89ca35ea-0a7a-5c40-9f52-9cda9f109127 |

**Objective.** Super Admin manages departments, back-office users and roles, with MFA login and audit. DPIIT defines per entity type the roles, default and maximum permissions and user limits that Entity Administrators use.

**Trigger and pre-conditions.**
- Platform Admin > Admin Users and Roles; admin portal sign-in page.
- Department Admin sees own department only.

**Main flow.**
1. "Add admin user": name, official email, mobile, department, one or more roles; "Save"; activation e-mail sent.
2. On a row: change roles, deactivate, reactivate, reset password (one-time link e-mailed); user e-mailed on each change; audited.
3. New department (Super Admin): "Add department" with type, name, short name, ministry, allowed domains, first department admin; "Save".
4. Admin sign-in: official e-mail, password, captcha, "Sign in"; then 6-digit OTP to mobile and e-mail.
5. Forgot password: e-mail OTP, new password; all sessions end; confirmation e-mail.
6. Change password (My account): all sessions end including current; edit own name, designation, mobile (OTP for new mobile); sign out.
7. "Roles and permissions": choose entity type; "Add role"/"Edit" with default and maximum permissions; "Save".
8. Set Entity user limit per organisation persona.

**Alternative and exception flows.**
- Deactivated account: "Your account is not active. Contact the Super Admin".
- Wrong e-mail/password: one general error; repeated failures lock login ID.
- Password expired: new password required after OTP.
- Any failed department check: nothing saved.

**Business rules and validations.**
- **BR-23-01** MFA always on; OTP valid 5 minutes, resend after 30 seconds.
- **BR-23-02** 3 wrong OTPs lock login ID for 30 minutes (CFG-EUP-002).
- **BR-23-03** Last active Super Admin cannot be deactivated.
- **BR-23-04** Only Super Admin gives Super Admin and Department Admin roles; department admins act on own staff, never on Super/Department Admins (DEC-IDR-068).
- **BR-23-05** Only roles of the department's type offered (DEC-IDR-089); no role validity period (DEC-IDR-073).
- **BR-23-06** Department email domains required: gov.in, nic.in or sub-domains (DEC-IDR-122); State/UT: one department per State.
- **BR-23-07** User can hold several roles.
- **BR-23-08** Entity Administrator system role cannot be deleted or made inactive.
- **BR-23-09** Role changes apply to new assignments; "Customised" users keep permissions.
- **BR-23-10** Entity user limit applies to new invitations; entities above limit keep users.

**Changes from today's Startup India Hub (SIH).**
- Time-limited roles later - RFP §8.15.1 req 4, p.103; DEC-IDR-073.
- Mandatory MFA; 3 wrong OTPs lock 30 minutes - RFP §8.15.1 req 2; Prashant 10 Nov 2026; DPIIT reply #8.
- Multiple roles per user; last-Super-Admin check - Decided 12 Nov 2026, row 25, Navneet.
- DPIIT defines per-type roles, permissions, user limits - RFP §8.6.1, p.73; Decided 11 Nov 2026, row 23; replies #14, #15.
- Entity Administrator undeletable - Prashant, 13 Nov 2026.

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 25 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0130 | Super Admins create admin users, assign roles | Full | J-IDR-029 |
| RTM-0156 | Super Admin creates department admins; official e-mail, activation link, OTP reset, MFA | Partial | J-IDR-029; J-IDR-030 |
| RTM-0607 | DPIIT defines password policies | Partial | J-IDR-029 |
| RTM-0610 | DPIIT manages roles, privileges and mapping | Partial | J-IDR-029; J-IDR-055 |
| RTM-0128 | Admins sign in with password and second factor | Full | J-IDR-030 |
| RTM-0129 | Admins view and maintain own profile | Full | J-IDR-030 |
| RTM-0113 | DPIIT manages role and permission templates per entity type | Full | J-IDR-055 |
| RTM-0152 | Entity Administrator may only remove permissions from defaults | Partial | J-IDR-055 |

**Open points and notes.**
- Default roles are proposed for R1 (Entity Administrator, Applicant / Programme officer, Contributor, Viewer, Evaluator, Finance officer).

## 5.5 System flows (part 1)

### SF-IDR-01 · Recognition certificate service with locker exchange and blockchain record

| Item | Detail |
|---|---|
| Actor | BHASKAR certificate service (on approval, change, cancellation, expiry job, migration); DigiLocker calls BHASKAR for issuer pull |
| Group | System flows |
| Sub-journeys | J-IDR-075 DigiLocker / EntityLocker; J-IDR-076 Blockchain record; J-IDR-083 Certificate service |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Partly (issuer pull and blockchain record exist; push, fetch, retries new) |
| Integrations | DigiLocker; EntityLocker; Blockchain certificate record; NSWS (X- IDs not stated) |
| Source | https://prototype.bhaskardev.in/docs/n/23cb28d3-cb4d-5a6e-9eec-d7960e115a7b |

**Objective.** Produce and maintain the Certificate of Recognition (PDF, QR code, DPIIT number) through issue, regeneration, supersession, cancellation and expiry, anchoring every version on a blockchain. With consent, push certificates to DigiLocker / EntityLocker and fetch documents from them.

**Trigger and pre-conditions.**
- Recognition approved (officer or automatic), approved change, DPIIT direct change, cancellation, or validity end (job "recognition expiry"); migration run.
- Issuer pull: DigiLocker calls BHASKAR with credentials; push only with startup consent.
- Fetch: "Fetch from DigiLocker / EntityLocker" on upload fields, only after DPIIT gives access (DEC-IDR-038) and with consent.
- Blockchain check: anyone scans the QR code or enters the DPIIT number.

**Main flow.**
1. Service receives the recognition record (name, type, CIN / LLPIN, DPIIT number, DIPP number, approval date, validity, DeepTech flag).
2. At first approval the ID service assigns the DPIIT number (DPIITXXXXX), continuing after the highest migrated number.
3. Service builds the PDF with QR (public verify URL with DPIIT number), stores it, sets status "Issued".
4. After an approved change the certificate is regenerated under the same number; the old version becomes "Superseded" and leads to the current one.
5. Cancellation produces a cancellation notice PDF; from the effective date registry, verify page and status API show "Cancelled"; at validity end status is "Expired".
6. Each event is written to the blockchain (DPIIT number, hash, issue date, status) and the record ID is stored; the event also goes to NSWS and, with consent, to the locker copy.
7. Issuer pull: DigiLocker sends a CIN or recognition number; BHASKAR returns the certificate and metadata. EntityLocker verified flags are stored per field for each NSWS application.
8. QR / DPIIT number check compares the held certificate with its blockchain record.

**Alternative and exception flows.**
- Blockchain write fails: certificate still issued, shows "blockchain pending", write retried (proposed).
- Generation fails: retried; officer sees "Certificate pending"; approval and number stand (proposed).
- Locker silent: call retried; startup informed only after success.
- No consent or consent withdrawn: nothing pushed or fetched.
- Migrated certificate keeps its blockchain ID and gets a DPIIT number and new certificate; DIPP number stays valid (Decided 20 Nov 2026).

**Business rules and validations.**
- **BR-SF01-01** Only one certificate is active per DPIIT number.
- **BR-SF01-02** DPIIT number format DPIITXXXXX; issued once at first approval, kept on regeneration, never reused.
- **BR-SF01-03** DIPP number stays valid as alias; a DIPP-only recognition gets a DPIIT number on regeneration and migration.
- **BR-SF01-04** Validity: date of incorporation + 10 years − 1 day; DeepTech 20 years (DEC-IDR-124).
- **BR-SF01-05** Version statuses: Issued, Superseded, Cancelled, Expired; Superseded QR shows the current certificate.
- **BR-SF01-07** Every issue, regeneration, cancellation and expiry creates a blockchain record; the record ID is stored.
- **BR-SF01-08** Failed blockchain write: "blockchain pending", retried (proposed).
- **BR-SF01-09** Failed generation: retried, "Certificate pending"; approval stands (proposed).
- **BR-SF01-10** Push and fetch need explicit consent stored with date; withdrawable.

**Changes from today's Startup India Hub (SIH).**
- New consent-based push to DigiLocker / EntityLocker and fetch on upload fields - integrations check 12-13 Nov 2026; IDR-OP-79 closed; IDR-OP-26 - RFP §8.12.4, p.100
- Every version and status recorded on blockchain, incl. cancellation and expiry; failed writes retried - Not stated - RFP p.56
- Certificate carries DPIIT number in place of DIPP number - Decided 11 Nov 2026 (journey 19, Navneet); Prashant, 20 Nov 2026; IDR-OP-20
- Earlier version marked Superseded; DIPP-only recognition gets DPIIT number on regeneration - Decided 13 Nov 2026 (row 33, Navneet)
- Migrated recognitions get new certificate with DPIIT number - Prashant, 20 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0590 | Two-way DigiLocker and EntityLocker integration for pulling and pushing documents. | Full - two-way locker integration | J-IDR-075 |
| RTM-0591 | Locker exchange only with explicit consent. | Full - only under explicit consent | J-IDR-075 |
| RTM-0191 | Searchable, verifiable Recognition Registry. | Partial - verification shows blockchain record | J-IDR-076 |
| RTM-0195 | Approval of a recognition produces its certificate. | Partial - integrity recorded at generation | J-IDR-076 |
| RTM-0833 | Each certificate has a blockchain record, verifiable by blockchain ID. | Full - blockchain record of certificates | J-IDR-076 |
| RTM-0182 | Startups track status and download the certificate once approved. | Partial - certificate download on approval | J-IDR-083 |
| RTM-0189 | Every approved entity gets a unique recognition ID. | Partial - DPIIT number on certificate | J-IDR-083 |
| RTM-0195 | Approval of a recognition produces its certificate. | Full - certificate generated on approval | J-IDR-083 |

**Open points and notes.**
- IDR-OP-79 closed (MoM 13 Nov); IDR-OP-26: DPIIT wants fetch and push, access still to be given (DEC-IDR-038).
- IDR-OP-20: every recognition gets a DPIIT number, DIPP stays valid; DEC-IDR-124: DeepTech 20 years.
- "blockchain pending" and "Certificate pending" are proposed, not decided; template and QR payload left to the LLD.
- Note: J-IDR-083 writes expiry to blockchain, but J-IDR-076 lists only issued, superseded, cancelled - to confirm.

### SF-IDR-02 · Intake of NSWS recognition applications and pre-submission duplicate checks

| Item | Detail |
|---|---|
| Actor | BHASKAR NSWS inbound API (called by NSWS); Rules service; DPIIT admin handles the intake exception list |
| Group | System flows |
| Sub-journeys | J-IDR-063 NSWS inbound API intake and resubmission; J-IDR-064 NSWS pre-submission duplicate check |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Partly (intake and duplicate check exist; MCA check, intake eligibility, exception list, IP allow-list, rate limit new; IDR-OP-66) |
| Integrations | NSWS; MCA21 (APIM) (X- IDs not stated) |
| Source | https://prototype.bhaskardev.in/docs/n/d015dd08-ed6c-5a82-b80e-a1d367a7d7d6 |

**Objective.** Accept, validate and link recognition applications and resubmissions filed on NSWS (creating entity and user if needed), acknowledge NSWS, and approve automatically or route to DPIIT review. Before submission, tell NSWS only whether an e-mail, mobile, CIN / LLPIN or PAN is already registered.

**Trigger and pre-conditions.**
- NSWS calls on submission or on resubmission after Incomplete (non-DeepTech); the duplicate check is called before submission.
- Only NSWS IPs on the allow-list are accepted; no credentials (DEC-IDR-039); NSWS allow-lists BHASKAR's outbound address.
- Contract per NSWS Ministry Integration API Specification v2.3 (version to confirm).

**Main flow.**
1. NSWS sends application ID, e-mail, mobile, entity name and type, CIN / LLPIN, PAN, incorporation date, answers, document URLs, EntityLocker flag per field.
2. BHASKAR checks caller (authentication, IP), completeness, format, and pulls documents by file URL.
3. BHASKAR matches the entity by CIN / LLPIN, then PAN, verifies the CIN / LLPIN with MCA, and runs versioned eligibility rules (version in force on receipt, with or without "Apply Now").
4. BHASKAR checks no active recognition exists for the same CIN, LLPIN or PAN.
5. No entity match: creates entity (BHASKAR ID), user (Organisation, "Invited") and application, Startup persona "Under DPIIT review", and e-mails a set-password link (DEC-IDR-063).
6. BHASKAR acknowledges NSWS with the BHASKAR application reference.
7. A Private Limited or LLP application passing every check is approved automatically; others join the review queue as "Submitted" with failed checks flagged.
8. Duplicate check: NSWS sends e-mail, phone, cin or pan; BHASKAR normalises and returns today's duplicate / not reply.

**Alternative and exception flows.**
- Incomplete or badly formatted payload: not taken in; error code naming fields returned; listed under "NSWS application intake".
- CIN / LLPIN not found or name differs: flagged "MCA not matched"; officer uses "Verify with MCA" (DEC-IDR-080). Eligibility failure: flagged, never auto-approved.
- E-mail of an existing account with no entity match: organisation created, user becomes Entity Administrator if no or empty entity; otherwise exception list (DEC-IDR-040). Admin picks "Match to entity" or "Create new", then "Retry" (IDR-F113).
- Same NSWS application ID again: same acknowledgement returned, nothing created twice (BR-EUP-015). Resubmission matched by ID and rechecked; unknown ID goes to exception list.
- Second application for a CIN, LLPIN or PAN with a recognition, application in progress or recent rejection is refused (R-08); other errors: authentication, caller, format, unknown ID, temporary failure.

**Business rules and validations.**
- **BR-SF02-01** Today's NSWS contract is kept exactly; no credentials, caller IP must be on the allow-list (DEC-IDR-039).
- **BR-SF02-03** Eligibility runs on every NSWS application with the rule version in force on receipt date; per-rule result stored.
- **BR-SF02-04** Only Private Limited and LLP applications passing every check are auto-approved; others go to review as "Submitted" with checks flagged.
- **BR-SF02-05** NSWS application ID is the duplicate key; repeat calls return the same acknowledgement (BR-EUP-015).
- **BR-SF02-06** A CIN, LLPIN or PAN with a recognition, application in progress or recent rejection is refused (R-08).
- **BR-SF02-07** Created accounts: type Organisation, "Invited" until set-password link used, then Active; mobile OTP at first log-in; persona "Under DPIIT review" then "Verified" on approval.
- **BR-SF02-10** Duplicate check normalisation: e-mail lower-case trimmed; CIN upper-case without spaces; mobile 10 digits.
- **BR-SF02-11** Duplicate check returns only the yes / no reply; no names, BHASKAR ID or personal data.
- **BR-SF02-12** Duplicate check rate limit per caller, default 60 calls per minute; above it "too many requests" (DEC-IDR-081).

**Changes from today's Startup India Hub (SIH).**
- Today's NSWS contract kept with no new credentials, but IP allow-list added (today open endpoint) - Decided 19 Nov 2026 (Prashant); IDR-OP-80 closed
- Eligibility rules also run at intake with that day's version - IDR-OP-63 closed (review of 20 Nov 2026)
- New MCA check at intake and new exception list - DPIIT reply #5; IDR review row 32 (Navneet, 13 Nov 2026); IDR-OP-66
- Auto-approval only for Private Limited and LLP passing every check - Prashant, 20 Nov 2026; IDR-OP-62
- Existing-account e-mail: user moved into new organisation if own entity empty, else exception list (today account deleted) - Decided 19 Nov 2026 (Prashant, option B)
- Every duplicate check logged masked; rate limit per caller - change log 17 Nov 2026 (BR-IDR-104); rate limit Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0134 | Accounts for unknown NSWS applicants created automatically, set-password link sent. | Full - account provisioned for unknown NSWS applicant | J-IDR-063 |
| RTM-0180 | Startups apply for recognition online with entity details. | Partial - filed on NSWS, processed in BHASKAR | J-IDR-063 |
| RTM-0188 | Recognition process follows the department's policies. | Partial - intake checks follow department rules | J-IDR-063 |
| RTM-0585 | BHASKAR is integrated with NSWS. | Full - BHASKAR connected with NSWS | J-IDR-063 |
| RTM-0586 | Startups apply for recognition, tax exemption and incentives from NSWS. | Partial - R1 covers recognition through NSWS | J-IDR-063 |
| RTM-0587 | NSWS applications pass to BHASKAR; startup gets acknowledgement. | Full - applications reach BHASKAR; acknowledgement sent | J-IDR-063 |
| RTM-0730 | Recognition applied only on NSWS; BHASKAR processes it, NSWS shows outcome. | Full - BHASKAR processes NSWS application | J-IDR-063 |
| RTM-0735 | No matching entity: BHASKAR creates entity, login and application; else links existing. | Full - entity, login, application created when no match | J-IDR-063 |
| RTM-0585 | BHASKAR is integrated with NSWS. | Partial - pre-submission duplicate check | J-IDR-064 |
| RTM-0587 | NSWS applications pass to BHASKAR; startup gets acknowledgement. | Partial - NSWS channel | J-IDR-064 |

**Open points and notes.**
- DEC-IDR-039 (contract kept, mutual IP allow-listing), DEC-IDR-040, DEC-IDR-063, DEC-IDR-080, DEC-IDR-081, DEC-IDR-098 (MCA check at every intake).
- IDR-OP-66: MCA check at intake and exception list to check against today's SIH. IDR-OP-62: auto-approval scope.
- IDR-OP-63 closed; page gives both "closed 13 Nov" and "review of 20 Nov 2026" as closure. IDR-OP-80 closed.
- IDR-F113: New, 5 fields.

### SF-IDR-03 · Verify entity data with MCA, Income Tax (PAN, ITR) and GSTN

| Item | Detail |
|---|---|
| Actor | BHASKAR government-check integrations (MCA extract job, real-time calls); triggered by user entries, NSWS intake, change requests, officer rechecks |
| Group | System flows |
| Sub-journeys | J-IDR-071 MCA extract and real-time check; J-IDR-072 PAN and ITR with consent; J-IDR-073 GSTIN validation |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Partly (real-time MCA lookup exists; GSTN and ITR new) |
| Integrations | MCA21 (APIM); Third-party CIN check; Income Tax Department; GSTN (X- IDs not stated) |
| Source | https://prototype.bhaskardev.in/docs/n/c12810f2-52d2-5887-9f50-5f1ef8f773cb |

**Objective.** Check CIN / LLPIN against MCA (stored extract plus live call), PAN against Income Tax (ITR with consent) and GSTIN against GSTN. When a source is down, the check stays pending and is retried, not failed.

**Trigger and pre-conditions.**
- MCA extract runs at the frequency in "Platform settings (IDR)", default monthly (CFG-EUP-008); check on onboarding, NSWS intake, change request or "Verify with MCA".
- PAN entered or changed, or officer recheck; ITR on consent in the recognition application; GSTIN entered or changed (optional in organisation verification).
- Credentials and allow-listing come from DPIIT / MCA and sit in the secret store.

**Main flow.**
1. Scheduled job refreshes the stored MCA company and LLP copy and records the extract date.
2. CIN / LLPIN found in the copy: MCA details pre-filled and locked; if not found, a live MCA call is made before any error (DEC-IDR-037).
4. PAN: format check (10 characters, AAAAA9999A, 4th character suits entity type), then Income Tax returns validity, status, name match, holder type.
5. ITR: with recorded consent, send PAN, assessment years, consent reference; reply gives turnover and filing status per year.
6. GSTIN: format check (15 characters; characters 3 to 12 equal PAN), then GSTN returns validity, legal and trade name, status, registration date, state.
7. Each result saved with date and source; every call and extract run logged.

**Alternative and exception flows.**
- MCA not found or name differs: error to user; at NSWS intake flagged for officer.
- MCA down: pending and retried; third-party CIN fallback only if DPIIT enabled it in Reference data (DEC-IDR-010).
- PAN invalid or name mismatch: shown to user and, for organisations, DPIIT reviewer; Income Tax down: "PAN check pending", retried.
- GSTIN mismatch or cancelled: shown to user and reviewer; GSTN down: "GSTIN check pending", retried.

**Business rules and validations.**
- **BR-SF03-01** MCA extract frequency set in "Platform settings (IDR)", default monthly.
- **BR-SF03-02** Found CIN / LLPIN pre-fills and locks MCA details; if absent, live call before any error (DEC-IDR-037).
- **BR-SF03-03** MCA unavailable: pending, retried, never failed; third-party fallback only if enabled (DEC-IDR-010).
- **BR-SF03-04** PAN format validated before call: 10 characters, AAAAA9999A, 4th character per entity type.
- **BR-SF03-05** PAN verified with name match on entry, change, recheck; mismatch shown to user and, for organisations, reviewer.
- **BR-SF03-07** ITR never fetched without consent; consent recorded with date, withdrawable.
- **BR-SF03-08** GSTIN format validated: 15 characters, characters 3 to 12 equal entity PAN.
- **BR-SF03-09** GSTIN mismatch or cancelled shown to user and reviewer; GSTN unavailable gives "GSTIN check pending".
- **BR-SF03-10** Results stored with date and source; PAN calls logged with PAN masked.

**Changes from today's Startup India Hub (SIH).**
- Scheduled MCA extract with DPIIT-set frequency; real-time lookup stays - integrations check 12-13 Nov 2026; IDR-OP-78 closed
- NSWS CIN / LLPIN checked at intake - DPIIT reply #5; IDR-OP-66
- MCA details pre-filled and locked in profile at onboarding - change log 18 Nov 2026; locks Decided 20 Nov 2026 (Prashant)
- Third-party CIN fallback only when DPIIT enables it - Decided 20 Nov 2026 (IDR-OP-23)
- PAN name match and consent-based ITR retrieval; service down gives pending instead of error - F8.12.2-01 - RFP §8.12.2, p.100
- New GSTN validation - integrations check 12-13 Nov 2026; IDR-OP-83 closed - RFP §8.6.1, p.73

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0111 | Entity details cross-checked with MCA21, GSTN, PAN and other registries. | Partial - validated against MCA21 | J-IDR-071 |
| RTM-0176 | Profile attributes checked live against MCA21, PAN and registries. | Partial - real-time check with MCA21 | J-IDR-071 |
| RTM-0579 | MCA integration verifies CIN or LLPIN and fetches entity details. | Full - MCA verifies and retrieves details | J-IDR-071 |
| RTM-0581 | CIN / LLPIN validated with MCA; legal name and incorporation date pre-filled and locked. | Full - name and date pre-filled and locked | J-IDR-071 |
| RTM-0111 | Entity details cross-checked with MCA21, GSTN, PAN and other registries. | Partial - validated against PAN | J-IDR-072 |
| RTM-0583 | PAN verified with Income Tax and details retrieved. | Full - PAN verified with Income Tax | J-IDR-072 |
| RTM-0584 | With consent, ITR data fetched for verification and eligibility. | Partial - R1 covers ITR data with consent | J-IDR-072 |
| RTM-0111 | Entity details cross-checked with MCA21, GSTN, PAN and other registries. | Partial - validated against GSTN | J-IDR-073 |

**Open points and notes.**
- IDR-OP-78 closed (MoM 13 Nov); IDR-OP-83 closed; IDR-OP-23: third-party CIN only as configured fallback.
- IDR-OP-66: CIN / LLPIN check at NSWS intake to compare with today's SIH.
- DEC-IDR-037 (live MCA call before error); DEC-IDR-010 (fallback only when configured).

### SF-IDR-04 · Maintain reference data, eligibility parameters, nationalities and security policy

| Item | Detail |
|---|---|
| Actor | IDR reference data service, maintained by DPIIT admins via Platform Admin; Super Admin only for removal reasons, nationalities, Security policy (DEC-IDR-111) |
| Group | System flows |
| Sub-journeys | J-IDR-056 Persona removal reasons; J-IDR-058 Accepted nationalities; J-IDR-059 Eligibility parameters; J-IDR-060 Reference data and Platform settings (IDR); J-IDR-061 Password, lock-out, session policy |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Partly (master updates exist; values fixed in code; reasons, nationalities, settings pages new) |
| Integrations | NSWS (intake uses eligibility version in force) (X- IDs not stated) |
| Source | https://prototype.bhaskardev.in/docs/n/ffa8668f-666d-5369-a752-041a8457468a |

**Objective.** Keep all lists of values and configurable limits in one DPIIT-maintained place with dated, versioned eligibility values. Let the Super Admin set accepted nationalities per persona and password, lock-out, OTP and session policy (participants and DPIIT admins separately), all versioned and audited.

**Trigger and pre-conditions.**
- DPIIT admin adds, edits, deactivates or deletes master values, changes eligibility values or Platform settings (IDR).
- Super Admin changes removal reasons, nationalities or Security policy (DEC-IDR-111).
- Eligibility change needs "Effective from" of today or later; a value is deleted only if unused.

**Main flow.**
1. Platform Admin > Masters > "Reference data" lists masters: Country, State, District, Sub-district, Industry, Sector, Service categories and "Reasons (a type per use)" (DEC-IDR-097); "Add value" / "Edit" then "Save" (IDR-F109).
2. Persona removal reasons: reason type "Persona removal" with code, value, needs free text, active (Super Admin only); removing users see active reasons.
3. "Accepted nationalities" lists all 17 personas (7 individual, 10 organisation), India only at start; edit countries and effective date, "Save" (IDR-F107); earlier versions kept.
4. "Eligibility parameters": entity types; turnover ₹200 crore (DeepTech ₹300 crore, G.S.R. 108(E)); age 10 years (DeepTech 20); innovation criteria; validity 10 years (DeepTech 20).
5. "Edit", set "Effective from", "Save" (IDR-F108): new version with audit entry, no checker (DEC-IDR-107). "Apply Now" uses the version in force that day; NSWS intake uses the version on receipt date.
6. "Platform settings (IDR)" (IDR-F110): MCA extract frequency, inactivity period and warning, link validity, auto-archive and auto-reject periods, reminder days and others.
7. "Security policy" (Super Admin), tabs "Participants" / "DPIIT admins": edit password, lock-out, OTP, session values with a reason (IDR-F111); new version applies now, earlier kept; new rules apply at next password change.
8. Super Admins get a bell for eligibility, settings and policy changes; expiring-password reminders follow new values; all changes audited with old and new values.

**Alternative and exception flows.**
- "Inactive" hides a value from new entries; existing records keep it.
- "Delete" is soft, allowed only for unused values.
- Security value out of range (minimum length below 8, or reminder not shorter than expiry): field error, nothing saved.
- Nationality removed from a persona: submitted profiles and existing holders unchanged.
- NSWS application failing the eligibility version: never auto-approved; flagged.

**Business rules and validations.**
- **BR-SF04-02** One reason master with types: recognition reject / incomplete, persona verification reject, access action, change-request reject, persona removal (DEC-IDR-097).
- **BR-SF04-03** Only Super Admin changes removal reasons, accepted nationalities and Security policy (DEC-IDR-111).
- **BR-SF04-04** Nationalities set per persona for all 17 with effective date, India only at start; field labelled "Nationality".
- **BR-SF04-05** Eligibility: turnover ₹200 crore (DeepTech ₹300 crore); age 10 years (DeepTech 20); validity 10 years (DeepTech 20).
- **BR-SF04-06** Eligibility change needs "Effective from" today or later, applies as new version with audit entry, no checker (DEC-IDR-107).
- **BR-SF04-07** "Apply Now" uses version in force that day; NSWS intake uses version on receipt date.
- **BR-SF04-09** Security policy has separate values for "Participants" and "DPIIT admins"; each save needs a reason and creates a version.
- **BR-SF04-10** OTP valid 5 minutes; 3 wrong attempts lock for 30 minutes.
- **BR-SF04-11** Session default "End the earlier session", one active session per user (DEC-IDR-070); admin two-factor cannot be switched off.
- **BR-SF04-12** OTP, lock-out, password and session values are set only in Security policy; changes audited.

**Changes from today's Startup India Hub (SIH).**
- New removal reasons and accepted nationalities per persona (India only at start) - Decided 11 Nov 2026 (Navneet); DPIIT reply #6; confirmed 12-13 Nov 2026; wording Prashant, 20 Nov 2026
- Limits move from code to DPIIT-editable dated versions - F8.6.3-07 4 Nov 2026; IDR-OP-18 - RFP §8.6.3, p.75
- Turnover ₹200 crore (DeepTech ₹300 crore), age 10 years (DeepTech 20), against ₹100 crore today - DPIIT reply Q-EUP-03 (G.S.R. 108(E)); Decided 13 Nov 2026 (row 36)
- One common screen for lists; type of entity one list of 14 legal forms - Decided 11 Nov 2026 (Prashant); Prashant, 19 Nov 2026; IDR-OP-69
- New settings page; today fixed in code (8 to 15 characters, 60-day expiry, 12-hour session) - Not stated - RFP §8.15.1 req 3, p.103; §8.15.7, p.106
- OTP 5 minutes, 3 attempts, 30-minute lock; admin two-factor fixed - DPIIT reply #8 (CFG-EUP-002); IDR-OP-35; Prashant, 10 Nov 2026

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0764 | Identity rules: one account per e-mail; unique CIN / LLPIN, PAN, BHASKAR ID; accepted nationalities. | Partial - accepted nationality per persona | J-IDR-058 |
| RTM-0185 | DPIIT sets and revises eligibility parameters. | Full - DPIIT configures eligibility parameters | J-IDR-059 |
| RTM-0199 | R1: eligibility as lists of values; editable workflow levels and approvers; new workflows R3. | Full - eligibility parameters editable in R1 | J-IDR-059 |
| RTM-0450 | Age since incorporation compared with DPIIT-configured maximum, sector exceptions allowed. | Partial - maximum age is configured parameter | J-IDR-059 |
| RTM-0687 | Child lists reload when the parent value changes. | Partial - parent value for cascading lists | J-IDR-060 |
| RTM-0690 | Geography masters kept and served with naming rules. | Full - geography masters | J-IDR-060 |
| RTM-0691 | Business masters and recognition rejection and incomplete reasons kept and served. | Full - business masters and recognition reasons | J-IDR-060 |
| RTM-0692 | Persona fields use masters; catalogue maps personas to roles. | Partial - masters used by persona fields | J-IDR-060 |
| RTM-0693 | Taxonomy and tag masters served read-only, sorted, aligned with CMS. | Partial - taxonomy and tag masters served | J-IDR-060 |
| RTM-0695 | Forms and filters get selection lists for stages, technologies, ministries, universities. | Full - selection lists | J-IDR-060 |
| RTM-0125 | Session handling as today: one active session, warning, idle and absolute timeouts. | Partial - session limits configurable | J-IDR-061 |
| RTM-0126 | Passwords set, changed, reset, expired per DPIIT's policy. | Partial - expiry and rules follow DPIIT policy | J-IDR-061 |
| RTM-0607 | Password policies are defined by DPIIT. | Full - DPIIT defines password policies | J-IDR-061 |

**Open points and notes.**
- DEC-IDR-111, DEC-IDR-097, DEC-IDR-055 / DEC-IDR-086, DEC-IDR-107, DEC-IDR-085 (via RTM-0199), DEC-IDR-070.
- IDR-OP-18 (limits in Reference data); IDR-OP-35 closed 20 Nov 2026; IDR-OP-63 closed; IDR-OP-69 (18 Nov 2026).
- Forms: IDR-F111 (New, 16 fields); IDR-F107 (New, 4); IDR-F108 (New, 8); IDR-F109 (Modified, 8); IDR-F110 (New, 22).
- Note: RTM-0450 sector exceptions are not described.

### SF-IDR-05 · One-time migration of Hub and BHASKAR 1.0 data into BHASKAR 2.0

| Item | Detail |
|---|---|
| Actor | One-time migration process at cut-over; DPIIT signs the reconciliation pack; migrated users and admins at first sign-in; two DPIIT officers on helpdesk route |
| Group | System flows |
| Sub-journeys | J-IDR-005 User move; J-IDR-092 Run order, reconciliation; J-IDR-093 Masters crosswalk; J-IDR-094 De-duplicate; J-IDR-095 Entities, users, profiles; J-IDR-096 Sign-in; J-IDR-097 Admin users; J-IDR-099 Applications; J-IDR-100 Certificates; J-IDR-101 Tags, badges; J-IDR-102 NSWS in flight; J-IDR-103 Legacy logs |
| Prototype | Partly built (journey list) |
| Existing portal | New · In SIH today: No (one-time cut-over activity) |
| Integrations | Blockchain certificate record; NSWS (X- IDs not stated) |
| Source | https://prototype.bhaskardev.in/docs/n/636a05d4-a809-5dd0-ba4b-66244bf42576 |

**Objective.** Move Hub and BHASKAR 1.0 data into BHASKAR 2.0 once at go-live, in fixed order with reconciled counts DPIIT signs, preserving identifiers (BHASKAR ID, CIN, LLPIN, PAN, DPIIT number) and certificate verifiability. Users sign in with their e-mail ID from day one.

**Trigger and pre-conditions.**
- Rehearsal loads; full load T-14 to T-7 days; daily change loads until SIH is read-only on 7 Jan 2027 18:00; final load before go-live on 9 Jan 2027 (BR-IDR-671).
- Reference data and crosswalk load before everything else.
- DPIIT approves admin user list and role mapping (IDR-OP-30).
- First log-in needs a migrated user with an e-mail login; users without one use the helpdesk route.

**Main flow.**
1. Each load runs in order: reference data and crosswalk; de-duplication; entities, users, links, personas, profiles; sign-in; admins; applications; certificates; tags, badges, beneficiary lists; NSWS in flight; legacy logs.
2. Masters load with a legacy-to-BHASKAR crosswalk (entity types: first three keep SIH IDs). De-duplication groups e-mail variants and same CIN / LLPIN (else PAN); one winner, doubtful groups to manual review.
3. Identity loads: BHASKAR ID, CIN, LLPIN, PAN, DPIIT number copied verbatim; acceptance and verification status kept; missing BHASKAR IDs generated.
4. Sign-in: BCrypt hashes move by controlled import, social links to identity provider; reset tokens, OTPs, tokens, sessions not loaded (DEC-IDR-137). Admins load via DPIIT-approved role mapping.
5. Applications load with status history, clarifications, DeepTech details, archive flag, reference number and DPIIT number; pending logo applications (about 2,004) and state portal clients (about 78) also move.
6. Certificates: PDFs copied with checksum; DPIIT numbers, blockchain IDs, DigiLocker URIs kept; old QR codes and verify links redirect to the BHASKAR verify page.
7. Tags (NSA, international, ministry, corporate), badges, beneficiary lists move with history; applications keep NSWS ID; legacy logs go to a read-only archive cleaned of secrets.
8. DPIIT signs reconciliation pack (BR-IDR-674); ID sequences start above highest migrated number (BR-IDR-094); go-live e-mail "BHASKAR 2.0 is live." sent once. First log-in with e-mail ID (CIN refused): page IDR-F008 shows BHASKAR ID, terms, Contact Card, mobile OTP if unverified (DEC-IDR-012).

**Alternative and exception flows.**
- Rule-breaking record rejected with a rule code, never loaded with a default; steps can be re-run; unmapped legacy code rejects the record.
- No automatic merge for contradictory PAN, different entity types, conflicting BHASKAR IDs; same BHASKAR ID on different e-mails rejected; several BHASKAR IDs keep one primary (DEC-IDR-103).
- No e-mail (CIN-only): review list "Migrated accounts without e-mail"; helpdesk request with proof, one officer records new e-mail (IDR-F126), second approves, activation link sent (DEC-IDR-079).
- Hash not moved: login shows "Set a new password", Reset password by e-mail OTP (BR-IDR-689); dropped social sign-in users set a password at first sign-in; bounced go-live e-mail: "Forgot login ID" or helpdesk.
- Persona with missing mandatory fields: open (IDR-OP-190). Freeze-period NSWS submissions held or taken in final load (IDR-OP-29).

**Business rules and validations.**
- **BR-SF05-01** Loads: rehearsals, full load T-14 to T-7, daily changes until SIH read-only 7 Jan 2027 18:00, final load before go-live 9 Jan 2027 (BR-IDR-671).
- **BR-SF05-02** Parts load in fixed order, reference data first and legacy logs last; every step re-runnable.
- **BR-SF05-03** Every anomaly rejected with a rule code; no silent defaults.
- **BR-SF05-04** Per part, source = loaded + merged + rejected + excluded + archived; DPIIT signs the reconciliation pack (BR-IDR-674).
- **BR-SF05-06** One user per e-mail (lower-case, trimmed), one entity per CIN / LLPIN else PAN; one BHASKAR ID per user in R1, extras superseded.
- **BR-SF05-08** E-mail is the only login ID; CIN refused at log-in.
- **BR-SF05-09** BCrypt hashes accepted at sign-in, no forced reset on 9 Jan 2027; never stored in data files or application tables (DEC-IDR-137). Admins load without password, set password and two-factor at first sign-in.
- **BR-SF05-11** Statuses map one-to-one (Submitted to Cancelled); time limits restart at cut-over.
- **BR-SF05-12** Logo applications move as pending (BR-IDR-944, DEC-IDR-131); state portal clients keep secret encrypted (BR-IDR-945, DEC-IDR-129); DIPP-only recognition gets DPIIT number (DEC-IDR-009); each NSWS ID maps to one application.

**Changes from today's Startup India Hub (SIH).**
- New one-time move of users, entities, personas, profiles, BHASKAR IDs, recognitions and tags; missing BHASKAR IDs generated - Decided 11 Nov 2026 (journey 10, Navneet); SIH data migration plan
- CIN no longer logs in; e-mail is the login ID; e-mail or SMS to migrated users only if DPIIT asks - Decided 6 Nov 2026; Prashant, 15 Nov 2026 (IDR-OP-03)
- First log-in: Contact Card, mobile OTP, new terms once - IDR-OP-36 closed (20 Nov 2026; MoM 16 Nov)
- Users without e-mail go through helpdesk request, one officer verifies, second approves - DEC-IDR-079 (replaces part of IDR-OP-87); Prashant, 19 Nov 2026
- Password hashes kept, no forced reset - BR-IDR-689 (Prashant, 10 Nov 2026); IDR-OP-88 closed 24 Nov 2026
- Every migrated recognition gets DPIIT number and regenerated certificate; tags, badges, open NSWS applications move; logs archived read-only - Prashant, 20 Nov 2026 (IDR-OP-20); IDR-OP-77 - RFP §8.12.3, p.100; §8.15.7, p.106

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0137 | Log in with registered e-mail only; CIN log-in withdrawn. | Partial - migrated users log in by e-mail; CIN refused | J-IDR-005 |
| RTM-0140 | Migrated users' first log-in: BHASKAR ID page, new terms, OTP reset if needed. | Partial - migrated users and their BHASKAR IDs | J-IDR-092 |
| RTM-0140 | Migrated users' first log-in: BHASKAR ID page, new terms, OTP reset if needed. | Partial - migrated users with BHASKAR IDs | J-IDR-095 |
| RTM-0737 | Entity holds BHASKAR ID, user is login account, link table joins them. | Partial - entity, user and link records loaded | J-IDR-095 |
| RTM-0137 | Log in with registered e-mail only; CIN log-in withdrawn. | Partial - e-mail as only login ID | J-IDR-096 |
| RTM-0140 | Migrated users' first log-in: BHASKAR ID page, new terms, OTP reset if needed. | Partial - first log-in of migrated users | J-IDR-096 |
| RTM-0587 | NSWS applications pass to BHASKAR; startup gets acknowledgement. | Partial - NSWS applications in flight migrated | J-IDR-102 |

**Open points and notes.**
- IDR-OP-03, IDR-OP-36 (closed), IDR-OP-87 (partly replaced by DEC-IDR-079), IDR-OP-88 (closed 24 Nov 2026), IDR-OP-77 (closed), IDR-OP-20.
- IDR-OP-30: DPIIT must approve admin list and role mapping. IDR-OP-29; IDR-OP-190: open.
- Forms: IDR-F126 (New, 8 fields); IDR-F008 (New, 5). Decisions: DEC-IDR-012, 079, 103, 137, 091, 095, 009, 131, 129.
- Note: changes list says e-mail or SMS goes only if DPIIT asks, but J-IDR-005 and J-IDR-092 send go-live e-mail to all - to confirm.
- Note: changes list and SF-IDR-01 give every migrated recognition a DPIIT number, J-IDR-100 limits it to DIPP-only - to confirm.

## 5.6 System flows (part 2)

### SF-IDR-06 · Partner registry, DPIIT-number validation APIs, chatbot status and upGrad certificates

| Item | Detail |
|---|---|
| Actor | BHASKAR partner API layer for partners, chatbot and upGrad; DPIIT admin keeps registry; Super Admin sets switch dates |
| Group | System flows |
| Sub-journeys | J-IDR-062 Register API partners and monitor usage; J-IDR-065 DPIIT-number validation API; J-IDR-066 Chatbot status API; J-IDR-110 upGrad Learning Program certificates |
| Prototype | Built (journey list) (screens listed: validation for partner portals; chatbot recognition status) |
| Existing portal | Modified · In SIH today: Partly (calls run today; "API partners" registry new) |
| Integrations | GeM; IP India; Ministry of Labour (Shram Suvidha); CPPP; Other validators; upGrad (X-46); Recently recognised startups |
| Source | https://prototype.bhaskardev.in/docs/n/3799ef91-ee72-52cf-b131-570ae2475e47 |

**Objective.** Give approved partners a secured, logged way to validate a DPIIT or DIPP number, and let the chatbot report application status without personal data. DPIIT registers and monitors every API client; upGrad certificates continue.

**Trigger and pre-conditions.**
- Partner validates a number with the representative's mobile; chatbot asks status by CIN / LLPIN or reference; upGrad reports learners.
- Caller is in "API partners", Active, allowed the API and IP, within rate limit and (legacy calls) before switch date (DEC-IDR-041).
- Token partners log in with client ID and secret first.

**Main flow.**
1. (J-IDR-062) Admin opens "API partners" (status, APIs, calls, error rate, last call), clicks "Add partner", completes IDR-F112 with DPIIT approval reference, "Save"; partner Active (state portals: DEC-IDR-083, DEC-IDR-084).
2. "Generate credentials" shows client ID and secret once. "Edit", "Rotate secret", "Deactivate"/"Reactivate" with remarks e-mail the contact; "Usage" tab has date filter and "Export".
3. (J-IDR-065) Partner sends number and mobile; after registry checks BHASKAR returns status (valid, expired, cancelled), entity name, recognition number, approval date, valid-till (DEC-IDR-143), DeepTech flag, never PAN; DPIIT number even for DIPP input (DEC-IDR-009). Logged.
4. (J-IDR-066) Chatbot sends CIN / LLPIN (or reference) and type Recognition (default), 80-IAC or Section 56; reply has reference, entity name, status, last change date, DPIIT number, next-action text (DEC-IDR-144). Logged.
5. (J-IDR-110) upGrad calls POST /application/upgradCert with key and [e-mail, name, date of issue]; BHASKAR issues "Startup India Learning Program" certificate (issuer Invest India), replies "Request Processed Successfully".
6. QR scan opens public check confirming when reference and code match.

**Alternative and exception flows.**
- Existing partner name: message, nothing saved.
- Failed registry check: HTTP 403 or 429. No token: 203 "Incorrect Authoritative Information"; expired: 401 "Session Expired"; GET /user/refresh-token, else "Existing token is not expired".
- Log-in refused: "Username or password cannot be null", "Username and password do not match", "Unauthorized login. Please contact Admin.".
- Chatbot: invalid input gives validation code; none found "not found"; several applications latest first.
- upGrad: wrong key 401 "Access Denied"; bad list "Failed to Process Request".

**Business rules and validations.**
- **BR-SF06-01** Secret shown once; rotation kills old secret; audit never records it.
- **BR-SF06-02** Registry check first: Active, API, IP, rate limit, switch date (DEC-IDR-041); else 403 or 429.
- **BR-SF06-03** Super Admin sets "Today's calls accepted until"; partner e-mailed 30 days before (DEC-IDR-120, MSG-IDR-454).
- **BR-SF06-04** POST /user/login with client ID and secret; token sent as `Authorization: Bearer <token>`, valid 720 minutes.
- **BR-SF06-05** Today's paths kept: /dipp/gem, /dipp/validate/gem, /dipp/validate/ipr, /dipp/validateRecognition, /dipp/fetch/info, /dipp/mol/startup, /webApi/cppp/webService.
- **BR-SF06-06** DPIIT or DIPP number accepted (IDR-OP-20); never PAN.
- **BR-SF06-07** statusCode: 2000 valid; 3000 field missing; 3003 number empty; 3004 mobile empty/invalid; 4000 not object; 4002 number invalid; 4003 mobile differs. Mobile: 10 digits from 6-9, optional 0, +91, +91-.
- **BR-SF06-08** IP India returns APPROVE, EXPIRED or CANCELLED; CPPP and /dipp/fetch/info need identical mobile, others accept contained.
- **BR-SF06-09** Ministry of Labour (IP-identified, dd-MM-yyyy): 3000-3004 missing/empty fields; 4001-4004 no match or date differs; 2000 all match.
- **BR-SF06-10** CPPP failures {status: false, message}: "Missing Mandatory Fields", "Auth Key is required.", "Auth Key is not valid.", "DIPP number is not valid".
- **BR-SF06-11** Chatbot: registered client only, rate-limited, no e-mail, mobile, PAN, documents or remarks (DEC-IDR-102); calls logged.
- **BR-SF06-12** upGrad `Authorization: Token token=<key>`; one certificate per e-mail; public check shows name, never e-mail (BR-IDR-990).

**Changes from today's Startup India Hub (SIH).**
- Open legacy PHP endpoints retired; issued credentials - Decided 13 Nov 2026, IDR review rows 37-38, Navneet; X-NP-29 - RFP §8.6.3, p.76; RFP §8.5
- "API partners" admin screen; both numbers validate (IDR-OP-20, Prashant, 20 Nov 2026); no PAN; calls logged - Decided 13 Nov 2026 - Not stated
- Chatbot uses credentials, rate limit, logging; lookup by reference; no personal data (DEC-IDR-102) - Not stated - RFP §8.4.3, p.71

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0190 | Partners confirm recognition status via secured API. | Full · Secure API validates status | J-IDR-065 |
| RTM-0598 | State portal retrieves agreed recognition subset by DIPP or DPIIT number. | Partial · Agreed subset by number | J-IDR-065 |
| RTM-0066 | Chatbot handles ecosystem, scheme, recognition and support queries. | Partial · Chatbot recognition status | J-IDR-066 |

**Open points and notes.**
- IDR-OP-20 closed; X-NP-29 retired endpoints routed via gateway (HLD §14.6); DEC-IDR-141 upGrad as today.
- Contradiction: /dipp/validate/gem reply lists panNumber, against "never PAN"; confirm.
- Note: "Recently recognised startups" not described; "Decisions and notes" empty.

### SF-IDR-07 · Identity notifications, reminders and scheduled jobs: archive, expiry, inactivity, timeouts

| Item | Detail |
|---|---|
| Actor | IDR events and nightly jobs (IST; invitation expiry hourly); MSG delivers; Approval Workflow service runs timeouts |
| Group | System flows |
| Sub-journeys | J-IDR-085 Status notifications; J-IDR-086 Clarification and document reminders; J-IDR-088 Profile-completion reminders; J-IDR-089 Scheduled jobs; J-IDR-090 Inactivity disabling |
| Prototype | Built (journey list) (screens listed: notifications, reminders, Security policy, scheduled jobs) |
| Existing portal | Modified · In SIH today: Partly (archive and expiry run today) |
| Integrations | MCA21 (APIM); NSWS; Seed Fund portal list (X-36) |
| Source | https://prototype.bhaskardev.in/docs/n/b35dfb08-c259-5c11-afb7-d1fa95394dcb |

**Objective.** Raise events for identity and recognition changes so MSG notifies people, and remind users of open clarifications, missing documents and incomplete profiles. Run housekeeping jobs on DPIIT-set periods.

**Trigger and pre-conditions.**
- Any identity, account, profile or recognition change raises an event (J-IDR-085).
- Jobs nightly (IST), invitation expiry hourly; values read from Platform settings (IDR) at run time.
- Channels follow "Notification groups"; user settings apply except security messages.

**Main flow.**
1. (J-IDR-085) IDR raises event; MSG sends per BR-SF07-02 to BR-SF07-04.
2. (J-IDR-086) Daily reminders (e-mail, bell; SMS off) until response, closure or rejection. (J-IDR-088) Reminders for profiles below 100%.
3. (J-IDR-089) Rejected applications archived after Auto-archive period (default 15 days, DEC-IDR-125).
4. Approved recognitions past validity become Expired; in-progress applications past age limit rejected "More than `<n>` years since incorporation" (MSG-IDR-480, DEC-IDR-130).
5. Unanswered persona clarifications rejected after auto-reject period; Incomplete recognition never (DEC-IDR-132).
6. Password expiry reminders; links past validity Expired; memberships Deactivated at access end; suspensions re-enabled on auto-enable date (DEC-IDR-070).
7. Workflow timeout action None: daily officer reminders (DEC-IDR-114, MSG-IDR-380). Seed Fund list pulled daily until R2 (X-36).
8. (J-IDR-090) Inactivity run warns by e-mail, then sets Disabled for inactivity (reason Inactivity, date). Jobs audit each record; archive and expiry not sent to NSWS.

**Alternative and exception flows.**
- Delivery failure retried by MSG; reminders stop on response, closure, completion or opt-out.
- Auto-reject period 0 means off. Failed Seed Fund pull keeps marks; manual marks stay.
- Failed job retried and reported; re-run skips changed records.
- Suspended, revoked, deleted accounts skipped; disabled user needs Super Admin re-enable after "Enable your account" Vision ticket (DEC-IDR-019, DEC-IDR-092).
- Not in R1 (DEC-IDR-073): auto-removal of time-limited DPIIT admin roles.

**Business rules and validations.**
- **BR-SF07-01** Security messages (OTP, lock, password, e-mail change, suspension) cannot be switched off.
- **BR-SF07-02** Persona and recognition events go by bell, e-mail and SMS to user and Entity Administrator; reminders by bell and e-mail.
- **BR-SF07-03** Sign-up, OTP, activation, account-status and credential messages go by e-mail or SMS.
- **BR-SF07-04** Profile, membership, access-end, document-expiry messages go by bell and e-mail; settings changes notify admin and Super Admins.
- **BR-SF07-05** Clarification and document reminders default 7, 15, 30 days; at most one per request per day; logged.
- **BR-SF07-06** "Profile-completion reminders (days after sign-up)" default 7, 15, 30; maximum 3.
- **BR-SF07-07** Auto-archive default 15 days after rejection (DEC-IDR-125); startup may reapply.
- **BR-SF07-08** Validity ends incorporation date + 10 years - 1 day, 20 for DeepTech (DEC-IDR-124); status Expired.
- **BR-SF07-09** Persona clarification auto-reject default 45 days (0 = off); Incomplete never rejected (DEC-IDR-132).
- **BR-SF07-10** Links expire after 72 hours default; expiry job hourly.
- **BR-SF07-11** Turnaround (DEC-IDR-114): recognition, DPIIT actions, change requests 14 days; persona 7; verified-field changes 5; on-timeout None.
- **BR-SF07-12** Inactivity (DEC-IDR-045): "Inactivity period (days)" 365; "Admin inactivity period (days)" 90; "Inactivity warning (days before)" 30. Seed Fund (BR-IDR-943, DEC-IDR-134): daily until R2.

**Changes from today's Startup India Hub (SIH).**
- Bell and SMS for recognition and identity events new; security messages not switchable; retries - Not stated - RFP §8.4.1, p.70; RFP §8.6.1, p.73
- New reminders for missing documents and incomplete profiles; DPIIT-set days - Not stated - RFP §8.6.1, p.73
- DeepTech expires after 20 years, others 10 - Q-EUP-03 (G.S.R. 108(E) of 4 Feb 2026); Decided 12-13 Nov 2026, rows 31, 36, Navneet - Not stated
- New jobs for password expiry, link expiry, access end; audit per record - Navneet, 11 Nov 2026 - RFP §8.15.1 req 3 and 4, p.103; RFP §8.15.7 req 1, p.106
- Inactivity disabling and Vision ticket re-enable new; archive and expiry stay off NSWS - Prashant, 19 Nov 2026 - RFP §8.6.1, p.74

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0836 | Rejected application archived after 15 days; reapply allowed. | Full · Archive after 15 days | None (journey level) |
| RTM-0107 | Participants alerted to documents or clarifications needed. | Partial · Alerts for verification | J-IDR-085 |
| RTM-0182 | Startups alerted at each recognition stage; download certificate. | Partial · Alerts at each stage | J-IDR-085 |
| RTM-0107 | Participants alerted to documents or clarifications needed. | Partial · Alerts for documents or clarifications | J-IDR-086 |
| RTM-0765 | Profile shows completion and prompts missing sections. | Partial · Completion rules and nudges | J-IDR-088 |
| RTM-0131 | DPIIT manages account lifecycle including inactivity disabling. | Partial · Scheduled lifecycle actions | J-IDR-089 |
| RTM-0164 | 80-IAC auto-rejected after 45 days; Incomplete never (DEC-IDR-132). | Partial · No recognition auto-reject (DEC-IDR-132) | J-IDR-089 |
| RTM-0194 | Certificates lapse when validity ends. | Full · Recognition expires | J-IDR-089 |
| RTM-0540 | Jobs: auto-reject, certificate expiry, archiving, officer reminders. | Full · Scheduled jobs | J-IDR-089 |
| RTM-0115 | DPIIT can suspend access for inactivity or breaches. | Partial · Suspended for inactivity | J-IDR-090 |
| RTM-0131 | DPIIT manages account lifecycle including inactivity disabling. | Partial · Inactivity disabling | J-IDR-090 |

**Open points and notes.**
- DEC-IDR-125 / 124 / 130 / 132: archive, validity, age-limit; 45-day rule belongs to 80-IAC. DEC-IDR-073: not R1.
- Contradiction: J-IDR-089 says changes go to NSWS, but archive and expiry do not (19 Nov 2026); confirm age-limit rejections.
- Contradiction: summary says participants, J-IDR-090 also disables DPIIT admins (90 days).
- Note: last-run display proposed; DLT IDs in LLD; sources J-IDR-088 SIH-FR-15-025, J-IDR-089 RFP §8.15.1 req 3 and 7, p.103.

### SF-IDR-08 · TiE / LetsVenture membership checks and duplicate identifier detection

| Item | Detail |
|---|---|
| Actor | BHASKAR identity service: membership check at persona verification; duplicate check before any create or change |
| Group | System flows |
| Sub-journeys | J-IDR-077 TiE and LetsVenture membership check; J-IDR-082 Duplicate detection on CIN, LLPIN, PAN, e-mail and mobile |
| Prototype | Built (journey list) (screens listed for both) |
| Existing portal | Modified · In SIH today: Partly (PAN / LLPIN, mobile checks added) |
| Integrations | TiE; LetsVenture |
| Source | https://prototype.bhaskardev.in/docs/n/52fdf64a-0a96-53b2-9152-78a752806bd2 |

**Objective.** Verify Mentor or Individual Investor personas automatically on TiE or LetsVenture membership, never handling the TiE password, and keep one record per person and organisation.

**Trigger and pre-conditions.**
- J-IDR-077: user picks "TiE charter member" or "LetsVenture member" and submits.
- J-IDR-082: sign-up, entity registration, change of identifiers, NSWS intake, migration.

**Main flow.**
1. TiE: BHASKAR sends membership ID securely; reply member yes/no, type, valid until. LetsVenture: membership confirmed by OTP. Calls logged.
2. Duplicate check normalises e-mail (lower-case), CIN / LLPIN (upper-case), mobile (10 digits) against non-deleted records.
3. Result: no match; exact match (blocked); possible match (similar name and state, DPIIT review, never auto-merged).
4. Messages: "Already registered: log in or reset the password"; "Request to join"; "This mobile number is already registered".

**Alternative and exception flows.**
- Not a member or service down: pending, retried; user may self-declare for DPIIT review.
- Wrong OTP 3 times: login ID locked 30 minutes.
- Soft-deleted identifiers may re-register; revoked e-mail, mobile, PAN stay blocked.

**Business rules and validations.**
- **BR-SF08-01** No TiE password asked, sent or stored; credentials only in secret store.
- **BR-SF08-02** OTP: 6 digits, 5 minutes, resend after 30 seconds, 3 attempts, 30-minute lock.
- **BR-SF08-03** E-mail unique among non-deleted accounts.
- **BR-SF08-04** CIN / LLPIN and PAN unique per active entity; offer "Request to join".
- **BR-SF08-05** One mobile per user, unique as 10 digits.
- **BR-SF08-06** Soft-deleted identifiers re-register under new BHASKAR ID; record kept.
- **BR-SF08-07** Revoked account's e-mail, mobile, PAN stay blocked.
- **BR-SF08-08** Possible matches listed for DPIIT; every check logged.

**Changes from today's Startup India Hub (SIH).**
- TiE secure method, no password - integrations check 12-13 Nov 2026; SIH-FR-14-051 - Not stated
- PAN / LLPIN checks, mobile uniqueness - Prashant, 14 Nov 2026 - RFP §8.6.1, p.74
- Possible-match list; deleted re-register, revoked blocked - Prashant, 14 Nov 2026 (X-NP-20); BR-IDR-104 (17 Nov 2026) - Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0238 | LetsVenture confirms membership through relayed e-mail OTP. | Full · LetsVenture OTP | J-IDR-077 |
| RTM-0725 | TiE or LetsVenture membership or self-declaration; no TiE password. | Full · TiE or LetsVenture or self-declaration | J-IDR-077 |
| RTM-0723 | CIN, LLPIN, PAN unique across entities; "Request to join" offered. | Partial · Unique identifiers | J-IDR-082 |
| RTM-0764 | One account per e-mail; unique CIN / LLPIN, PAN, BHASKAR ID. | Partial · Uniqueness rules | J-IDR-082 |

**Open points and notes.**
- X-NP-20; BR-IDR-104; sources SIH-FR-14-051, SIH-FR-14-052, C-25, BRD §5.1.
- Note: TiE method and DPIIT review screen not described.

### SF-IDR-09 · Outbound NSWS messages: acknowledgement, status, certificate, retries, daily report

| Item | Detail |
|---|---|
| Actor | BHASKAR NSWS outbound integration; recognition officers |
| Group | System flows |
| Sub-journeys | Not stated |
| Prototype | Built (journey list) |
| Existing portal | Modified · In SIH today: Yes (journey list) |
| Integrations | NSWS |
| Source | https://prototype.bhaskardev.in/docs/n/4bda8001-ed2d-5bf2-b08e-5269c339a9b1 |

**Objective.** Keep NSWS informed of NSWS-filed applications, with retries and a daily officer report; contract owned by UJ-IDR-33.

**Trigger and pre-conditions.**
- NSWS-filed application has an event: intake, status, clarification, DPIIT number and certificate.

**Main flow.**
1. BHASKAR sends the message; unaccepted ones retry 1, 5, 15, 60 minutes, then hourly for 24 hours, then Failed for officer re-send (DEC-IDR-098).
2. Daily bell and e-mail report: Failed, Retrying, Queued.

**Alternative and exception flows.**
- Other exceptions: Not stated (UJ-IDR-33).

**Business rules and validations.**
- **BR-SF09-01** Messages cover acknowledgement, status changes, clarifications, DPIIT number, certificate.
- **BR-SF09-02** Retry 1, 5, 15, 60 minutes, then hourly for 24 hours; then Failed (DEC-IDR-098).

**Changes from today's Startup India Hub (SIH).**
- Not stated.

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0182 | Startups alerted at each stage; download certificate. | Partial · Certificate sent to NSWS | None (journey level) |
| RTM-0585 | BHASKAR connected to NSWS. | Partial · Outbound messages | None (journey level) |
| RTM-0587 | NSWS applications reach BHASKAR; acknowledgement sent. | Partial · Acknowledgement sent | None (journey level) |
| RTM-0588 | Startups check status and decision on NSWS. | Full · Status and outcome sent | None (journey level) |
| RTM-0732 | NSWS and BHASKAR share one application record status. | Partial · Same record behind status | None (journey level) |

**Open points and notes.**
- DEC-IDR-098; SF-IDR-07: archive and expiry not sent (Prashant, 19 Nov 2026).

### SF-IDR-10 · Startup Mahakumbh registration API: link existing user or create BHASKAR ID

| Item | Detail |
|---|---|
| Actor | Startup Mahakumbh portal calling event registration API; identity service links or creates account |
| Group | System flows |
| Sub-journeys | J-IDR-068 Event registration API (Startup Mahakumbh) |
| Prototype | Built (journey list) (no BHASKAR page needed) |
| Existing portal | Modified · In SIH today: Yes |
| Integrations | Event platforms (Startup Mahakumbh only in R1) |
| Source | https://prototype.bhaskardev.in/docs/n/ef2efc63-43cb-5f1b-8afe-65bdf4df9d03 |

**Objective.** Give each registrant a BHASKAR ID by linking to the user with the same e-mail or creating an unverified Individual contact card with activation link. No password is sent.

**Trigger and pre-conditions.**
- Person registers on the event site; portal calls API with partner credentials from allowed IP.

**Main flow.**
1. Portal sends names, e-mail, mobile, organisation name, event registration ID.
2. Known e-mail: result "linked" with BHASKAR ID, nothing else changes.
3. New e-mail: Individual, no password or persona, status Invited; result "created".
4. "Activate your BHASKAR account" e-mail: mobile OTP and password; then Onboarding. Calls logged.

**Alternative and exception flows.**
- Mobile held by another user: not copied; new OTP-verified mobile at activation.
- Auth, field or rate-limit failure: error code. Repeat: idempotent.

**Business rules and validations.**
- **BR-SF10-01** Only Startup Mahakumbh in R1 (DEC-IDR-023).
- **BR-SF10-02** Credentials, IP allow-list, rate limit from API partner registry.
- **BR-SF10-03** Reply: BHASKAR ID with "created" or "linked", or error code.
- **BR-SF10-04** Password never sent; one mobile per user; API idempotent, logged.

**Changes from today's Startup India Hub (SIH).**
- Generic event API dropped - Decided 11 Nov 2026, journey 9, Navneet; DPIIT reply #12 - Not stated
- IP allow-list, rate limit, activation link new - Prashant, 14 Nov 2026 - Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0840 | Event API creates account and BHASKAR ID, e-mails set-password link. | Full · Event registration API | J-IDR-068 |

**Open points and notes.**
- Contradiction: change list says mobile conflict refuses registration; rules say account created without it; confirm.
- DEC-IDR-023 kept.

### SF-IDR-11 · Aggregate recognition feeds to data.gov.in and TEJAS; PRAYAS push off

| Item | Detail |
|---|---|
| Actor | Nightly data.gov.in recount and TEJAS API; PRAYAS / PM-DARPAN push off |
| Group | System flows |
| Sub-journeys | J-IDR-067 Recognition data feeds |
| Prototype | Built (journey list) (screen: Data feeds) |
| Existing portal | Modified · In SIH today: Yes |
| Integrations | data.gov.in (X-32); TEJAS (X-33); PRAYAS / PM-DARPAN (off) |
| Source | https://prototype.bhaskardev.in/docs/n/c99bbd0f-c3cf-5488-83a0-a6cca62911be |

**Objective.** Keep today's aggregate feeds: nightly dataset and five TEJAS calls; PRAYAS push stays off in R1.

**Trigger and pre-conditions.**
- Nightly recount (DEC-IDR-071); TEJAS calls (DEC-IDR-142); credentials after switch date (DEC-IDR-041).

**Main flow.**
1. Nightly recount by year, State, industry; dataset (S No., Year, State, Industry, Count, Last Update) in Excel; screen shows last delivery.
2. TEJAS load call stamps districts; four read calls answer from loaded figures; calls checked and logged.

**Alternative and exception flows.**
- Failed recount retried and reported to DPIIT.
- PRAYAS switched on only on DPIIT request (DEC-IDR-140, DAT-OP-04).

**Business rules and validations.**
- **BR-SF11-01** Aggregates only; totals equal DPIIT dashboard.
- **BR-SF11-02** Exactly five TEJAS calls; reads return TEJAS-loaded figures.
- **BR-SF11-03** After switch date credentials needed; rate-limited, logged.

**Changes from today's Startup India Hub (SIH).**
- TEJAS credentials, rate limit, logging; retried failed runs - DEC-IDR-041 - Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0834 | Nightly data.gov.in dataset by year, state, industry. | Full · Open dataset, nightly | None (journey level) |
| RTM-0835 | TEJAS keeps receiving recognition data via API. | Full · TEJAS recognition API | None (journey level) |
| RTM-0044 | Public pages show recognition statistics and counters. | Partial · Statistics from same counts | J-IDR-067 |

**Open points and notes.**
- Contradiction: Excel format vs source "data.gov.in CSV"; confirm.

### SF-IDR-12 · Internal identity API and shared services: tokens, lookups, audit, masters, statuses

| Item | Detail |
|---|---|
| Actor | IDR identity service: internal Identity API via gateway, plus shared services |
| Group | System flows |
| Sub-journeys | J-IDR-070 Identity API; J-IDR-079 Shared services: audit, masters, persona master, documents, search index, session rules |
| Prototype | Built (journey list) (screens: Shared services; Identity API) |
| Existing portal | Modified · In SIH today: Partly (identity API new) |
| Integrations | None external |
| Source | https://prototype.bhaskardev.in/docs/n/28b92163-150b-5ebc-9445-b073f1b61816 |

**Objective.** Make IDR the single identity source: services check tokens and read users, entities, personas, statuses, roles via one internal API. Provide audit log, masters, document storage, index events, session rules.

**Trigger and pre-conditions.**
- Every gateway request; any service needing user or entity data; each published change sends an index event.
- Service-to-service credentials; internal only.

**Main flow.**
1. (J-IDR-070) Token check returns valid/invalid with user ID, BHASKAR ID, roles, expiry.
2. Look up user, entity (BHASKAR ID, Entity ID, DPIIT number), entity users, permissions; fields by RBAC; logged; change events published (IDR-OP-82).
3. (J-IDR-079) Changes write append-only audit entry (actor, role, action, record, old/new values, reason, time, IP).
4. Files stored after type and size check; index events to Search; session rules follow Security policy.

**Alternative and exception flows.**
- Non-Active token "invalid"; soft-deleted returned as Deleted; unknown ID "not found".
- Bad file refused; index failure retried; master in use only made inactive.

**Business rules and validations.**
- **BR-SF12-01** Identity API internal only; RBAC fields.
- **BR-SF12-02** Token valid only for Active user.
- **BR-SF12-03** Records never removed; unknown ID "not found"; calls logged.
- **BR-SF12-04** Audit: one append-only table per service group (F8.6.1-12); immutable (BR-IDR-712).
- **BR-SF12-05** Master in use made inactive, never deleted (X-PJ-11).
- **BR-SF12-06** One active session (SIH-NFR-SEC-022), warning kept (DEC-IDR-070).
- **BR-SF12-07** Application: Submitted, Under review, Incomplete, Approved, Rejected, Archived, Expired, Cancelled.
- **BR-SF12-08** Account: Active, Invited, Disabled for inactivity, Suspended, Revoked, Deleted; lock is flag "Locked until `<time>`".
- **BR-SF12-09** Membership: Invited, Active, Deactivated, Removed; "Left" not in R1.
- **BR-SF12-10** Persona: Under DPIIT review, Clarification asked, Verified, Rejected; Deleted if removed.
- **BR-SF12-11** Persona master sets allowed combinations.

**Changes from today's Startup India Hub (SIH).**
- New internal identity API - Not stated - RFP §8.5, p.72; RFP §8.6.1, p.74
- Change events; append-only audit - IDR-OP-82, 20 Nov 2026; BR-IDR-712, 17 Nov 2026 - RFP §8.15.7 req 1, p.106
- Masters made inactive - Prashant with Navneet, 11 Nov 2026 (X-PJ-11) - Not stated

**Requirements traceability (RTM).**

| RTM ID | Requirement (own words, max 15 words) | Coverage | Sub-journey |
|---|---|---|---|
| RTM-0118 | Central registry is master record for participants, roles, verification. | Partial · Registry read by all services | J-IDR-070 |
| RTM-0117 | Participants join through verified, auditable process with roles. | Partial · Auditable onboarding | J-IDR-079 |
| RTM-0660 | Audit logs record every event by users, admins, systems. | Partial · Audit of identity events | J-IDR-079 |

**Open points and notes.**
- Note: audit retention "as DPIIT sets"; no value stated.



# 6. Scope and requirements (RTM)

This section sets out what module IDR (Identity, profile and recognition) covers in Release R1. It restates the module's Scope page: IDR's requirements taken from the requirements traceability matrix (RTM), grouped into buckets and, inside each bucket, by area. IDR spans Entity & User Management, Profile Management and Startup Recognition (R1). Every requirement has a Source: **RFP** means the RFP asks for it (the cell also gives the RFP section and a reference such as F8.6.1-03 or N8.12.2-01); **Existing platform** means today's portals already do it although the RFP does not ask for it (most of these rows name Today's Startup India Hub); **Discussion** means it was decided in project discussion and is not in the RFP. Existing platform and Discussion rows usually also name the related RFP area and, for some rows, a decision (DEC-IDR-…), a journey or an SIH-FR reference. Each In R1 row lists the journeys that cover it.

Counts as given by the source:

| Bucket | Area | Count |
|---|---|---|
| Conflicts to close | - | 0 |
| In R1 | Entity and User Management | 85 |
| In R1 | Profile Management | 22 |
| In R1 | Startup Recognition | 40 |
| In R1 | Webform Management | 3 |
| In R1 | Integrations | 1 |
| In R1 | Platform and Security | 2 |
| In R1 | Business Rules Management | 2 |
| **In R1 total** | | **155** |
| Not in R1 | Webform Management | 2 |
| Not in R1 | Startup Recognition | 10 |
| Not in R1 | Entity and User Management | 20 |
| Not in R1 | Profile Management | 6 |
| **Not in R1 total** | | **38** |

The tables below hold one row per RTM ID (193 rows); every table matches the count above.

**Reading the tables**
- Some RTM IDs carry a note from the source, shown in brackets after the ID: "also R2", "also R3", "also R2, R3" or "also FE". The source does not explain FE.
- Journeys are shown as the journey ID followed by its sub-journey IDs in brackets, for example UJ-IDR-07 (J-IDR-012). A journey ID with no brackets has no sub-journey listed in the source.
- "+N more, not named in source": on 12 rows the source page showed only the first two journeys and a count of the rest, so those journeys cannot be named here.
- Three rows cite journeys outside the UJ-IDR / SF-IDR series: LGI-J04 (viewing Seed Fund information on BHASKAR), LGI-J05 (seeing MAARG mentorship information and going to MAARG), WRF-J25 (defining profile templates per persona) and DAT-J04 (downloading today's standard reports).
- The Not in R1 list gives no journeys (shown as "Not stated"). Instead each row has a Release value: Removed, except RTM-0193 (Not planned), RTM-0201 (R3) and RTM-0109 (R2R3, written this way in the source). The source gives no reasons for these values. Several Removed rows repeat or closely match an In R1 requirement (for example RTM-0721 has the same wording as RTM-0707), so check the In R1 tables before reading a Removed row as out of scope.

## Conflicts to close (0)

No conflicts are open. The source states that the requirements are consistent with the decisions taken, and that every function live on today's Hub is either included in R1 or settled by a decision.

## In R1 · Entity and User Management (85)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys |
|---|---|---|---|
| RTM-0012 | Onboarding wizard with persona choice. | Existing platform (Today's Startup India Hub; Area: RFP §8.4.1) | UJ-IDR-07 (J-IDR-012) |
| RTM-0103 | Sign-up as individuals or institutions. | RFP §8.6.1 (F8.6.1-03) | UJ-IDR-01 (J-IDR-001); UJ-IDR-24 (J-IDR-016); +2 more, not named in source |
| RTM-0104 | Registration captures entity details. | RFP §8.6.1 (F8.6.1-04) | UJ-IDR-07 (J-IDR-012); UJ-IDR-11 |
| RTM-0105 | Verification documents uploaded. | RFP §8.6.1 (F8.6.1-05) | UJ-IDR-07 (J-IDR-012); UJ-IDR-11 |
| RTM-0106 | Entity has primary Entity Administrator. | RFP §8.6.1 (F8.6.1-06) | UJ-IDR-12 (J-IDR-020); UJ-IDR-21 (J-IDR-031); +2 more, not named in source |
| RTM-0107 | Track status; clarification alerts. | RFP §8.6.1 (F8.6.1-07) | UJ-IDR-08 (J-IDR-014); SF-IDR-07 (J-IDR-085, J-IDR-086) |
| RTM-0108 | Verified entity adds, manages, deactivates users with configurable permissions. | RFP §8.6.1 (F8.6.1-08) | UJ-IDR-12 (J-IDR-020); UJ-IDR-29 (J-IDR-036) |
| RTM-0110 (also R3) | Verification of registered entities and users follows a multi-level approval workflow. | RFP §8.6.1 (F8.6.1-10) | UJ-IDR-19 (J-IDR-043); UJ-IDR-08 (J-IDR-081); UJ-IDR-11 |
| RTM-0111 | Details checked against MCA21, GSTN, PAN. | RFP §8.6.1 (F8.6.1-11) | UJ-IDR-07 (J-IDR-012); SF-IDR-03 (J-IDR-071, J-IDR-072, J-IDR-073); UJ-IDR-11 |
| RTM-0112 | DPIIT approves or rejects with remarks; audited. | RFP §8.6.1 (F8.6.1-12) | UJ-IDR-19 (J-IDR-043); UJ-IDR-11 |
| RTM-0113 | DPIIT manages role and permission templates per entity type | RFP §8.6.1 (F8.6.1-13) | UJ-IDR-23 (J-IDR-055) |
| RTM-0115 | DPIIT revokes or suspends access for violation, inactivity or security. | RFP §8.6.1 (F8.6.1-15) | UJ-IDR-21 (J-IDR-032); SF-IDR-07 (J-IDR-090) |
| RTM-0116 | Onboarding covers registration, verification, roles. | RFP §8.6.1 (F8.6.1-01) | UJ-IDR-01 (J-IDR-001) |
| RTM-0117 | Secure auditable onboarding with fitting roles and permissions. | RFP §8.6.1 (F8.6.1-02) | UJ-IDR-12 (J-IDR-020); UJ-IDR-19 (J-IDR-043); +2 more, not named in source |
| RTM-0118 | Central Entity and User Registry is master record of participants, roles, verification, hierarchy. | RFP §8.6.1 (F8.6.1-19) | UJ-IDR-28 (J-IDR-033, J-IDR-034); UJ-IDR-29 (J-IDR-035, J-IDR-041); +2 more, not named in source |
| RTM-0119 | Unique Entity ID and User ID. | RFP §8.6.1 (F8.6.1-20) | UJ-IDR-01 (J-IDR-001, J-IDR-080); UJ-IDR-28 (J-IDR-033); UJ-IDR-11 |
| RTM-0123 | Users manage own e-mail, mobile, password, consents, notifications. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-10 (J-IDR-006, J-IDR-007, J-IDR-008, J-IDR-009, J-IDR-010) |
| RTM-0125 | Session handling as today: one active session, warning, idle and absolute timeouts. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | SF-IDR-04 (J-IDR-061) |
| RTM-0126 | Password change, reset, expiry under policy. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-05 (J-IDR-002); UJ-IDR-06 (J-IDR-003); +2 more, not named in source |
| RTM-0128 | Admins sign in with password and second factor | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-23 (J-IDR-030) |
| RTM-0129 | Admins view and maintain own profile | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-23 (J-IDR-030) |
| RTM-0130 | Super Admins create admin users, assign roles | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-23 (J-IDR-029) |
| RTM-0131 | DPIIT manages account lifecycle; re-enable by ticket. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-06 (J-IDR-003); UJ-IDR-10 (J-IDR-011); +4 more, not named in source |
| RTM-0132 | Correct home page after log-in. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-05 (J-IDR-002) |
| RTM-0133 | R1 single sign-on provider for Seed Fund and state portals (DEC-IDR-082). | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-27 (J-IDR-004, J-IDR-069, J-IDR-098, J-IDR-108) |
| RTM-0134 | Applicant accounts auto-created with set-password link. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | UJ-IDR-06 (J-IDR-003); SF-IDR-02 (J-IDR-063) |
| RTM-0135 | Correct and resubmit after rejection. | Discussion (Area: RFP §8.6.1) | UJ-IDR-08 (J-IDR-014) |
| RTM-0136 | One BHASKAR ID per user; no switcher. | Discussion (Area: RFP §8.6.1) | UJ-IDR-01 (J-IDR-001); UJ-IDR-05 (J-IDR-002) |
| RTM-0137 | Log-in by e-mail only; CIN withdrawn. | Discussion (Area: RFP §8.6.1) | UJ-IDR-05 (J-IDR-002); SF-IDR-05 (J-IDR-005, J-IDR-096) |
| RTM-0139 | No administrator: helpdesk ticket; DPIIT changes administrator. | Discussion (Area: RFP §8.6.1) | UJ-IDR-25 (J-IDR-021); UJ-IDR-29 (J-IDR-037) |
| RTM-0140 | Migrated users' first log-in: BHASKAR ID page, new terms, OTP reset if needed. | Discussion (Area: RFP §8.6.1) | SF-IDR-05 (J-IDR-092, J-IDR-095, J-IDR-096) |
| RTM-0141 | Several personas per participant. | Discussion (Area: RFP §8.6.1) | UJ-IDR-08 (J-IDR-013) |
| RTM-0145 | Add personas via Manage Personas. | Discussion (Area: RFP §8.6.1) | UJ-IDR-08 (J-IDR-013) |
| RTM-0147 | No removal while application in progress. | Discussion (Area: RFP §8.6.1) | UJ-IDR-09 (J-IDR-015) |
| RTM-0150 | Organisations to DPIIT; individuals auto-verify (DEC-IDR-085). | Discussion (Area: RFP §8.6.1) | UJ-IDR-07 (J-IDR-012); UJ-IDR-19 (J-IDR-043); +2 more, not named in source |
| RTM-0151 | Documents gathered in onboarding, fixed per persona. | Discussion (Area: RFP §8.6.1) | UJ-IDR-07 (J-IDR-012) |
| RTM-0152 | Administrator only removes permissions from role defaults. | Discussion (Area: RFP §8.6.1) | UJ-IDR-12 (J-IDR-020); UJ-IDR-23 (J-IDR-055) |
| RTM-0153 | Several administrators; appointed without approval; one always active; else DPIIT (RTM-0139). | Discussion (Area: RFP §8.6.1) | UJ-IDR-12 (J-IDR-020) |
| RTM-0154 | R1 workflow and checks fixed in service. | Discussion (Area: RFP §8.6.1) | UJ-IDR-07 (J-IDR-012); UJ-IDR-19 (J-IDR-043) |
| RTM-0156 | Super Admin creates department admins; official e-mail, activation link, OTP reset, MFA | Discussion (Area: RFP §8.6.1) | UJ-IDR-23 (J-IDR-029, J-IDR-030) |
| RTM-0159 | DPIIT queue: organisations, failed individuals. | Discussion (Area: RFP §8.6.1) | UJ-IDR-07 (J-IDR-012); UJ-IDR-19 (J-IDR-043); +2 more, not named in source |
| RTM-0162 | Log-in e-mail change: current password, OTP to new address only. | Discussion (Area: RFP §8.6.1) | UJ-IDR-10 (J-IDR-006) |
| RTM-0238 | LetsVenture e-mail OTP confirms membership. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.5) | UJ-IDR-07 (J-IDR-012); SF-IDR-08 (J-IDR-077) |
| RTM-0579 | MCA verifies CIN/LLPIN at registration. | RFP §8.12.1 (F8.12.1-01) | UJ-IDR-07 (J-IDR-012); SF-IDR-03 (J-IDR-071); UJ-IDR-11 |
| RTM-0581 | CIN/LLPIN validated; name, date locked. | Existing platform (Today's Startup India Hub; Area: RFP §8.12.1) | UJ-IDR-07 (J-IDR-012); SF-IDR-03 (J-IDR-071); UJ-IDR-11 |
| RTM-0583 | PAN verified with Income Tax. | RFP §8.12.2 (N8.12.2-01) | UJ-IDR-07 (J-IDR-012); SF-IDR-03 (J-IDR-072); UJ-IDR-11 |
| RTM-0584 (also FE) | With the entity's consent, ITR data is fetched from Income Tax for verification, eligibility assessment and programme compliance checks. | RFP §8.12.2 (N8.12.2-02) | SF-IDR-03 (J-IDR-072) |
| RTM-0657 | Several password recovery options. | RFP §8.15.6 (N8.15.6 (14)-01) | UJ-IDR-06 (J-IDR-003); UJ-IDR-30 (J-IDR-040) |
| RTM-0687 | Child lists reload when the parent value changes. | Existing platform (Today's Startup India Hub) | SF-IDR-04 (J-IDR-060) |
| RTM-0690 | Geography masters kept and served with naming rules. | Existing platform (Today's Startup India Hub) | SF-IDR-04 (J-IDR-060) |
| RTM-0691 | Business masters maintained, incl. rejection and incomplete reasons | Existing platform (Today's Startup India Hub) | UJ-IDR-18 (J-IDR-045); SF-IDR-04 (J-IDR-060) |
| RTM-0692 | Persona fields use masters; Government Bodies pick ministry then department. | Existing platform (Today's Startup India Hub) | UJ-IDR-21 (J-IDR-031); SF-IDR-04 (J-IDR-060) |
| RTM-0693 | Tag masters served read-only, locale-aware; CMS and platform consistent | Existing platform (Today's Startup India Hub) | SF-IDR-04 (J-IDR-060); UJ-IDR-32 (J-IDR-052) |
| RTM-0695 | Forms and filters get selection lists for stages, technologies, ministries, universities. | Existing platform (Today's Startup India Hub) | SF-IDR-04 (J-IDR-060) |
| RTM-0697 | Log-in by e-mail, password, OTP, or Google. | Discussion | UJ-IDR-05 (J-IDR-002); UJ-IDR-02 (J-IDR-078) |
| RTM-0698 | Persona needed; onboarding or Do It Later. | Discussion | UJ-IDR-05 (J-IDR-002); UJ-IDR-07 (J-IDR-012) |
| RTM-0702 | Personas listed under "You are onboarded as …". | Discussion | UJ-IDR-08 (J-IDR-013) |
| RTM-0703 | Only unheld account-type personas offered. | Discussion | UJ-IDR-08 (J-IDR-013) |
| RTM-0704 | Basic information read-only. | Discussion | UJ-IDR-08 (J-IDR-013) |
| RTM-0705 | Reuses Step 3 persona form. | Discussion | UJ-IDR-08 (J-IDR-013) |
| RTM-0707 | No persona: Home blocked, onboarding. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0709 | Order: persona, basic, persona details. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0710 | Onboarding page blocks Home until submit. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0711 | Step 1 personas by account type. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0712 | Screens headed "Onboard as …". | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0713 | Step 2: Contact Card, common form. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0714 | Step 3 shows chosen persona only. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0715 | Founder individual; company data with Startup. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0716 | Startup persona carries company details. | Discussion | UJ-IDR-07 (J-IDR-012); UJ-IDR-11 |
| RTM-0717 | Steps 1 to 3 submitted together. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0719 | Locks depend on verification. | Discussion | UJ-IDR-08 (J-IDR-014) |
| RTM-0720 | Do It Later: landing page; icon opens onboarding. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0722 (also R3) | Founder and Startup are two entities with own BHASKAR IDs; an R1 user has one BHASKAR ID (DEC-IDR-059); linking both to one login is R3. | Discussion | UJ-IDR-01 (J-IDR-001) |
| RTM-0723 | CIN/LLPIN, PAN unique; "Request to join". | Discussion | UJ-IDR-07 (J-IDR-012); UJ-IDR-25 (J-IDR-021); +2 more, not named in source |
| RTM-0724 | Entity Administrator approves each join request. | Discussion | UJ-IDR-25 (J-IDR-021) |
| RTM-0725 | Mentor, Investor: TiE, LetsVenture, self-declare. | Discussion | UJ-IDR-07 (J-IDR-012); SF-IDR-08 (J-IDR-077) |
| RTM-0726 | Locks open on verification. | Discussion | UJ-IDR-08 (J-IDR-014) |
| RTM-0727 | Limited access before verification. | Discussion | UJ-IDR-07 (J-IDR-012) |
| RTM-0728 | Before verification: status, drafting, chatbot allowed. | Discussion | UJ-IDR-08 (J-IDR-014) |
| RTM-0729 | Manage Users, publishing, applications locked. | Discussion | UJ-IDR-08 (J-IDR-014); UJ-IDR-12 (J-IDR-020) |
| RTM-0737 | Entity holds BHASKAR ID, user is login account, link table joins them. | Discussion | SF-IDR-05 (J-IDR-095) |
| RTM-0838 | DPIIT resets password by reset link; no default password. | Existing platform (Today's Startup India Hub; DEC-IDR-071; Area: RFP §8.6.1) | UJ-IDR-30 |
| RTM-0839 | Individual can switch to Startup; ID stays, personas end. | Existing platform (Today's Startup India Hub; DEC-IDR-072; Area: RFP §8.6.1) | UJ-IDR-24 |
| RTM-0840 | Event API creates account and BHASKAR ID, e-mails set-password link. | Existing platform (Today's Startup India Hub; DEC-IDR-072; Area: RFP §8.6.1) | SF-IDR-10 |
| RTM-0845 | DPIIT admin creates a Government Body account and publishes its profile, as today. | Existing platform (Today's Startup India Hub; DEC-IDR-074; Area: RFP §8.6.1) | UJ-IDR-21 (J-IDR-031) |

## In R1 · Profile Management (22)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys |
|---|---|---|---|
| RTM-0018 | Dashboard: applications, statuses, pending actions. | Existing platform (Today's Startup India Hub; Area: RFP §8.4.1) | UJ-IDR-09 (J-IDR-018) |
| RTM-0146 | Sensitive profile field list fixed in code. | Discussion (Area: RFP §8.6.1) | UJ-IDR-19 (J-IDR-044) |
| RTM-0157 | Verified-field changes reviewed on workflow service, one level (DEC-IDR-090); list fixed in R1. | Discussion (Area: RFP §8.6.1) | UJ-IDR-19 (J-IDR-044) |
| RTM-0168 | Participants build and maintain a digital profile. | RFP §8.6.2 (F8.6.2-02) | UJ-IDR-26 (J-IDR-017) |
| RTM-0169 | Profiles hold structured data: overview, sector focus, products or services. | RFP §8.6.2 (F8.6.2-03) | UJ-IDR-26 (J-IDR-017) |
| RTM-0170 | Keep address, key personnel, certifications, sector expertise current. | RFP §8.6.2 (F8.6.2-04) | UJ-IDR-26 (J-IDR-017, J-IDR-019) |
| RTM-0171 | Licences, awards, certifications uploaded. | RFP §8.6.2 (F8.6.2-05) | UJ-IDR-26 (J-IDR-017, J-IDR-087) |
| RTM-0172 (also FE) | Participants decide which profile parts are public, private or visible only to chosen counterparties. | RFP §8.6.2 (F8.6.2-06) | UJ-IDR-26 (J-IDR-017); UJ-IDR-10 (J-IDR-109) |
| RTM-0173 (also R2, R3) | One profile dashboard summarises a participant's involvement in programmes, funding, mentorships and recognitions. | RFP §8.6.2 (F8.6.2-07) | UJ-IDR-09 (J-IDR-018); LGI-J04; LGI-J05 |
| RTM-0174 (also R2) | DPIIT sets a profile template for each entity type, with mandatory and optional fields, documents and validation rules. | RFP §8.6.2 (F8.6.2-08) | WRF-J25; UJ-IDR-07 (J-IDR-012) |
| RTM-0175 (also R3) | DPIIT checks changed profile information through a configurable review workflow. | RFP §8.6.2 (F8.6.2-09) | UJ-IDR-19 (J-IDR-044) |
| RTM-0176 | Real-time MCA21, PAN and registry checks. | RFP §8.6.2 (F8.6.2-10) | UJ-IDR-26 (J-IDR-017); SF-IDR-03 (J-IDR-071) |
| RTM-0177 | Onboarded verified participants manage own profile. | RFP §8.6.2 (F8.6.2-01) | UJ-IDR-26 (J-IDR-017) |
| RTM-0197 | DPIIT assigns beneficiary tags to startups | Existing platform (Today's Startup India Hub; Area: RFP §8.6.3) | UJ-IDR-32 (J-IDR-052) |
| RTM-0315 | Admins create badges, assign or remove in bulk by e-mail | Existing platform (Today's Startup India Hub; Area: RFP §8.6.10) | UJ-IDR-32 (J-IDR-052) |
| RTM-0383 | Users see badge definitions on profiles | Existing platform (Today's Startup India Hub; Area: RFP §8.6.14) | UJ-IDR-32 (J-IDR-052) |
| RTM-0384 | Admins award one-time 'SIH Verified' badge to enabler profiles. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.14) | UJ-IDR-19 (J-IDR-043); UJ-IDR-32 (J-IDR-052) |
| RTM-0656 | Profile data pre-fills forms elsewhere. | RFP §8.15.6 (N8.15.6 (13)-01) | UJ-IDR-26 (J-IDR-017) |
| RTM-0699 | One profile with common and persona sections, edited via Edit Profile. | Discussion | UJ-IDR-26 (J-IDR-017) |
| RTM-0701 | One profile per entity; one section per persona. | Discussion | UJ-IDR-26 (J-IDR-017) |
| RTM-0718 | Draft until verified; services locked. | Discussion | UJ-IDR-08 (J-IDR-014); UJ-IDR-07 (J-IDR-012); UJ-IDR-11 |
| RTM-0738 | One template per persona. | Discussion | UJ-IDR-07 (J-IDR-012) |

## In R1 · Startup Recognition (40)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys |
|---|---|---|---|
| RTM-0149 | Only incomplete DeepTech applications edited, on BHASKAR, pushed to NSWS | Discussion (Area: RFP §8.6.1) | UJ-IDR-15 (J-IDR-025) |
| RTM-0164 | Incomplete recognition applications never auto-rejected, as today (DEC-IDR-132) | Discussion (Area: RFP §8.6.1) | UJ-IDR-15 (J-IDR-024, J-IDR-025); UJ-IDR-18 (J-IDR-045); SF-IDR-07 (J-IDR-089) |
| RTM-0165 | Open applications of a deactivated evaluator move to other officers | Discussion (Area: RFP §8.6.1) | UJ-IDR-18 (J-IDR-048, J-IDR-091) |
| RTM-0166 | DPIIT moves a CIN and its recognition between accounts (CIN remap), as today. | Discussion (Area: RFP §8.6.1) | UJ-IDR-29 (J-IDR-047) |
| RTM-0180 | Startups file recognition application online with entity details | RFP §8.6.3 (F8.6.3-02) | UJ-IDR-14 (J-IDR-023); SF-IDR-02 (J-IDR-063) |
| RTM-0181 | Startups attach supporting documents in prescribed formats | RFP §8.6.3 (F8.6.3-03) | UJ-IDR-14 (J-IDR-023); UJ-IDR-15 (J-IDR-025) |
| RTM-0182 | Startups track status, get alerts, download certificate once approved | RFP §8.6.3 (F8.6.3-04) | UJ-IDR-15 (J-IDR-024); UJ-IDR-33 (J-IDR-074); +3 more, not named in source |
| RTM-0183 | Recognised startups request logo use with declaration and documents | RFP §8.6.3 (F8.6.3-05) | UJ-IDR-17 (J-IDR-104, J-IDR-105) |
| RTM-0184 | Startups follow logo application status with alerts | RFP §8.6.3 (F8.6.3-06) | UJ-IDR-17 (J-IDR-104, J-IDR-105) |
| RTM-0185 | DPIIT sets eligibility parameters: entity type, turnover, age, innovation | RFP §8.6.3 (F8.6.3-07) | UJ-IDR-14 (J-IDR-023); SF-IDR-04 (J-IDR-059) |
| RTM-0187 | DPIIT examines applications, approves or rejects recognition and logo requests | RFP §8.6.3 (F8.6.3-09) | UJ-IDR-18 (J-IDR-045, J-IDR-050) |
| RTM-0188 | Recognition process runs in line with department policies | RFP §8.6.3 (F8.6.3-01) | UJ-IDR-16 (J-IDR-026); UJ-IDR-18 (J-IDR-045, J-IDR-084); SF-IDR-02 (J-IDR-063) |
| RTM-0189 | Unique recognition ID per approved entity. | RFP §8.6.3 (F8.6.3-10) | UJ-IDR-04 (J-IDR-028); UJ-IDR-18 (J-IDR-045); +3 more, not named in source |
| RTM-0190 | Partners confirm recognition status via secured API. | RFP §8.6.3 (F8.6.3-11) | SF-IDR-06 (J-IDR-065) |
| RTM-0191 | Registry searchable for status. | RFP §8.6.3 (F8.6.3-12) | UJ-IDR-04 (J-IDR-028); SF-IDR-01 (J-IDR-076) |
| RTM-0194 | Certificate lapses when validity ends | Existing platform (Today's Startup India Hub; Area: RFP §8.6.3) | UJ-IDR-15 (J-IDR-024); SF-IDR-07 (J-IDR-089) |
| RTM-0195 | Certificate produced on approval. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.3) | UJ-IDR-04 (J-IDR-028); UJ-IDR-20 (J-IDR-046); SF-IDR-01 (J-IDR-076, J-IDR-083) |
| RTM-0196 | DPIIT gets recognition reports and exports, as today | Existing platform (Today's Startup India Hub; Area: RFP §8.6.3) | DAT-J04; UJ-IDR-18 (J-IDR-050); UJ-IDR-36 (J-IDR-053) |
| RTM-0198 | R1 runs on reviewer-then-approver workflow; passing Private Limited and LLP auto-approved | Discussion (Area: RFP §8.6.3) | UJ-IDR-18 (J-IDR-045, J-IDR-084) |
| RTM-0199 (also R3) | In R1 DPIIT keeps eligibility parameters as lists of values (DEC-IDR-086) and adjusts pre-built workflow levels and approvers (DEC-IDR-085); new workflow design is R3. | Discussion (Area: RFP §8.6.3) | SF-IDR-04 (J-IDR-059) |
| RTM-0282 | NSA Winner/Finalist tags by year, bulk upload, confirmed removal | Existing platform (Today's Startup India Hub; Area: RFP §8.6.8) | UJ-IDR-32 (J-IDR-052) |
| RTM-0450 | Age check against configured maximum, with sector exceptions | Existing platform (Today's Startup India Hub; Area: RFP §8.8.4) | UJ-IDR-14 (J-IDR-023); SF-IDR-04 (J-IDR-059); UJ-IDR-18 (J-IDR-084) |
| RTM-0585 | BHASKAR connects with NSWS | RFP §8.12.3 (F8.12.3-01) | SF-IDR-02 (J-IDR-063, J-IDR-064); UJ-IDR-33 (J-IDR-074); SF-IDR-09 |
| RTM-0586 (also FE) | From the NSWS portal, startups apply for recognition, tax exemption certificates and other incentives. | RFP §8.12.3 (F8.12.3-02) | UJ-IDR-14 (J-IDR-023); SF-IDR-02 (J-IDR-063); UJ-IDR-33 (J-IDR-074) |
| RTM-0587 | NSWS applications pass to BHASKAR; startup gets acknowledgement | RFP §8.12.3 (F8.12.3-03) | UJ-IDR-18 (J-IDR-045); SF-IDR-02 (J-IDR-064, J-IDR-063); +4 more, not named in source |
| RTM-0588 | Startups view status and outcome on NSWS | RFP §8.12.3 (F8.12.3-04) | UJ-IDR-15 (J-IDR-024); UJ-IDR-33 (J-IDR-074); SF-IDR-09 |
| RTM-0590 | Two-way DigiLocker and EntityLocker integration for pulling and pushing documents. | RFP §8.12.4 (F8.12.4-01) | SF-IDR-01 (J-IDR-075) |
| RTM-0591 | DigiLocker and EntityLocker used only with explicit consent. | RFP §8.12.4 (F8.12.4-02) | UJ-IDR-10 (J-IDR-010); SF-IDR-01 (J-IDR-075) |
| RTM-0730 | Applied on NSWS only, no BHASKAR form; BHASKAR processes it | Discussion | UJ-IDR-14 (J-IDR-023); SF-IDR-02 (J-IDR-063) |
| RTM-0732 | NSWS and BHASKAR show same status from one record | Discussion | UJ-IDR-15 (J-IDR-024); UJ-IDR-33 (J-IDR-074); SF-IDR-09 |
| RTM-0735 | NSWS application creates or links Startup entity, login and application | Discussion | UJ-IDR-14 (J-IDR-023); SF-IDR-02 (J-IDR-063) |
| RTM-0833 | Each certificate has a blockchain record, verifiable by blockchain ID. | Existing platform (Today's Startup India Hub; DEC-IDR-044; Area: RFP §8.6.3) | SF-IDR-01 (J-IDR-076) |
| RTM-0834 | Nightly data.gov.in dataset by year, state, industry. | Existing platform (Today's Startup India Hub; DEC-IDR-071; Area: RFP §8.6.3) | SF-IDR-11 |
| RTM-0835 | TEJAS keeps receiving recognition data via API. | Existing platform (Today's Startup India Hub; DEC-IDR-071; Area: RFP §8.6.3) | SF-IDR-11 |
| RTM-0836 | Rejected application archived after 15 days; reapply allowed. | Existing platform (Today's Startup India Hub; DEC-IDR-071; Area: RFP §8.6.3) | SF-IDR-07 |
| RTM-0837 | Dashboard shows applications by status, daily counts; summary downloads | Existing platform (Today's Startup India Hub; DEC-IDR-071; Area: RFP §8.6.3) | UJ-IDR-36 |
| RTM-0841 | Link existing recognition using number, CIN, PAN and OTPs, as today | Existing platform (Today's Startup India Hub; DEC-IDR-072; Area: RFP §8.6.3) | UJ-IDR-13 |
| RTM-0842 | Transfer recognition to another startup account after OTP confirmation | Existing platform (Today's Startup India Hub; DEC-IDR-072; Area: RFP §8.6.3) | UJ-IDR-13 |
| RTM-0843 | DPIIT cancels a recognition with a reason; dependent 80-IAC and Section 56 certificates cancelled. | Existing platform (Today's Startup India Hub; DEC-IDR-072; Area: RFP §8.6.3) | UJ-IDR-20 |
| RTM-0844 | DPIIT regenerates certificate with changed name, same number; updates incorporation number. | Existing platform (Today's Startup India Hub; DEC-IDR-072; Area: RFP §8.6.3) | UJ-IDR-20 |

## In R1 · Webform Management (3)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys |
|---|---|---|---|
| RTM-0595 | Once-per-login prompt; sectioned state application with drafts, status | Existing platform (Today's Startup India Hub; Area: RFP §8.12.5) | UJ-IDR-35 (J-IDR-106) |
| RTM-0597 | State admins list, view, accept (bulk), reject, mark incomplete | Existing platform (Today's Startup India Hub; Area: RFP §8.12.5) | UJ-IDR-35 (J-IDR-107) |
| RTM-0746 | Privacy page: Public, Logged-in users, Connections or Private per profile part. | Discussion (DEC-IDR-061; Area: RFP §8.6.2) | UJ-IDR-26 (J-IDR-017); UJ-IDR-10 (J-IDR-109) |

## In R1 · Integrations (1)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys |
|---|---|---|---|
| RTM-0598 | Authorised state portals read agreed recognition record by DIPP or DPIIT number. | Existing platform (Today's Startup India Hub; Area: RFP §8.12.5) | SF-IDR-06 (J-IDR-065); UJ-IDR-27 (J-IDR-069); UJ-IDR-35 (J-IDR-106) |

## In R1 · Platform and Security (2)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys |
|---|---|---|---|
| RTM-0607 | DPIIT defines password policies | RFP §8.15.1 (N8.15.1 (3)-01) | UJ-IDR-23 (J-IDR-029); SF-IDR-04 (J-IDR-061) |
| RTM-0610 | DPIIT manages roles, privileges and mapping | RFP §8.15.1 (N8.15.1 (6)-01) | UJ-IDR-23 (J-IDR-029, J-IDR-055) |

## In R1 · Business Rules Management (2)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys |
|---|---|---|---|
| RTM-0764 (also R3) | Today's identity rules are enforced: one account per e-mail ID; unique CIN / LLPIN, PAN and BHASKAR ID; each persona only for nationalities it accepts. | Existing platform (Journey SF-IDR-08; SIH-FR-14-040; Area: RFP §8.6.1) | SF-IDR-04 (J-IDR-058); SF-IDR-08 (J-IDR-082); UJ-IDR-02 (J-IDR-078) |
| RTM-0765 (also R3) | As today, the profile shows how complete it is and prompts for missing sections; services needing a complete profile open only once it is complete. | Existing platform (SIH-FR-15-019; SIH-FR-21-026; Area: RFP §8.6.2) | UJ-IDR-26 (J-IDR-017); SF-IDR-07 (J-IDR-088) |

## Not in R1 · Webform Management (2)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys | Release |
|---|---|---|---|---|
| RTM-0045 | As today, state startup recognition applications (Goa, Uttar Pradesh) are completed and reviewed by State officers. | Existing platform (Today's Startup India Hub; Area: RFP §8.4.1) | Not stated | Removed |
| RTM-0265 | State officers (Goa, Uttar Pradesh) review state recognition applications in status tabs, accepting, rejecting or marking incomplete, singly or in bulk. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.7) | Not stated | Removed |

## Not in R1 · Startup Recognition (10)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys | Release |
|---|---|---|---|---|
| RTM-0052 | As today, partner systems check recognition through a secure web API. | Existing platform (Today's Startup India Hub; Area: RFP §8.4.1) | Not stated | Removed |
| RTM-0086 | NSWS channel: recognition applications come in from NSWS and status updates are sent back. | RFP §8.4.4 (N8.4.4-01) | Not stated | Removed |
| RTM-0148 | Recognition applications can be submitted only on NSWS. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0193 | Front-end features of today's recognition journey that exist only in UAT, not in production. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.3) | Not stated | Not planned |
| RTM-0200 | Recognition review on Approval Workflow in R1 (DPIIT sets levels, approvers; DEC-IDR-085, DEC-IDR-090); logo review with DPIIT Logo team (DEC-IDR-049); designer, new workflows in R3. | Discussion (Area: RFP §8.6.3) | Not stated | Removed |
| RTM-0201 | Graphical design of the recognition approval workflow, and new workflows, arrive with the process designer. | Discussion (Area: RFP §8.6.3) | Not stated | R3 |
| RTM-0589 | Applications for recognition, tax exemption and other incentives are made through NSWS, with acknowledgement and status shown there. | RFP §8.12.3 (N8.12.3-01) | Not stated | Removed |
| RTM-0592 | Documents are fetched from and pushed to DigiLocker and EntityLocker with user or entity consent. | RFP §8.12.4 (N8.12.4-01) | Not stated | Removed |
| RTM-0731 | NSWS remains the sole channel for recognition applications. | Discussion | Not stated | Removed |
| RTM-0734 | Every recognition application comes in from NSWS. | Discussion | Not stated | Removed |

## Not in R1 · Entity and User Management (20)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys | Release |
|---|---|---|---|---|
| RTM-0109 | DPIIT sets workflow and documents per type. | RFP §8.6.1 (F8.6.1-09) | Not stated | R2R3 |
| RTM-0120 | Individuals, such as mentors or founders, sign up directly on the platform. | RFP §8.6.1 (F8.6.1-16) | Not stated | Removed |
| RTM-0121 | An institution registers as an organisation and names one user as its administrator. | RFP §8.6.1 (F8.6.1-17) | Not stated | Removed |
| RTM-0122 | Each Entity Administrator adds, manages and deactivates the entity's users. | RFP §8.6.1 (F8.6.1-18) | Not stated | Removed |
| RTM-0124 | A profile creation wizard captures each persona and its details. | Existing platform (Today's Startup India Hub; Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0138 | If the CIN, LLPIN or PAN is already registered, a join request is offered for the Entity Administrator to approve. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0142 | Onboarding sequence: persona, basic information, persona details; services require at least one persona on the BHASKAR ID. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0143 | The user picks one persona out of 7 individual or 10 organisation personas. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0144 | Onboarding step 3 displays only the chosen persona's form. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0155 | Verification review steps are hard-coded and DPIIT cannot change them in R1. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0158 | Per-persona registration steps and documents are hard-coded, with no admin screen to change them in R1. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0160 | BHASKAR connects to MCA, GSTN, PAN and other sources and stores their data in its database for validation. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0161 | Users log in with credentials plus OTP, or through Google. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0163 | Each user has one active session, a warning before the session expires, and idle and absolute timeouts. | Discussion (Area: RFP §8.6.1) | Not stated | Removed |
| RTM-0580 | At registration, the CIN or LLPIN and entity details are verified with and fetched from MCA. | RFP §8.12.1 (N8.12.1-01) | Not stated | Removed |
| RTM-0582 | An Income Tax integration verifies PAN and fetches its details and, with consent, ITR data for verification, eligibility and compliance checks. | RFP §8.12.2 (F8.12.2-01) | Not stated | Removed |
| RTM-0706 | When the BHASKAR ID has no persona, the header account icon leads to onboarding instead of the account home page. | Discussion | Not stated | Removed |
| RTM-0721 | A logged-in user without a persona is sent to onboarding and cannot open the account home page by icon or URL. | Discussion | Not stated | Removed |
| RTM-0733 | Manage Users becomes available only once DPIIT has verified the entity. | Discussion | Not stated | Removed |
| RTM-0736 | Before DPIIT approves verification, access is limited to status, clarifications and draft profile; approval unlocks Manage Users, profile publishing and service applications. | Discussion | Not stated | Removed |

## Not in R1 · Profile Management (6)

| RTM ID | Requirement (own words, max 25 words) | Source | Journeys | Release |
|---|---|---|---|---|
| RTM-0178 | Profile visibility options are Public (anyone), Logged-in users, Connections and Private. | Discussion (Area: RFP §8.6.2) | Not stated | Removed |
| RTM-0179 | Each profile section has its own visibility setting. | Discussion (Area: RFP §8.6.2) | Not stated | Removed |
| RTM-0694 | Administrators manage badges (title, description, icon): create, update, list, search and soft-delete. | Existing platform (Today's Startup India Hub) | Not stated | Removed |
| RTM-0700 | Sensitive profile fields and their review step are hard-coded rather than configured by DPIIT. | Discussion | Not stated | Removed |
| RTM-0708 | Onboarding saves the profile as a draft until DPIIT verifies the participant; it is published only after verification. | Discussion | Not stated | Removed |
| RTM-0739 | Changes to verified profile fields get a single review step, fixed in code. | Discussion | Not stated | Removed |

# 7. Forms catalogue

This catalogue lists all 120 forms of module IDR in Release R1, in journey order. Every one is a journey form, completed as a step of its journey; the fields of each form are specified on that form's own page in the source and are not repeated here. For each form the table shows its journey, the number of fields, its status against today's portal (41 New, 69 Modified, 10 Existing) and the SIH, BHASKAR 1.0 or admin form or screen used for it today ("Not stated" where the source leaves that cell blank). A form used by more than one journey is kept in each of them. Two forms carry the source label "Not in R1" (IDR-F051, IDR-F078).

| Form ID | Form | Kind | Journey | Fields | Existing portal | Today's form or screen |
|---|---|---|---|---|---|---|
| IDR-F001 | Signup | Journey form | UJ-IDR-01 Sign up and get a BHASKAR ID | 11 | Modified | SIH sign-up /bhaskar/register |
| IDR-F002 | Sign up with Google | Journey form | UJ-IDR-01 Sign up and get a BHASKAR ID | 9 | Modified | SIH Sign up with Google |
| IDR-F062 | Verify certificate | Journey form | UJ-IDR-04 Verify a certificate or look up a recognised startup | 7 | Modified | SIH verify / download certificate |
| IDR-F003 | Login with Credentials | Journey form | UJ-IDR-05 Log in with e-mail, password and OTP | 7 | Modified | SIH log-in (startupindia.gov.in) |
| IDR-F004 | Change expired password | Journey form | UJ-IDR-05 Log in with e-mail, password and OTP | 4 | New | None today (new for participants) |
| IDR-F005 | Reset password | Journey form | UJ-IDR-06 Reset password or recover the login ID | 6 | Modified | SIH reset password |
| IDR-F006 | Enable your account | Journey form | UJ-IDR-06 Reset password or recover the login ID | 4 | New | Not stated |
| IDR-F007 | Forgot login ID | Journey form | UJ-IDR-06 Reset password or recover the login ID | 4 | New | Not stated |
| IDR-F015 | Contact Card | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 27 | Modified | BHASKAR 1.0 Contact Card (individual / organisation) |
| IDR-F016 | Common for all Personas | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 27 | Modified | BHASKAR 1.0 Complete Your Public Profile: common section |
| IDR-F017 | Individual: Startup Founder / Entrepreneur | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 2 | Modified | BHASKAR 1.0 Startup Founder persona profile |
| IDR-F018 | Individual: Traditional Business Owner | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 7 | Modified | BHASKAR 1.0 Traditional Business Owner persona profile |
| IDR-F019 | Individual: Individual Investor | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 12 | Modified | BHASKAR 1.0 Individual Investor persona profile |
| IDR-F020 | Individual: Mentor | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 14 | Modified | BHASKAR 1.0 Mentor persona profile |
| IDR-F021 | Individual: Enabler | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 11 | Modified | BHASKAR 1.0 Enabler persona profile |
| IDR-F022 | Individual: Explorer | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 2 | Modified | BHASKAR 1.0 Explorer persona profile |
| IDR-F023 | Individual: Student | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 3 | Modified | BHASKAR 1.0 Student persona profile |
| IDR-F024 | Startup | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 30 | Modified | BHASKAR 1.0 Startup persona profile |
| IDR-F025 | Traditional Businesses | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 33 | Modified | BHASKAR 1.0 Traditional Business persona profile |
| IDR-F026 | Incubator | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 29 | Modified | BHASKAR 1.0 Incubator persona profile |
| IDR-F027 | Accelerator | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 32 | Modified | BHASKAR 1.0 Accelerator persona profile |
| IDR-F028 | Corporates | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 18 | Modified | BHASKAR 1.0 Corporate persona profile |
| IDR-F029 | Industry Association | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 14 | Modified | BHASKAR 1.0 Industry Association persona profile |
| IDR-F030 | Government Bodies | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 20 | Modified | BHASKAR 1.0 Government Body persona profile |
| IDR-F031 | Service Enabler | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 12 | Modified | BHASKAR 1.0 Service Enabler persona profile |
| IDR-F032 | Institutional Investor | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 21 | Modified | BHASKAR 1.0 Institutional Investor persona profile |
| IDR-F033 | Academic Institution | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 23 | Modified | BHASKAR 1.0 Academic Institution persona profile |
| IDR-F034 | Organisation verification | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 10 | New | Not stated |
| IDR-F035 | Individual verification | Journey form | UJ-IDR-07 Onboard: persona, basic information, persona form | 9 | Modified | BHASKAR 1.0 Mentor / Investor verification (TiE, LetsVenture, self-declaration) |
| IDR-F036 | New persona | Journey form | UJ-IDR-08 Add a persona and get it verified by DPIIT | 6 | New | Not stated |
| IDR-F037 | Respond to clarification | Journey form | UJ-IDR-08 Add a persona and get it verified by DPIIT | 4 | New | Not stated |
| IDR-F038 | Remove persona | Journey form | UJ-IDR-09 Combined Home and manage personas | 4 | New | Not stated |
| IDR-F009 | Change e-mail ID | Journey form | UJ-IDR-10 Account settings | 5 | Modified | SIH Change Email ID |
| IDR-F010 | Change password | Journey form | UJ-IDR-10 Account settings | 5 | Modified | SIH Change Password / Create Password |
| IDR-F011 | Notification settings | Journey form | UJ-IDR-10 Account settings | 6 | Modified | BHASKAR 1.0 Notification Settings |
| IDR-F012 | Change mobile number | Journey form | UJ-IDR-10 Account settings | 7 | New | Not stated |
| IDR-F013 | Withdraw consent | Journey form | UJ-IDR-10 Account settings | 4 | New | Not stated |
| IDR-F014 | Delete my account | Journey form | UJ-IDR-10 Account settings | 5 | Modified | SIH delete own account (non-startup only) |
| IDR-F041 | Visibility settings | Journey form | UJ-IDR-10 Account settings | 3 | Modified | BHASKAR 1.0 privacy settings |
| IDR-F051 | Leave entity (Not in R1) | Journey form | UJ-IDR-12 Entity Administrator manages users | 5 | New | Not stated |
| IDR-F045 | Invite user | Journey form | UJ-IDR-12 Entity Administrator manages users | 6 | New | Not stated |
| IDR-F046 | User onboarding | Journey form | UJ-IDR-12 Entity Administrator manages users | 9 | New | Not stated |
| IDR-F047 | Change role | Journey form | UJ-IDR-12 Entity Administrator manages users | 5 | New | Not stated |
| IDR-F048 | Deactivate or remove user | Journey form | UJ-IDR-12 Entity Administrator manages users | 3 | New | Not stated |
| IDR-F061 | Link DPIIT recognition | Journey form | UJ-IDR-13 Link or move an existing DPIIT recognition with OTP | 8 | Modified | SIH Verify DPIIT Recognition Mapping |
| IDR-F052 | Edit recognition: Entity Details | Journey form | UJ-IDR-15 Track and edit the recognition application | 9 | Existing | SIH Edit Startup recognition form: Entity Details |
| IDR-F053 | Edit recognition: Deeptech Category | Journey form | UJ-IDR-15 Track and edit the recognition application | 25 | Modified | SIH Edit Startup recognition form: DeepTech category |
| IDR-F054 | Edit recognition: Full Address (Office) | Journey form | UJ-IDR-15 Track and edit the recognition application | 9 | Existing | SIH Edit Startup recognition form: Full Address |
| IDR-F055 | Edit recognition: Authorized Representative | Journey form | UJ-IDR-15 Track and edit the recognition application | 5 | Existing | SIH Edit Startup recognition form: Authorised Representative |
| IDR-F056 | Edit recognition: Director(s) / Partner(s) | Journey form | UJ-IDR-15 Track and edit the recognition application | 9 | Existing | SIH Edit Startup recognition form: Directors / Partners |
| IDR-F057 | Edit recognition: Information Required | Journey form | UJ-IDR-15 Track and edit the recognition application | 7 | Existing | SIH Edit Startup recognition form: Information Required |
| IDR-F058 | Edit recognition: Startup Activities | Journey form | UJ-IDR-15 Track and edit the recognition application | 6 | Existing | SIH Edit Startup recognition form: Startup Activities |
| IDR-F059 | Edit recognition: Self Certification | Journey form | UJ-IDR-15 Track and edit the recognition application | 21 | Modified | SIH Edit Startup recognition form: Self Certification |
| IDR-F060 | Recognition change request | Journey form | UJ-IDR-16 Update recognised details or request a change | 33 | Modified | Change requests by e-mail to DPIIT; SIH "Edit" after OTP |
| IDR-F115 | Apply for Startup India Logo | Journey form | UJ-IDR-17 Apply for Startup India logo use | 30 | Modified | SIH logo usage request (guest form with captcha) |
| IDR-F116 | My logo applications | Journey form | UJ-IDR-17 Apply for Startup India logo use | 4 | New | Not stated |
| IDR-F117 | Logo applications list | Journey form | UJ-IDR-17 Apply for Startup India logo use | 7 | Modified | Admin portal: logo requests list |
| IDR-F118 | Logo decision | Journey form | UJ-IDR-17 Apply for Startup India logo use | 6 | Modified | Admin portal: logo request approve or reject |
| IDR-F039 | Change to Organisation | Journey form | UJ-IDR-24 Switch an Individual account to an Organisation | 5 | Modified | BHASKAR 1.0 Switch to Startup |
| IDR-F049 | Request to join | Journey form | UJ-IDR-25 Ask to join an existing entity | 5 | New | Not stated |
| IDR-F050 | Join request decision | Journey form | UJ-IDR-25 Ask to join an existing entity | 5 | New | Not stated |
| IDR-F040 | Supporting document | Journey form | UJ-IDR-26 Edit the profile, documents and key personnel | 7 | Modified | BHASKAR 1.0 business documents |
| IDR-F042 | Edit Startup India Profile | Journey form | UJ-IDR-26 Edit the profile, documents and key personnel | 6 | Modified | BHASKAR 1.0 Edit Profile |
| IDR-F043 | Respond to profile change clarification | Journey form | UJ-IDR-26 Edit the profile, documents and key personnel | 6 | New | Not stated |
| IDR-F044 | Key personnel member | Journey form | UJ-IDR-26 Edit the profile, documents and key personnel | 6 | Modified | BHASKAR 1.0 team members |
| IDR-F123 | Partner portal client | Journey form | UJ-IDR-27 Single sign-on to Seed Fund and state portals | 11 | New | Not stated |
| IDR-F086 | Edit Startup recognition | Journey form | UJ-IDR-18 Review and decide a recognition application | 91 | Existing | Admin portal: edit startup recognition application |
| IDR-F087 | Recognition decision | Journey form | UJ-IDR-18 Review and decide a recognition application | 8 | Modified | Admin portal: recognition review (officer decision) |
| IDR-F093 | Reassign applications | Journey form | UJ-IDR-18 Review and decide a recognition application | 5 | Modified | Admin portal: reassign evaluator applications |
| IDR-F095 | Recognition list search | Journey form | UJ-IDR-18 Review and decide a recognition application | 8 | Modified | Admin portal: recognition application lists |
| IDR-F096 | Recognition bulk action | Journey form | UJ-IDR-18 Review and decide a recognition application | 5 | Modified | Admin portal: bulk approve / archive |
| IDR-F083 | Persona verification decision | Journey form | UJ-IDR-19 Verify a persona or organisation; review profile changes | 9 | Modified | Hub admin: profile moderation (publish or reject) |
| IDR-F084 | Profile update decision | Journey form | UJ-IDR-19 Verify a persona or organisation; review profile changes | 9 | Modified | Hub admin: profile update moderation |
| IDR-F085 | Verified fields for review | Journey form | UJ-IDR-19 Verify a persona or organisation; review profile changes | 4 | New | Not stated |
| IDR-F088 | Change request decision | Journey form | UJ-IDR-20 DPIIT actions on a recognition | 9 | New | Not stated |
| IDR-F089 | Regenerate COR | Journey form | UJ-IDR-20 DPIIT actions on a recognition | 4 | Modified | Admin portal: Regenerate COR |
| IDR-F090 | Cancel recognition | Journey form | UJ-IDR-20 DPIIT actions on a recognition | 6 | Modified | Admin portal: cancel recognition |
| IDR-F124 | Update incorporation number | Journey form | UJ-IDR-20 DPIIT actions on a recognition | 5 | Modified | Admin portal: update incorporation number |
| IDR-F070 | Create Government Body | Journey form | UJ-IDR-21 Suspend, revoke or re-enable a user; create a Government Body account | 4 | Modified | Admin portal: register Government Body |
| IDR-F071 | Suspend, revoke or re-enable access | Journey form | UJ-IDR-21 Suspend, revoke or re-enable a user; create a Government Body account | 6 | Modified | Admin portal: disable / enable user |
| IDR-F063 | Admin user | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 9 | Modified | Admin portal: user management (create / edit admin user) |
| IDR-F065 | Admin sign in | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 5 | Modified | Admin portal sign-in |
| IDR-F066 | Admin OTP | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 3 | New | Not stated |
| IDR-F067 | Admin forgot password | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 5 | Modified | Admin portal forgot password |
| IDR-F068 | Admin change password | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 4 | Modified | Admin portal change password |
| IDR-F069 | My admin profile | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 6 | Modified | Admin portal: my profile |
| IDR-F103 | Role template | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 6 | New | Not stated |
| IDR-F104 | Entity user limit | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 3 | New | Not stated |
| IDR-F125 | Department | Journey form | UJ-IDR-23 Manage departments, admin users, roles and role templates | 11 | New | Not stated |
| IDR-F073 | Registry search | Journey form | UJ-IDR-28 Find an entity or user and open its record | 10 | Modified | Hub admin: user lists and moderation queues |
| IDR-F074 | Entity record header | Journey form | UJ-IDR-28 Find an entity or user and open its record | 8 | Modified | Hub admin: view user profile |
| IDR-F078 | Invite user on behalf (Not in R1) | Journey form | UJ-IDR-29 Act on an entity | 8 | New | Not stated |
| IDR-F075 | Edit entity on behalf | Journey form | UJ-IDR-29 Act on an entity | 6 | Modified | Admin portal: back-office edit on applicant's behalf |
| IDR-F076 | Entity user action | Journey form | UJ-IDR-29 Act on an entity | 6 | New | Not stated |
| IDR-F077 | Change Entity Administrator | Journey form | UJ-IDR-29 Act on an entity | 10 | New | Not stated |
| IDR-F081 | Close duplicate entity | Journey form | UJ-IDR-29 Act on an entity | 8 | New | Not stated |
| IDR-F082 | Delete account | Journey form | UJ-IDR-29 Act on an entity | 7 | Modified | Admin portal: delete account |
| IDR-F091 | Link DPIIT number | Journey form | UJ-IDR-29 Act on an entity | 5 | Modified | SIH backend DPIIT-number linking on support tickets (no screen) |
| IDR-F092 | Remap CIN | Journey form | UJ-IDR-29 Act on an entity | 7 | Modified | Admin portal: CIN remap utility |
| IDR-F079 | End sessions | Journey form | UJ-IDR-30 Help a user with access | 5 | New | Not stated |
| IDR-F080 | Account access action | Journey form | UJ-IDR-30 Help a user with access | 6 | Modified | Admin portal: send password reset link |
| IDR-F099 | Assign tags | Journey form | UJ-IDR-32 Tag startups and users | 5 | Modified | Admin portal: beneficiary tags |
| IDR-F100 | Create tag | Journey form | UJ-IDR-32 Tag startups and users | 4 | New | Not stated |
| IDR-F119 | State startup recognition application | Journey form | UJ-IDR-35 State startup recognition (Goa, Uttar Pradesh) | 25 | Existing | SIH state startup recognition form (Goa, UP) |
| IDR-F120 | State incubator recognition application | Journey form | UJ-IDR-35 State startup recognition (Goa, Uttar Pradesh) | 16 | Existing | SIH UP incubator recognition form |
| IDR-F121 | State recognition queue | Journey form | UJ-IDR-35 State startup recognition (Goa, Uttar Pradesh) | 11 | Existing | SIH state admin dashboard |
| IDR-F122 | State recognition decision | Journey form | UJ-IDR-35 State startup recognition (Goa, Uttar Pradesh) | 5 | Modified | SIH state admin application view |
| IDR-F097 | Profile completion brackets | Journey form | UJ-IDR-36 Dashboard, reports, exports and the audit trail | 4 | New | Not stated |
| IDR-F098 | Target verification time | Journey form | UJ-IDR-36 Dashboard, reports, exports and the audit trail | 3 | New | Not stated |
| IDR-F101 | Recognition report | Journey form | UJ-IDR-36 Dashboard, reports, exports and the audit trail | 6 | Modified | Admin portal: recognition reports |
| IDR-F102 | Audit search | Journey form | UJ-IDR-36 Dashboard, reports, exports and the audit trail | 9 | Modified | Admin portal: audit log search |
| IDR-F113 | NSWS intake exception | Journey form | SF-IDR-02 Receive NSWS applications and duplicate pre-checks | 5 | New | Not stated |
| IDR-F107 | Accepted nationalities | Journey form | SF-IDR-04 Reference data and eligibility parameters | 4 | New | Not stated |
| IDR-F108 | Eligibility parameters | Journey form | SF-IDR-04 Reference data and eligibility parameters | 8 | New | Not stated |
| IDR-F109 | Reference data value | Journey form | SF-IDR-04 Reference data and eligibility parameters | 8 | Modified | Admin portal: masters (country, state, industry, sector, services) |
| IDR-F110 | Platform settings (IDR) | Journey form | SF-IDR-04 Reference data and eligibility parameters | 22 | New | Not stated |
| IDR-F111 | Security policy | Journey form | SF-IDR-04 Reference data and eligibility parameters | 16 | New | Not stated |
| IDR-F126 | Migrated account login e-mail | Journey form | SF-IDR-05 Migrate SIH data to BHASKAR | 8 | New | Not stated |
| IDR-F008 | First-login confirmation | Journey form | SF-IDR-05 Migrate SIH data to BHASKAR | 5 | New | Not stated |
| IDR-F112 | API partner | Journey form | SF-IDR-06 Partner and chatbot recognition checks | 11 | New | Not stated |

# 8. Open points

IDR has 55 open points still to be decided: 40 are with DPIIT (the customer) and 15 are internal, decided by our team. When a point is closed, the journeys it affects are completed from that point on. Groups and topics below follow the source order, with the source count per topic in brackets. In "Affects (IDs)", the reference IDs listed with the point and any partial decision come first, followed by a short note of what is affected; journeys are shown by ID with a short name.

## With DPIIT (customer) · Sign-up and log-in (2)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-01 | High | With DPIIT | Will DPIIT exempt "Log in with Google" from the rule that all data stays in India, or does Google sign-in have to be turned off before go-live? | C-PJ-07; C-NP-16; C-NP-18; X-NP-02 — Google sign-up, log-in and integration; third-party component list for DPIIT | Prashant, 20 Nov 2026: request a written DPIIT exception; if refused, disable Google sign-in before go-live, since e-mail, password and OTP serve everyone. | UJ-IDR-02 Sign up or log in with Google; UJ-IDR-01 Sign up; UJ-IDR-05 Log in |
| IDR-OP-175 | Low | With DPIIT | If DPIIT allows Google sign-in, who registers and owns the production Google client (Google project and consent screen)? | IDR-OP-01; ref. MoM 16 Nov 2026 00:16 — Google sign-in go-live | DPIIT registers it in its own Google account for the BHASKAR domains; our team then configures it. | Not stated |

## With DPIIT (customer) · Entities and users (4)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-04 | High | With DPIIT | DPIIT to approve the default roles proposed for each organisation persona (Entity Administrator, Applicant, Contributor, Viewer; Evaluator and Finance officer for incubators and accelerators) and the user limits. | C-NP-22 — role templates, user limits, Entity Administrator user management | List superseded by Navneet's Roles v1.0 (15 Nov); seek DPIIT approval of v1.0 templates and user limits; update roles.csv and QA README; Co-administrator dropped (DEC-IDR-066). | UJ-IDR-23 Departments, admin users and roles; UJ-IDR-12 Entity user management |
| IDR-OP-05 | Medium | With DPIIT | Which proof does DPIIT need before an Entity Administrator is changed, and what should the authorisation letter templates say (format, signatory, individual-type entities too)? | Change of Entity Administrator; authorisation letter at organisation verification | Process fixed (LLD-01 DD-19, DD-21): "Make admin" needs no approval; otherwise helpdesk ticket, one officer registers, another decides. Ask DPIIT only for proof and template. | UJ-IDR-29 Act on an entity; UJ-IDR-07 Onboarding |
| IDR-OP-06 | Medium | With DPIIT | For organisations not registered with MCA (trusts, societies, government bodies), can a DPIIT admin edit the legal name directly, or must the entity raise a change request? | Admin correction of an entity's details | Not stated | UJ-IDR-29 Act on an entity |
| IDR-OP-07 | Medium | With DPIIT | Which DPIIT admin roles can view and export participant contact data (mobile, e-mail, PAN), and should a single export have a row limit? | Partly decided: DEC-IDR-091 — registry search and export permissions; personal data protection | Contact data and PAN masked and excluded from exports unless the Super Admin grants the role permission; DPIIT to name roles and row limit. | UJ-IDR-28 Find an entity or user |

## With DPIIT (customer) · Recognition (3)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-19 | High | With DPIIT | DPIIT must provide process notes for the DeepTech evaluation and Cooperative Societies recognition workflows, and confirm the eligibility defaults under G.S.R. 108(E). | C-NP-28; C-NP-24 — DeepTech review, cooperative society recognition, eligibility defaults | Awaiting DPIIT (Prashant, 20 Nov 2026). DPIIT: Cooperative Societies is only a new entity type; eligibility per G.S.R. 108(E). DeepTech process notes still outstanding. | UJ-IDR-18 Recognition review; UJ-IDR-15 Track the recognition application; SF-IDR-04 Reference data |
| IDR-OP-12 | Medium | With DPIIT | Should today's SIH "On Hold" and "Cancel" remain as application statuses and actions? | Recognition status list, officer actions, status tracking | Remove On Hold (Incomplete covers waiting); "Cancel recognition" only for approved recognitions. Statuses: Submitted, Under review, Incomplete, Approved, Rejected, Archived, Expired, Cancelled. | UJ-IDR-15 Track the recognition application; UJ-IDR-18 Recognition review |
| IDR-OP-16 | Medium | With DPIIT | Should the public status check show the reason an application is incomplete or rejected to everyone, or only to its logged-in owner? | Public status and verify page | Only the logged-in owner sees the reason. | UJ-IDR-04 Verify a certificate |

## With DPIIT (customer) · Privacy and data retention (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-21 | High | With DPIIT | What retention policy does DPIIT set, and does the DPDP Act require erasing or anonymising personal data, beyond soft delete, after consent withdrawal or account deletion? | Consent withdrawal; user and admin account deletion; legacy log retention | Awaiting DPIIT (Prashant, 20 Nov 2026); one dated request with our proposed default. | UJ-IDR-10 Account settings; UJ-IDR-29 Act on an entity |

## With DPIIT (customer) · Integrations (8)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-22 | High | With DPIIT | For every R1 IDR integration (NSWS current API version, MCA, PAN and ITR, GSTN, DigiLocker and EntityLocker), DPIIT must supply API documents, sandbox and production access, and an owner contact. | C-03; X-NP-06 — build and testing of every R1 IDR integration; whether the PAN API returns the registered name | Awaiting DPIIT (Prashant, 20 Nov 2026); send one dated request with our proposed default, as a single list (BRD Appendix B). | SF-IDR-03 Government checks; SF-IDR-02 NSWS intake; UJ-IDR-33 Resolve NSWS exceptions; SF-IDR-01 Certificates, DigiLocker and blockchain |
| IDR-OP-26 | High | With DPIIT | DPIIT wants consent-based fetch and push with DigiLocker and EntityLocker; will it supply API contracts and access for fetching in R1? | C-NP-23 — locker fetch on upload fields; EntityLocker fetch at onboarding; decides P6 | Awaiting DPIIT (Prashant, 20 Nov 2026); one dated request with our proposed default. | SF-IDR-01 Certificates, DigiLocker and blockchain; SF-IDR-03 Government checks |
| IDR-OP-84 | High | With DPIIT | R1 blockchain anchoring of certificates: today's contract and node, or PDF hash on a new node or government blockchain service? DPIIT obtains contract, node and verify-API details from incumbent vendor. | Partly decided: DEC-ALL-002, DEC-IDR-044 — certificate blockchain integration; contract and verify API not handed over | Ask DPIIT to confirm and keep today's set-up (23 Nov 2026); DEC-IDR-044 keeps the blockchain record and existing code in R1 (CF-24, SCM-OP-25; HLD AD-27). | SF-IDR-01 Certificates, DigiLocker and blockchain |
| IDR-OP-160 | High | With DPIIT | Which PAN verification route will DPIIT provide in R1: the Income Tax Department service via API Setu, or Protean (NSDL) online verification? No PAN check exists today. | Integration X-05; IDR-OP-22; IDR-OP-136; SF-IDR-03 — PAN check at onboarding and recognition (Must in R1); consent wording; access lead time | DPIIT names its fastest sponsorable route (government preferred, no per-call fee) in the IDR-OP-22 request; until then checks stay "PAN check pending", retried, never failed. | Not stated |
| IDR-OP-24 | Medium | With DPIIT | Will DPIIT give GSTN access through the direct API or through a GST Suvidha Provider? | C-03; partly decided: DEC-IDR-152 — GSTIN validation integration | Not stated | SF-IDR-03 Government checks |
| IDR-OP-25 | Medium | With DPIIT | For recognition eligibility checks, which ITR fields and how many assessment years does DPIIT require? | C-NP-23; X-NP-06 — consent-based ITR retrieval; turnover eligibility rules | Not stated | SF-IDR-03 Government checks |
| IDR-OP-27 | Medium | With DPIIT | What secure verification will TiE offer (keyed partner API, or consent on TiE's side), and does LetsVenture have an API or only today's OTP? | N-17 — Mentor and Individual Investor membership verification; today's TiE flow collects the TiE password and must not be carried forward | LetsVenture kept as today's two-step API flow; only TiE's secure method remains open (review of 20 Nov 2026). | SF-IDR-08 Automatic persona checks |
| IDR-OP-136 | Low | With DPIIT | Does the Income Tax PAN API return the registered name, or only confirm whether the supplied name matches? | C-03 — PAN check at onboarding (individual and organisation verification) | Built as a consented name-and-status match; verify against the API document once DPIIT shares it (IDR-OP-22). | SF-IDR-03 Government checks |

## With DPIIT (customer) · Data migration (7)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-29 | High | With DPIIT | During the freeze (7 to 9 January 2027), does NSWS hold new submissions, or are they taken into BHASKAR in the final load? | Cut-over plan for NSWS applications in flight | Awaiting DPIIT (Prashant, 20 Nov 2026); one dated request with our proposed default. | SF-IDR-05 Data migration |
| IDR-OP-30 | High | With DPIIT | DPIIT must approve which DPIIT admin users are migrated and how their roles map. | Migration of admin users, roles and evaluator assignments | Awaiting DPIIT (Prashant, 20 Nov 2026); one dated request with our proposed default. | SF-IDR-05 Data migration |
| IDR-OP-31 | High | With DPIIT | Who clears the manual de-duplication review list before Mock 3, and what reject count per rule is acceptable to DPIIT? | De-duplication before load; migration sign-off | Awaiting DPIIT (Prashant, 20 Nov 2026); one dated request with our proposed default. | SF-IDR-05 Data migration |
| IDR-OP-34 | High | With DPIIT | Which old certificate verification URLs must still work via redirects, and who retains the old domain after go-live? | Certificate and QR continuity; old QR codes on issued certificates | Permanent redirect decided (13 Nov). Awaiting DPIIT (Prashant, 20 Nov 2026) on which old URLs and who keeps the old domain. | SF-IDR-05 Data migration |
| IDR-OP-32 | Medium | With DPIIT | Who clears the pre-go-live list of unmatched Seed Fund users (no BHASKAR account, or two accounts per e-mail): helpdesk or Seed Fund O&M team? Is "register then match" accepted? | Seed Fund single sign-on and user matching | Users register on BHASKAR using the same e-mail and are matched; any left unmatched go to a manual review list. | UJ-IDR-27 Single sign-on to Seed Fund and state portals |
| IDR-OP-33 | Medium | With DPIIT | Which legacy action logs need to be searchable in the admin history view, and for what period? | Legacy audit log migration and storage | Move legacy action logs to a read-only archive; DPIIT still to decide which are searchable and for how long (review of 20 Nov 2026). | SF-IDR-05 Data migration |
| IDR-OP-91 | Medium | With DPIIT | Which clocks on migrated records restart at cut-over (e.g. from go-live, 9 January 2027): account inactivity, 15-day archive of rejected applications, workflow approval turnaround, clarification reminder days? | Partly decided: DEC-IDR-132 — recognition migration; archive, turnaround, reminder and inactivity jobs | All clocks restart on 9 Jan 2027 (LLD-01 OP-07), subject to DPIIT confirmation; Incomplete applications have no automatic rejection clock (DEC-IDR-132). | SF-IDR-05 Data migration; SF-IDR-07 Scheduled jobs |

## With DPIIT (customer) · Cut-over (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-149 | High | With DPIIT | Who asks NSWS and DigiLocker to re-point to BHASKAR at cut-over, and by when? NSWS sends calls to and allow-lists BHASKAR; DigiLocker updates issuer pull address and confirms issuer details. | Integrations X-01, X-02, X-08; IDR-OP-29; LGI-OP-22; UJ-IDR-33 — NSWS intake and DigiLocker certificate pull from 9 January 2027; nothing arrives unless both partners switch in the freeze | DPIIT formally requests both by mid-December using DevOps-supplied addresses; both test on UAT; switch during 7 to 9 January freeze, verified via cut-over runbook. | Not stated |

## With DPIIT (customer) · ITR retrieval (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-159 | High | With DPIIT | R1 inclusion of consent-based ITR retrieval depended on DPIIT supplying API and specification by 15 November 2026, now passed. Keep in R1 with a new cut-off, or defer? | SRS v0.10 §9 Q-REV-03; BRD Appendix B I-3 — recognition eligibility checks, consent list, IDR build plan | Final cut-off 4 December 2026 for API and sandbox; if missed, ITR retrieval goes to R2 and R1 uses declared turnover. Inform DPIIT in writing. | Not stated |

## With DPIIT (customer) · NSWS (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-163 | High | With DPIIT | Does DPIIT accept NSWS getting no notice of archive, expiry, cancellation or changes (as today), and will it share NSWS's interface specification, the address NSWS calls and its server IPs? | Entity, User and Profile Management and Startup Recognition LLD §15 OP-11; DD-10; §3.11 step 10; partly decided: DEC-IDR-113, DEC-IDR-149 — NSWS intake allow-list, outbound messages, SIT with NSWS | R1 sends NSWS only today's contract content: status, DPIIT number, certificate including regenerated ones (DEC-IDR-113). Still open: new cancellation or change message, specification, address, IPs. | Not stated |

## With DPIIT (customer) · Recognition eligibility (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-171 | High | With DPIIT | Which turnover limit applies in R1? Built: Rs 200 crore (Rs 300 crore DeepTech), age 10 years (20 DeepTech); declaration says "turnover not above Rs 100 crore", like earlier designs. | IDR S4.0 DP-45; D-102 e; IDR field sheet point F7 — Apply Now check, NSWS intake re-check, declaration text, officer review; a wrong limit admits or rejects startups wrongly | Parameters from DPIIT's current notification (Rs 200 crore, Rs 300 crore DeepTech; 10 years, 20 DeepTech) drive check and declaration text; DPIIT confirms in writing. | Not stated |

## With DPIIT (customer) · Single sign-on (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-181 | High | With DPIIT | Which portals currently use Startup India log-in (complete single sign-on client list), and how many log-ins did each record over the last 12 months? | DEC-IDR-069; RTM-0133; partly decided: DEC-IDR-149 — single sign-on clients carried at go-live with their hand-over contract | Get the client list and 12-month log-in counts from DPIIT or the current vendor; meanwhile plan for Seed Fund, Haryana, Madhya Pradesh, Tamil Nadu, Punjab. | UJ-IDR-27 Single sign-on to Seed Fund and state portals |

## With DPIIT (customer) · Cooperative Societies (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-184 | High | With DPIIT | What entity-type code and registration-number field will NSWS send for a Cooperative Society (DEC-IDR-106)? Until agreed, such NSWS applications cannot be accepted. | IDR-OP-148 — NSWS intake contract; entity-type mapping for Cooperative Societies | Settle code and field with the NSWS team in one call; BHASKAR maps the code to the Cooperative Society entity-type value. | SF-IDR-02 NSWS intake |

## With DPIIT (customer) · Profile and visibility (3)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-09 | Medium | With DPIIT | Which default visibility does DPIIT want for each profile section and for non-sensitive profile fields? | Q-IDR-01 — profile template defaults; Visibility settings form | Contact section Private, other sections Public; template fields default to Logged-in users until DPIIT replies. | WRF-J25 Define profile templates per persona; UJ-IDR-26 Edit the profile |
| IDR-OP-11 | Medium | With DPIIT | If a supporting document expires, does it remain on the published profile, and is the persona's verified status lost or the document merely flagged? | Document expiry reminder job; profile display; verification status | Expired document remains, labelled Expired; verification status unchanged. DPIIT to confirm (review of 20 Nov 2026). | UJ-IDR-26 Edit the profile |
| IDR-OP-141 | Low | With DPIIT | Besides India, which nationalities are accepted, and for which personas? | Accepted nationalities per persona; onboarding nationality check | India only for all personas at first; a DPIIT admin adds countries per persona once decided (earlier mapping not approved, DPIIT reply #6). | SF-IDR-04 Reference data |

## With DPIIT (customer) · State startup recognition (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| EXS-OP-06 | Medium | With DPIIT | Do the Goa startup, Uttar Pradesh startup and Uttar Pradesh incubator forms differ? Each State confirms fields, age limit (10 years as DPIIT?) and documents (pitch deck, letters, business model). | State startup and incubator recognition forms | Retain each State's current forms until its State nodal officers confirm. | UJ-IDR-35 State startup recognition |

## With DPIIT (customer) · Administrator migration (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-145 | Medium | With DPIIT | About 62 current administrator e-mail IDs also belong to participant accounts. Will DPIIT accept each such person holding two separate identities, one administrator and one participant? | Entity, User and Profile Management and Startup Recognition LLD §15 OP-08; §10 — administrator migration, sign-in importer, uniqueness checks | Keep both accounts; separate admin and participant sign-in realms let the same e-mail exist once in each; inform affected officers. | Not stated |

## With DPIIT (customer) · BHASKAR ID (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-147 | Medium | With DPIIT | DPIIT's reply treated the BHASKAR ID as a user ID plus separate Entity ID; the decided model assigns it to the entity, with e-mail log-in (DEC-IDR-022, DEC-IDR-059). Explain with examples. | Cross tasks, DPIIT reply to the 15 clarification points (10 Nov 2026); MoM 15 Nov 2026 15:17; partly decided: DEC-IDR-138 — identity model, ID migration, partner SSO and APIs, SRS wording | Not blocking (DEC-IDR-138): single BHASKAR ID series and migrated IDs moved to entities are built now; Requirement Team explains with examples at next DPIIT session. | Not stated |

## With DPIIT (customer) · Recognition linking (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-182 | Medium | With DPIIT | Which live page currently links an existing recognition to an account (recognition number, CIN and PAN, OTPs to the representative), and how exactly does it work? | DEC-IDR-072; RTM-0841; RTM-0842 — Link an existing DPIIT recognition journey and its form | Request the page and its behaviour from DPIIT or the current vendor; meanwhile build to RTM-0841 and RTM-0842. | UJ-IDR-13 Link a DPIIT recognition |

## With DPIIT (customer) · Technical agencies (80-IAC) (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-183 | Medium | With DPIIT | Are NRDC and TIFAC still providing technical comments on 80-IAC applications, given today's menu is hidden? If so, which officers act for each? | DEC-IDR-088; partly decided: DEC-IDR-088 — NRDC and TIFAC departments; Technical Agency Admin and Technical Evaluator roles, inactive until confirmed | Ask DPIIT; enable both departments only if they acted in the last 80-IAC cycle. | UJ-IDR-23 Departments, admin users and roles |

## With DPIIT (customer) · Additional persona (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-196 | Medium | With DPIIT | Should International Organisation join the 17 personas in R1 (an SIH role, the 18th, registration card hidden)? If yes, which bodies (DPIIT creates them); if no, how existing accounts move. | IDR-OP-89 — participant persona master; admin Add entity or user form; migration of International Organisation accounts; 17 personas stay final if DPIIT says no | Yes: one extra organisation persona, Super Admin-created, published without verification like Government Body (DEC-IDR-074, DEC-IDR-092); 26 Nov 2026 review found no other types. | J-IDR-031 Create a Government Body account (UJ-IDR-21); SF-IDR-05 Data migration |

## Internal (our team decides) · Data migration (3)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-151 | High | Data migration team | Which legacy SIH sets of unknown purpose (archived until SIH operations explain) must be migrated: 80-IAC records (~82,000 rows), two resource partner sets (~6,000; ~29,000), disputed-CIN users (~9 million)? | SMG collection map (D-77); SMG-B0-19 — 80-IAC migrated at parity; pro bono offers are an R1 custom form; wrong archiving loses live data at cut-over | Get each set's purpose from SIH operations before first rehearsal; migrate submitted pro bono offers (WRF-OP-13), in-flight 80-IAC records; check disputed-CIN via CIN remap utility. | Not stated |
| IDR-OP-89 | Medium | Data migration team | To which entity type should the SIH personas Traditional business and International organisations be mapped? | Entity and persona migration | Traditional business becomes the Traditional Business persona; International organisations wait for DPIIT's decision (review of 20 Nov 2026). | SF-IDR-05 Data migration |
| IDR-OP-190 | Medium | Prashant | Migrated record with persona but missing a mandatory template field (e.g. Nationality): (a) pre-filled Onboarding asks missing fields at first log-in, or (b) migration default (Nationality = India), then reminders? | DEC-IDR-012; BR-IDR-692; IDR-OP-36; J-IDR-005 — existing-user step 4, first-login gate, migration defaults | Recommend (b), also the default until closed: safe migration defaults, nothing extra at first log-in, completion reminders after (DEC-IDR-012, DEC-ALL-002, 11 Nov review). | SF-IDR-05 Data migration |

## Internal (our team decides) · Integrations (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-185 | Medium | Requirement Team | RFP §7.2 and §7.4 list "MCA for SSO Login" as a current-portal integration. What is it, is it live now, and is it needed in R1? | RFP §7.2, §7.4 — sign-in and MCA integration scope | Requirement Team checks how today's portals use MCA at sign-in; if live, it is in R1 (DEC-ALL-002), otherwise it stays in its release. | Not stated |

## Internal (our team decides) · Approval workflows (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-191 | Medium | Prashant | Two DPIIT officers decide a migrated user's missing login e-mail in-module (DEC-IDR-079), not via the seven pre-built workflows (DEC-IDR-085). Keep, or add an eighth workflow "Migrated account login e-mail"? | DEC-IDR-079; DEC-IDR-085; DEC-IDR-093; N30; FM-IDR-126 — approval point, migrated users without e-mail, Approval Workflow service | Recommend an eighth two-level workflow on the Approval Workflow service (24 Nov 2026 instruction; DEC-IDR-093 covers two officers). Until closed, keep the built in-module step. | SF-IDR-05 Data migration |

## Internal (our team decides) · Recognition (2)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-194 | Medium | Prashant | The build needs the full wording of DeepTech questions Q1 to Q6 (IDR-OP-68b), to be extracted from the SIH database. | X-NP-23 — DeepTech edit form labels are cut | Not covered by the 26 Nov 2026 reason master pull (IDR-OP-68); Requirement Team reads the text via Prashant's read-only SIH access, then completes the labels. | UJ-IDR-15 Track the recognition application; UJ-IDR-18 Recognition review |
| IDR-OP-195 | Low | Prashant | Which SIH reasons loaded as inactive should DPIIT use: Section 56 reject (3), on hold (1), multiple incomplete (1), eight untyped incubator criteria, and 80-IAC values deleted by SIH (6)? | Reason lists show only active values; inactive ones kept as history and can be made active on the Reference data screen | Loaded inactive 26 Nov 2026 (IDR-OP-68), each for a recorded reason (DEC-SCM-002, DEC-IDR-132); confirm each, or activate incubator criteria for the Incubator persona only. | Not stated |

## Internal (our team decides) · Decisions that name DPIIT as the Super Admin (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-197 | Medium | Requirement Team | Review DEC-IDR-068, 076, 088, 089, 091 and 092 against DEC-IDR-147 (Super Admins are platform administrators; DPIIT is one department) and record which parts are replaced. | Text of these decisions; role matrix; IDR context package | Mark each as partly replaced by DEC-IDR-147, fix data/roles.csv wording, and include the new text in the next IDR context package. | Not stated |

## Internal (our team decides) · Platform department for Super Admins and the Persona Verification Officer role (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-198 | Medium | Requirement Team | Shift Super Admins from the DPIIT department to a Platform department, and settle the Persona Verification Officer role's fate now Super Admins do all verification (DEC-IDR-147). | Seed data; department rules (e-mail domains, allowed roles); admin user creation; verification queue server checks; test sample users | Create a Platform department (Super Admin role only); drop Persona Verification Officer from R1 roles once checks accept only Super Admins; run IDR end-to-end set. | Not stated |

## Internal (our team decides) · Profile and visibility (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-55 | Low | BA team | Field rules (types, sizes, counts, lengths), as on SIH today, are still needed for R1-kept profile features: cover image, image and video gallery, portfolio success stories, incubator centre locations. | RTM-0457; partly decided: DEC-ALL-002 — profile forms; Discovery cards (which show a logo) | BA team adds today's SIH field rules (SIH-FR-15-030, 15-033, 15-035) to the profile form definitions. | UJ-IDR-07 Onboarding |

## Internal (our team decides) · Tags and badges (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-76 | Low | Prashant | Should BHASKAR offer rule-based automatic tags (persona, profile completeness, activity), which might be used to rate users or entities? | X-NP-22 — Create tags journey step 5 | Prashant reviewing (24 Nov 2026): live SIH auto-tagging, wanted rules, rating use, target release. Tags remain manual meanwhile (DEC-IDR-062). | UJ-IDR-32 Tag startups and users |

## Internal (our team decides) · State startup recognition (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| EXS-OP-05 | Low | Development Team | May a rejected applicant reapply to the same State, and after what interval? | State recognition application | Confirm and retain today's rule. | UJ-IDR-35 State startup recognition |

## Internal (our team decides) · Profile fields (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-165 | Low | BA team | What format does the SEBI accreditation number of accredited investors follow? Until known, the build allows letters, digits, slash and hyphen, up to 30 characters. | IDR S4.2 field sheet point F5 — valid numbers could be refused or invalid ones accepted | BA team derives the format from SEBI's published accreditation certificates and supplies the validation rule; permissive rule stays meanwhile. | Not stated |

## Internal (our team decides) · Admin roles (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-192 | Low | Prashant | CMS user roles form ("Manage CMS roles and access") has a per-role "Valid until" date, against DEC-IDR-073 (no time-limited admin roles in R1). Remove it or record a CMS exception? | DEC-IDR-073 — CMS user roles "Valid until" field; admin roles of every group; role-expiry job | Recommend removing "Valid until" for R1 (not live today; DEC-IDR-073, DEC-IDR-092); removing the role ends access. Default until closed: no admin role end dates. | UJ-IDR-23 Departments, admin users and roles |

## Internal (our team decides) · Data model (1)

| ID | Priority | Owner / with | Open point | Affects (IDs) | Proposed | Journeys |
|---|---|---|---|---|---|---|
| IDR-OP-193 | Low | Prashant | Three data-model alignments with the Development Team (status codes, persona code, typed incorporation date) missed the 24 Nov review. Apply before the next context package, or keep prototype as is? | DEC-IDR-030; DEC-IDR-124 — prototype database and context-package data reference only; effort about half a day to about two days per change | Recommend typing the incorporation date now (drives eligibility and validity); leave status and persona codes as prototype reference. Default until closed: no change. | UJ-IDR-01 Sign up |

# 9. External integrations

Integrations named on the journey list, with the journeys that use them. Some names appear twice (for example two NSWS or two Income Tax interfaces): they are separate interfaces; their direction and purpose are described on the source "External integrations" page.

| ID | Integration | Journeys |
|---|---|---|
| X-01 | NSWS | UJ-IDR-06, UJ-IDR-14, UJ-IDR-15, UJ-IDR-18, SF-IDR-01, SF-IDR-02, SF-IDR-04 |
| X-02 | NSWS | UJ-IDR-14, UJ-IDR-16, UJ-IDR-18, UJ-IDR-20, UJ-IDR-33, SF-IDR-01, SF-IDR-02, SF-IDR-05, SF-IDR-07 |
| X-03 | MCA21 | UJ-IDR-07, UJ-IDR-26, UJ-IDR-14, UJ-IDR-16, UJ-IDR-18, UJ-IDR-20, SF-IDR-02, SF-IDR-03, SF-IDR-07 |
| X-04 | Third-party CIN check | SF-IDR-03 |
| X-05 | Income Tax Department | UJ-IDR-07, UJ-IDR-26, SF-IDR-03 |
| X-06 | Income Tax Department | SF-IDR-03 |
| X-07 | GSTN | SF-IDR-03 |
| X-08 | DigiLocker | SF-IDR-01 |
| X-09 | DigiLocker | SF-IDR-01 |
| X-10 | EntityLocker | UJ-IDR-07, UJ-IDR-10, SF-IDR-01 |
| X-11 | GeM | SF-IDR-06 |
| X-12 | IP India | SF-IDR-06 |
| X-13 | Ministry of Labour | SF-IDR-06 |
| X-14 | CPPP | SF-IDR-06 |
| X-15 | Other validators | SF-IDR-06 |
| X-16 | State startup portals | UJ-IDR-27 |
| X-17 | Event platforms | SF-IDR-10 |
| X-18 | Certificate QR codes | UJ-IDR-04 |
| X-19 | TiE | UJ-IDR-07, UJ-IDR-08, SF-IDR-08 |
| X-20 | LetsVenture | UJ-IDR-07, UJ-IDR-08, SF-IDR-08 |
| X-21 | Google sign-in | UJ-IDR-01, UJ-IDR-02, UJ-IDR-05, UJ-IDR-27 |
| X-22 | Blockchain certificate record | UJ-IDR-04, SF-IDR-01, SF-IDR-05 |
| X-25 | Agnii | UJ-IDR-27 |
| X-26 | DigiLocker and EntityLocker | UJ-IDR-09, UJ-IDR-16, SF-IDR-01 |
| X-31 | PRAYAS / PM-DARPAN | SF-IDR-11 |
| X-32 | data.gov.in | SF-IDR-11 |
| X-33 | TEJAS statistics | SF-IDR-11 |
| X-35 | Seed Fund portal | UJ-IDR-27 |
| X-41 | CAPTCHA | UJ-IDR-04, UJ-IDR-05, UJ-IDR-06, UJ-IDR-23 |
| X-46 | upGrad | SF-IDR-06 |
| X-57 | Recently recognised startups | SF-IDR-06 |


# 10. Requirement (RTM) index

Every RTM ID found in chapters 5 and 6 (209 IDs), with the journeys that cover it. Use it to find the journey section for a requirement, or to fill the requirement reference of a test case.

| RTM ID | Journeys |
|---|---|
| RTM-0012 | UJ-IDR-07 |
| RTM-0018 | UJ-IDR-09 |
| RTM-0044 | SF-IDR-11 |
| RTM-0045 | - |
| RTM-0052 | - |
| RTM-0066 | SF-IDR-06 |
| RTM-0086 | - |
| RTM-0103 | UJ-IDR-01, UJ-IDR-02, UJ-IDR-11, UJ-IDR-24 |
| RTM-0104 | UJ-IDR-07, UJ-IDR-11 |
| RTM-0105 | UJ-IDR-07, UJ-IDR-11 |
| RTM-0106 | UJ-IDR-01, UJ-IDR-11, UJ-IDR-12, UJ-IDR-21 |
| RTM-0107 | UJ-IDR-08, SF-IDR-07 |
| RTM-0108 | UJ-IDR-12, UJ-IDR-29 |
| RTM-0109 | UJ-IDR-07 |
| RTM-0110 | UJ-IDR-08, UJ-IDR-11, UJ-IDR-19 |
| RTM-0111 | UJ-IDR-07, UJ-IDR-11, SF-IDR-03 |
| RTM-0112 | UJ-IDR-11, UJ-IDR-19 |
| RTM-0113 | UJ-IDR-23 |
| RTM-0114 | UJ-IDR-36 |
| RTM-0115 | UJ-IDR-21, SF-IDR-07 |
| RTM-0116 | UJ-IDR-01 |
| RTM-0117 | UJ-IDR-12, UJ-IDR-19, UJ-IDR-36, SF-IDR-12 |
| RTM-0118 | UJ-IDR-28, UJ-IDR-29, UJ-IDR-30, SF-IDR-12 |
| RTM-0119 | UJ-IDR-01, UJ-IDR-11, UJ-IDR-28 |
| RTM-0120 | - |
| RTM-0121 | - |
| RTM-0122 | - |
| RTM-0123 | UJ-IDR-10 |
| RTM-0124 | - |
| RTM-0125 | SF-IDR-04 |
| RTM-0126 | UJ-IDR-05, UJ-IDR-06, UJ-IDR-10, SF-IDR-04 |
| RTM-0128 | UJ-IDR-23 |
| RTM-0129 | UJ-IDR-23 |
| RTM-0130 | UJ-IDR-23 |
| RTM-0131 | UJ-IDR-06, UJ-IDR-10, UJ-IDR-21, UJ-IDR-29, UJ-IDR-30, SF-IDR-07 |
| RTM-0132 | UJ-IDR-05 |
| RTM-0133 | UJ-IDR-27 |
| RTM-0134 | UJ-IDR-06, SF-IDR-02 |
| RTM-0135 | UJ-IDR-08 |
| RTM-0136 | UJ-IDR-01, UJ-IDR-05 |
| RTM-0137 | UJ-IDR-05, SF-IDR-05 |
| RTM-0138 | - |
| RTM-0139 | UJ-IDR-25, UJ-IDR-29 |
| RTM-0140 | SF-IDR-05 |
| RTM-0141 | UJ-IDR-08 |
| RTM-0142 | - |
| RTM-0143 | - |
| RTM-0144 | - |
| RTM-0145 | UJ-IDR-08 |
| RTM-0146 | UJ-IDR-19 |
| RTM-0147 | UJ-IDR-09 |
| RTM-0148 | - |
| RTM-0149 | UJ-IDR-15 |
| RTM-0150 | UJ-IDR-07, UJ-IDR-08, UJ-IDR-11, UJ-IDR-19 |
| RTM-0151 | UJ-IDR-07 |
| RTM-0152 | UJ-IDR-12, UJ-IDR-23 |
| RTM-0153 | UJ-IDR-12 |
| RTM-0154 | UJ-IDR-07, UJ-IDR-19 |
| RTM-0155 | - |
| RTM-0156 | UJ-IDR-23 |
| RTM-0157 | UJ-IDR-19 |
| RTM-0158 | - |
| RTM-0159 | UJ-IDR-07, UJ-IDR-08, UJ-IDR-11, UJ-IDR-19 |
| RTM-0160 | - |
| RTM-0161 | - |
| RTM-0162 | UJ-IDR-10 |
| RTM-0163 | - |
| RTM-0164 | UJ-IDR-15, UJ-IDR-18, SF-IDR-07 |
| RTM-0165 | UJ-IDR-18 |
| RTM-0166 | UJ-IDR-29 |
| RTM-0168 | UJ-IDR-26 |
| RTM-0169 | UJ-IDR-26 |
| RTM-0170 | UJ-IDR-26 |
| RTM-0171 | UJ-IDR-26 |
| RTM-0172 | UJ-IDR-10, UJ-IDR-26 |
| RTM-0173 | UJ-IDR-09 |
| RTM-0174 | UJ-IDR-07 |
| RTM-0175 | UJ-IDR-19 |
| RTM-0176 | UJ-IDR-26, SF-IDR-03 |
| RTM-0177 | UJ-IDR-26 |
| RTM-0178 | - |
| RTM-0179 | - |
| RTM-0180 | UJ-IDR-14, SF-IDR-02 |
| RTM-0181 | UJ-IDR-14, UJ-IDR-15 |
| RTM-0182 | UJ-IDR-15, UJ-IDR-33, SF-IDR-01, SF-IDR-07, SF-IDR-09 |
| RTM-0183 | UJ-IDR-17 |
| RTM-0184 | UJ-IDR-17 |
| RTM-0185 | UJ-IDR-14, SF-IDR-04 |
| RTM-0187 | UJ-IDR-18 |
| RTM-0188 | UJ-IDR-16, UJ-IDR-18, SF-IDR-02 |
| RTM-0189 | UJ-IDR-01, UJ-IDR-04, UJ-IDR-18, UJ-IDR-20, SF-IDR-01 |
| RTM-0190 | SF-IDR-06 |
| RTM-0191 | UJ-IDR-04, SF-IDR-01 |
| RTM-0192 | UJ-IDR-36 |
| RTM-0193 | - |
| RTM-0194 | UJ-IDR-15, SF-IDR-07 |
| RTM-0195 | UJ-IDR-04, UJ-IDR-20, SF-IDR-01 |
| RTM-0196 | UJ-IDR-18, UJ-IDR-36 |
| RTM-0197 | UJ-IDR-32 |
| RTM-0198 | UJ-IDR-18 |
| RTM-0199 | SF-IDR-04 |
| RTM-0200 | - |
| RTM-0201 | - |
| RTM-0238 | UJ-IDR-07, SF-IDR-08 |
| RTM-0265 | - |
| RTM-0282 | UJ-IDR-32 |
| RTM-0315 | UJ-IDR-32 |
| RTM-0383 | UJ-IDR-32 |
| RTM-0384 | UJ-IDR-19, UJ-IDR-32 |
| RTM-0432 | UJ-IDR-17 |
| RTM-0434 | UJ-IDR-17 |
| RTM-0450 | UJ-IDR-14, UJ-IDR-18, SF-IDR-04 |
| RTM-0540 | SF-IDR-07 |
| RTM-0579 | UJ-IDR-07, UJ-IDR-11, SF-IDR-03 |
| RTM-0580 | - |
| RTM-0581 | UJ-IDR-07, UJ-IDR-11, SF-IDR-03 |
| RTM-0582 | - |
| RTM-0583 | UJ-IDR-07, UJ-IDR-11, SF-IDR-03 |
| RTM-0584 | SF-IDR-03 |
| RTM-0585 | UJ-IDR-33, SF-IDR-02, SF-IDR-09 |
| RTM-0586 | UJ-IDR-14, UJ-IDR-33, SF-IDR-02 |
| RTM-0587 | UJ-IDR-14, UJ-IDR-18, UJ-IDR-33, SF-IDR-02, SF-IDR-05, SF-IDR-09 |
| RTM-0588 | UJ-IDR-15, UJ-IDR-33, SF-IDR-09 |
| RTM-0589 | - |
| RTM-0590 | SF-IDR-01 |
| RTM-0591 | UJ-IDR-10, SF-IDR-01 |
| RTM-0592 | - |
| RTM-0593 | UJ-IDR-27 |
| RTM-0595 | UJ-IDR-35 |
| RTM-0597 | UJ-IDR-35 |
| RTM-0598 | UJ-IDR-27, UJ-IDR-35, SF-IDR-06 |
| RTM-0607 | UJ-IDR-23, SF-IDR-04 |
| RTM-0610 | UJ-IDR-23 |
| RTM-0656 | UJ-IDR-26 |
| RTM-0657 | UJ-IDR-06, UJ-IDR-30 |
| RTM-0660 | UJ-IDR-36, SF-IDR-12 |
| RTM-0662 | UJ-IDR-36 |
| RTM-0663 | UJ-IDR-36 |
| RTM-0664 | UJ-IDR-36 |
| RTM-0665 | UJ-IDR-36 |
| RTM-0682 | UJ-IDR-36 |
| RTM-0683 | UJ-IDR-36 |
| RTM-0687 | SF-IDR-04 |
| RTM-0690 | SF-IDR-04 |
| RTM-0691 | UJ-IDR-18, SF-IDR-04 |
| RTM-0692 | UJ-IDR-21, SF-IDR-04 |
| RTM-0693 | UJ-IDR-32, SF-IDR-04 |
| RTM-0694 | - |
| RTM-0695 | SF-IDR-04 |
| RTM-0697 | UJ-IDR-02, UJ-IDR-05 |
| RTM-0698 | UJ-IDR-05, UJ-IDR-07 |
| RTM-0699 | UJ-IDR-26 |
| RTM-0700 | - |
| RTM-0701 | UJ-IDR-26 |
| RTM-0702 | UJ-IDR-08 |
| RTM-0703 | UJ-IDR-08 |
| RTM-0704 | UJ-IDR-08 |
| RTM-0705 | UJ-IDR-08 |
| RTM-0706 | - |
| RTM-0707 | UJ-IDR-07 |
| RTM-0708 | - |
| RTM-0709 | UJ-IDR-07 |
| RTM-0710 | UJ-IDR-07 |
| RTM-0711 | UJ-IDR-07 |
| RTM-0712 | UJ-IDR-07 |
| RTM-0713 | UJ-IDR-07 |
| RTM-0714 | UJ-IDR-07 |
| RTM-0715 | UJ-IDR-07 |
| RTM-0716 | UJ-IDR-07, UJ-IDR-11 |
| RTM-0717 | UJ-IDR-07 |
| RTM-0718 | UJ-IDR-07, UJ-IDR-08, UJ-IDR-11 |
| RTM-0719 | UJ-IDR-08 |
| RTM-0720 | UJ-IDR-07 |
| RTM-0721 | - |
| RTM-0722 | UJ-IDR-01 |
| RTM-0723 | UJ-IDR-07, UJ-IDR-11, UJ-IDR-25, SF-IDR-08 |
| RTM-0724 | UJ-IDR-25 |
| RTM-0725 | UJ-IDR-07, SF-IDR-08 |
| RTM-0726 | UJ-IDR-08 |
| RTM-0727 | UJ-IDR-07 |
| RTM-0728 | UJ-IDR-08 |
| RTM-0729 | UJ-IDR-08, UJ-IDR-12 |
| RTM-0730 | UJ-IDR-14, SF-IDR-02 |
| RTM-0731 | - |
| RTM-0732 | UJ-IDR-15, UJ-IDR-33, SF-IDR-09 |
| RTM-0733 | - |
| RTM-0734 | - |
| RTM-0735 | UJ-IDR-14, SF-IDR-02 |
| RTM-0736 | - |
| RTM-0737 | SF-IDR-05 |
| RTM-0738 | UJ-IDR-07 |
| RTM-0739 | - |
| RTM-0746 | UJ-IDR-10, UJ-IDR-26 |
| RTM-0747 | UJ-IDR-17 |
| RTM-0764 | UJ-IDR-02, SF-IDR-04, SF-IDR-08 |
| RTM-0765 | UJ-IDR-26, SF-IDR-07 |
| RTM-0833 | SF-IDR-01 |
| RTM-0834 | SF-IDR-11 |
| RTM-0835 | SF-IDR-11 |
| RTM-0836 | SF-IDR-07 |
| RTM-0837 | UJ-IDR-36 |
| RTM-0838 | UJ-IDR-30 |
| RTM-0839 | UJ-IDR-24 |
| RTM-0840 | SF-IDR-10 |
| RTM-0841 | UJ-IDR-13 |
| RTM-0842 | UJ-IDR-13 |
| RTM-0843 | UJ-IDR-20 |
| RTM-0844 | UJ-IDR-20 |
| RTM-0845 | UJ-IDR-21 |
