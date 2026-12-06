// Registration page (/register) – TC_REG_001 … TC_REG_024. Client-side validations never send an OTP.
// A full registration needs a verified mobile: it runs only with SAFE_TEST_MOBILES in .env, otherwise it is Blocked.
const { test, T } = require('../support/fixture');
const env = require('../support/env');
const accounts = require('../support/accounts');
const state = require('../support/run-state');
const data = require('../../Test_Data/test-data');
const RegistrationPage = require('../pages/RegistrationPage');
const LoginPage = require('../pages/LoginPage');
const DashboardPage = require('../pages/DashboardPage');
const NO_MOBILE = 'No safe test mobile number (SAFE_TEST_MOBILES in .env is empty). SIT needs a verified mobile OTP before Submit, and only numbers starting 6–9 are accepted, so any number typed could belong to a real person. Needs a safe test mobile range from the dev team.';

test(T('TC_REG_001'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open();
  const want = [r.first, r.middle, r.last, r.email, r.mobile, r.password, r.confirm, r.terms];
  const vis = await Promise.all(want.map((l) => l.isVisible())); const btns = await r.buttons();
  const ok = vis.every(Boolean) && btns.filter((b) => /^Send OTP/.test(b)).length === 2 && btns.some((b) => /^Submit/.test(b)) && btns.some((b) => /^Log in/.test(b));
  await qa.check(ok, `Fields visible: ${vis.filter(Boolean).length}/8. Buttons: ${btns.join(', ')}.`, { marks: [page.locator('form')], label: 'Sign-up form' });
});
test(T('TC_REG_002'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open();
  const ind = r.accountType('Individual'); const org = r.accountType('Organisation');
  const both = (await ind.isVisible()) && (await org.isVisible());
  await org.click(); await page.waitForTimeout(500); const orgLabels = (await page.locator('form label').allInnerTexts()).join(' | ');
  await ind.click(); await page.waitForTimeout(500); const indLabels = (await page.locator('form label').allInnerTexts()).join(' | ');
  await qa.check(both, `Individual and Organisation offered: ${both}. Organisation form labels: ${orgLabels.replace(/\s+/g, ' ').slice(0, 200)}. Individual form labels: ${indLabels.replace(/\s+/g, ' ').slice(0, 200)}.`, { marks: [ind, org], label: 'Account types' });
});
test(T('TC_REG_003'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual();
  const disabled = await r.submit.isDisabled(); const rule = (await r.submitRule.innerText().catch(() => '')).replace(/\s+/g, ' ');
  await qa.check(disabled && /both the e-mail and mobile OTPs are verified/i.test(rule), `Submit disabled: ${disabled}. Rule shown: "${rule}".`, { marks: [r.submit, r.submitRule], label: 'Submit disabled when empty' });
});
for (const [id, fieldName] of [['TC_REG_004', 'first'], ['TC_REG_005', 'last']]) test(T(id), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); const f = r[fieldName];
  await r.type(f, 'Ravi'); await f.fill(''); await r.leave(f); await r.leave(r.email);
  const msg = await r.fieldText(f);
  await qa.check(/required|enter/i.test(msg), `Text around the field after clearing it: "${msg.slice(0, 160)}".`, { marks: [f], label: `${fieldName === 'first' ? 'First' : 'Last'} Name required` });
});
test(T('TC_REG_006'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual();
  await r.first.fill('A'.repeat(120)); const len = (await r.first.inputValue()).length; await r.leave(r.first); const msg = await r.fieldText(r.first);
  await qa.check(len <= 50 || /50|characters|long/i.test(msg), `Characters kept: ${len}. Message: "${msg.slice(0, 120)}".`, { marks: [r.first], label: `${len} characters kept` });
});
test(T('TC_REG_007'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual();
  await r.type(r.first, 'Ravi@#1'); await r.leave(r.first); const v = await r.first.inputValue(); const msg = await r.fieldText(r.first);
  const refused = v !== 'Ravi@#1' || /letter|alphabet|special|invalid|only/i.test(msg);
  await qa.check(refused, `Value kept: "${v}". Message under First Name: "${msg.replace(/^First Name \*?/, '').slice(0, 140) || 'none'}".`, { marks: [r.first], label: refused ? 'Special characters refused' : 'Special characters accepted', triage: !refused, remarks: refused ? '' : 'Name rule not confirmed against the requirement – to be triaged before logging a defect.' });
});
test(T('TC_REG_008'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.names();
  await r.type(r.email, 'not-an-email'); await r.leave(r.email); const msgs = await r.messages('form'); const sendOn = await r.sendFor(r.email).isEnabled();
  await qa.check(msgs.some((m) => /Email address is invalid/i.test(m)) && !sendOn, `Messages: ${msgs.join(' / ')}. E-mail Send OTP enabled: ${sendOn}.`, { marks: [r.email], label: 'Invalid e-mail' });
});
test(T('TC_REG_009'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.names();
  const before = await r.sendFor(r.email).isEnabled(); await r.type(r.email, data.dummyEmail('reg9')); const after = await r.sendFor(r.email).isEnabled();
  await qa.check(!before && after, `Send OTP enabled before e-mail: ${before}; after a valid e-mail: ${after}.`, { marks: [r.sendFor(r.email)], label: 'Send OTP enabled' });
});
test(T('TC_REG_010'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.type(r.mobile, 'abcde'); const v = await r.mobile.inputValue();
  await qa.check(v === '', `Value after typing "abcde": "${v}".`, { marks: [r.mobile], label: 'Letters not accepted' });
});
test(T('TC_REG_011'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.type(r.mobile, '12345'); await r.leave(r.mobile);
  const msgs = await r.messages('form'); const sendOn = await r.sendFor(r.mobile).isEnabled();
  await qa.check(msgs.some((m) => /10 digits/i.test(m)) && !sendOn, `Messages: ${msgs.join(' / ')}. Mobile Send OTP enabled: ${sendOn}.`, { marks: [r.mobile], label: 'Short mobile refused' });
});
test(T('TC_REG_012'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.type(r.mobile, '5555500000'); await r.leave(r.mobile);
  const msgs = await r.messages('form'); const sendOn = await r.sendFor(r.mobile).isEnabled();
  await qa.check(msgs.some((m) => /start with 6, 7, 8 or 9/i.test(m)) && !sendOn, `Messages: ${msgs.join(' / ')}. Mobile Send OTP enabled: ${sendOn}.`, { marks: [r.mobile], label: 'Must start with 6-9' });
});
test(T('TC_REG_013'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.type(r.mobile, '123456789012'); const v = await r.mobile.inputValue();
  await qa.check(v.length <= 10, `Digits kept: ${v.length}.`, { marks: [r.mobile], label: `${v.length} digits kept` });
});
test(T('TC_REG_014'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.password.fill('abc'); await r.leave(r.password);
  const msgs = await r.messages('form');
  await qa.check(msgs.some((m) => /8-16 characters/i.test(m)), `Messages: ${msgs.join(' / ')}.`, { marks: [r.password], label: 'Password too short' });
});
test(T('TC_REG_015'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.password.fill(''); await r.password.pressSequentially('Abcd@12345678901234'); const n = (await r.password.inputValue()).length;
  await qa.check(n <= 16, `Characters kept: ${n} (typed 19).`, { marks: [r.password], label: `${n} characters kept` });
});
test(T('TC_REG_016'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.password.fill('Abcd@1234'); await r.confirm.fill('Abcd@1235'); await r.leave(r.confirm);
  const msgs = await r.messages('form');
  await qa.check(msgs.some((m) => /do not match/i.test(m)), `Messages: ${msgs.join(' / ')}.`, { marks: [r.confirm], label: 'Passwords do not match' });
});
test(T('TC_REG_017'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.password.fill('Abcd@1234');
  const t0 = await r.password.getAttribute('type'); await r.showPassword().click(); const t1 = await r.password.getAttribute('type'); await r.showPassword().click(); const t2 = await r.password.getAttribute('type');
  await qa.check(t0 === 'password' && t1 === 'text' && t2 === 'password', `Field type: ${t0} → ${t1} → ${t2}.`, { marks: [r.showPassword()], label: 'Show / hide password' });
});
test(T('TC_REG_018'), async ({ page, qa, context }) => {
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.type(r.first, 'Retest');
  const [tab] = await Promise.all([context.waitForEvent('page', { timeout: 15000 }).catch(() => null), r.termsLink().click()]);
  const url = tab ? (await tab.waitForLoadState().catch(() => {}), tab.url()) : ''; const kept = (await r.first.inputValue()) === 'Retest';
  if (tab) await tab.close(); await page.bringToFront();
  await qa.check(!!tab && /terms/.test(url) && kept && /\/register/.test(page.url()), `New tab: ${tab ? url.replace(env.BASE, '') : 'none'}; form tab ${page.url().replace(env.BASE, '')}; typed name kept: ${kept}.`, { marks: [r.termsLink(), r.first], label: 'T&C in new tab' });
});
test(T('TC_REG_019'), async ({ page, qa, context }) => {
  const r = new RegistrationPage(page); await r.open();
  const [tab] = await Promise.all([context.waitForEvent('page', { timeout: 15000 }).catch(() => null), r.privacyLink().click()]);
  const url = tab ? (await tab.waitForLoadState().catch(() => {}), tab.url()) : ''; if (tab) await tab.close(); await page.bringToFront();
  await qa.check(!!tab && /privacy/.test(url), `New tab: ${tab ? url.replace(env.BASE, '') : 'none'}.`, { marks: [r.privacyLink()], label: 'Privacy Policy in new tab' });
});
test(T('TC_REG_020'), async ({ page, qa }) => {
  const r = new RegistrationPage(page); await r.open(); await r.loginButton().click(); await page.waitForURL(/auth-sit|login/, { timeout: 30000 }).catch(() => {}); await r.settle();
  const l = new LoginPage(page); const ok = await l.email.isVisible().catch(() => false);
  await qa.check(ok, `After Log in: ${ok ? 'log-in page with Email ID field' : page.url()}.`, { marks: [l.email], label: 'Log-in page' });
});
test(T('TC_REG_021'), async ({ page, qa }) => {
  const existing = accounts.all().find((a) => a.kind === 'Individual' && /@example\.com$/.test(a.email));
  if (!existing) return qa.blocked('No existing dummy account with an example.com e-mail in Test_Data/accounts.local.json.');
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.names('Dup', 'Check'); await r.type(r.email, existing.email);
  const sent = await r.sendOtp(r.email); const msgs = await r.messages('form'); const boxes = await r.otpBoxes.count();
  const refused = (sent && sent.status === 409) || msgs.some((m) => /already|registered|exists|in use/i.test(m));
  await qa.check(refused, `Send OTP for an already registered e-mail: ${sent ? 'HTTP ' + sent.status : 'no request'}; messages: ${msgs.join(' / ') || 'none'}; OTP boxes shown: ${boxes}.`, { marks: [r.email], label: refused ? 'Duplicate e-mail refused' : 'Duplicate e-mail accepted at OTP step', data: `e-mail of dummy account ${existing.userId}`, triage: !refused, remarks: refused ? '' : 'The duplicate may be refused only at Submit (which needs a mobile OTP) – to be triaged.' });
});
test(T('TC_REG_023'), async ({ page, qa }) => {
  const mobile = data.nextSafeMobile(); if (!mobile) return qa.blocked(NO_MOBILE);
  const r = new RegistrationPage(page); const first = 'Qa'; const last = 'Tester' + data.stamp().slice(-4); const email = data.dummyEmail('reg');
  const u = await r.registerNew({ first, last, email, mobile });
  accounts.addAccount({ userId: u.id, kind: 'Individual', label: 'Registered by TC_REG_023', email, mobile, registeredName: `${first} ${last}`, registrationStatus: 'Registered' });
  state.set('registered', { email, mobile, id: u.id, name: `${first} ${last}` });
  await qa.check(!!u.id, `Account created, BHASKAR ID ${u.id}.`, { marks: [page.getByText(u.id).first()], label: 'Registered' });
});
test(T('TC_REG_022'), async ({ page, qa }) => {
  const reg = state.get('registered'); if (!reg) return qa.blocked(NO_MOBILE + ' (needs a registered safe test mobile from TC_REG_023 in the same run).');
  const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.type(r.mobile, reg.mobile); const sent = await r.sendOtp(r.mobile); const msgs = await r.messages('form');
  const refused = (sent && sent.status === 409) || msgs.some((m) => /already|registered|exists|in use/i.test(m));
  await qa.check(refused, `Send OTP for an already registered mobile: ${sent ? 'HTTP ' + sent.status : 'no request'}; messages: ${msgs.join(' / ') || 'none'}.`, { marks: [r.mobile], label: 'Duplicate mobile' });
});
test(T('TC_REG_024'), async ({ browser, qa }) => {
  const reg = state.get('registered'); if (!reg) return qa.blocked('Depends on TC_REG_023 (blocked: ' + NO_MOBILE + ')');
  const acc = accounts.all().find((a) => a.email === reg.email); const { page } = await qa.as(acc); const d = new DashboardPage(page); await d.open();
  const greet = await d.greeting.innerText(); const id = await d.shownId(); const ok = greet.includes(reg.name.split(' ')[0]) && id === reg.id;
  accounts.update(reg.email, { loginStatus: ok ? 'Login OK' : 'Login checked – mismatch' });
  await qa.check(ok, `Greeting "${greet}"; Startup India ID ${id} (registered ${reg.id}).`, { page, marks: [d.greeting], label: 'Registered data shown' });
});
