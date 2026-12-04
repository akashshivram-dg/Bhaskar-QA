// Session retests on a published dummy organisation:
//  TC-IDR-006 / TC_BUG_ADM_006 – after the session has ended, signed-in pages must open the log-in, not keep details on screen.
//     The idle timeout itself is not waited for: the session is ended by removing the session cookies of the open browser
//     (the server then sees no session, as after an automatic log-out); the open page is then used as the user would.
//  DEF-12 – participant Log out (profile menu) signs the user out; /profile/dashboard then opens the log-in.
//   node retest/retest-session.js <orgAccountId>
const { chromium } = require('@playwright/test');
const R = require('./retest-lib');
const { BASE, settle, record } = R;
const loginShown = (p) => /auth-sit|bhaskar-login|\/login/.test(p.url());

(async () => {
  const acc = R.accounts().find((u) => u.id === process.argv[2]);
  const b = await chromium.launch(); const { page, ctx } = await R.asAccount(b, acc);
  const meId = (await R.me(page)).body.bhaskarId;
  // ---- TC-IDR-006: My Documents open, session ends, user keeps using the page
  await page.goto(BASE + '/profile/my-documents'); await settle(page, 3000);
  const before = (await page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160);
  await ctx.clearCookies(); await page.waitForTimeout(500);
  await page.getByRole('link', { name: /^Worklist$/ }).first().click().catch(() => {}); await page.waitForTimeout(4000); await settle(page, 1500);
  const nav1 = page.url(); const login1 = loginShown(page);
  const text1 = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
  const detailsVisible1 = !login1 && /My Documents|Worklist|Applications|Startup India ID/.test(text1);
  await record(page, { bug: 'TC-IDR-006', sheet: 'Admin', title: 'After automatic log-out the user still sees details and documents', verdict: login1 && !detailsVisible1 ? 'Fixed' : 'Not Fixed', shotSuffix: 'navigate',
    steps: ['Log in (dummy organisation) and open My Documents', 'End the session (session cookies removed – same effect on the server as an automatic log-out)', 'Click "Worklist" in the open page'],
    expected: 'The log-in page opens; no details or documents are shown.', actual: `My Documents was open ("${before.slice(0, 80)}…"). After the session ended, clicking Worklist went to ${nav1.replace(/\?.*/, '')}: ${login1 ? 'log-in page' : 'signed-in page still shown'}.`,
    account: `Dummy organisation ${meId}`, remarks: 'The real idle timeout was not waited for; the session end was simulated by removing the session cookies. Moving inside the already-open app keeps the signed-in frame (name, Startup India ID, menu) and shows "Your tasks could not be loaded" instead of the log-in; opening a page fresh goes to the log-in. Same check covers TC_BUG_ADM_006 (duplicate).',
    marks: [page.locator('form, main, body').first()], markLabel: login1 ? 'Log-in page after session end' : 'Details still shown' });
  // reload a signed-in URL directly
  await page.goto(BASE + '/profile/my-documents'); await page.waitForTimeout(3500); await settle(page, 1500);
  const login2 = loginShown(page);
  await record(page, { bug: 'TC-IDR-006', sheet: 'Admin', title: 'After automatic log-out – open a signed-in page again', verdict: login2 ? 'Fixed' : 'Not Fixed', shotSuffix: 'reopen',
    steps: ['Session ended (as above)', 'Open /profile/my-documents again'], expected: 'The log-in page opens.', actual: `Opened /profile/my-documents → ${page.url().replace(/\?.*/, '')}: ${login2 ? 'log-in page' : 'documents page still shown'}.`,
    account: `Dummy organisation ${meId}`, marks: [page.locator('form, main, body').first()], markLabel: login2 ? 'Log-in page' : 'Page still shown' });
  await ctx.close();
  R.note({ bug: 'TC_BUG_ADM_006', sheet: 'All Test Cases', verdict: login1 && login2 ? 'Fixed' : login1 || login2 ? 'Partially Fixed' : 'Not Fixed', title: 'After automatic log-out the user still sees details and documents (duplicate of TC-IDR-006)', steps: ['See TC-IDR-006'], expected: 'Log-in page opens.', actual: 'Same retest as TC-IDR-006 – see its result and screenshots.', account: `Dummy organisation ${meId}`, shot: 'shots/TC-IDR-006_navigate_' + (login1 && !detailsVisible1 ? 'Fixed' : 'NotFixed') + '.png' });

  // ---- DEF-12: Log out from the profile menu (new log-in, the session above was ended)
  const s2 = await R.asAccount(b, acc); const p2 = s2.page;
  await p2.goto(BASE + '/profile/dashboard'); await settle(p2, 2500);
  await p2.locator('header button').filter({ hasText: /\w+/ }).last().click().catch(() => {}); await p2.waitForTimeout(800);
  await p2.getByText(/^Log out$/).first().click(); await p2.waitForTimeout(1200);
  const dlg = p2.getByRole('dialog'); const hadDialog = await dlg.count() > 0;
  if (hadDialog) await dlg.getByRole('button', { name: /^Log out$/ }).click(); await p2.waitForTimeout(4000); await settle(p2, 1500);
  const afterLogout = p2.url().replace(BASE, '').replace(/\?.*/, '') || '/';
  const meStatus = await p2.evaluate(() => fetch('/api/v1/me').then((r) => r.status).catch(() => 0));
  await p2.goto(BASE + '/profile/dashboard'); await p2.waitForTimeout(3500); await settle(p2, 1500);
  const login3 = loginShown(p2);
  await record(p2, { bug: 'DEF-12', sheet: 'Bugs', title: 'Participant "Log out" does nothing', verdict: meStatus !== 200 && login3 ? 'Fixed' : 'Not Fixed',
    steps: ['Log in as a dummy organisation', 'Profile menu → Log out → confirm', 'Open /profile/dashboard'], expected: 'User is logged out; the dashboard opens the log-in.',
    actual: `${hadDialog ? 'Confirmation dialog "Log out?" shown and confirmed. ' : ''}After Log out the page is ${afterLogout}; /api/v1/me → ${meStatus}. Opening /profile/dashboard → ${login3 ? 'log-in page' : p2.url().replace(/\?.*/, '')}.`,
    account: `Dummy organisation ${meId}`, marks: [p2.locator('form, main, body').first()], markLabel: login3 ? 'Log-in page after Log out' : 'Still signed in' });
  await s2.ctx.close(); await b.close();
})();
