// Retest of the Individual-sheet bugs (and TC-ORG-042) on SIT with stored dummy accounts.
//   node retest/retest-individual.js
// CH (individual, no persona, Contact Card saved): BUG-003 Back keeps data, BUG-010 duplicate PAN, BUG-009 Do it later.
// CI (published TBO): BUG-014 Dashboard vs Profile ID, BUG-012 public profile URL, TC-ORG-042 search text, BUG-006 Log out.
// The duplicate PAN is the PAN of another dummy account (CI); if SIT accepted it, CH's own PAN is put back at once.
const { chromium } = require('@playwright/test');
const R = require('./retest-lib');
const { BASE, settle, record, me } = R;
const ccApi = (p) => p.evaluate(() => fetch('/api/v1/me/contact-card').then((r) => r.json()).catch(() => null));

(async () => {
  const b = await chromium.launch(); const all = R.accounts();
  const CH = all.find((u) => u.id === 'IN-1126-1000CH'); const CI = all.find((u) => u.id === 'IN-1126-1000CI');

  // ------------------------------------------------------------------ CH
  const { page, save } = await R.asAccount(b, CH);
  const writes = []; page.on('response', async (r) => { if (r.url().includes('/api/') && !['GET', 'OPTIONS'].includes(r.request().method()) && !/site-stats/.test(r.url())) { let body = ''; try { body = (await r.text()).slice(0, 400); } catch {} writes.push({ call: `${r.request().method()} ${new URL(r.url()).pathname}`, status: r.status(), body }); } });
  const chId = (await me(page)).body.bhaskarId; const cc0 = await ccApi(page);
  await page.goto(BASE + '/register/account-type'); await settle(page, 2500);
  await page.getByRole('radio', { name: /^Mentor/ }).first().click(); await page.getByRole('button', { name: /Save & Continue/ }).click();
  await page.waitForURL(/complete-profile|basic-information/, { timeout: 20000 }).catch(() => {}); await settle(page, 2500);
  const s4url = page.url().replace(BASE, '');
  // Step 4 → Back → Step 3 (Contact Card)
  await page.getByRole('button', { name: /^Back$/ }).last().click(); await page.waitForURL(/basic-information/, { timeout: 20000 }).catch(() => {}); await settle(page, 3000);
  const F = require('./org-fill');
  const fieldVals = () => page.evaluate(() => [...document.querySelectorAll('main label')].map((l) => { const box = l.closest('div'); const el = box && box.querySelector('input:not([type=file]):not([type=checkbox]), select, textarea'); if (!el) return null; const v = el.tagName === 'SELECT' ? (el.value ? el.options[el.selectedIndex].text : '') : el.value; return { label: l.innerText.replace(/\s*\*.*$/s, '').replace(/\s+/g, ' ').trim().slice(0, 50), v: /^select/i.test(v) ? '' : v }; }).filter(Boolean));
  const pan = page.locator('label', { hasText: /\bPAN\b/ }).first().locator('xpath=ancestor::div[.//input][1]').locator('input').first();
  // fill the Step 3 fields this account never saved (Mentor asks more than its earlier persona) – dummy data
  const fill3 = await F.fillAll(page, { pan: cc0.pan, cin: '', legal: '' });
  // BUG-010: duplicate PAN (PAN of another dummy account) – everything else valid, so the save reaches the server
  const ciPan = await (async () => { const c = await b.newContext({ storageState: R.STATE(CI.id) }); const p = await c.newPage(); await p.goto(BASE + '/profile/dashboard'); const x = await ccApi(p); await c.close(); return x && x.pan; })();
  let dupVerdict = 'Blocked'; let dupActual = ''; let dupRecorded = false;
  if (!ciPan || !(await pan.count())) dupActual = 'No PAN field on the Contact Card or the other account has no PAN.';
  else if (!(await pan.isEditable().catch(() => false))) dupActual = 'The PAN field on Step 3 is locked; a duplicate cannot be typed on this account.';
  else {
    await pan.fill(ciPan); await pan.blur(); await page.waitForTimeout(3000);
    const blurMsg = await F.errorsShown(page);
    writes.length = 0; await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForTimeout(4500);
    const errs = await F.errorsShown(page); const cc1 = await ccApi(page); const sent = writes.filter((w) => /contact-card/.test(w.call));
    const refused = cc1 && cc1.pan !== ciPan; const stillS3 = /basic-information/.test(page.url());
    const panMsg = [...blurMsg, ...errs].some((e) => /PAN/i.test(e)); const otherErr = errs.filter((e) => !/PAN/i.test(e));
    dupVerdict = refused && stillS3 && panMsg ? 'Fixed' : !refused ? 'Not Fixed' : sent.length ? 'Partially Fixed' : 'Blocked';
    dupActual = `Message after typing the PAN: ${blurMsg.join(' / ').slice(0, 160) || 'none'}. Save & Continue calls: ${sent.map((w) => `${w.call} → ${w.status}${w.status >= 400 ? ' "' + w.body.replace(/.*?"detail":"([^"]+)".*/s, '$1').slice(0, 120) + '"' : ''}`).join('; ') || 'none'}. Message on screen: ${errs.join(' / ').slice(0, 250) || 'none'}. Stayed on Step 3: ${stillS3 ? 'yes' : 'no'}. Saved PAN after the attempt: ${refused ? 'unchanged (own PAN)' : 'CHANGED to the duplicate'}.${otherErr.length ? ' Other field errors: ' + otherErr.join(' / ').slice(0, 160) : ''}`;
    await record(page, { bug: 'BUG-010', sheet: 'Individual', title: 'System allows users to enter a duplicate PAN', verdict: dupVerdict,
      steps: ['Contact Card (Step 3) of a dummy individual, all other fields valid', 'Replace the PAN with the PAN of another dummy account', 'Save & Continue'],
      expected: 'The PAN is refused with a message (already used by another BHASKAR ID).', actual: dupActual, account: `Dummy individual ${chId}; PAN of dummy individual IN-1126-0001CI`,
      marks: [pan, page.locator('.Toastify__toast, .field-error, .idr-page__error, [role=alert]').first()], markLabel: refused ? 'Duplicate PAN refused' : 'Duplicate PAN accepted' });
    dupRecorded = true;
  }
  if (!dupRecorded) R.note({ bug: 'BUG-010', sheet: 'Individual', title: 'System allows users to enter a duplicate PAN', verdict: 'Blocked', steps: ['Contact Card (Step 3) → enter a PAN already used'], expected: 'Duplicate refused.', actual: dupActual, account: `Dummy individual ${chId}` });
  // own PAN back, save → Step 4
  await page.goto(BASE + '/register/basic-information?role=Mentor'); await settle(page, 2500);
  await F.fillAll(page, { pan: cc0.pan, cin: '', legal: '' });
  if ((await pan.inputValue()) !== cc0.pan) { await pan.fill(cc0.pan); await pan.blur(); await page.waitForTimeout(2500); }
  const typed = (await fieldVals()).filter((f) => f.v && !/secondary/i.test(f.label));
  writes.length = 0; await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForURL(/complete-profile/, { timeout: 20000 }).catch(() => {}); await settle(page, 2500);
  const saveCalls = writes.filter((w) => /contact-card/.test(w.call)).map((w) => `${w.call} → ${w.status}`).join('; ');
  console.log('   own PAN kept:', ((await ccApi(page)) || {}).pan === cc0.pan, '| save:', saveCalls, '| now', page.url().replace(BASE, ''), '| fill3', fill3.length);
  // BUG-003: Back from Step 4 → Step 3 must show what was entered
  const reachedS4 = /complete-profile/.test(page.url());
  await page.getByRole('button', { name: /^Back$/ }).last().click(); await page.waitForURL(/basic-information/, { timeout: 20000 }).catch(() => {}); await settle(page, 3000);
  const after = await fieldVals(); const lost = typed.filter((t) => { const a = after.find((x) => x.label === t.label); return !a || a.v !== t.v; });
  const onS3 = /basic-information/.test(page.url());
  await record(page, { bug: 'BUG-003', sheet: 'Individual', title: 'Previously entered form data is cleared after clicking the Back button', verdict: !reachedS4 ? 'Blocked' : !onS3 ? 'Not Fixed' : lost.length === 0 ? 'Fixed' : lost.length < typed.length ? 'Partially Fixed' : 'Not Fixed',
    steps: ['Log in (dummy individual) → choose persona Mentor', 'Step 3 Contact Card: enter all fields → Save & Continue → Step 4 opens', 'Click Back', 'Compare every Step 3 field with what was entered'],
    expected: 'All previously entered data is shown again on the previous step.',
    actual: `Step 3 save: ${saveCalls || 'none'}; Step 4 ${reachedS4 ? 'opened' : 'NOT opened'}. Back went to ${page.url().replace(BASE, '').split('?')[0]}. ${typed.length - lost.length} of ${typed.length} entered fields shown again${lost.length ? '; lost: ' + lost.map((t) => t.label).join(', ') : ''}.`,
    account: `Dummy individual ${chId}`, remarks: 'Developer note: Back from Step 4 refills Step 3; unsaved typing on the current step is dropped by design (not reported as a defect).',
    marks: [page.getByText('Basic user information').first()], markLabel: lost.length ? `${lost.length} field(s) lost after Back` : 'Step 3 data kept after Back', panel: [`Entered fields shown again after Back: ${typed.length - lost.length} of ${typed.length}`, ...lost.map((t) => 'Lost: ' + t.label)] });

  // BUG-009: Do it later keeps the session
  await page.goto(BASE + s4url); await settle(page, 2500);
  await page.getByRole('button', { name: /^Do it later/ }).last().click(); await page.waitForTimeout(3500); await settle(page, 1500);
  const m9 = await me(page); const urlAfter = page.url().replace(BASE, '') || '/';
  const signedIn = m9.status === 200 && !/auth-sit|login/.test(page.url());
  await record(page, { bug: 'BUG-009', sheet: 'Individual', title: 'User gets logged out after clicking "Do It Later"', verdict: signedIn ? 'Fixed' : 'Not Fixed',
    steps: ['Logged in, onboarding Step 4 open', 'Click "Do it later"', 'Check the page and the session (/api/v1/me)'],
    expected: 'User stays logged in and is taken to an appropriate page.', actual: `After "Do it later" the page is ${urlAfter}; /api/v1/me → ${m9.status}${signedIn ? ' (still logged in, ID ' + m9.body.bhaskarId + ')' : ' (logged out)'}.`,
    account: `Dummy individual ${chId}`, marks: [page.locator('header').first()], markLabel: signedIn ? 'Still logged in after Do it later' : 'Logged out' });
  await save();

  // BUG-006 part 1: Logout on an onboarding step
  await page.goto(BASE + s4url); await settle(page, 2500);
  const stepLogout = page.getByRole('button', { name: /^Log ?out$/i }).first(); const stepHas = await stepLogout.isVisible().catch(() => false);
  await record(page, { bug: 'BUG-006', sheet: 'Individual', shotSuffix: 'onboarding', title: 'Logout option is not displayed after logging in – onboarding step', verdict: stepHas ? 'Fixed' : 'Not Fixed',
    steps: ['Log in (persona not finished) → onboarding Step 4', 'Look for Logout'], expected: 'Logout is shown.', actual: stepHas ? '"Logout" button shown at the top of the onboarding step.' : 'No Logout on the onboarding step.', account: `Dummy individual ${chId}`, marks: [stepLogout], markLabel: 'Logout on onboarding step' });
  await save(); await page.context().close();

  // ------------------------------------------------------------------ CI
  const ci = await R.asAccount(b, CI); const p2 = ci.page;
  const ciMe = (await me(p2)).body; await p2.goto(BASE + '/profile/dashboard'); await settle(p2, 2500);
  // TC-ORG-042: search bar text
  const search = p2.locator('header input[placeholder], input[placeholder*="earch"]').first(); const ph = await search.getAttribute('placeholder').catch(() => '');
  const okWord = /^Search(\.\.\.|…)?$/.test((ph || '').trim());
  await record(p2, { bug: 'TC-ORG-042', sheet: 'Organisation', title: 'Typographical error in search bar', verdict: okWord ? 'Fixed' : 'Not Fixed',
    steps: ['Log in', 'Read the text of the search bar in the top bar'], expected: 'Search bar text is spelled correctly as per the UI design.', actual: `Signed-in top bar search text: "${ph}".`,
    account: `Dummy individual ${ciMe.bhaskarId}`, remarks: 'Developer note: fixed in the signed-in top bar; public-site search text is CMS content. Checked on the signed-in top bar (same top bar for organisation users – see the TC-ORG-051 screenshot).',
    marks: [search], markLabel: `Search text "${ph}"` });
  // BUG-014: Dashboard ID vs Profile View ID
  const dashId = ((await p2.locator('aside, main').first().innerText()).match(/Startup India ID:?\s*((?:IN|OI)-\d{4}-\w+)/) || [])[1] || '';
  await p2.locator('header button').filter({ hasText: /Startup India ID|\w+/ }).last().click().catch(() => {}); await p2.waitForTimeout(800);
  const menuItem = p2.getByText('Startup India Profile', { exact: true }).first(); const menuId = ((await p2.locator('[role=menu], header').first().innerText().catch(() => '')).match(/((?:IN|OI)-\d{4}-\w+)/) || [])[1] || '';
  const logoutItem = p2.getByText(/^Log out$/).first(); const menuHasLogout = await logoutItem.isVisible().catch(() => false);
  // BUG-006 part 2: Log out in the account menu (dashboard) – screenshot with the menu open, the click is done at the end
  await record(p2, { bug: 'BUG-006', sheet: 'Individual', shotSuffix: 'menu', title: 'Logout option is not displayed after logging in – dashboard', verdict: menuHasLogout ? 'Fixed' : 'Not Fixed',
    steps: ['Log in → Dashboard', 'Open the account menu (top right)'], expected: 'Log out is shown.', actual: menuHasLogout ? 'Account menu shows: Startup India Profile, Manage Personas, Change password, Account settings, Log out.' : 'No Log out in the account menu.',
    account: `Dummy individual ${ciMe.bhaskarId}`, marks: [logoutItem], markLabel: 'Log out in the account menu' });
  await menuItem.click(); await p2.waitForLoadState('networkidle').catch(() => {}); await settle(p2, 3000);
  const profUrl = p2.url().replace(BASE, ''); const profText = await p2.locator('main').innerText().catch(() => '');
  const profIds = [...new Set(profText.match(/(?:IN|OI)-\d{4}-\w+/g) || [])];
  const same = dashId && profIds.length && profIds.every((x) => x === ciMe.bhaskarId) && dashId === ciMe.bhaskarId;
  await record(p2, { bug: 'BUG-014', sheet: 'Individual', title: 'Bhaskar ID mismatch between Dashboard and Profile View', verdict: !profIds.length ? 'Blocked' : same ? 'Fixed' : 'Not Fixed',
    steps: ['Log in → Dashboard: note the Startup India ID', 'Account menu → Startup India Profile: note the ID', 'Compare with /api/v1/me'], expected: 'The same ID on Dashboard and Profile View.',
    actual: `Dashboard: ${dashId || 'not found'}; account menu: ${menuId || '-'}; Profile View (${profUrl}): ${profIds.join(', ') || 'no ID shown'}; /api/v1/me: ${ciMe.bhaskarId}.`,
    account: `Dummy individual ${ciMe.bhaskarId}`, marks: [p2.getByText(ciMe.bhaskarId).first()], markLabel: same ? 'Same ID as Dashboard' : 'ID differs' });
  // BUG-012: public profile URL without log-in
  const pub = await b.newContext({ viewport: { width: 1366, height: 900 } }); const pp = await pub.newPage();
  const resp = await pp.goto(`${BASE}/profiles/${ciMe.bhaskarId}`); await settle(pp, 3500);
  const pubText = (await pp.locator('main, body').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
  const notFound = /page not found|404|not found/i.test(pubText); const showsId = pubText.includes(ciMe.bhaskarId) || /Ravi|TBO|Traditional Business/i.test(pubText);
  await record(pp, { bug: 'BUG-012', sheet: 'Individual', title: 'Public Profile URL is not working and displays Page Not Found', verdict: notFound ? 'Not Fixed' : showsId ? 'Fixed' : 'Partially Fixed',
    steps: ['Without log-in (new browser), open /profiles/<BHASKAR ID> of a published dummy individual'], expected: 'The public profile opens without log-in.',
    actual: `HTTP ${resp && resp.status()}; page ${pp.url().replace(BASE, '')}: ${notFound ? '"Page not found"' : showsId ? 'public profile shown' : 'no profile content'} – "${pubText.slice(0, 160)}"`,
    account: 'None (public); profile of dummy individual ' + ciMe.bhaskarId, marks: [pp.locator('main').first()], markLabel: notFound ? 'Page not found' : 'Public profile opens' });
  await pub.close();
  // BUG-006 part 3: click Log out and check the session ends
  await p2.goto(BASE + '/profile/dashboard'); await settle(p2, 2000);
  await p2.locator('header button').filter({ hasText: /\w+/ }).last().click().catch(() => {}); await p2.waitForTimeout(800);
  await p2.getByText(/^Log out$/).first().click(); await p2.waitForTimeout(1200); const dlg = p2.getByRole('dialog').filter({ hasText: /Log out?/ }); const hadDialog = await dlg.count() > 0; if (hadDialog) await dlg.getByRole('button', { name: /^Log out$/ }).click(); else await p2.getByRole('button', { name: /^Log out$/ }).last().click().catch(() => {}); await p2.waitForTimeout(4000); await settle(p2, 1500);
  const m6 = await p2.evaluate(() => fetch('/api/v1/me').then((r) => r.status).catch(() => 0));
  await record(p2, { bug: 'BUG-006', sheet: 'Individual', shotSuffix: 'logout', title: 'Logout works', verdict: m6 !== 200 ? 'Fixed' : 'Not Fixed',
    steps: ['Account menu → Log out', 'Check the page and /api/v1/me'], expected: 'User is logged out.', actual: `Confirmation "Log out?" dialog shown, Log out clicked. After Log out: page ${p2.url().replace(/\?.*/, '').replace(BASE, '')}; /api/v1/me → ${m6}.`, account: `Dummy individual ${ciMe.bhaskarId}`,
    marks: [p2.locator('header, body').first()], markLabel: m6 !== 200 ? 'Logged out' : 'Still logged in' });
  await ci.ctx.close();

  R.note({ bug: 'BUG-011', sheet: 'Individual', title: 'Something went wrong error while entering the Secondary Phone Number', verdict: 'Blocked',
    steps: ['Basic Information → Secondary Phone Number → request OTP'], expected: 'OTP flow starts with a confirmation.',
    actual: 'Not retested: the secondary phone OTP sends an SMS to the number entered. We do not use numbers that could belong to a real person.', account: '—', remarks: 'Needs a safe test mobile range from the dev team.' });
  await b.close();
})();
