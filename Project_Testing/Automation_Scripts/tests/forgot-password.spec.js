// Forgot password ("Unable to Log in?") – TC_FPW_001 … TC_FPW_006. Reset e-mails go only to example.com / test addresses.
const { test, T } = require('../support/fixture');
const accounts = require('../support/accounts');
const data = require('../../Test_Data/test-data');
const ForgotPage = require('../pages/ForgotPage');
const SAFE_MAIL = /@(example\.(com|org|net)|[\w-]+\.test)$/i;

test(T('TC_FPW_001'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openOptions();
  const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  const links = await page.getByText(/click here/i).count();
  const has = { reset: /reset (your )?password/i.test(text), enable: /enable (your )?account/i.test(text), loginId: /forgot(ten)? (your |my )?login ?id/i.test(text) };
  await qa.check(has.reset && has.enable && has.loginId && links >= 3, `Options shown – reset password: ${has.reset}, enable account: ${has.enable}, forgot login ID: ${has.loginId}; "Click here" links: ${links}.`, { marks: [page.getByText(/click here/i).first()], label: 'Unable to Log in options' });
});

test(T('TC_FPW_002'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openReset();
  const u = await f.resetUser.isVisible().catch(() => false); const s = await f.resetSubmit.isVisible().catch(() => false);
  await qa.check(u && s, `Reset page ${page.url().includes('reset-credentials') ? '(reset-credentials)' : f.path()}: e-mail field ${u}, Submit ${s}.`, { marks: [f.resetUser, f.resetSubmit], label: 'Reset password page' });
});

let registeredMsg = '';
test(T('TC_FPW_003'), async ({ page, qa }) => {
  const a = accounts.find((x) => x.kind === 'Individual' && SAFE_MAIL.test(x.email || ''));
  if (!a) return qa.blocked('No dummy account with an example.com / .test e-mail, so no reset e-mail is sent to a real mailbox.');
  const f = new ForgotPage(page); await f.openReset(); await f.resetUser.fill(a.email); await f.resetSubmit.click(); await f.settle();
  registeredMsg = await f.notice();
  await qa.check(/receive an e-?mail|instructions|sent/i.test(registeredMsg), `Registered dummy e-mail submitted: message "${registeredMsg || 'none'}" (page ${f.path()}).`, { marks: [page.locator('.alert, .pf-c-alert, [class*="alert" i]').first()], label: 'Reset accepted', data: a.userId });
});

test(T('TC_FPW_004'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openReset(); await f.resetUser.fill(data.dummyEmail('unreg')); await f.resetSubmit.click(); await f.settle();
  const msg = await f.notice(); const same = registeredMsg ? msg === registeredMsg : /receive an e-?mail|instructions/i.test(msg);
  await qa.check(same, `Unregistered e-mail: message "${msg || 'none'}"; same as for a registered e-mail: ${registeredMsg ? same : 'registered message not captured – compared with the neutral text'}.`, { marks: [page.locator('.alert, .pf-c-alert, [class*="alert" i]').first()], label: 'No account enumeration' });
});

test(T('TC_FPW_005'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openReset(); await f.resetSubmit.click(); await f.settle();
  const msg = await f.notice(); const native = await f.resetUser.evaluate((e) => e.validationMessage).catch(() => '');
  const sent = /receive an e-?mail|instructions/i.test(msg);
  await qa.check(!sent && !!(msg || native), `Empty field + Submit: message "${msg || native || 'none'}"; reset accepted: ${sent}.`, { marks: [f.resetUser], label: 'Blank reset refused' });
});

test(T('TC_FPW_006'), async ({ page, qa }) => {
  const f = new ForgotPage(page); await f.openEnable();
  const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  const help = page.locator('a[href*="mailto"], a', { hasText: /help ?desk|support|contact/i }).first(); const hasHelp = await help.isVisible().catch(() => false);
  await qa.check(/enable your account/i.test(text) && hasHelp, `Enable account page: heading found ${/enable your account/i.test(text)}; helpdesk / contact link ${hasHelp}.`, { marks: [help], label: 'Enable account' });
});
