// TC-ORG-051 (Manage Users by URL while pending) + FND-180 stored-value check + Bhaskar ID checks (TC-ORG-010 / 041) on an
// organisation whose persona was just submitted (pending DPIIT). Read-only except for opening pages; no invitation is sent.
// Usage: node retest/retest-org-locks.js <accountId> <roleCode> <collabField>
const fs = require('fs'); const path = require('path');
const { chromium } = require('@playwright/test'); const R = require('./retest-lib');
const [id, role] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const acc = R.accounts().find((u) => u.id === id); const { page } = await R.asAccount(b, acc);
  const me = (await R.me(page)).body; const p = (me.personas || []).find((x) => x.roleCode === role) || {};
  const persona = await page.evaluate((r) => fetch('/api/v1/me/personas/' + r).then((x) => x.json()).catch(() => ({})), role);
  const rd = (persona.profile && persona.profile.roleDetails) || {};
  const out = { id, meId: me.bhaskarId, role, status: p.status, verification: p.verificationStatus, roleDetails: rd };
  fs.writeFileSync(path.join(R.OUT, `locks-${id}.json`), JSON.stringify(out, null, 1));
  console.log('persona', role, p.status, p.verificationStatus, '| roleDetails keys:', Object.keys(rd).join(', '));
  console.log('collab-like values:', JSON.stringify(Object.fromEntries(Object.entries(rd).filter(([k]) => /collab|geograph|engagement/i.test(k)))));
  // Manage Users by URL
  await page.goto(R.BASE + '/profile/entity-members'); await R.settle(page, 3000);
  const txt = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
  const addBtn = page.getByRole('button', { name: /Add New User/i }).first();
  const addShown = await addBtn.count() > 0; const addEnabled = addShown ? await addBtn.isEnabled() : false;
  const lockedMsg = /Locked until verified|locked until DPIIT|verif/i.test(txt) ? (txt.match(/[^.]*Locked until[^.]*\.?/i) || [''])[0].slice(0, 200) : '';
  const rowActions = await page.locator('main table button:enabled, main [role=row] button:enabled').count();
  const fixed = !addEnabled && !!lockedMsg;
  out.members = { url: page.url().replace(R.BASE, ''), addShown, addEnabled, lockedMsg, rowActionsEnabled: rowActions, text: txt.slice(0, 600) };
  fs.writeFileSync(path.join(R.OUT, `locks-${id}.json`), JSON.stringify(out, null, 1));
  await R.record(page, { bug: 'TC-ORG-051', sheet: 'Organisation', title: 'Manage Users opens with "Add New User" through its URL while the organisation is pending verification', verdict: fixed ? 'Fixed' : 'Not Fixed',
    steps: [`Log in as the organisation whose ${role} persona was just submitted (status ${p.status}, verification ${p.verificationStatus})`, 'Open https://sit.bhaskardev.in/profile/entity-members directly in the address bar'],
    expected: 'Blocked / shown as "Locked until verified"; Add New User and row actions disabled until DPIIT verifies.',
    actual: `Page ${out.members.url}: lock message "${lockedMsg || 'none'}"; Add New User ${addShown ? (addEnabled ? 'shown and ENABLED' : 'shown but disabled') : 'not shown'}; enabled row action buttons: ${rowActions}.`,
    account: `Dummy organisation ${me.bhaskarId} (${role}, pending DPIIT review)`, marks: [addShown ? addBtn : page.getByText(/Locked until/i).first()], markLabel: fixed ? 'Locked until verified' : 'Add New User active while pending' });
  console.log(JSON.stringify(out.members).slice(0, 700));
  await b.close();
})();
