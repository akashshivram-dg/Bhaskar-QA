// Log-in (Keycloak, auth-sit) – TC_LOG_001 … TC_LOG_013.
// Safety: each negative attempt (wrong password, wrong OTP) is made ONCE and on a different dummy account, so no account
// gets near the 3-attempt lock. Log-in OTPs are kept >= 42 s apart (session.waitOtpGap). OTP = authorised SIT test OTP.
const { test, T } = require('../support/fixture');
const accounts = require('../support/accounts');
const session = require('../support/session');
const data = require('../../Test_Data/test-data');
const LoginPage = require('../pages/LoginPage');
const DashboardPage = require('../pages/DashboardPage');
const SidebarPage = require('../pages/SidebarPage');

// Dummy accounts used here (Test_Data/accounts.local.json). Each has one job.
const VALID = 'IN-1126-1000CF'; // valid log-in, session checks
const WRONG_PW = 'IN-1126-1000CH'; // one wrong-password attempt
const WRONG_OTP = 'IN-1126-0001EF'; // one wrong-OTP attempt
const LOGOUT = 'IN-1126-1000CM'; // log-out
const acct = (id) => accounts.byId(id);
const noAccount = (id) => `Dummy account ${id} is not in Test_Data/accounts.local.json (run tools/import-accounts.js).`;

test(T('TC_LOG_001'), async ({ page, qa }) => {
  const l = new LoginPage(page); await l.open();
  const items = { 'Email ID': l.email, Password: l.password, 'Log in': l.submit, 'Show password': l.showPassword, 'Unable to Log in?': l.unable, 'Register Now': l.registerNow, 'Login with Google': l.google };
  const seen = {}; for (const [k, v] of Object.entries(items)) seen[k] = await v.isVisible().catch(() => false);
  const missing = Object.keys(seen).filter((k) => !seen[k]);
  await qa.check(!missing.length, `Shown: ${Object.keys(seen).filter((k) => seen[k]).join(', ')}.${missing.length ? ' Missing: ' + missing.join(', ') + '.' : ''}`, { marks: [l.email, l.password, l.submit], label: 'Log-in page' });
});

test(T('TC_LOG_002'), async ({ qa }) => {
  const a = acct(VALID); if (!a) return qa.blocked(noAccount(VALID));
  const ctx = await qa.newContext(); const page = await ctx.newPage(); const l = new LoginPage(page); await l.open();
  const r = await l.login(a.email, accounts.passwordOf(a)); const m = await session.me(page);
  const ok = r.askedOtp && m.status === 200 && !l.onLoginPage();
  if (ok) { await ctx.storageState({ path: session.STATE(a) }); accounts.update(a.email, { loginStatus: 'Login OK', lastLogin: new Date().toISOString() }); }
  await qa.check(ok, `Log-in OTP asked: ${r.askedOtp}; after OTP the app opened ${l.path()}; /api/v1/me: HTTP ${m.status}${m.body ? ' (' + m.body.bhaskarId + ', ' + m.body.accountType + ')' : ''}.`, { page, marks: [page.locator('main h1').first()], label: 'Signed in', data: a.userId });
});

test(T('TC_LOG_003'), async ({ page, qa }) => {
  const a = acct(WRONG_PW); if (!a) return qa.blocked(noAccount(WRONG_PW));
  const l = new LoginPage(page); await l.open();
  const r = await l.login(a.email, 'Wrong#Pass' + data.stamp().slice(-3), null); const err = await l.error(); const m = await session.me(page);
  await qa.check(!r.askedOtp && m.status !== 200 && /invalid|incorrect|wrong/i.test(err), `One wrong-password attempt: error "${err || 'none'}"; OTP step reached: ${r.askedOtp}; signed in: ${m.status === 200}.`, { marks: [l.email], label: 'Wrong password refused', data: a.userId });
});

test(T('TC_LOG_004'), async ({ page, qa }) => {
  const l = new LoginPage(page); await l.open();
  const r = await l.login(data.dummyEmail('unreg'), 'Some#Pass123', null); const err = await l.error();
  await qa.check(!r.askedOtp && /invalid|not|incorrect/i.test(err), `Unregistered e-mail: error "${err || 'none'}"; OTP step reached: ${r.askedOtp}.`, { marks: [l.email], label: 'Unregistered e-mail refused' });
});

test(T('TC_LOG_005'), async ({ page, qa }) => {
  const l = new LoginPage(page); await l.open();
  const r = await l.login('abc@', 'Some#Pass123', null); const err = await l.error(); const native = await l.email.evaluate((e) => e.validationMessage).catch(() => '');
  await qa.check(!r.askedOtp && l.onLoginPage() && !!(err || native), `"abc@": error "${err || native || 'none'}"; OTP step reached: ${r.askedOtp}; still on the log-in page: ${l.onLoginPage()}.`, { marks: [l.email], label: 'Invalid e-mail refused' });
});

test(T('TC_LOG_006'), async ({ page, qa }) => {
  const l = new LoginPage(page); await l.open(); await l.submit.click(); await l.settle();
  const err = await l.error(); const native = await l.email.evaluate((e) => e.validationMessage).catch(() => ''); const otp = await l.otp.isVisible().catch(() => false);
  await qa.check(l.onLoginPage() && !otp && !!(err || native), `Empty fields + Log in: message "${err || native || 'none'}"; still on the log-in page: ${l.onLoginPage()}; OTP step: ${otp}.`, { marks: [l.email, l.password], label: 'Blank log-in refused' });
});

test(T('TC_LOG_007'), async ({ page, qa }) => {
  const a = acct(WRONG_OTP); if (!a) return qa.blocked(noAccount(WRONG_OTP));
  const l = new LoginPage(page); await l.open();
  const r = await l.login(a.email, accounts.passwordOf(a), null);
  if (!r.askedOtp) return qa.blocked(`The dummy account did not reach the OTP step (message: "${await l.error() || 'none'}"), so a wrong OTP could not be entered.`, { page, data: a.userId });
  await session.waitOtpGap(page); await l.otp.fill('123456'); await l.submit.click(); session.markOtp(); await l.settle(2000);
  const err = await l.error(); const m = await session.me(page);
  await qa.check(m.status !== 200 && !!err, `One wrong OTP (123456): message "${err || 'none'}"; signed in: ${m.status === 200}. (No second attempt – lock-out rule.)`, { marks: [l.otp], label: 'Wrong OTP refused', data: a.userId });
});

test(T('TC_LOG_008'), async ({ page, qa }) => {
  const l = new LoginPage(page); await l.open(); await l.password.fill('Visible#Check1');
  const t0 = await l.password.getAttribute('type'); await l.showPassword.click(); const t1 = await l.password.getAttribute('type');
  await l.showPassword.click().catch(() => page.getByRole('button', { name: /Hide password/i }).first().click()); const t2 = await l.password.getAttribute('type');
  await qa.check(t0 === 'password' && t1 === 'text' && t2 === 'password', `Field type: before "${t0}", after Show "${t1}", after second click "${t2}". (Dummy text, not a real password.)`, { marks: [l.password, l.showPassword], label: 'Show / hide password' });
});

test(T('TC_LOG_009'), async ({ qa }) => {
  const a = acct(LOGOUT); if (!a) return qa.blocked(noAccount(LOGOUT));
  const { page } = await qa.as(a); const d = new DashboardPage(page); await d.open();
  const r = await d.logout(); session.forget(a); const m = await session.me(page);
  await page.goto(d.base + '/profile/dashboard'); await d.settle();
  const toLogin = d.onLoginPage();
  await qa.check(m.status !== 200 && toLogin, `Log out (confirm dialog: ${r.confirm}); /api/v1/me afterwards: HTTP ${m.status}; /profile/dashboard then opens the log-in page: ${toLogin}.`, { page, marks: [page.locator('#username, main').first()], label: 'Logged out', data: a.userId });
});

test(T('TC_LOG_010'), async ({ qa }) => {
  const a = acct(VALID); if (!a) return qa.blocked(noAccount(VALID));
  const { ctx, page } = await qa.as(a); const id1 = ((await session.me(page)).body || {}).bhaskarId;
  const tab = await ctx.newPage(); const d = new DashboardPage(tab); await d.open(); const m = await session.me(tab);
  await qa.check(m.status === 200 && m.body.bhaskarId === id1, `New tab: /api/v1/me HTTP ${m.status}; same user in both tabs: ${!!m.body && m.body.bhaskarId === id1}; page ${d.path()}.`, { page: tab, marks: [d.greeting], label: 'Session kept in new tab', data: a.userId });
});

test(T('TC_LOG_011'), async ({ page, qa }) => {
  const d = new DashboardPage(page); await page.goto(d.base + '/profile/dashboard'); await d.settle(2000);
  const m = await session.me(page);
  await qa.check(d.onLoginPage() && m.status !== 200, `Not signed in, /profile/dashboard opened: ${d.onLoginPage() ? 'the log-in page' : d.path()}; /api/v1/me: HTTP ${m.status}.`, { marks: [page.locator('#username, main').first()], label: 'Log-in required' });
});

test(T('TC_LOG_012'), async ({ qa }) => {
  const a = acct(VALID); if (!a) return qa.blocked(noAccount(VALID));
  const { ctx, page } = await qa.as(a); const s = new SidebarPage(page);
  await s.goto('/profile/dashboard'); await s.item('My Documents').click(); await s.settle();
  const before = s.path(); await ctx.clearCookies(); // the session ends, as with an automatic log-out (server session not touched)
  await s.item('Worklist').click().catch(() => {}); await s.settle(3000);
  const main = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
  const login = s.onLoginPage(); const stale = /could not be loaded|Your tasks|Worklist/i.test(main) && !login;
  await qa.check(login, `Opened ${before}, session cookies removed, clicked Worklist → ${login ? 'log-in page' : s.path()}; signed-in frame still shown: ${stale}; page text: "${main.slice(0, 120)}".`, { page, marks: [page.locator('main').first()], label: 'After session end', data: a.userId, remarks: 'Session cookies are removed in the browser to simulate an expired session (same as TC-IDR-006 retest).' });
});

test(T('TC_LOG_013'), async ({ page, qa }) => {
  const l = new LoginPage(page); await l.open(); await l.registerNow.click(); await l.settle();
  await qa.check(/\/register/.test(page.url()), `Register Now opened ${l.path()}.`, { marks: [page.locator('form').first()], label: 'Registration page' });
});
