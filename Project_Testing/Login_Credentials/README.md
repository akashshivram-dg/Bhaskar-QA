# Login_Credentials (private)

`npm run credentials` writes `Login_Credentials.xlsx` here: User ID, persona, name, e-mail, mobile, password, registration
and log-in status of the dummy SIT accounts. Everything in this folder except this README is git-ignored.

- Keep the file on your machine only; do not attach it to reports, e-mails or chats.
- The sheet is protected against editing. Set `CREDENTIALS_SHEET_PASSWORD` in `.env` to protect it with a password.
- Passwords come from `.env` (`TEST_PASSWORD`) – they are never written in the test scripts.
