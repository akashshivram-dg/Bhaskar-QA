// @ts-check
/**
 * E2E functional testing, part A – page "Persona Selection" chain for the MAIN USER U1 (TC_E2E_PER_001-009 only;
 * the Persona Selection page itself is covered by part B from TC_E2E_PER_010).
 * U1 logs in once in e2e-login.spec.js (TC_E2E_LOG_021); this spec reuses that session (results/.auth-e2e-u1.json):
 * Choose persona → Traditional Business Owner → Save & Continue → Basic user information (Contact Card + common
 * details) → Save & Continue → Persona details (Traditional Business Owner) → Submit → landing page → bell → database.
 * The chain is resumable: steps already done for U1 are not repeated.
 *
 * Run (from the project root):
 *   npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/e2e-a-u1-chain.spec.js
 */
const { test } = require('@playwright/test');
const fs = require('fs');
const A = require('./e2e-a-lib');
const { L, SCREEN, JOURNEY, FILES, rec, settle, bodyText, meStatus, lab, fbox, fld, yn, pick, selText, msBtn, errOf } = A;
const { withDb } = require('../db-tools/db');

const STEP3 = L.BASE + '/register/basic-information?role=TradBizOwner';
const STEP4 = L.BASE + '/register/complete-profile?role=TradBizOwner';
const DASH = L.BASE + '/profile/dashboard';
/** Values U1 enters during onboarding (the Profile spec later changes every one of them). */
const ONB = {
  yob: '1990', gender: 'Male', pin: '110001', state: 'Delhi', district: 'New Delhi', addr1: '12, Connaught Place',
  headline: 'Owner of a family-run FMCG distribution business in Delhi',
  intro: 'I run an MSME-registered trading and retail business in New Delhi with 12 years of experience in FMCG distribution.',
  primary: 'Retail', stakeholder: ['Startups'], years: '12 Years',
  business: 'Mehta Traders', hq: 'India', bizState: 'Delhi', bizDistrict: 'New Delhi', role: 'Proprietor',
};
const C = {
  yob: /^Year of Birth/, gender: /^Gender/, nationality: /^Nationality/, pan: /^PAN/, country: /^Country of residence/, pin: /^Pin Code/, state: /^State\s*\*?$/, district: /^District\s*\*?$/,
  addr1: /^Address line 1/, addr2: /^Address line 2/, addr3: /^Address line 3/, primaryMail: /^Is this your primary Email ID/, secMail: /^Secondary Email ID/, secPhone: /^Secondary Phone Number/,
  pic: /^Profile picture/, headline: /^Professional Headline/, intro: /^Brief Introduction/, prof: /^Are you a professional/, website: /^Website \/ blog/, linkedin: /^LinkedIn/,
  primary: /^Primary sector/, sectors: /^Additional sectors of interest/, stakeholder: /^What type of stakeholder/, stage: /^Stage of startups/,
  business: /^Name of business/, hq: /^Country of headquarter/, bizPin: /^Pin code of the business/, bizState: /^State of the business/, bizDistrict: /^District of the business/, role: /^Current role/,
  first: /^First Name/, middle: /^Middle Name/, last: /^Last Name/, email: /^Email ID/, phone: /^Phone Number/,
};
const has = async (p, re) => (await lab(p, re).count()) > 0;

/** Select an option of the <select> under the label, by visible text (exact, then contains). */
async function choose(p, re, text) {
  const s = fld(p, re);
  const opts = await s.evaluate((e) => [...e.options].map((o) => o.text.trim()));
  const hit = opts.find((o) => o === text) || opts.find((o) => o.includes(text));
  if (!hit) throw new Error(`option "${text}" not in ${re}: ${opts.slice(0, 8).join('/')}`);
  await s.selectOption({ label: hit });
}
/** Answer "Are you a professional?" Yes and pick the years of experience if that question appears. */
async function professionalYes(p, years = ONB.years) {
  await yn(p, C.prof, 'Yes').click(); await p.waitForTimeout(500);
  const ys = p.locator('select', { has: p.locator('option', { hasText: /^\s*0 Years\s*$/ }) });
  if (await ys.count()) await ys.first().selectOption({ label: years }).catch(async () => ys.first().selectOption({ index: 12 }));
}

test.describe.configure({ mode: 'default' });

test('TC_E2E_PER_001-009 U1 onboarding as Traditional Business Owner', async ({ browser }) => {
  test.setTimeout(420_000);
  const u = A.U1();
  test.skip(!u.email || !fs.existsSync(FILES.authU1), 'U1 not registered / not logged in yet (TC_E2E_REG_047, TC_E2E_LOG_021)');
  const who = A.who(u);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: FILES.authU1 });
  await A.guard(ctx);
  const page = await ctx.newPage();
  const base = (o) => ({ page: 'Persona Selection', area: 'Onboarding – Traditional Business Owner (U1 chain)', testUser: who, ...o });
  const writes = [];
  page.on('response', (r) => { if (r.url().includes('/api/') && r.request().method() !== 'GET') writes.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); });
  const errBodies = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || r.request().method() === 'GET' || r.status() < 400) return;
    const body = (await r.text().catch(() => '')).replace(/"(correlationId|instance|type)":"[^"]*",?/g, '');
    errBodies.push(`${r.request().method()} ${new URL(r.url()).pathname} → HTTP ${r.status()} ${body.slice(0, 600)}`);
  });

  await page.goto(DASH); await settle(page, 3000);
  if ((await meStatus(page)) !== 200) {
    // the saved session expired: one more log-in of U1 (password + OTP)
    await A.openLogin(page); await A.kcLogin(page, u.email, L.PW); await ctx.storageState({ path: FILES.authU1 });
    await page.goto(DASH); await settle(page, 3000);
  }
  const state = A.rd(FILES.u1, {});
  // ------------------------------------------------------------------ PER_001 Choose persona
  if (!state.personaChosen) {
    const dashUrl = page.url();
    if (!/account-type/.test(page.url())) { await page.goto(L.URL_PERSONA); await settle(page, 2500); }
    const t = await bodyText(page);
    const cards = page.getByRole('radio');
    const names = (await cards.allInnerTexts()).map((s) => s.split('\n')[0].trim());
    const need = ['Startup Founder / Entrepreneur', 'Traditional Business Owner', 'Individual Investor', 'Mentor', 'Enabler', 'Explorer', 'Student'];
    const missing = need.filter((n) => !names.includes(n));
    const save = page.getByRole('button', { name: /Save & Continue/ });
    const saveDis = await save.isDisabled();
    const later = await page.getByRole('button', { name: /Do it later/ }).count();
    const shownId = (t.match(/Startup India ID\s*:?\s*((IN|OI)-\d{4}-\d{4}[A-Z]{2})/) || [])[1] || '';
    const idShown = !!shownId;
    const pass = /\/register\/account-type/.test(dashUrl) && names.length === 7 && !missing.length && saveDis && later > 0 && idShown;
    await rec(page, base({ id: 'TC_E2E_PER_001', category: 'Positive', priority: 'Critical', screenName: SCREEN.persona, journeyText: JOURNEY.persona,
      pre: `U1 ${who} logged in (TC_E2E_LOG_021); no persona yet.`, title: 'Without a persona, Home redirects to onboarding "Choose your persona" with the 7 individual personas', data: 'Dashboard URL /profile/dashboard',
      steps: ['Log in as U1 (no persona yet)', 'Open https://sit.bhaskardev.in/profile/dashboard', 'Read the Choose persona page'],
      expected: 'RTM-0707 / BR-05-11: Home is blocked without a persona and onboarding opens; Step 1 offers exactly the 7 individual personas (BR-07-02) with the ID shown, "Do it later" and "Save & Continue" (inactive until a persona is chosen).',
      actual: `Dashboard URL went to ${dashUrl}. Personas (${names.length}): ${names.join(', ')}${missing.length ? '; missing ' + missing.join(', ') : ''}. Startup India ID shown: "${shownId}" (ID issued at sign-up and stored in uam_user: ${u.id}${shownId && shownId !== u.id ? ' – DIFFERENT, see TC_E2E_DSH_014' : ''}). "Save & Continue" disabled before choosing: ${saveDis}; "Do it later": ${later > 0}.`,
      pass, severity: 'Major', mark: [cards.first().locator('xpath=..'), save], markLabel: 'choose persona – 7 individual personas' }));
    // ---------------------------------------------------------------- PER_002 select TBO
    const tbo = page.getByRole('radio', { name: /Traditional Business Owner/ });
    await tbo.click(); await page.waitForTimeout(400);
    const checked = (await page.locator('[role=radio][aria-checked=true]').allInnerTexts()).map((s) => s.split('\n')[0].trim());
    const en = await save.isEnabled();
    await save.click();
    await page.waitForURL(/basic-information/, { timeout: 30000 }).catch(() => {});
    await settle(page, 3000);
    const t2 = await bodyText(page);
    const ok2 = checked.length === 1 && checked[0] === 'Traditional Business Owner' && en && /basic-information\?role=TradBizOwner/.test(page.url()) && /Onboard as Traditional Business Owner/.test(t2);
    if (ok2) A.wr(FILES.u1, { ...A.rd(FILES.u1, {}), personaChosen: true });
    await rec(page, base({ id: 'TC_E2E_PER_002', category: 'Positive', priority: 'Critical', screenName: SCREEN.cc, journeyText: JOURNEY.persona, pre: `U1 ${who} on "Choose your persona".`,
      title: 'Selecting "Traditional Business Owner" and "Save & Continue" opens Step 3 "Onboard as Traditional Business Owner"', data: 'Persona: Traditional Business Owner',
      steps: ['Click the card "Traditional Business Owner"', 'Click "Save & Continue"'],
      expected: 'Only Traditional Business Owner is selected; Save & Continue becomes active and opens the Contact Card step headed "Onboard as Traditional Business Owner" (RTM-0709, RTM-0712).',
      actual: `Selected: ${checked.join(', ')}; Save & Continue enabled: ${en}. Opened ${page.url()}; heading "Onboard as Traditional Business Owner": ${/Onboard as Traditional Business Owner/.test(t2)}; step "${(t2.match(/STEP \d OF \d/) || [''])[0]}". Saves: ${writes.join(', ') || 'none'}.`,
      pass: ok2, severity: 'Critical', mark: [page.getByText('Onboard as Traditional Business Owner').first()], markLabel: 'Step 3 for Traditional Business Owner' }));
    if (!ok2) throw new Error('persona not chosen');
  }
  // ------------------------------------------------------------------ PER_003 / 004 Contact Card + common details
  if (!A.rd(FILES.u1, {}).ccSaved) {
    if (!/basic-information/.test(page.url())) { await page.goto(STEP3); await settle(page, 3000); }
    await lab(page, C.yob).waitFor({ timeout: 20000 });
    await page.waitForFunction(() => [...document.querySelectorAll('input[disabled]')].some((i) => i.value && i.value.includes('@')), null, { timeout: 15000 }).catch(() => {});
    const lockedVals = {};
    for (const k of ['first', 'middle', 'last', 'email', 'phone']) lockedVals[k] = { v: await fld(page, C[k]).inputValue().catch(() => ''), dis: await fld(page, C[k]).isDisabled().catch(() => false) };
    const nat = { v: await selText(page, C.nationality).catch(() => ''), dis: await fld(page, C.nationality).isDisabled().catch(() => false) };
    const exp = { first: u.first, ...(u.middle ? { middle: u.middle } : {}), last: u.last, email: u.email, phone: u.phone };
    const bad = Object.keys(exp).filter((k) => !lockedVals[k].dis || !String(lockedVals[k].v).includes(exp[k]));
    const sections = (await page.locator('main').innerText()).split('\n').map((s) => s.trim()).filter((s) => /^[A-Z][A-Z &()]{5,}$/.test(s));
    await rec(page, base({ id: 'TC_E2E_PER_003', category: 'Positive', priority: 'High', screenName: SCREEN.cc, journeyText: JOURNEY.cc, pre: `U1 ${who} on Step 3 (Basic user information).`,
      title: 'Contact Card shows the sign-up data pre-filled and locked ("cannot be changed") and Nationality India', data: `${[exp.first, exp.middle, exp.last].filter(Boolean).join(' ')}, ${exp.email}, ${exp.phone}`,
      steps: ['Open Step 3 "Basic user information" after choosing the persona', 'Read First / Middle / Last Name, Email ID, Phone Number and Nationality'],
      expected: 'RTM-0713: Step 2 of onboarding is the Contact Card; names, e-mail and mobile come from sign-up, are filled in and cannot be changed; Nationality is asked (BR-07-03, India default).',
      actual: `${Object.entries(lockedVals).map(([k, o]) => `${k}="${o.v}" locked=${o.dis}`).join('; ')}; Nationality "${nat.v}" locked=${nat.dis}. Sections: ${sections.join(' | ')}.${bad.length ? ' Wrong / editable: ' + bad.join(', ') : ''}`,
      pass: !bad.length && /India/.test(nat.v), severity: 'Major', mark: [fbox(page, C.first), fbox(page, C.email), fbox(page, C.phone)], markLabel: 'sign-up data pre-filled and locked' }));
    // fill every mandatory field with valid data
    const pan = A.L.randPan();
    await choose(page, C.yob, ONB.yob); await choose(page, C.gender, ONB.gender);
    await fld(page, C.pan).fill(pan);
    await fld(page, C.pin).fill(ONB.pin); await fld(page, C.pin).blur(); await page.waitForTimeout(3000);
    if (!(await selText(page, C.state)).includes(ONB.state)) { await choose(page, C.state, ONB.state); await page.waitForTimeout(1500); }
    await page.waitForFunction(() => { const l = [...document.querySelectorAll('label')].find((x) => /^District/.test(x.innerText)); const s = l && l.closest('div').parentElement.querySelector('select'); return s && !s.disabled && s.options.length > 1; }, null, { timeout: 15000 }).catch(() => {});
    await choose(page, C.district, ONB.district);
    await fld(page, C.addr1).fill(ONB.addr1);
    await yn(page, C.primaryMail, 'Yes').click();
    if (await has(page, C.headline)) await fld(page, C.headline).fill(ONB.headline);
    if (await has(page, C.intro)) await fld(page, C.intro).fill(ONB.intro);
    if (await has(page, C.prof)) await professionalYes(page);
    if (await has(page, C.primary)) await choose(page, C.primary, ONB.primary);
    if (await has(page, C.stakeholder) && !(await msBtn(page, C.stakeholder).innerText()).includes('Startups')) await pick(page, C.stakeholder, ONB.stakeholder);
    const filled = { yob: await selText(page, C.yob), gender: await selText(page, C.gender), pan: await fld(page, C.pan).inputValue(), pin: await fld(page, C.pin).inputValue(), state: await selText(page, C.state), district: await selText(page, C.district) };
    const w0 = writes.length;
    await page.getByRole('button', { name: /Save & Continue/ }).click();
    await page.waitForURL(/complete-profile/, { timeout: 30000 }).catch(() => {});
    await settle(page, 3000);
    const errs = []; if (/basic-information/.test(page.url())) for (const k of ['yob', 'gender', 'pan', 'pin', 'state', 'district', 'addr1', 'headline', 'intro', 'primary', 'stakeholder']) { const e = await errOf(page, C[k]).catch(() => ''); if (e) errs.push(`${k}: ${e}`); }
    const toastsNow = (await A.toasts(page)).filter(Boolean).join(' / ');
    const ok4 = /complete-profile\?role=TradBizOwner/.test(page.url());
    if (ok4) A.wr(FILES.u1, { ...A.rd(FILES.u1, {}), ccSaved: true, pan, onb: ONB });
    await rec(page, base({ id: 'TC_E2E_PER_004', category: 'Positive', priority: 'Critical', screenName: SCREEN.cc, journeyText: JOURNEY.cc, pre: `U1 ${who} on Step 3 (Basic user information).`,
      title: 'Valid Contact Card and common details are saved with "Save & Continue" and the persona step opens', data: `Year of Birth ${ONB.yob}, Gender ${ONB.gender}, PAN ${pan} (4th letter P), Pin ${ONB.pin}, State ${ONB.state}, District ${ONB.district}, Address line 1 "${ONB.addr1}", primary e-mail Yes, headline, introduction, professional Yes, primary sector ${ONB.primary}, stakeholder Startups`,
      steps: ['Choose Year of Birth and Gender', 'Type a new individual PAN', 'Type Pin Code 110001 and choose District New Delhi', 'Type Address line 1', 'Answer "Is this your primary Email ID" Yes', 'Fill Professional Headline, Brief Introduction, professional Yes, Primary sector, stakeholder', 'Click "Save & Continue"'],
      expected: 'The data is saved (HTTP 2xx) and Step 4 "Onboard as Traditional Business Owner" (persona details) opens (BR-07-01 fixed order, RTM-0709).',
      actual: `Filled: ${JSON.stringify(filled)}. Saves: ${writes.slice(w0).join(', ') || 'none'}. Now on ${page.url()}.${errs.length ? ' Messages: ' + errs.join('; ') : ''}${toastsNow ? ' Toast: ' + toastsNow : ''}`,
      pass: ok4 && !writes.slice(w0).some((w) => /→ [45]\d\d/.test(w)), severity: 'Critical', mark: [page.locator('h1, h2').first()], markLabel: ok4 ? 'Contact Card saved – persona details opened' : 'Contact Card not saved' }));
    if (!ok4) throw new Error('contact card not saved');
  }
  // ------------------------------------------------------------------ PER_005 / 006 persona details + Submit
  if (!A.rd(FILES.u1, {}).published) {
    if (!/complete-profile/.test(page.url())) { await page.goto(STEP4); await settle(page, 3000); }
    await lab(page, C.business).waitFor({ timeout: 20000 });
    await page.waitForTimeout(1500);
    // common details asked again on Step 4? (they were given on Step 3)
    const common = {};
    for (const k of ['headline', 'intro', 'primary', 'stakeholder', 'addr1']) {
      if (!(await has(page, C[k]))) { common[k] = 'not asked'; continue; }
      common[k] = k === 'primary' ? await selText(page, C[k]).catch(() => '') : k === 'stakeholder' ? await msBtn(page, C[k]).innerText().catch(() => '') : await fld(page, C[k]).inputValue().catch(() => '');
    }
    const askedEmpty = Object.entries(common).filter(([, v]) => v !== 'not asked' && (!v || /^Select/.test(v))).map(([k]) => k);
    const sections = (await page.locator('main').innerText()).split('\n').map((s) => s.trim()).filter((s) => /^[A-Z][A-Z &()]{5,}$/.test(s));
    const labels = (await page.locator('main label').allInnerTexts()).map((s) => s.split('\n')[0].replace(/\s+/g, ' ').trim()).filter(Boolean);
    const profileFields = ['Name of business', 'Country of headquarter', 'State of the business', 'District of the business', 'Current role'].filter((n) => !labels.some((l) => l.startsWith(n)));
    const roleOpts = await A.selOptions(page, C.role).catch(() => []);
    const ok5 = !askedEmpty.length && !profileFields.length;
    await rec(page, base({ id: 'TC_E2E_PER_005', category: 'Positive', priority: 'High', screenName: SCREEN.tbo, journeyText: JOURNEY.tbo, pre: `U1 ${who} on Step 4 after saving the Contact Card.`,
      title: 'Persona details show the Traditional Business Owner questions only; common details given on the Contact Card are not asked again', data: 'Values from TC_E2E_PER_004',
      steps: ['Read Step 4 "Onboard as Traditional Business Owner"'],
      expected: 'RTM-0714 / RTM-0738: only the chosen persona\'s template (IDR-F018: name of business, country of headquarter, pin / state / district of the business, current role); headline, introduction, sector, stakeholder and address given in Step 3 are not asked again empty (common details are given once, BR-07-01).',
      actual: `Sections: ${sections.join(' | ')}. Labels: ${labels.join(' | ')}. Common details on Step 4: ${JSON.stringify(common)}${askedEmpty.length ? ' – asked again EMPTY: ' + askedEmpty.join(', ') : ''}. Missing TBO fields: ${profileFields.join(', ') || 'none'}. Current role options: ${roleOpts.slice(1).join(', ')}.`,
      pass: ok5, severity: 'Major', mark: ok5 ? [fbox(page, C.business), fbox(page, C.role)] : askedEmpty.filter((k) => k === 'headline' || k === 'intro').map((k) => fld(page, C[k])), markLabel: ok5 ? 'Traditional Business Owner questions only' : 'asked again EMPTY – already given on the Contact Card (Step 3)' }));
    // fill and submit
    if (common.headline === '') await fld(page, C.headline).fill(ONB.headline);
    if (common.intro === '') await fld(page, C.intro).fill(ONB.intro);
    if (common.primary !== 'not asked' && (!common.primary || /^Select/.test(common.primary))) await choose(page, C.primary, ONB.primary);
    if (await has(page, C.prof)) { const yes = yn(page, C.prof, 'Yes'); if ((await yes.getAttribute('aria-pressed')) !== 'true') await professionalYes(page); }
    if (common.stakeholder !== 'not asked' && !/Startups/.test(common.stakeholder)) await pick(page, C.stakeholder, ONB.stakeholder);
    if (common.addr1 === '') await fld(page, C.addr1).fill(ONB.addr1);
    await fld(page, C.business).fill(ONB.business);
    if (!(await selText(page, C.hq)).includes(ONB.hq)) await choose(page, C.hq, ONB.hq);
    if (!(await selText(page, C.bizState)).includes(ONB.bizState)) { await choose(page, C.bizState, ONB.bizState); await page.waitForTimeout(1500); }
    await page.waitForFunction(() => { const l = [...document.querySelectorAll('label')].find((x) => /^District of the business/.test(x.innerText)); const s = l && l.closest('div').parentElement.querySelector('select'); return s && !s.disabled && s.options.length > 1; }, null, { timeout: 15000 }).catch(() => {});
    await choose(page, C.bizDistrict, ONB.bizDistrict);
    await choose(page, C.role, ONB.role);
    const w0 = writes.length; const eb0 = errBodies.length;
    await page.getByRole('button', { name: /^Submit$|Save & Publish/ }).last().click();
    await page.waitForURL((x) => !/complete-profile/.test(String(x)), { timeout: 30000 }).catch(() => {});
    await settle(page, 3500);
    const toastsNow = (await A.toasts(page)).filter(Boolean).join(' / ');
    const after = page.url(); const t6 = await bodyText(page);
    const errs = []; if (/complete-profile/.test(after)) for (const k of ['headline', 'intro', 'primary', 'stakeholder', 'addr1', 'business', 'hq', 'bizState', 'bizDistrict', 'role']) { const e = await errOf(page, C[k]).catch(() => ''); if (e) errs.push(`${k}: ${e}`); }
    const ok6 = !/complete-profile/.test(after) && !writes.slice(w0).some((w) => /→ [45]\d\d/.test(w));
    const failBodies = errBodies.slice(eb0);
    const onScreen = [...new Set((await bodyText(page)).split('\n').map((s) => s.trim()).filter((s) => /error|could not|failed|not a field|try again|went wrong/i.test(s)))];
    A.wr(FILES.u1, { ...A.rd(FILES.u1, {}), ...(ok6 ? { published: true, publishedAt: new Date().toISOString() } : { submitFailed: true, submitError: failBodies.join(' | ').slice(0, 600), submitAt: new Date().toISOString() }) });
    await rec(page, base({ id: 'TC_E2E_PER_006', category: 'Positive', priority: 'Critical', screenName: SCREEN.tbo, journeyText: JOURNEY.tbo, pre: `U1 ${who} on Step 4.`,
      title: 'Valid Traditional Business Owner details are submitted ("Submit") and onboarding completes', data: `Name of business "${ONB.business}", Country of headquarter ${ONB.hq}, State ${ONB.bizState}, District ${ONB.bizDistrict}, Current role ${ONB.role}; Step 3 values kept`,
      steps: ['Check the carried-over common details', `Type Name of business "${ONB.business}"`, 'Choose Country of headquarter, State and District of the business and Current role', 'Click "Submit"'],
      expected: 'Steps 1-3 are submitted together (RTM-0717) with HTTP 2xx; the user leaves onboarding and reaches Home (UJ-IDR-07 steps 6-7); any refusal is explained on screen.',
      actual: `Saves: ${writes.slice(w0).join(', ') || 'none'}.${failBodies.length ? ' Refused: ' + failBodies.join(' | ') + '.' : ''} Now on ${after}.${toastsNow ? ' Toast: "' + toastsNow + '".' : ''}${errs.length ? ' Field messages: ' + errs.join('; ') + '.' : ''} Error text on the page: ${onScreen.map((x) => '"' + x + '"').join(', ') || 'none'}. Heading: "${(t6.match(/Hi [^\n|]+|Welcome[^\n|]+/) || [''])[0]}".`,
      pass: ok6, severity: 'Critical', mark: [page.getByRole('button', { name: /^Submit$|Save & Publish/ }).last()], markLabel: ok6 ? 'onboarding submitted' : 'Submit refused (HTTP 400), no message' }));
  }
  const stNow = A.rd(FILES.u1, {});
  if (stNow.published) {
  // ------------------------------------------------------------------ PER_007 landing page / persona status
  await page.goto(DASH); await settle(page, 3500); await A.closeToasts(page);
  const t7 = await bodyText(page);
  const card = page.getByText('My personas', { exact: true }).first().locator('xpath=ancestor::section[1] | ancestor::div[.//a or .//button][2]').first();
  const line = (t7.match(/Traditional Business Owner\s*\n?\s*(Published|Verified|Verification pending|Under DPIIT review|Draft|Not verified|Clarification[^\n]*)[^\n]*\n?[^\n]*complete/i) || [''])[0].replace(/\s+/g, ' ');
  const status = (line.match(/Published|Verified|Verification pending|Under DPIIT review|Draft|Not verified|Clarification \w+/i) || [''])[0];
  const pct = (line.match(/(\d+)% complete/) || ['', ''])[1];
  const ok7 = /\/profile\/dashboard/.test(page.url()) && !!status && !!pct;
  await rec(page, base({ id: 'TC_E2E_PER_007', category: 'Positive', priority: 'High', screenName: SCREEN.dash, journeyText: JOURNEY.land, pre: `U1 ${who} submitted the onboarding (TC_E2E_PER_006).`,
    title: 'After Submit, Home shows the Traditional Business Owner persona with its status and profile completion', data: '-',
    steps: ['Open /profile/dashboard after the submit', 'Read "My personas"'],
    expected: 'UJ-IDR-07 step 7: Home opens with the status per persona (individual persona with passing checks: Verified, BR-07-10; otherwise Verification pending) and the completion %.',
    actual: `URL ${page.url()}. Persona line: "${line || 'not found'}". Status "${status}", completion ${pct || '?'}%.`,
    remarks: status && !/Verified|pending|review/i.test(status) ? `SIT shows "${status}" – the BRD statuses are Verified / Verification pending / Clarification sought (UJ-IDR-07 step 7) or Verified / Under DPIIT review / Clarification asked / Rejected (BR-09-06).` : '',
    pass: ok7, severity: 'Major', mark: [page.getByText('Traditional Business Owner').first().locator('xpath=..')], markLabel: ok7 ? `persona ${status}, ${pct}% complete` : 'persona status missing' }));
  // ------------------------------------------------------------------ PER_008 acknowledgement in the bell
  const bell = page.getByRole('button', { name: 'Notifications' });
  const [nr] = await Promise.all([page.waitForResponse((r) => /notification/i.test(r.url()), { timeout: 10000 }).catch(() => null), bell.click()]);
  await page.waitForTimeout(2000);
  const panel = page.getByRole('dialog').first();
  const pt = (await panel.innerText().catch(() => '')).replace(/\s+/g, ' ');
  const ack = /submitted|onboard|persona|profile|welcome|Traditional Business Owner/i.test(pt) && !/could not be loaded|no notifications/i.test(pt);
  await rec(page, base({ id: 'TC_E2E_PER_008', category: 'Positive', priority: 'Medium', screenName: SCREEN.dash, journeyText: JOURNEY.land, pre: `U1 ${who} submitted the onboarding.`,
    title: 'The bell shows an acknowledgement of the submitted onboarding', data: '-', steps: ['On the dashboard click the bell (Notifications)', 'Read the list'],
    expected: 'UJ-IDR-07 step 6: on Submit the user gets a bell and e-mail acknowledgement (the bell list shows it).',
    actual: `Notifications API: ${nr ? nr.status() + ' ' + new URL(nr.url()).pathname : 'not called'}. Panel: "${pt.slice(0, 300) || 'empty'}".`,
    pass: ack, severity: 'Minor', mark: [panel], markLabel: ack ? 'acknowledgement in the bell' : 'no acknowledgement in the bell' }));
  await page.keyboard.press('Escape');
  }
  await ctx.storageState({ path: FILES.authU1 });
  // ------------------------------------------------------------------ PER_009 database
  const db = await withDb(async (d) => {
    const [usr] = await d.q('SELECT user_id, bhaskar_id FROM uam_user WHERE lower(email) = lower($1)', [u.email]);
    const cc = await d.q(`SELECT year_of_birth, gender, country_of_residence_id, pincode, pin_found, state_code, district_code, state_name, district_name, pan, pan_status, is_primary, status, to_char(submitted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS submitted_utc FROM contact_card WHERE user_id = $1`, [usr.user_id]);
    const per = await d.q(`SELECT r.role_code, up.status, up.verification_status, up.completion_pct, to_char(up.published_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS published_utc, up.show_in_directory,
      pp.primary_sector_id, pp.state_code, pp.district_code, pp.data->>'headline' AS headline, pp.data->>'nameOfBusiness' AS name_of_business, pp.data->>'currentRole' AS current_role
      FROM user_persona up JOIN role_master r ON r.role_id = up.role_id LEFT JOIN persona_profile pp ON pp.user_persona_id = up.user_persona_id WHERE up.user_id = $1 AND up.deleted_at IS NULL`, [usr.user_id]);
    const keys = await d.q(`SELECT jsonb_object_keys(pp.data) AS k FROM persona_profile pp JOIN user_persona up ON up.user_persona_id = pp.user_persona_id WHERE up.user_id = $1`, [usr.user_id]);
    return { cc, per, keys: keys.map((x) => x.k) };
  }).catch((e) => ({ err: e.message }));
  const cc = (db.cc || [])[0] || {}; const per = (db.per || []).find((p) => /TradBiz/i.test(p.role_code)) || {};
  const st = A.rd(FILES.u1, {});
  // for a pin code that is found, the state / district are stored as codes (names are kept only for hand-typed ones)
  const ccOk = cc.pan === st.pan && cc.pincode === ONB.pin && !!(cc.district_code || /New Delhi/i.test(cc.district_name || '')) && String(cc.year_of_birth) === ONB.yob && /^m/i.test(cc.gender || '');
  const ok9 = st.published ? ccOk && per.role_code && !!per.published_utc : ccOk;
  const hi = await A.showDb(page, `U1 ${u.id} – contact_card and user_persona / persona_profile`, 'SELECT … FROM contact_card WHERE user_id = <U1>;\nSELECT r.role_code, up.status, up.verification_status, up.completion_pct, up.published_at, pp.* FROM user_persona up JOIN role_master r … LEFT JOIN persona_profile pp … WHERE up.user_id = <U1>',
    [...(db.cc || []).map((r) => ({ table: 'contact_card', ...r })), ...(db.per || []).map((r) => ({ table: 'user_persona + persona_profile', ...r })), { table: 'persona_profile.data keys', keys: (db.keys || []).join(', ') || '(no persona_profile row)' }],
    ['pan', 'pincode', 'district_name', 'year_of_birth', 'status', 'published_utc']);
  await rec(page, base({ id: 'TC_E2E_PER_009', category: 'Positive', priority: 'High', screenName: SCREEN.db, journeyText: st.published ? JOURNEY.land : JOURNEY.cc,
    pre: st.published ? `U1 ${who} submitted the onboarding.` : `U1 ${who} saved the Contact Card (TC_E2E_PER_004); the final Submit was refused (TC_E2E_PER_006).`,
    title: st.published ? 'Database holds U1\'s Contact Card and the published Traditional Business Owner persona with the entered values' : 'Database keeps the saved Contact Card (draft kept) after the refused Submit',
    data: `PAN ${st.pan}, Pin ${ONB.pin}, ${ONB.district}, Year of Birth ${ONB.yob}`,
    steps: ['Open a read-only database session', 'Read contact_card of U1', 'Read user_persona / persona_profile of U1'],
    expected: st.published ? 'contact_card has the PAN, pin code, district, year of birth and gender entered; user_persona has the Traditional Business Owner persona with a status, verification status and publish time (BR-07-10).'
      : 'UJ-IDR-07 step 2: the draft is saved at each step – contact_card holds the PAN, pin code, district, year of birth and gender entered in Step 3 although the final Submit failed.',
    actual: db.err ? `DB error: ${db.err}` : `contact_card: ${JSON.stringify(cc)}. persona rows: ${JSON.stringify(db.per || [])}. persona_profile.data keys: ${(db.keys || []).join(', ') || 'none'}.`,
    pass: !!ok9, severity: 'Major', mark: hi, markLabel: ok9 ? 'stored as entered' : 'stored values differ' }));
  await ctx.close();
});
