# Identity address Playwright scripts

Playwright scripts and tests for the identity-address project.

Private identity data, login credentials, uploaded documents, screenshots, and generated test output are intentionally excluded from this repository. The data-driven tests run when the private `data/identity_doc_addresses.json` file is available locally; otherwise the data-file test is skipped.

## Setup

Install Node.js, then run:

```
npm install
npx playwright install chromium
```

## Run tests

Set up the private data file locally to run the data-driven tests:

```
npx playwright test
```

The form-fill tests also require `BASE_URL` and matching selectors for your application:

```
$env:BASE_URL="https://your-app-url"; npx playwright test
```

## Run the founder form script

Provide login credentials through environment variables; do not put them in source files:

```
$env:LOGIN_EMAIL="your-login-email"; $env:LOGIN_PASSWORD="your-login-password"; node northeast_founder_form.js
```

The script also expects `recognition-certificate.png` and `startup-documents.pdf` in the project folder. Keep these private files local; they are ignored by Git.

View the test report with `npx playwright show-report`.
