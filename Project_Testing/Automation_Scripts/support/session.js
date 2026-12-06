// Log-in helpers. A signed-in session is saved per account (Test_Data/.auth/<userId>.json, git-ignored) and reused, so an
// account is not logged in again and again (Keycloak locks accounts after many log-ins / wrong OTPs).
// SIT asks a log-in OTP; consecutive OTPs are kept >= 42 s apart (rate limit) – the time of the last OTP is shared by all
// test files through Test_Data/.auth/last-otp.txt.
const fs = require('fs');
const path = require('path');
const env = require('./env');
const accounts = require('./accounts');
const STATE = (a) => path.join(env.AUTH_DIR, `${(a.userId || a.email).replace(/[^\w.-]/g, '_')}.json`);
const LAST = path.join(env.AUTH_DIR, 'last-otp.txt');
const GAP = 42000;

const me = (page) => page.evaluate(() => fetch('/api/v1/me').then(async (r) => ({ status: r.status, body: r.status === 200 ? await r.json() : null })).catch(() => ({ status: 0, body: null })));
async function waitOtpGap(page) {
  const last = fs.existsSync(LAST) ? Number(fs.readFileSync(LAST, 'utf8')) : 0; const wait = last + GAP - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
}
const markOtp = () => fs.writeFileSync(LAST, String(Date.now()));

/** Fill the Keycloak log-in form (email + password) and, if asked, the log-in OTP. Returns what happened. */
async function submitLogin(page, { email, password, otp = env.OTP }) {
  await page.getByRole('textbox', { name: 'Email ID' }).fill(email);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.locator('#kc-login').click();
  const otpBox = page.locator('input#otp');
  const askedOtp = await otpBox.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
  if (askedOtp && otp !== null) { await waitOtpGap(page); await otpBox.fill(otp); await page.locator('#kc-login').click(); markOtp(); }
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(1500);
  return { askedOtp };
}

/** New browser context signed in as account `a` (reuses the saved session; logs in once if it expired). */
async function signedIn(browser, a, opts = {}) {
  const file = STATE(a);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(file) ? { storageState: file } : {}), ...opts });
  const page = await ctx.newPage();
  await page.goto(env.BASE + '/profile/dashboard'); await page.waitForLoadState('networkidle').catch(() => {});
  let m = await me(page);
  if (m.status !== 200) {
    if (!/auth-sit|login/.test(page.url())) await page.goto(env.BASE + '/api/v1/auth/login');
    await page.getByRole('textbox', { name: 'Email ID' }).waitFor({ timeout: 30000 });
    await submitLogin(page, { email: a.email, password: accounts.passwordOf(a) });
    m = await me(page);
    if (m.status !== 200) { accounts.update(a.email, { loginStatus: 'Login failed', lastLogin: new Date().toISOString() }); await ctx.close(); throw new Error(`log-in failed for ${a.userId || 'account'}`); }
    accounts.update(a.email, { loginStatus: 'Login OK', lastLogin: new Date().toISOString() });
  }
  // keep the local account list current for Login_Credentials.xlsx (name, ID, personas held)
  const b = m.body || {};
  accounts.update(a.email, { name: [b.firstName, b.middleName, b.lastName].filter(Boolean).join(' ') || b.entityName || a.name, bhaskarId: b.bhaskarId || a.bhaskarId, personas: (b.personas || []).map((p) => `${p.roleName.replace(/\s*\(.*$/, '')} (${p.status})`) });
  await ctx.storageState({ path: file });
  return { ctx, page, save: () => ctx.storageState({ path: file }).catch(() => {}) };
}
/** Forget a saved session (after Log out the saved cookies are invalid). */
const forget = (a) => { try { fs.unlinkSync(STATE(a)); } catch {} };
module.exports = { me, signedIn, submitLogin, waitOtpGap, markOtp, forget, STATE };
