// Small key/value store shared by the tests of one execution (<run folder>/run-state.json), e.g. the account registered
// by TC_REG_023 for TC_REG_024, or which account submitted which persona.
const fs = require('fs');
const path = require('path');
const env = require('./env');
const FILE = () => path.join(env.RUN_DIR, 'run-state.json');
const read = () => (fs.existsSync(FILE()) ? JSON.parse(fs.readFileSync(FILE(), 'utf8')) : {});
const get = (k) => read()[k];
const set = (k, v) => { const s = read(); s[k] = v; fs.writeFileSync(FILE(), JSON.stringify(s, null, 1)); };
module.exports = { get, set, read };
