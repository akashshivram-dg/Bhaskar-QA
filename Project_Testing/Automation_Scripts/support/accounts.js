// Dummy SIT accounts (Test_Data/accounts.local.json, git-ignored) + accounts registered by this framework
// (Test_Data/accounts.local.json is appended by registration). Passwords come from .env unless an account has its own.
const fs = require('fs');
const path = require('path');
const env = require('./env');
const FILE = path.join(env.TEST_DATA, 'accounts.local.json');

const all = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : []);
const passwordOf = (a) => a._pw || env.PASSWORD;
const find = (pred) => all().find(pred);
const byId = (id) => find((a) => a.userId === id);
/** Save a new account (after a real, successful registration). */
function addAccount(a) {
  const list = all(); list.push({ ...a, source: a.source || 'Project_Testing registration', createdAt: new Date().toISOString() });
  fs.writeFileSync(FILE, JSON.stringify(list, null, 1));
}
/** Update fields of a stored account (e.g. persona added, login status). */
function update(email, fields) {
  const list = all(); const i = list.findIndex((a) => a.email === email); if (i < 0) return;
  list[i] = { ...list[i], ...fields }; fs.writeFileSync(FILE, JSON.stringify(list, null, 1));
}
module.exports = { all, find, byId, passwordOf, addAccount, update, FILE };
