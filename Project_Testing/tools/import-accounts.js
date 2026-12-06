// Builds Test_Data/accounts.local.json (git-ignored) from the dummy SIT accounts already created by the earlier suites
// (tbo-testing/results/*user*.json). Run once:  node tools/import-accounts.js
// Each account: { userId, kind, label, email, mobile, persona, source }. The password is not stored here – it comes from
// TEST_PASSWORD in .env (all dummy accounts share it) unless an account file has its own.
const fs = require('fs');
const path = require('path');
const SRC = path.join(__dirname, '..', '..', 'tbo-testing', 'results');
const OUT = path.join(__dirname, '..', 'Test_Data', 'accounts.local.json');
const rd = (f) => { const p = path.join(SRC, f); if (!fs.existsSync(p)) return []; const a = JSON.parse(fs.readFileSync(p, 'utf8')); return Array.isArray(a) ? a : [a]; };
const byEmail = new Map();
const add = (u, kind, source) => {
  if (!u.email) return; const prev = byEmail.get(u.email) || {};
  byEmail.set(u.email, { ...prev, userId: prev.userId || u.id || u.bhaskarId || '', kind: prev.kind || kind, label: prev.label || u.label || '', email: u.email,
    mobile: prev.mobile || u.mobile || u.phone || '', ownPassword: prev.ownPassword || u.password || '', source: prev.source ? prev.source + ', ' + source : source });
};
for (const f of ['e2e-a-users.json', 'e2e-b-users.json', 'psn-users.json', 's4-user.json', 's4-user-run1.json', 'fresh-user.json', 'publish-probe-user.json', 'e2e-a-dp-user.json']) rd(f).forEach((u) => add(u, 'Individual', f));
rd('org-users.json').forEach((u) => add(u, 'Organisation', 'org-users.json'));
const list = [...byEmail.values()].map((a) => ({ ...a, ownPassword: a.ownPassword ? true : false, _pw: a.ownPassword || undefined }));
fs.writeFileSync(OUT, JSON.stringify(list, null, 1));
console.log(`${list.length} accounts → ${path.relative(process.cwd(), OUT)} (${list.filter((a) => a.kind === 'Individual').length} individual, ${list.filter((a) => a.kind === 'Organisation').length} organisation)`);
