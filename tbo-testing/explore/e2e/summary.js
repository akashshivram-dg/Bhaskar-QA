// Per-page summary of the part-A rows (latest row per TC ID) and the list of failures.
const fs = require('fs');
const path = require('path');
const RES = path.join(__dirname, '..', '..', 'results');
const rows = fs.readFileSync(path.join(RES, 'results.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const mine = (id) => /^TC_E2E_(REG|LOG|DSH|PRF)_\d+$/.test(id) || /^TC_E2E_PER_00\d$/.test(id);
const last = new Map(); for (const r of rows) if (mine(r.id)) last.set(r.id, r);
const bugs = fs.existsSync(path.join(RES, 'e2e-a-bugs.json')) ? JSON.parse(fs.readFileSync(path.join(RES, 'e2e-a-bugs.json'), 'utf8')) : {};
const pages = ['Registration', 'Login', 'Persona Selection', 'Dashboard', 'Profile – Edit and Save'];
let tot = { n: 0, pass: 0, fail: 0 };
for (const p of pages) {
  const x = [...last.values()].filter((r) => r.page === p);
  const c = (k) => x.filter((r) => r.category === k).length;
  const pass = x.filter((r) => r.status === 'Pass').length; const fail = x.length - pass;
  tot.n += x.length; tot.pass += pass; tot.fail += fail;
  console.log(`${p}: total ${x.length} | Positive ${c('Positive')} | Negative ${c('Negative')} | Boundary ${c('Boundary')} | Validation ${c('Validation')} | Pass ${pass} | Fail ${fail}`);
}
console.log(`ALL: ${tot.n} cases, ${tot.pass} pass, ${tot.fail} fail`);
console.log('\nFailures:');
for (const r of [...last.values()].filter((r) => r.status === 'Fail').sort((a, b) => a.id.localeCompare(b.id))) {
  const b = bugs[r.id];
  console.log(`${r.id} [${(b && b.severity) || r.severity}] ${b ? b.bugTitle : '(NO BUG WRITE-UP) ' + r.title}`);
}
const missingRow = [...last.values()].filter((r) => !r.page || !r.category || !r.module || !r.persona || !r.testUser || !r.journeyText || !r.screenName).map((r) => r.id);
console.log('\nRows missing a required field:', missingRow.join(', ') || 'none');
