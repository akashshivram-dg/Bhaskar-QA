// Loads the project's git-ignored .env (identity-address-playwright/.env) into process.env.
// Values already set in the environment win. Used for logins that must not live in code, e.g. SCHEME_USER / SCHEME_PASS.
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', '..', '.env');
if (fs.existsSync(FILE)) {
  for (const line of fs.readFileSync(FILE, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    const v = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

/** Value of a required setting, with a clear message (never the value) when it is missing. */
function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set – add it to the .env file in the project folder`);
  return v;
}

module.exports = { need };
