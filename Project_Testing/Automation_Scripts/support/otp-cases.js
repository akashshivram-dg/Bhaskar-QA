// Registers the OTP test cases for one channel. kind 'email' → TC_EMV / TC_EON, kind 'mobile' → TC_MBV / TC_MON.
// The OTP is the authorised SIT test OTP (TEST_OTP in .env); no OTP mechanism is bypassed.
const { test, T } = require('./fixture');
const { sendOtp, waitResend, NO_MOBILE, env } = require('./otp-flow');
const RegistrationPage = require('../pages/RegistrationPage');

function verificationCases(kind, [sendId, verifyId, stateId]) {
  if (sendId) test(T(sendId), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    const boxes = await o.r.otpBoxes.count(); const btns = await o.r.buttons();
    const ok = o.sent && o.sent.status < 300 && boxes === 6 && btns.some((b) => /Code sent|Resend/.test(b));
    await qa.check(ok, `OTP request: ${o.sent ? 'HTTP ' + o.sent.status : 'not made'}; OTP boxes: ${boxes}; buttons: ${btns.filter(Boolean).join(', ')}.`, { marks: [o.field, o.r.otpBoxes.first()], label: 'OTP sent' });
  });
  if (verifyId) test(T(verifyId), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    const v = await o.r.enterOtp(env.OTP, kind); const boxes = await o.r.otpBoxes.count(); const txt = await o.r.fieldText(o.field);
    const ok = v && v.status < 300 && boxes === 0;
    await qa.check(ok, `Verify with the test OTP: ${v ? 'HTTP ' + v.status : 'no call'}; OTP boxes left: ${boxes}; field shows: "${txt.replace(/[\w.+-]+@[\w.-]+/g, '«e-mail»').slice(0, 120)}".`, { marks: [o.field], label: 'Verified' });
  });
  if (stateId) test(T(stateId), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    await o.r.enterOtp(env.OTP, kind); const send = o.r.sendFor(o.field); const sendText = (await send.innerText().catch(() => '')).trim(); const sendOn = /Send OTP|Resend/.test(sendText) && await send.isEnabled().catch(() => false);
    const verified = /verified/i.test(await o.r.fieldText(o.field)) || /verified/i.test(sendText) || await o.field.isDisabled();
    await qa.check(!sendOn, `After verification: button next to the field "${sendText || 'none'}" (Send OTP offered: ${sendOn}); "Verified" / locked state shown: ${verified}.`, { marks: [o.field, send], label: 'Verified state', remarks: verified ? '' : 'No explicit "Verified" text found – only the Send OTP button state was checked.' });
  });
}

function negativeCases(kind, ids) {
  const [wrong, empty, short, alpha, special, resend, expired, reuse, without, change] = ids;
  test(T(wrong), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    const v = await o.r.enterOtp('123456', kind); const msgs = await o.r.messages('form'); const boxes = await o.r.otpBoxes.count();
    await qa.check(v && v.status >= 400 && boxes > 0, `Verify with 123456: ${v ? 'HTTP ' + v.status : 'no call'}; message: ${msgs.join(' / ') || 'none'}; OTP boxes still shown: ${boxes > 0}.`, { marks: [o.r.otpBoxes.first()], label: 'Wrong OTP refused' });
  });
  test(T(empty), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    const calls = await o.r.calls(async () => { await page.waitForTimeout(4000); }, /otp\/verify/); const submitOff = await o.r.submit.isDisabled();
    await qa.check(calls.length === 0 && submitOff && (await o.r.otpBoxes.count()) > 0, `No OTP entered: verify calls ${calls.length}; Submit disabled: ${submitOff}.`, { marks: [o.r.otpBoxes.first(), o.r.submit], label: 'Not verified without OTP' });
  });
  test(T(short), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    const v = await o.r.enterOtp(env.OTP.slice(0, 3), kind); const boxes = await o.r.otpBoxes.count();
    await qa.check((!v || v.status >= 400) && boxes > 0, `3 digits entered: verify ${v ? 'HTTP ' + v.status : 'not called'}; OTP boxes still shown: ${boxes > 0}.`, { marks: [o.r.otpBoxes.first()], label: 'Incomplete OTP' });
  });
  for (const [id, val, what] of [[alpha, 'abcdef', 'letters'], [special, '@#$%^&', 'special characters']]) test(T(id), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    const v = await o.r.enterOtp(val, kind); const kept = await o.r.otpValues();
    await qa.check(kept === '' && (!v || v.status >= 400), `Typed "${val}": value kept in the boxes "${kept}"; verify ${v ? 'HTTP ' + v.status : 'not called'}.`, { marks: [o.r.otpBoxes.first()], label: `${what} not accepted` });
  });
  test(T(resend), async ({ page, qa }) => {
    test.setTimeout(5 * 60 * 1000);
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    const btn = await waitResend(page, o.field); if (!btn) return qa.check(false, 'Resend did not become enabled within 150 s.', { marks: [o.field], label: 'Resend' });
    const calls = await o.r.calls(() => btn.click(), new RegExp(`/registration/${kind}/otp$`));
    const ok = calls.some((c) => c.status < 300);
    await qa.check(ok, `Resend enabled after the wait; new OTP request: ${calls.map((c) => `${c.call} → ${c.status}`).join('; ') || 'none'}.`, { marks: [o.field], label: 'OTP resent' });
  });
  test(T(expired), async ({ qa }) => qa.blocked('OTP validity time is not documented and SIT uses a fixed test OTP, so an expired OTP cannot be produced reliably. Needs the OTP expiry setting from the dev team.'));
  test(T(reuse), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    await o.r.enterOtp(env.OTP, kind); const boxes = await o.r.otpBoxes.count();
    await qa.check(boxes === 0, `After verification the OTP boxes are ${boxes ? 'still shown' : 'removed'}, so the used OTP cannot be entered again for this ${kind}. (SIT uses a fixed test OTP, so server-side one-time use cannot be told apart.)`, { marks: [o.field], label: 'No re-entry after verify', remarks: 'UI-level check only: the fixed SIT test OTP makes a server-side reuse test meaningless.' });
  });
  test(T(without), async ({ page, qa }) => {
    const r = new RegistrationPage(page); await r.open(); await r.chooseIndividual(); await r.names('Otp', 'Tester');
    const field = kind === 'email' ? r.email : r.mobile; await r.type(field, kind === 'email' ? `qa.pt.nootp.${Date.now()}@example.com` : '9876543210');
    const boxes = await r.otpBoxes.count(); const submitOff = await r.submit.isDisabled();
    await qa.check(boxes === 0 && submitOff, `Value typed, Send OTP not clicked: OTP boxes ${boxes}; Submit disabled: ${submitOff}. (Nothing was sent.)`, { marks: [field, r.submit], label: 'Not verified without OTP' });
  });
  if (change) test(T(change), async ({ page, qa }) => {
    const o = await sendOtp(page, kind); if (o.blocked) return qa.blocked(o.blocked);
    await o.r.enterOtp(env.OTP, kind); await o.field.click(); await page.keyboard.press('End'); await page.keyboard.press('Backspace'); await page.keyboard.type('x'); await page.waitForTimeout(800);
    const send = o.r.sendFor(o.field); const txt = (await send.innerText().catch(() => '')).trim(); const on = await send.isEnabled().catch(() => false);
    const editable = await o.field.isEditable();
    await qa.check(!editable || (/Send OTP/.test(txt) && on), editable ? `Verified ${kind} changed: button "${txt}" enabled ${on} (verification asked again: ${/Send OTP/.test(txt) && on}).` : `Verified ${kind} is locked and cannot be changed.`, { marks: [o.field, send], label: 'Change after verify' });
  });
}
module.exports = { verificationCases, negativeCases };
