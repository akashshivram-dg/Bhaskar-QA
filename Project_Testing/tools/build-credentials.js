// Builds Login_Credentials/Login_Credentials.xlsx from the local dummy account list (Test_Data/accounts.local.json).
// The whole Login_Credentials folder is git-ignored. Passwords come from each account or from TEST_PASSWORD in .env.
// The sheet is protected against editing (set CREDENTIALS_SHEET_PASSWORD in .env to protect it with a password).
// This file is the ONLY place where passwords are written – never copy it into reports, e-mails or chats.
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const env = require('../Automation_Scripts/support/env');
const accounts = require('../Automation_Scripts/support/accounts');

(async () => {
  const list = accounts.all();
  if (!env.PASSWORD) console.log('Note: TEST_PASSWORD is empty in .env – accounts without their own password will show "(set TEST_PASSWORD in .env)".');
  const wb = new ExcelJS.Workbook(); wb.creator = 'QA Automation (Playwright)';
  const ws = wb.addWorksheet('Login_Credentials');
  const cols = ['User ID', 'Persona', 'Registered Name', 'Registered Email', 'Registered Mobile Number', 'Password', 'Registration Status', 'Login Status', 'Creation Date', 'Remarks'];
  ws.columns = cols.map((c) => ({ header: c, key: c, width: /Remarks/.test(c) ? 70 : /Persona|Email/.test(c) ? 40 : 22 }));
  const h = ws.getRow(1); h.font = { bold: true, color: { argb: 'FFFFFFFF' } }; h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  for (const a of list) {
    const persona = (a.personas && a.personas.length ? a.personas.join(', ') : '') || (a.kind === 'Organisation' ? 'Organisation account (persona not read yet)' : 'Not read yet – shown after the account is used by a test');
    const row = ws.addRow([a.bhaskarId || a.userId, persona, a.name || '(read on first log-in)', a.email, a.mobile || '', accounts.passwordOf(a) || '(set TEST_PASSWORD in .env)', a.source && /registration/i.test(a.source) ? 'Registered by this framework' : 'Registered (existing SIT dummy account)', a.loginStatus || 'Not used yet', a.createdAt ? a.createdAt.slice(0, 10) : (a.source || '').replace(/^.*?(\d{2}-\w{3}-\d{4}).*$/, '$1').slice(0, 20) || 'Before this framework', `${a.kind || ''}${a.label ? ' – ' + a.label : ''}`]);
    row.alignment = { wrapText: true, vertical: 'top' };
  }
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  ws.addRow([]); ws.addRow(['CONFIDENTIAL – dummy SIT test accounts only. Do not share, upload or commit this file.']).font = { bold: true, color: { argb: 'FFC00000' } };
  await ws.protect(process.env.CREDENTIALS_SHEET_PASSWORD || '', { selectLockedCells: true, selectUnlockedCells: true, formatColumns: true });
  const dir = path.join(env.ROOT, 'Login_Credentials'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'Login_Credentials.xlsx'); await wb.xlsx.writeFile(file);
  console.log(`Written ${path.relative(process.cwd(), file)} (${list.length} accounts). The folder is git-ignored – keep it local.`);
})();
