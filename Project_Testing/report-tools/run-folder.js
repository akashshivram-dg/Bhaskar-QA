// Date-wise execution folders: Execution_Reports/<YYYY-MM-DD>/<RUN-nn_HHMMSS>/ (India time). A new execution ID is made
// for every run, so earlier runs of the same day are never overwritten.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', 'Execution_Reports');
const PAGES = ['Registration', 'Mobile_Verification', 'Email_Verification', 'Login', 'Forgot_Password', 'Forgot_Login_ID', 'Persona', 'Dashboard', 'Sidebar', 'E2E_Journey'];
const ist = () => new Date(Date.now() + 330 * 60000).toISOString();

function create() {
  const date = ist().slice(0, 10); const time = ist().slice(11, 19).replace(/:/g, '');
  const dayDir = path.join(ROOT, date); fs.mkdirSync(dayDir, { recursive: true });
  const n = fs.readdirSync(dayDir).filter((d) => /^RUN-\d+/.test(d)).length + 1;
  const id = `RUN-${String(n).padStart(2, '0')}_${time}`; const dir = path.join(dayDir, id);
  fs.mkdirSync(path.join(dir, 'Bug_Documents'), { recursive: true });
  for (const p of PAGES) fs.mkdirSync(path.join(dir, 'Screenshots', p), { recursive: true });
  fs.writeFileSync(path.join(dir, 'run-info.json'), JSON.stringify({ executionId: `${date}_${id}`, date, startedAt: new Date().toISOString() }, null, 1));
  return { dir, id, date };
}
/** The most recent run folder (for "npm run report"). */
function latest() {
  if (!fs.existsSync(ROOT)) return null;
  const days = fs.readdirSync(ROOT).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort(); for (const d of days.reverse()) {
    const r = fs.readdirSync(path.join(ROOT, d)).filter((x) => /^RUN-/.test(x)).sort(); if (r.length) return path.join(ROOT, d, r[r.length - 1]);
  } return null;
}
module.exports = { create, latest, ROOT, PAGES, ist };
