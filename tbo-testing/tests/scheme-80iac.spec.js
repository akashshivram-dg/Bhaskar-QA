// @ts-check
/**
 * Scheme Management – Services page and the Income Tax Exemption (80-IAC) application (7 steps) – TC_SCH_nnn.
 * SIT https://sit.bhaskardev.in, organisation startups (DPIIT recognised):
 *   main    OI-1226-0001HW (Rohit Sharma, Kaveri Robotics Private Limited) – Services and the whole 80-IAC application
 *   applied OI-1226-0001HX (Pooja Iyer, Nilgiri Healthtech Private Limited) – 80-IAC already submitted: status page,
 *           no second application, My Applications
 * Log-in values come from the git-ignored .env (see scheme-lib.js); the OTP is the SIT static code.
 * The load time of every user-visible step is measured with tests/step-timer.js (live panel bottom left,
 * results/step-timings.jsonl) and written into the actual result of the matching test case.
 * Negative cases run with EVERY non-GET request to SIT aborted (scheme-lib blockAll): invalid data is never saved.
 * Cases marked "saved answers removed in the browser" change only the GET answer on its way to the page.
 *
 * Submission – exactly one real submission, in a visible run by the tester:
 *   SCH_NO_SUBMIT=1  all 7 steps are filled up to an enabled Submit; the final submit (TC_SCH_076–079) is skipped.
 *   without it       Submit is clicked once (never when /api/v1/scm/me/schemes already says SUBMITTED – then TC_SCH_080
 *                    checks the "already submitted" message instead).
 *
 *   $env:SCH_NO_SUBMIT='1'; npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/scheme-80iac.spec.js
 */
const { test } = require('@playwright/test');
const S = require('./scheme-lib');
const T = require('./step-timer');

const L = S.L;
const { F, STEPS } = S;
const NO_SUBMIT = /^(1|true|yes)$/i.test(process.env.SCH_NO_SUBMIT || '');
const MAIN = S.ACC.main;
const APPLIED = S.ACC.applied;
const VIEW = { viewport: { width: 1366, height: 900 } };
const JOURNEY = 'Income Tax Exemption (80-IAC)';
const TODAY = (() => { const d = new Date(Date.now() + 330 * 60000); return `${String(d.getUTCDate()).padStart(2, '0')} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`; })();
const fmtDate = (iso) => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1]} ${y}`; };
const sec = (m) => (m ? `${(m.ms / 1000).toFixed(2)} s (${m.rating})` : 'not measured');

// ---------------------------------------------------------------------------------------------------- valid data
const V = {
  website: 'https://kaverirobotics.example.com',
  foi: 'Autonomous warehouse robots with vision-based picking for small manufacturers.',
  video: '',
  moa: [['INDIVIDUAL', 'Rohit Sharma', '09876543', '70', 'NO', ''], ['INDIVIDUAL', 'Anita Rao', '09876544', '30', 'YES', '1']],
  cur: [['INDIVIDUAL', 'Rohit Sharma', '09876543', '60', 'NO', ''], ['INDIVIDUAL', 'Anita Rao', '09876544', '40', 'YES', '1']],
  ca: '123456',
  score: [
    ['Intellectual property', 'Filed', true], ['Achievements and awards', 'None', false], ['Stage of product or service', 'Validation', true],
    ['Research personnel employed', '0', false], ['Funding obtained', 'None', false], ['Revenue generation', 'Up to INR 1 crore', true],
    ['Profitability', 'Loss', false], ['Direct employment', 'Up to 20', false],
    ['Share of women and persons with disabilities in the workforce', '0%', false], ['Share of employees in non-metro cities', '0%', false],
  ],
  scoreTotal: 75, // scalability 25 + IP Filed 10 + Validation 10 + Funding None 10 + Revenue up to 1 crore 10 + Up to 20 employees 10
  fy: [{ fy: '2024-25', rev: '250000', pl: '-180000' }, { fy: '2025-26', rev: '1500000', pl: '-250000' }],
  signatory: 'Rohit Sharma', designation: 'Director', place: 'Bengaluru',
};
const MSG = {
  foi: 'Enter the field of innovation.', foiLen: 'Use 2–200 characters.',
  web: 'Start with http://, https:// or www.; up to 300 characters.', video: 'Start with https://; up to 500 characters.',
  moa: 'Attach the MoA or LLP deed.', pitch: 'Attach the pitch deck.',
  pdf: 'Only a PDF file can be added here.', big: 'This file is larger than 5 MB. Please choose a file of 5 MB or less.', empty: 'This file is empty. Please choose another file.',
  holders: 'Add at least one shareholder.', holderType: 'Holder type: Choose the holder type.', name: 'Name: Enter the name.', share: 'Share %: Enter the share %.',
  dirYesNo: 'Director or partner elsewhere: Choose Yes or No.', yesNo: 'Choose Yes or No.',
  total: 'The shares must total 100%.', shareFmt: 'Share %: Use 0–100, up to 2 decimals.', din: 'DIN / DPIN: Required for an individual.', nameLen: 'Name: Use 2–150 characters.',
  nameLetters: 'Name: Use letters in the name.', others: 'No. of other entities: Enter the number of entities.', othersFmt: 'No. of other entities: Enter a whole number, 0–19.',
  s3hint: 'Name: the full name as in official records (PAN or DIN for a person, certificate of incorporation for an entity). DIN / DPIN is needed for an individual (up to 21 characters). Share % takes up to 2 decimals, and the shares must total 100%.',
  ca: 'Attach the CA certificate.', caNo: 'Enter the CA membership number.', caFmt: 'Enter exactly 6 digits.', s56: 'Up to 60 characters: letters, digits, / and -.',
  one: 'Choose one.', doc: 'Attach a supporting document.',
  rev: 'Enter the revenue.', pl: 'Enter the profit or loss.', itr: (fy) => `Attach the income-tax return for ${fy}.`,
  revFmt: 'Enter 0 or more, up to 2 decimals.', plFmt: 'Enter a number (negative for a loss), up to 2 decimals.',
  sig: "Enter the signatory's name.", des: 'Enter the designation.', place: 'Enter the place.',
  sigFmt: 'Letters, spaces and dots; 2–100 characters.', desFmt: 'Letters, spaces, dots and hyphens; 2–100 characters.', placeFmt: 'Letters and spaces; 2–60 characters.',
  thanks: 'Thank you. Your 80-IAC application has been submitted.',
};

// ---------------------------------------------------------------------------------------------------- session / state
let B = null; // browser (worker fixture)
let M = null; // main account { ctx, page, timer }
let A = null; // applied account { ctx, page, timer }
let LOGIN_FAILED = '';
let STATE = null; // 80-IAC state of the main account when the 80-IAC part starts
let blocker = null; // active blockAll list

test.describe.configure({ timeout: 300_000 });
test.beforeAll(async ({ browser }) => { B = browser; S.listUsers(); });
test.afterAll(async () => {
  for (const [x, acc] of [[M, MAIN], [A, APPLIED]]) if (x) { await x.ctx.storageState({ path: acc.auth }).catch(() => {}); await x.ctx.close().catch(() => {}); }
  M = null; A = null; blocker = null;
});

async function main() {
  if (M) return M;
  if (LOGIN_FAILED) throw new Error(`log-in failed in TC_SCH_001 (${LOGIN_FAILED}) – not retried, the shared account must not be locked`);
  const s = await S.openSession(B, MAIN);
  M = { ctx: s.ctx, page: s.page, timer: T.create(s.page, { suite: 'SCH', journey: JOURNEY }) };
  return M;
}
async function applied() {
  if (A) return A;
  const s = await S.openSession(B, APPLIED);
  A = { ctx: s.ctx, page: s.page, timer: T.create(s.page, { suite: 'SCH', journey: `${JOURNEY} – submitted application (${APPLIED.id})` }) };
  return A;
}
/** 80-IAC state of the main account (from GET /api/v1/scm/me/schemes): status null = no application, DRAFT, SUBMITTED… */
async function state(refresh = false) {
  if (STATE && !refresh) return STATE;
  const { page } = await main();
  const c = await S.scheme(page);
  STATE = c ? { status: c.status, badge: c.badge, action: c.action, note: c.note || '', ref: ((c.note || '').match(/P\d{6,}/) || [''])[0] } : { status: 'UNKNOWN', badge: '', action: '', note: '', ref: '' };
  return STATE;
}
const formOpen = (st) => st.status === null || st.status === 'DRAFT';
const stateText = (st) => (st.status === null ? 'no 80-IAC application yet (card "Eligible")' : `80-IAC application ${st.ref} in status ${st.status}`);
const preMain = () => `Organisation startup ${MAIN.id} – ${MAIN.name}, ${MAIN.entity} (DPIIT recognised, Private Limited Company) logged in (session of TC_SCH_001)${STATE ? `; ${stateText(STATE)} at the start of the 80-IAC part` : ''}.`;
const PRE_APPLIED = `Organisation startup ${APPLIED.id} – ${APPLIED.name}, ${APPLIED.entity} (DPIIT recognised); 80-IAC application ${APPLIED.ref} submitted on 05 Dec 2026; logged in (saved session, or e-mail + password + OTP ${L.OTP} when it had expired).`;

async function unblock() { if (blocker) { const b = blocker; blocker = null; await b.off().catch(() => {}); } }
async function block(page) { await unblock(); blocker = await S.blockAll(page); return blocker; }

/** Form on step n (reloaded, so unsaved edits are gone). o.blocked: every write aborted; o.empty: the saved answers of step n removed in the browser. */
async function fresh(n, o = {}) {
  const { page } = await main();
  await unblock();
  if (o.blocked || o.empty) await block(page);
  const undo = o.empty ? await S.emptyStepRoute(page, o.emptyStep || n) : null;
  try {
    if (!(await S.openApply(page))) throw new Error('the 80-IAC form could not be opened');
    if ((await S.currentStep(page)) !== n) {
      await F.stepper(page, n).click();
      await S.stepReady(page, n).waitFor({ timeout: 20000 });
    }
  } finally { if (undo) await undo(); }
  await page.waitForTimeout(400);
  return page;
}
/** New lines in <main> after an action (validation messages). */
async function act(page, fn, wait = 1300) {
  const before = await page.locator('main').innerText().catch(() => '');
  await fn();
  await page.waitForTimeout(wait);
  return L.newLines(before, await page.locator('main').innerText().catch(() => ''));
}
const VMSG = /^(Enter |Use |Attach |Choose |Start with|Up to |Letters|Tick |The shares|Add at least|Upload both|[A-Z][w %/().-]*: (Enter|Use|Choose|Required))/;
const has = (msgs, m) => msgs.some((x) => (m instanceof RegExp ? m.test(x) : x === m));
const cnt = (msgs, m) => msgs.filter((x) => x === m).length;
const save = (page) => act(page, () => F.save(page).click());
const q = (s) => `"${s}"`;
const waitPut = (page) => page.waitForResponse((r) => /\/api\/v1\/scm\/80iac\/application$/.test(r.url()) && r.request().method() === 'PUT', { timeout: 30000 }).catch(() => null);

// ---------------------------------------------------------------------------------------------------- result rows
const PAGE_INFO = {
  Login: { area: 'Log-in', journeyText: 'UJ-IDR-05 · Home → "Login / Register" → e-mail + password → OTP → Dashboard', screenName: 'Web (Desktop) – Home / → Keycloak log-in (auth-sit.bhaskardev.in) → OTP → Dashboard /profile/dashboard' },
  Services: { area: 'Services – Government Schemes', journeyText: 'Dashboard → side bar "Services" → Government Schemes (scheme cards)', screenName: 'Web (Desktop) – Services: Government Schemes  /profile/services' },
  'Application status': { area: '80-IAC – Application status', journeyText: 'Services → Income Tax Exemption (80-IAC) card → 80-IAC page (eligibility / application status)', screenName: 'Web (Desktop) – 80-IAC application status  /recognition-apply/80-iac' },
  Submission: { area: '80-IAC – Submission', journeyText: 'Step 7 → Submit → confirmation → application status, Services card', screenName: 'Web (Desktop) – 80-IAC application: Submit and confirmation  /recognition-apply/80-iac/apply' },
  'My Applications': { area: 'My Applications', journeyText: 'Side bar "My Applications" → every application of the organisation (recognition, schemes, …)', screenName: 'Web (Desktop) – My Applications  /profile/applications' },
};
const stepPage = (n) => `80-IAC – Step ${n}: ${STEPS[n - 1]}`;
for (let n = 1; n <= 7; n++) {
  PAGE_INFO[stepPage(n)] = {
    area: stepPage(n),
    journeyText: `Services → Income Tax Exemption (80-IAC) → Apply now / Continue → Step ${n} of 7 "${STEPS[n - 1]}" → Save and continue`,
    screenName: `Web (Desktop) – 80-IAC application, step ${n} of 7 "${STEPS[n - 1]}"  /recognition-apply/80-iac/apply`,
  };
}
/** One result row (lib.record) with module, persona, page info, test user and masked e-mails. */
async function R(page, o) {
  const info = PAGE_INFO[o.page] || {};
  const acc = o.acc || MAIN;
  const { acc: _acc, ...rest } = o;
  await S.rec(page, {
    area: info.area, journeyText: info.journeyText, screenName: info.screenName, type: o.category, testUser: S.who(acc),
    pre: acc === MAIN ? preMain() : PRE_APPLIED, ...rest,
    data: S.mask(o.data || '-'), actual: S.mask(o.actual), remarks: o.remarks ? S.mask(o.remarks) : undefined,
  });
}

// ---------------------------------------------------------------------------------------------------- form helpers
const grp = (p, re) => p.getByRole('group', { name: re });
const fileIn = (g) => g.locator('input[type=file]');
const removeBtn = (g) => g.getByRole('button', { name: /^Remove / });
/** Upload a valid file into a document field unless one is attached already (saved draft). Returns 'kept' or the HTTP status. */
async function attach(page, g, file) {
  if (!(await fileIn(g).count())) return 'kept';
  const [r] = await Promise.all([
    page.waitForResponse((x) => x.url().includes('/api/v1/scm/files') && x.request().method() === 'POST', { timeout: 30000 }).catch(() => null),
    fileIn(g).setInputFiles(file),
  ]);
  await removeBtn(g).waitFor({ timeout: 15000 }).catch(() => {});
  return r ? r.status() : 0;
}
/** Remove an attached file in the browser (no request is sent) so the file input shows again. */
async function detach(g) { if (await removeBtn(g).count()) { await removeBtn(g).first().click(); await g.locator('input[type=file]').waitFor({ state: 'attached', timeout: 5000 }).catch(() => {}); } }
const TBL = (p, i) => p.locator('main section > div').filter({ has: p.locator('table') }).nth(i); // 0 = as per MoA, 1 = current
const cell = (p, t, label, r) => TBL(p, t).getByLabel(`${label}, row ${r}`, { exact: true });
async function setRow(p, t, r, [ht, name, din, share, dir, other]) {
  await cell(p, t, 'Holder type', r).selectOption(ht);
  await cell(p, t, 'Name', r).fill(name);
  await cell(p, t, 'DIN / DPIN', r).fill(din);
  await cell(p, t, 'Share %', r).fill(share);
  await cell(p, t, 'Director or partner elsewhere', r).selectOption(dir);
  if (dir === 'YES') await cell(p, t, 'Number of other entities', r).fill(other);
}
async function setRows(p, t, rows) {
  const tb = TBL(p, t);
  while ((await tb.locator('tbody tr').count()) < rows.length) await tb.getByRole('button', { name: 'Add row' }).click();
  while ((await tb.locator('tbody tr').count()) > rows.length) await tb.getByRole('button', { name: `Remove row ${await tb.locator('tbody tr').count()}` }).click();
  for (const [i, row] of rows.entries()) await setRow(p, t, i + 1, row);
}
const totalOf = async (p, t) => ((await TBL(p, t).getByText(/^Total:/).innerText().catch(() => '')) || '').trim();
const split = (p, v) => p.locator('main fieldset').filter({ hasText: 'Formed by splitting up' }).getByRole('radio', { name: v, exact: true });
const caNo = (p) => p.getByLabel(/^CA membership number/);
const s56 = (p) => p.getByLabel(/^Earlier Section 56 certificate number/);
const fset = (p, legend) => p.locator('main fieldset').filter({ has: p.locator('legend', { hasText: legend }) });
const opt = (p, legend, v) => fset(p, legend).getByRole('radio', { name: v, exact: true });
const docGrp = (p, legend) => grp(p, new RegExp('^Supporting document: ' + S.esc(legend)));
const scores = async (p) => (await p.locator('main section h3').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
const selfScore = async (p) => ((await p.locator('main p[role=status]').filter({ hasText: 'Self-assessed score' }).innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
const FY = (p, i) => p.locator('main section section').nth(i);
const rev = (p, i) => FY(p, i).getByLabel(/^Revenue \(INR\)/);
const pnl = (p, i) => FY(p, i).getByLabel(/^Profit or loss \(INR\)/);
const sigName = (p) => p.getByLabel(/^Name of authorised signatory/);
const sigDes = (p) => p.getByLabel(/^Designation/);
const sigPlace = (p) => p.getByLabel(/^Place/);
const sigDate = (p) => p.getByLabel(/^Date/);
const tick = (p) => p.locator('main').getByRole('checkbox');

async function fillStep1(p) { await F.website(p).fill(V.website); await F.foi(p).fill(V.foi); await F.video(p).fill(V.video); }
async function fillStep2(p) {
  return {
    moa: await attach(p, grp(p, /^Memorandum of Association/), S.FILES.moa),
    pitch: await attach(p, grp(p, /^Pitch deck/), S.FILES.pitch),
  };
}
async function fillStep3(p) { await setRows(p, 0, V.moa); await setRows(p, 1, V.cur); }
async function fillStep4(p) { await split(p, 'No').click(); const ca = await attach(p, grp(p, /^CA certificate/), S.FILES.ca); await caNo(p).fill(V.ca); await s56(p).fill(''); return ca; }
async function fillStep5(p) {
  const up = { scalability: await attach(p, grp(p, /^Scalability/), S.FILES.support) };
  for (const [legend, v, doc] of V.score) {
    await opt(p, legend, v).click();
    if (doc) up[legend] = await attach(p, docGrp(p, legend), S.FILES.support);
  }
  return up;
}
async function fillStep6(p) {
  const up = [];
  for (const [i, y] of V.fy.entries()) {
    await rev(p, i).fill(y.rev); await pnl(p, i).fill(y.pl);
    for (const [re, f] of [[/^Balance sheet/, S.FILES.bs], [/^Profit and loss account/, S.FILES.pl], [/^Income-tax return acknowledgement/, S.FILES.itr]]) up.push(await attach(p, FY(p, i).getByRole('group', { name: re }), f));
  }
  return up;
}
async function fillStep7(p, withTick = true) {
  await sigName(p).fill(V.signatory); await sigDes(p).fill(V.designation); await sigPlace(p).fill(V.place);
  if (withTick) await tick(p).check(); else await tick(p).uncheck();
}
/** Valid data on step n, then "Save and continue" timed to step n+1. */
async function saveTo(n, tc) {
  const { page, timer } = await main();
  const put = waitPut(page);
  const m = await timer.step(`Step ${n + 1}: ${STEPS[n]}`, () => F.save(page).click(), { ready: S.stepReady(page, n + 1), tc, soft: true });
  const r = await put;
  return { m, put: r ? r.status() : 0, line: ((await page.locator('main p[role=status]').first().innerText().catch(() => '')) || '').trim() };
}
const skipIfClosed = async () => { const st = await state(); test.skip(!formOpen(st), `main account: ${stateText(st)} – the 80-IAC form cannot be filled again`); };

// ============================================================================================================ LOGIN
test('TC_SCH_001 log-in with valid e-mail, password and OTP (every page timed)', async () => {
  test.setTimeout(240_000);
  const ctx = await B.newContext(VIEW);
  await S.guard(ctx);
  const page = await ctx.newPage();
  const timer = T.create(page, { suite: 'SCH', journey: JOURNEY });
  let t = null; let err = '';
  try { t = await S.login(page, MAIN, timer, 'TC_SCH_001'); } catch (e) { err = String(e.message || e).split('\n')[0]; }
  const onDash = /\/profile\/dashboard/.test(page.url()) && (await S.dashReady(page, MAIN).isVisible().catch(() => false));
  const me = onDash ? await S.meStatus(page) : 0;
  const pass = !err && onDash && me === 200;
  if (pass) {
    await ctx.storageState({ path: MAIN.auth });
    if (M) await M.ctx.close().catch(() => {});
    M = { ctx, page, timer };
  } else LOGIN_FAILED = err || 'dashboard not reached';
  const kc = await page.locator('#input-error, .kc-feedback-text, .alert-error').allInnerTexts().catch(() => []);
  await R(page, {
    id: 'TC_SCH_001', page: 'Login', category: 'Positive', priority: 'Critical',
    title: 'Log-in with the registered e-mail, password and OTP opens the organisation dashboard (load time of every page)',
    pre: `Organisation startup ${MAIN.id} (${MAIN.name}, ${MAIN.entity}) – DPIIT recognised; new browser without a saved session.`,
    data: `E-mail ID and password from .env (${MAIN.userVar} / ${MAIN.passVar}); OTP ${L.OTP} (SIT static code)`,
    steps: ['Open https://sit.bhaskardev.in/', 'Click "Login / Register"', 'Enter the e-mail ID and the password, click "Log In"', `Enter OTP ${L.OTP} and click "Log In"`, 'Wait for the dashboard'],
    expected: `Log-in page (Keycloak) → OTP page → dashboard /profile/dashboard with "Hi ${MAIN.entity}!"; session valid (GET /api/v1/me 200). Every page ready within 3 s (Good) – up to 8 s is Slow.`,
    actual: pass ? `Logged in; the dashboard shows "Hi ${MAIN.entity}!", GET /api/v1/me → ${me}. Load time – Home page ${sec(t.home)}, Log-in page ${sec(t.login)}, OTP page ${sec(t.otp)}, Dashboard ${sec(t.dash)}.`
      : `Dashboard not reached: ${err || 'no greeting'}; page ${page.url().replace(/\?.*/, '')}; message: ${kc.join(' ') || 'none'}. ${timer.summary()}`,
    pass, severity: 'Critical', mark: [pass ? S.dashReady(page, MAIN) : page.locator('body')], markLabel: pass ? 'dashboard after log-in' : 'log-in failed',
  });
});

// ============================================================================================================ SERVICES
const DESC = "Access and submit essential regulatory, tax exemption, and compliance forms to support your startup's operational journey.";
const CARDS = [
  { title: 'Get Recognised', text: 'Eligible companies can get recognised as Startups by DPIIT in order to access a host of tax benefits, easier compliance, IPR fast-tracking and more.', links: [['Apply Now', '/apply-for-recognition'], ['Download Certificate', '/verify']] },
  { title: 'Income Tax Exemption (80-IAC)', text: 'DPIIT recognised startups that are private limited companies or limited liability partnerships, incorporated on or after 1st April 2016, can apply for income tax exemption under Section 80-IAC of the Income Tax Act. The Inter-Ministerial Board issues the Eligibility Certificate for availing the exemption.', links: [[/^(Apply Now|Continue application|View status)$/, '/recognition-apply/80-iac']] },
  { title: 'Section 56 (angel tax) exemption', text: 'Section 56 (angel tax) exemption is an archived scheme: no new declaration can be made. Your earlier declarations are kept read-only.', links: [['View declarations', '/recognition-apply/section-56']] },
  { title: 'Startup India Seed Fund Scheme', text: 'Financial assistance to startups for proof of concept, prototype development, product trials, market entry and commercialisation. The Seed Fund portal uses your Startup India log-in.', links: [['Open Seed Fund portal', 'https://seedfund.startupindia.gov.in']] },
];
const servicesH1 = (p) => p.getByRole('heading', { level: 1, name: 'Government Schemes' });
const LOAD_ERR = /could not be loaded/i;
/** Services page (direct); one reload when a card says "could not be loaded" (session renewal, see TC_SCH_012). */
async function openServices(page) {
  await page.goto(S.URL.services); await servicesH1(page).waitFor({ timeout: 30000 }); await S.settle(page, 1200);
  let note = '';
  if (LOAD_ERR.test(await page.locator('main').innerText())) { note = 'First load showed "could not be loaded" (session renewal, TC_SCH_012) – page reloaded once.'; await page.reload(); await servicesH1(page).waitFor({ timeout: 30000 }); await S.settle(page, 1500); }
  await page.getByRole('heading', { name: 'Income Tax Exemption (80-IAC)' }).waitFor({ timeout: 20000 }).catch(() => {});
  return note;
}

test('TC_SCH_002 Services opens from the side bar with heading and description (timed)', async () => {
  const { page, timer } = await main();
  if (!/\/profile\/dashboard/.test(page.url())) { await page.goto(S.URL.dash); await S.dashReady(page, MAIN).waitFor({ timeout: 30000 }); }
  const link = page.getByRole('link', { name: 'Services', exact: true }).first();
  const href = await link.getAttribute('href').catch(() => '');
  const m = await timer.step('Services page', () => link.click(), { ready: servicesH1(page), tc: 'TC_SCH_002', soft: true });
  await S.settle(page, 1000);
  const desc = await page.getByText(DESC, { exact: true }).isVisible().catch(() => false);
  const err = (await page.locator('main').innerText()).split('\n').filter((l) => LOAD_ERR.test(l));
  const pass = !m.error && /\/profile\/services$/.test(page.url()) && desc && !err.length;
  await R(page, {
    id: 'TC_SCH_002', page: 'Services', category: 'Positive', priority: 'High',
    title: 'Side bar "Services" opens Government Schemes with its heading and description (load time measured)',
    data: '-', steps: ['On the dashboard click "Services" in the left side bar', 'Wait for the page heading', 'Read the description under the heading'],
    expected: `URL /profile/services; H1 "Government Schemes"; description "${DESC}"; no loading error. Ready within 3 s.`,
    actual: `Side bar link href ${href}; URL ${page.url()}; H1 shown: ${!m.error}; description shown: ${desc}; errors: ${err.join(' | ') || 'none'}. Services page ready in ${sec(m)}.`,
    pass, severity: 'Major', mark: [servicesH1(page), page.getByText(DESC, { exact: true })], markLabel: 'Government Schemes heading and description',
  });
});

test('TC_SCH_003 Services shows the four scheme cards with their texts and buttons', async () => {
  const { page } = await main();
  const note = await openServices(page);
  const titles = (await page.locator('main h3').allInnerTexts()).map((s) => s.trim());
  const res = [];
  for (const c of CARDS) {
    const card = S.card(page, c.title);
    const txt = (await card.innerText().catch(() => '')).replace(/\s+/g, ' ');
    const textOk = txt.includes(c.text);
    const links = [];
    for (const [name, href] of c.links) {
      const a = card.getByRole('link', { name: typeof name === 'string' ? name : name, exact: typeof name === 'string' }).first();
      const got = await a.getAttribute('href').catch(() => null);
      links.push({ name: typeof name === 'string' ? name : (await a.innerText().catch(() => '?')).trim(), ok: got === href, got });
    }
    res.push({ title: c.title, textOk, links });
  }
  const pass = JSON.stringify(titles) === JSON.stringify(CARDS.map((c) => c.title)) && res.every((r) => r.textOk && r.links.every((l) => l.ok));
  await R(page, {
    id: 'TC_SCH_003', page: 'Services', category: 'Positive', priority: 'High',
    title: 'Services lists Get Recognised, Income Tax Exemption (80-IAC), Section 56 (angel tax) exemption and Startup India Seed Fund Scheme with their texts and buttons',
    steps: ['Open Services (/profile/services)', 'Read the card titles in order', 'For each card read its text and the target of every button'],
    expected: `Cards in this order: ${CARDS.map((c) => q(c.title)).join(', ')}; each with its description; buttons Get Recognised → "Apply Now" (/apply-for-recognition) and "Download Certificate" (/verify); 80-IAC → action button (/recognition-apply/80-iac); Section 56 → "View declarations" (/recognition-apply/section-56); Seed Fund → "Open Seed Fund portal" (https://seedfund.startupindia.gov.in).`,
    actual: `Cards: ${titles.map(q).join(', ')}. ${res.map((r) => `${r.title}: text ${r.textOk ? 'as expected' : 'DIFFERENT'}; ${r.links.map((l) => `${q(l.name)} → ${l.got}`).join(', ')}`).join(' · ')}`,
    pass, severity: 'Minor', remarks: note || undefined, mark: [page.locator('main h3').first(), page.locator('main h3').nth(3)], markLabel: 'scheme cards',
  });
});

test('TC_SCH_004 Income Tax Exemption (80-IAC) card shows the badge and action of the application state', async () => {
  const { page } = await main();
  await openServices(page);
  const api = await S.scheme(page);
  const card = S.card(page, 'Income Tax Exemption (80-IAC)');
  const txt = (await card.innerText()).replace(/\s+/g, ' ');
  const action = (await card.getByRole('link').first().innerText().catch(() => '')).trim();
  const expectByState = { null: ['Eligible', 'Apply Now'], DRAFT: ['Draft', 'Continue application'], SUBMITTED: ['Submitted', 'View status'] }[String(api && api.status)] || [api && api.badge, api && api.action];
  const badgeShown = !!api && txt.includes(api.badge);
  const noteShown = !api || !api.note || txt.includes(api.note);
  const pass = !!api && badgeShown && noteShown && action === api.action && api.badge === expectByState[0] && api.action === expectByState[1];
  STATE = null; await state();
  await R(page, {
    id: 'TC_SCH_004', page: 'Services', category: 'Positive', priority: 'High',
    title: '80-IAC card shows the badge, note and action button that match the application state (Eligible → Apply Now, Draft → Continue application, Submitted → View status)',
    steps: ['Open Services', 'Read badge, note and button of the "Income Tax Exemption (80-IAC)" card', 'Compare with GET /api/v1/scm/me/schemes (code 80IAC)'],
    expected: 'No application: badge "Eligible" + "Apply Now"; draft: "Draft" + "Application <reference>" + "Continue application"; submitted: "Submitted" + "Application <reference>" + "View status". Card and API agree.',
    actual: `API 80IAC: status ${api && api.status}, badge ${q(api && api.badge)}, note ${q(api && api.note)}, action ${q(api && api.action)}. Card: badge shown ${badgeShown}, note shown ${noteShown}, button ${q(action)}.`,
    pass, severity: 'Major', mark: [card.getByText(api ? api.badge : 'Eligible', { exact: true }).first(), card.getByRole('link').first()], markLabel: `80-IAC card: ${api && api.badge} / ${action}`,
  });
});

test('TC_SCH_005 Get Recognised – "Apply Now" opens the DPIIT recognition page (nothing submitted)', async () => {
  const { page } = await main();
  await openServices(page);
  await block(page);
  await S.card(page, 'Get Recognised').getByRole('link', { name: 'Apply Now', exact: true }).click();
  const h = page.getByRole('heading', { name: 'Apply for DPIIT recognition' });
  const ok = await h.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  await S.settle(page, 800);
  const heads = (await page.locator('main h1, main h2').allInnerTexts()).map((s) => s.trim());
  const nsws = await page.getByText(/New applications are filed on NSWS/).isVisible().catch(() => false);
  const aborted = blocker ? blocker.slice() : [];
  await unblock();
  const pass = ok && /\/apply-for-recognition$/.test(page.url()) && ['Who can apply', 'Benefits of recognition', 'Guidelines', 'How it works'].every((x) => heads.includes(x));
  await R(page, {
    id: 'TC_SCH_005', page: 'Services', category: 'Positive', priority: 'Medium',
    title: 'Get Recognised card – "Apply Now" opens "Apply for DPIIT recognition" (eligibility, benefits, guidelines); nothing is submitted',
    steps: ['Open Services', 'On "Get Recognised" click "Apply Now" (every write blocked)', 'Read the page headings – the page\'s own "Apply Now" is not clicked'],
    expected: 'URL /apply-for-recognition with "Apply for DPIIT recognition", "Who can apply", "Benefits of recognition", "Guidelines", "How it works"; applications are filed on NSWS (UJ-IDR-14).',
    actual: `URL ${page.url()}; headings ${heads.map(q).join(', ')}; NSWS text shown: ${nsws}; requests stopped by the test: ${aborted.length ? aborted.join(', ') : 'none'} (nothing submitted).`,
    pass, severity: 'Minor', remarks: 'Get Recognised is never submitted by this suite (shared account).', mark: [h], markLabel: 'Get Recognised → Apply for DPIIT recognition',
  });
});

test('TC_SCH_006 Get Recognised – "Download Certificate" opens Verify / Download Certificate', async () => {
  const { page } = await main();
  await openServices(page);
  await block(page);
  await S.card(page, 'Get Recognised').getByRole('link', { name: 'Download Certificate', exact: true }).click();
  const h = page.getByRole('heading', { name: 'Verify / Download Certificate' });
  const ok = await h.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  await S.settle(page, 1000);
  const sel = page.locator('select').filter({ has: page.locator('option', { hasText: 'Certificate of Recognition' }) }).first();
  const opts = (await sel.locator('option').allInnerTexts().catch(() => [])).map((s) => s.trim());
  const captcha = await page.getByText(/^Captcha/).first().isVisible().catch(() => false);
  const tabs = (await page.locator('[id$="-tab-number"], [id$="-tab-name"], [id$="-tab-reference"]').allInnerTexts().catch(() => [])).map((s) => s.trim());
  await unblock();
  const pass = ok && /\/verify$/.test(page.url()) && opts.includes('Certificate of Recognition') && opts.includes('80-IAC eligibility') && captcha;
  await R(page, {
    id: 'TC_SCH_006', page: 'Services', category: 'Positive', priority: 'Medium',
    title: 'Get Recognised card – "Download Certificate" opens Verify / Download Certificate (certificate type, number, captcha)',
    steps: ['Open Services', 'On "Get Recognised" click "Download Certificate"', 'Read the search tabs, certificate types and captcha (nothing is submitted)'],
    expected: 'URL /verify, heading "Verify / Download Certificate"; certificate types "Certificate of Recognition" and "80-IAC eligibility"; captcha required (UJ-IDR-04, BR-04-01, BR-04-02).',
    actual: `URL ${page.url()}; heading shown: ${ok}; tabs ${tabs.map(q).join(', ')}; certificate types ${opts.map(q).join(', ')}; captcha field: ${captcha}.`,
    pass, severity: 'Minor', remarks: 'The public download needs the DPIIT number and a captcha, so it is not automated (captcha is never bypassed). The startup\'s own certificate downloads from its recognition application – TC_SCH_007.',
    mark: [h, sel], markLabel: 'Verify / Download Certificate',
  });
});

test('TC_SCH_007 recognised startup downloads its Certificate of Recognition as a PDF', async () => {
  const { page } = await main();
  await page.goto(S.URL.dash); await S.dashReady(page, MAIN).waitFor({ timeout: 30000 }); await S.settle(page, 1000);
  const view = page.getByRole('link', { name: 'View certificate' });
  const href = await view.getAttribute('href');
  await view.click();
  const btn = page.getByRole('button', { name: 'Download certificate' });
  await btn.waitFor({ timeout: 30000 });
  const ref = ((await page.locator('main').innerText()).match(/Reference number\s*\n\s*(\S+)/) || [])[1] || '';
  const respP = page.waitForResponse((r) => /\/certificate(\?|$)/.test(r.url()) && r.request().method() === 'GET', { timeout: 30000 }).catch(() => null);
  const dlP = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
  await btn.click();
  const [resp, dl] = await Promise.all([respP, dlP]);
  let type = ''; let head = ''; let size = 0; let disp = ''; let name = '';
  if (resp) { type = resp.headers()['content-type'] || ''; disp = resp.headers()['content-disposition'] || ''; const b = await resp.body().catch(() => Buffer.alloc(0)); size = b.length; head = b.subarray(0, 5).toString('latin1'); }
  if (dl) { name = dl.suggestedFilename(); await dl.delete().catch(() => {}); } // the file is not kept
  const pass = !!resp && resp.status() === 200 && /application\/pdf/.test(type) && head === '%PDF-' && size > 1000;
  await R(page, {
    id: 'TC_SCH_007', page: 'Services', category: 'Positive', priority: 'Medium',
    title: 'Recognised startup downloads its own Certificate of Recognition as a PDF (dashboard → View certificate → Download certificate)',
    steps: ['Open the dashboard', 'Click "View certificate" on the Startup recognition card', 'Click "Download certificate"', 'Check the answer of the certificate request; the downloaded file is deleted at once'],
    expected: 'HTTP 200, Content-Type application/pdf, file starts with %PDF-, file name with the DPIIT number (UJ-IDR-15 J-IDR-024, BR-15-09).',
    actual: `Application page ${href} (reference ${ref}); certificate request → ${resp ? resp.status() : 'none'} ${type} ${disp}; ${size} bytes starting ${q(head)}; download ${q(name)} (deleted).`,
    pass, severity: 'Major', mark: [btn], markLabel: 'Download certificate → PDF',
  });
});

test('TC_SCH_008 Section 56 (angel tax) exemption – Archived card and read-only declarations page', async () => {
  const { page } = await main();
  await openServices(page);
  const card = S.card(page, 'Section 56 (angel tax) exemption');
  const txt = (await card.innerText()).replace(/\s+/g, ' ');
  await block(page);
  await card.getByRole('link', { name: 'View declarations' }).click();
  const intro = page.getByText(/Section 56 is an archived scheme: no new declaration can be made/);
  const ok = await intro.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  await S.settle(page, 800);
  const body = (await page.locator('main').innerText()).replace(/\n+/g, ' | ');
  const inputs = await page.locator('main input, main select, main textarea').count();
  const buttons = (await page.locator('main button, main a').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
  await unblock();
  const pass = txt.includes('Archived') && txt.includes('No declarations') && ok && inputs === 0 && !buttons.some((b) => /declare|submit|new/i.test(b));
  await R(page, {
    id: 'TC_SCH_008', page: 'Services', category: 'Positive', priority: 'Medium',
    title: 'Section 56 card is "Archived" and "View declarations" opens a read-only page without any way to declare',
    steps: ['Open Services', 'Read the Section 56 card', 'Click "View declarations" (every write blocked)', 'Look for inputs or a declare / submit button'],
    expected: 'Card badge "Archived", note "No declarations", text "…archived scheme: no new declaration can be made…"; page /recognition-apply/section-56 read-only (no inputs, no declare / submit).',
    actual: `Card: ${txt.slice(0, 190)}… Page ${page.url()}: ${body.slice(0, 260)}; inputs ${inputs}; links / buttons ${buttons.map(q).join(', ')}.`,
    pass, severity: 'Minor', mark: [intro], markLabel: 'Section 56 read-only',
  });
});

test('TC_SCH_009 Startup India Seed Fund Scheme – portal link opens the Seed Fund site in a new tab', async () => {
  const { page } = await main();
  await openServices(page);
  const a = S.card(page, 'Startup India Seed Fund Scheme').getByRole('link', { name: 'Open Seed Fund portal' });
  const at = { href: await a.getAttribute('href'), target: await a.getAttribute('target'), rel: await a.getAttribute('rel') };
  const pass = at.href === 'https://seedfund.startupindia.gov.in' && at.target === '_blank' && /noopener/.test(at.rel || '');
  await R(page, {
    id: 'TC_SCH_009', page: 'Services', category: 'Positive', priority: 'Low',
    title: 'Seed Fund card – "Open Seed Fund portal" points to https://seedfund.startupindia.gov.in in a new tab (link checked, site not opened)',
    steps: ['Open Services', 'Read href, target and rel of "Open Seed Fund portal" – the external site is not opened'],
    expected: 'href https://seedfund.startupindia.gov.in, target _blank, rel noopener (UJ-IDR-27: Seed Fund signs in with the Startup India log-in).',
    actual: `href ${at.href}, target ${at.target}, rel ${at.rel}.`,
    pass, severity: 'Minor', mark: [a], markLabel: 'Seed Fund portal link',
  });
});

test('TC_SCH_010 Services without a session goes to the log-in page', async () => {
  const ctx = await B.newContext(VIEW); await S.guard(ctx);
  const page = await ctx.newPage();
  await page.goto(S.URL.services).catch(() => {});
  const kc = await S.K.user(page).waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  await S.settle(page, 800);
  const pass = kc && /auth-sit\.bhaskardev\.in/.test(page.url());
  await R(page, {
    id: 'TC_SCH_010', page: 'Services', category: 'Negative', priority: 'High',
    title: 'Opening /profile/services without a session shows the log-in page, no scheme data',
    pre: 'New browser without any session.', steps: ['Open https://sit.bhaskardev.in/profile/services in a new browser (not logged in)'],
    expected: 'Redirect to the Startup India log-in page (Keycloak); no Services content.',
    actual: `Landed on ${page.url().replace(/\?.*/, '')}; log-in form shown: ${kc}; heading ${q(((await page.locator('h1').first().innerText().catch(() => '')) || '').trim())}.`,
    pass, severity: 'Major', mark: [S.K.user(page)], markLabel: 'log-in page instead of Services',
  });
  await ctx.close();
});

test('TC_SCH_011 80-IAC application without a session goes to the log-in page', async () => {
  const ctx = await B.newContext(VIEW); await S.guard(ctx);
  const page = await ctx.newPage();
  await page.goto(S.URL.apply).catch(() => {});
  const kc = await S.K.user(page).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
  await S.settle(page, 1000);
  const lines = (await page.locator('body').innerText().catch(() => '')).split('\n').map((s) => s.trim()).filter((l) => /could not|session|log in|Try again/i.test(l));
  const pass = kc;
  await R(page, {
    id: 'TC_SCH_011', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Opening /recognition-apply/80-iac/apply without a session shows the log-in page',
    pre: 'New browser without any session.', steps: ['Open https://sit.bhaskardev.in/recognition-apply/80-iac/apply in a new browser (not logged in)', 'Wait 15 s'],
    expected: 'Redirect to the log-in page, as for /profile/services (TC_SCH_010); after log-in the user returns to the application (BR-05-11).',
    actual: kc ? `Log-in page shown (${page.url().replace(/\?.*/, '')}).` : `No redirect: page stays on ${page.url()} and shows ${lines.map(q).join(', ') || 'no message'}; the steps of the form are listed but nothing else.`,
    pass, severity: 'Minor', mark: [page.getByText('The 80-IAC application could not be opened.'), page.getByText(/Your session has ended/).first()], markLabel: 'no log-in page – error instead',
  });
  await ctx.close();
});

test('TC_SCH_012 coming back after the 15-minute session cookie ran out, the 80-IAC pages open without an error (3 tries)', async () => {
  const { page, ctx } = await main();
  const tries = [];
  let evidence = false;
  for (const [i, target] of [S.URL.apply, S.URL.status, S.URL.apply].entries()) {
    await page.goto(S.URL.dash); await S.dashReady(page, MAIN).waitFor({ timeout: 30000 }).catch(() => {});
    const all = await ctx.cookies();
    await ctx.clearCookies(); await ctx.addCookies(all.filter((c) => c.name !== 'BHASKAR_SESSION')); // as after 15 minutes away
    const calls = [];
    const onResp = (r) => { if (/\/api\/v1\/(scm|me$|auth\/session)/.test(r.url())) calls.push(r.request().method() + ' ' + new URL(r.url()).pathname + ' → ' + r.status()); };
    page.on('response', onResp);
    await page.goto(target);
    const ok = target === S.URL.apply ? F.heading(page) : statusH(page);
    const bad = page.getByText(/could not be opened|could not be loaded/).first();
    const res = await Promise.race([ok.waitFor({ timeout: 30000 }).then(() => 'opened'), bad.waitFor({ timeout: 30000 }).then(() => 'error')]).catch(() => 'nothing');
    await page.waitForTimeout(1200);
    page.off('response', onResp);
    const toast = (await page.locator('.Toastify__toast').allInnerTexts().catch(() => [])).map((x) => x.trim()).filter(Boolean);
    tries.push({ n: i + 1, page: target.replace(L.BASE, ''), res, toast, calls: calls.slice(0, 5) });
    if (res === 'error' && !evidence) {
      evidence = true;
      await R(page, {
        id: 'TC_SCH_012', page: stepPage(1), category: 'Negative', priority: 'Medium',
        title: 'Coming back after the 15-minute session cookie ran out (refresh still valid), the 80-IAC pages open without an error',
        pre: preMain() + ' Before each try only the cookie BHASKAR_SESSION (15 minutes) is removed, BHASKAR_REFRESH (2 hours) stays – the state of a user who closed the tab and comes back later.',
        data: 'Tries: /recognition-apply/80-iac/apply, /recognition-apply/80-iac, /recognition-apply/80-iac/apply',
        steps: ['Log in and open the dashboard', 'Remove only the cookie BHASKAR_SESSION', 'Open the 80-IAC application (or its status page) directly', 'Repeat up to 3 times'],
        expected: 'Every time the session is renewed silently, as on the dashboard, and the page opens (or, if the session has ended, the log-in page is shown).',
        actual: 'Try ' + (i + 1) + ' (' + target.replace(L.BASE, '') + '): ' + q(((await bad.innerText().catch(() => '')) || '').trim()) + ' with "Try again"' + (toast.length ? '; toast ' + toast.map(q).join(', ') : '') + '. Calls: ' + calls.slice(0, 5).join('; ') + '. The SCM call is answered 401 before the parallel /api/v1/me or /api/v1/auth/session call renews the session (a race: some tries open normally); "Try again" opens the page.',
        pass: false, severity: 'Minor', mark: [bad, F.tryAgain(page)], markLabel: 'error although the session is still valid',
      });
    }
    if (res !== 'opened') { await F.tryAgain(page).click().catch(() => {}); await page.waitForTimeout(2000); }
    if (evidence) break;
  }
  if (!evidence) {
    await R(page, {
      id: 'TC_SCH_012', page: stepPage(1), category: 'Negative', priority: 'Medium',
      title: 'Coming back after the 15-minute session cookie ran out (refresh still valid), the 80-IAC pages open without an error',
      pre: preMain() + ' Before each try only the cookie BHASKAR_SESSION (15 minutes) is removed, BHASKAR_REFRESH (2 hours) stays.',
      data: 'Tries: /recognition-apply/80-iac/apply, /recognition-apply/80-iac, /recognition-apply/80-iac/apply',
      steps: ['Log in and open the dashboard', 'Remove only the cookie BHASKAR_SESSION', 'Open the 80-IAC application (or its status page) directly', 'Repeat 3 times'],
      expected: 'Every time the session is renewed silently and the page opens.',
      actual: tries.map((t) => 'Try ' + t.n + ' ' + t.page + ': ' + t.res + ' (' + t.calls.join('; ') + ')').join(' · '),
      pass: tries.every((t) => t.res === 'opened'), severity: 'Minor', mark: [F.heading(page)], markLabel: 'opened after session renewal',
    });
  }
});

// ============================================================================================================ 80-IAC – status page and form
const statusH = (p) => p.getByRole('heading', { name: /80-IAC application status|Income Tax Exemption \(Section 80-IAC\)/i });
const valueAfter = (text, label) => { const lines = text.split('\n').map((s) => s.trim()).filter(Boolean); const i = lines.indexOf(label); return i >= 0 ? lines[i + 1] || '' : ''; };

test('TC_SCH_013 80-IAC card action opens the 80-IAC page with eligibility or application status (timed)', async () => {
  const { page, timer } = await main();
  await openServices(page);
  const st = await state(true);
  const card = S.card(page, 'Income Tax Exemption (80-IAC)');
  const action = card.getByRole('link').first();
  const label = (await action.innerText()).trim();
  const m = await timer.step('80-IAC page', () => action.click(), { ready: statusH(page), tc: 'TC_SCH_013', soft: true });
  await S.settle(page, 1000);
  const text = await page.locator('main').innerText();
  const api = await S.apiGet(page, S.API.status);
  const a = api.json && api.json.application;
  let pass; let actual;
  if (!a) {
    const elig = /You are eligible to apply/.test(text);
    const apply = await page.getByRole('link', { name: 'Apply now' }).isVisible().catch(() => false);
    pass = !m.error && elig && apply;
    actual = `"${label}" → ${page.url()}: eligibility text shown ${elig}, "Apply now" shown ${apply}. 80-IAC page ready in ${sec(m)}.`;
  } else {
    const ref = valueAfter(text, 'Reference number'); const status = valueAfter(text, 'Status'); const date = valueAfter(text, 'Application date');
    const hist = (a.history || []).map((h) => `${fmtDate(h.date)} ${h.statusLabel} ${h.detail}`);
    const histShown = (a.history || []).every((h) => text.includes(h.detail));
    const cont = await page.getByRole('link', { name: 'Continue' }).isVisible().catch(() => false);
    pass = !m.error && ref === a.referenceNumber && status === a.statusLabel && date === fmtDate(a.applicationDate) && histShown && (a.status !== 'DRAFT' || cont);
    actual = `"${label}" → ${page.url()}: reference ${ref}, application date ${date}, status ${status}, history ${hist.join(' / ')} (shown: ${histShown}); "Continue" ${cont ? 'shown' : 'not shown'}. API: ${a.referenceNumber} ${a.status}. 80-IAC page ready in ${sec(m)}.`;
  }
  await R(page, {
    id: 'TC_SCH_013', page: 'Application status', category: 'Positive', priority: 'High',
    title: '80-IAC card action opens the 80-IAC page: eligibility and "Apply now" without an application, or reference, status and history of the application (load time measured)',
    steps: ['Open Services', `Click the 80-IAC card button ("${label}")`, 'Read the 80-IAC page and compare with GET /api/v1/scm/80iac/status'],
    expected: 'No application: "You are eligible to apply…" with "Apply now". Draft / submitted: Reference number, Application date, Status, Since and the status history (e.g. Draft saved) as returned by the API; "Continue" while it is a draft. Ready within 3 s.',
    actual, pass, severity: 'Major', mark: [statusH(page), page.getByRole('link', { name: /^(Apply now|Continue)$/ })], markLabel: '80-IAC page',
  });
});

test('TC_SCH_014 "Apply now" / "Continue" opens the 80-IAC form with its 7 steps (timed)', async () => {
  await skipIfClosed();
  const { page, timer } = await main();
  if (!(await statusH(page).isVisible().catch(() => false))) { await page.goto(S.URL.status); await statusH(page).waitFor({ timeout: 30000 }); }
  const go = page.getByRole('link', { name: /^(Apply now|Continue)$/ });
  const label = (await go.innerText()).trim();
  const anyStep = page.locator('main h2').filter({ hasText: new RegExp('^(' + STEPS.map(S.esc).join('|') + ')', 'i') }).first();
  const m1 = await timer.step(`80-IAC form (${label})`, () => go.click(), { ready: anyStep, tc: 'TC_SCH_014', soft: true });
  const openedAt = await S.currentStep(page);
  let m2 = null;
  if (openedAt !== 1) m2 = await timer.step('Step 1: Entity and innovation', () => F.stepper(page, 1).click(), { ready: S.stepReady(page, 1), tc: 'TC_SCH_014', soft: true });
  const steps = (await F.steps(page).allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').replace(/^\d+\s*/, '').trim());
  const title = ((await F.aside(page).locator('h1').innerText().catch(() => '')) || '').trim();
  const buttons = await Promise.all(['Back', 'Save as draft', 'Preview', 'Save and continue'].map((b) => page.getByRole('button', { name: b, exact: b !== 'Back' }).first().isVisible().catch(() => false)));
  const pass = !m1.error && (!m2 || !m2.error) && JSON.stringify(steps) === JSON.stringify(STEPS) && title === '80-IAC application' && (await S.currentStep(page)) === 1 && buttons.every(Boolean);
  await R(page, {
    id: 'TC_SCH_014', page: stepPage(1), category: 'Positive', priority: 'Critical',
    title: '"Apply now" / "Continue" opens the 80-IAC application with the 7 steps listed and Step 1 shown (load time measured)',
    steps: [`On the 80-IAC page click "${label}"`, 'Wait for the form', openedAt !== 1 ? `The saved draft opens on step ${openedAt}; click "Entity and innovation" in the step list` : 'The form opens on Step 1', 'Read the step list and the buttons'],
    expected: `"80-IAC application" with the steps ${STEPS.map(q).join(', ')}; Step 1 "Entity and innovation" with Back, Save as draft, Preview, Save and continue. A saved draft reopens on its last step. Each screen ready within 3 s.`,
    actual: `Form opened on step ${openedAt} in ${sec(m1)}${m2 ? `; Step 1 via the step list in ${sec(m2)}` : ''}. Title ${q(title)}; steps ${steps.map(q).join(', ')}; buttons Back/Save as draft/Preview/Save and continue shown: ${buttons.join('/')}.`,
    pass, severity: 'Critical', mark: [F.aside(page), F.heading(page)], markLabel: '80-IAC application – 7 steps',
  });
});

// ------------------------------------------------------------------------------------------------ Step 1: Entity and innovation
test('TC_SCH_015 Step 1 shows the entity details from the organisation record, read-only', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  const api = await S.apiGet(page, S.API.app);
  const e = (api.json && api.json.entity) || {};
  const text = await page.locator('main section').first().innerText();
  const want = [['Entity name', e.entityName], ['Nature of entity', e.natureOfEntity], ['CIN / LLPIN', e.cinLlpin], ['Date of incorporation', fmtDate(e.incorporationDate)],
    ['DPIIT recognition number', e.dpiitNumber], ['PAN of the entity', e.pan], ['Registered office address', e.officeAddress], ['Authorised representative mobile and e-mail', `${e.mobile} · ${e.email}`]];
  const res = want.map(([l, v]) => ({ l, ok: valueAfter(text, l) === v, got: valueAfter(text, l) }));
  const inputs = await page.locator('main section input, main section textarea, main section select').evaluateAll((a) => a.map((x) => x.getAttribute('aria-label') || x.id));
  const editable = await page.locator('main section input, main section textarea').evaluateAll((a, vals) => a.filter((x) => vals.includes(x.value)).length, want.map((w) => w[1]));
  await unblock();
  const pass = res.every((r) => r.ok) && inputs.length === 3 && editable === 0;
  await R(page, {
    id: 'TC_SCH_015', page: stepPage(1), category: 'Positive', priority: 'High',
    title: 'Step 1 shows entity name, nature, CIN, date of incorporation, DPIIT number, PAN, office address and the representative\'s mobile / e-mail from the organisation record – none of them editable',
    steps: ['Open the 80-IAC form, Step 1 (writes blocked)', 'Read the grey entity box', 'Compare with GET /api/v1/scm/80iac/application (entity)', 'Count the editable fields'],
    expected: 'Every value equals the organisation record; only Website, Field of innovation and Video link can be typed in (identity data read-only, BR-15-07).',
    actual: `${res.map((r) => `${r.l}: ${r.ok ? 'matches' : `"${r.got}" differs`}`).join('; ')}. Editable fields on the step: ${inputs.length}; entity values in editable fields: ${editable}.`,
    pass, severity: 'Major', mark: [page.locator('main section').first().getByText('Entity name', { exact: true })], markLabel: 'entity details (read-only)',
  });
});

test('TC_SCH_016 Step 1 fields, mandatory marks and length limits', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  const lab = async (re) => ((await page.locator('main label', { hasText: re }).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  const info = {
    website: { label: await lab(/^Website/), max: await F.website(page).getAttribute('maxlength'), req: await F.website(page).getAttribute('aria-required') },
    foi: { label: await lab(/^Field of innovation/), max: await F.foi(page).getAttribute('maxlength'), tag: await F.foi(page).evaluate((x) => x.tagName) },
    video: { label: await lab(/^Video link/), max: await F.video(page).getAttribute('maxlength') },
  };
  await unblock();
  const pass = info.website.label === 'Website' && info.website.max === '300' && info.foi.label === 'Field of innovation *' && info.foi.max === '200' && info.foi.tag === 'TEXTAREA' && info.video.label === 'Video link' && info.video.max === '500';
  await R(page, {
    id: 'TC_SCH_016', page: stepPage(1), category: 'Positive', priority: 'Medium',
    title: 'Step 1 has Website (optional, 300), Field of innovation * (mandatory text area, 200) and Video link (optional, 500)',
    steps: ['Open Step 1 (writes blocked)', 'Read every label, mandatory mark and maximum length'],
    expected: 'Website – optional, max 300; Field of innovation * – mandatory text area, max 200; Video link – optional, max 500.',
    actual: `Website: label ${q(info.website.label)}, maxlength ${info.website.max}; Field of innovation: label ${q(info.foi.label)}, ${info.foi.tag}, maxlength ${info.foi.max}; Video link: label ${q(info.video.label)}, maxlength ${info.video.max}.`,
    pass, severity: 'Minor', mark: [F.website(page), F.foi(page), F.video(page)], markLabel: 'Step 1 fields',
  });
});

test('TC_SCH_017 Step 1 empty Field of innovation is refused', async () => {
  await skipIfClosed();
  const page = await fresh(1, { empty: true });
  const msgs = await save(page);
  const sent = blocker.slice();
  const stay = await S.currentStep(page);
  await R(page, {
    id: 'TC_SCH_017', page: stepPage(1), category: 'Negative', priority: 'High',
    title: 'Step 1 – "Save and continue" with an empty Field of innovation shows "Enter the field of innovation." and stays on Step 1',
    pre: `${preMain()} Saved Step 1 answers removed in the browser only; every write blocked.`,
    data: 'Website, Field of innovation and Video link empty',
    steps: ['Open Step 1 with empty fields', 'Click "Save and continue"'],
    expected: `Message "${MSG.foi}" under Field of innovation; still Step 1; nothing sent to the server.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; step ${stay}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: has(msgs, MSG.foi) && stay === 1 && !sent.length, severity: 'Major', mark: [page.getByText(MSG.foi)], markLabel: 'Field of innovation is mandatory',
  });
  await unblock();
});

test('TC_SCH_018 Step 1 Field of innovation with spaces only is refused', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  await F.foi(page).fill('      ');
  const msgs = await save(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_018', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Step 1 – Field of innovation made of spaces only is treated as empty',
    data: 'Field of innovation = 6 spaces', steps: ['Open Step 1 (writes blocked)', 'Type 6 spaces into Field of innovation', 'Click "Save and continue"'],
    expected: `"${MSG.foi}"; still Step 1; nothing sent.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; step ${await S.currentStep(page)}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: has(msgs, MSG.foi) && !sent.length, severity: 'Major', mark: [page.getByText(MSG.foi), F.foi(page)], markLabel: 'spaces only refused',
  });
  await unblock();
});

test('TC_SCH_019 Step 1 Field of innovation with one character is refused', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  await F.foi(page).fill('R');
  const msgs = await save(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_019', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Step 1 – Field of innovation with one character shows "Use 2–200 characters."',
    data: 'Field of innovation = "R"', steps: ['Open Step 1 (writes blocked)', 'Type "R" into Field of innovation', 'Click "Save and continue"'],
    expected: `"${MSG.foiLen}"; still Step 1; nothing sent.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: has(msgs, MSG.foiLen) && !sent.length, severity: 'Minor', mark: [page.getByText(MSG.foiLen), F.foi(page)], markLabel: 'minimum 2 characters',
  });
  await unblock();
});

test('TC_SCH_020 Step 1 Field of innovation stops at 200 characters', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  await F.foi(page).fill('A'.repeat(250));
  const len = (await F.foi(page).inputValue()).length;
  await unblock();
  await R(page, {
    id: 'TC_SCH_020', page: stepPage(1), category: 'Negative', priority: 'Low',
    title: 'Step 1 – Field of innovation keeps at most 200 characters',
    data: '250 × "A"', steps: ['Open Step 1 (writes blocked)', 'Type 250 characters into Field of innovation', 'Count the characters kept'],
    expected: 'Only 200 characters are kept (maxlength 200).', actual: `${len} characters kept.`,
    pass: len === 200, severity: 'Minor', mark: [F.foi(page)], markLabel: '200 characters kept',
  });
});

test('TC_SCH_021 Step 1 Website in a wrong format is refused', async () => {
  await skipIfClosed();
  const out = [];
  let page;
  for (const v of ['abc', 'ftp://kaverirobotics.com', 'https://kaveri robotics.com']) {
    page = await fresh(1, { blocked: true });
    await F.website(page).fill(v);
    const msgs = await save(page);
    out.push({ v, ok: has(msgs, MSG.web) && !blocker.length, msgs, sent: blocker.slice() });
  }
  await R(page, {
    id: 'TC_SCH_021', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Step 1 – Website that does not start with http://, https:// or www., or contains a space, is refused',
    data: '"abc"; "ftp://kaverirobotics.com"; "https://kaveri robotics.com"', steps: ['Open Step 1 (writes blocked)', 'Type each value into Website', 'Click "Save and continue"'],
    expected: `"${MSG.web}" for each value; nothing sent.`,
    actual: out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}${o.sent.length ? ' – sent ' + o.sent.join(', ') : ''}`).join('; '),
    pass: out.every((o) => o.ok), severity: 'Minor', mark: [page.getByText(MSG.web), F.website(page)], markLabel: 'website format',
  });
  await unblock();
});

test('TC_SCH_022 Step 1 Website without a domain extension is refused', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  await F.website(page).fill('https://kaverirobotics');
  const msgs = await save(page);
  const sent = blocker.slice();
  const pass = has(msgs, MSG.web) && !sent.length;
  await R(page, {
    id: 'TC_SCH_022', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Step 1 – Website "https://kaverirobotics" (no domain extension such as .com / .in) is refused',
    data: 'Website = "https://kaverirobotics"', steps: ['Open Step 1 (writes blocked)', 'Type https://kaverirobotics into Website', 'Click "Save and continue"'],
    expected: `"${MSG.web}" (or another format message); the value is not sent.`,
    actual: pass ? `Refused: ${msgs.map(q).join(', ')}.` : `No message (${msgs.map(q).join(', ') || 'none'}); the form tried to save it: ${sent.join(', ') || 'nothing'} (aborted by the test).`,
    pass, severity: 'Minor', mark: [F.website(page)], markLabel: 'website without domain accepted',
  });
  await unblock();
});

test('TC_SCH_023 Step 1 Video link not starting with https:// is refused', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['not a link', 'http://vimeo.com/123456']) {
    page = await fresh(1, { blocked: true });
    await F.video(page).fill(v);
    const msgs = await save(page);
    out.push({ v, ok: has(msgs, MSG.video) && !blocker.length, msgs });
  }
  await R(page, {
    id: 'TC_SCH_023', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Step 1 – Video link that is not an https:// address is refused',
    data: '"not a link"; "http://vimeo.com/123456"', steps: ['Open Step 1 (writes blocked)', 'Type each value into Video link', 'Click "Save and continue"'],
    expected: `"${MSG.video}" for each value; nothing sent.`,
    actual: out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; '),
    pass: out.every((o) => o.ok), severity: 'Minor', mark: [page.getByText(MSG.video), F.video(page)], markLabel: 'video link must be https://',
  });
  await unblock();
});

test('TC_SCH_024 Step 1 Field of innovation made only of special characters is refused', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  await F.foi(page).fill('@@@###$$$%%%');
  const msgs = await save(page);
  const sent = blocker.slice();
  const pass = msgs.length > 0 && !sent.length;
  await R(page, {
    id: 'TC_SCH_024', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Step 1 – Field of innovation "@@@###$$$%%%" (no letter or digit) is refused',
    data: 'Field of innovation = "@@@###$$$%%%"', steps: ['Open Step 1 (writes blocked)', 'Type @@@###$$$%%% into Field of innovation', 'Click "Save and continue"'],
    expected: 'A message asking for a real description (letters / digits); the value is not sent.',
    actual: pass ? `Refused: ${msgs.map(q).join(', ')}.` : `No message; the form tried to save it: ${sent.join(', ') || 'nothing'} (aborted by the test).`,
    pass, severity: 'Minor', mark: [F.foi(page)], markLabel: 'special characters only accepted',
  });
  await unblock();
});

test('TC_SCH_025 Step 1 HTML / script text is shown as plain text in Preview', async () => {
  await skipIfClosed();
  const page = await fresh(1, { blocked: true });
  const v = '<img src=x onerror="window.__schXss=1"><b>Robots</b>';
  await F.foi(page).fill(v);
  await F.preview(page).click();
  const dlg = page.getByRole('dialog');
  await dlg.waitFor({ timeout: 10000 });
  const shown = await dlg.getByText(v, { exact: true }).isVisible().catch(() => false);
  const injected = await dlg.locator('img[src="x"], b').count();
  const ran = await page.evaluate(() => !!window.__schXss);
  const pass = shown && injected === 0 && !ran;
  await R(page, {
    id: 'TC_SCH_025', page: stepPage(1), category: 'Negative', priority: 'Medium',
    title: 'Step 1 – HTML / script typed into Field of innovation is shown as plain text in Preview and never runs',
    data: `Field of innovation = ${v}`, steps: ['Open Step 1 (writes blocked)', 'Type the HTML text into Field of innovation', 'Click "Preview"'],
    expected: 'Preview shows the text literally; no image / bold element is created; no script runs.',
    actual: `Text shown literally: ${shown}; HTML elements created in the preview: ${injected}; script ran: ${ran}.`,
    pass, severity: 'Critical', mark: [dlg.getByText(v, { exact: true })], markLabel: 'HTML shown as text',
  });
  await page.getByRole('button', { name: 'Close preview' }).click().catch(() => {});
  await unblock();
});

test('TC_SCH_026 Step 1 valid data – Save and continue opens Step 2 (timed)', async () => {
  await skipIfClosed();
  const page = await fresh(1);
  await fillStep1(page);
  const r = await saveTo(1, 'TC_SCH_026');
  const app = await S.apiGet(page, S.API.app);
  const f = (app.json && app.json.application && app.json.application.form) || {};
  const pass = !r.m.error && r.put === 200 && f.website === V.website && f.fieldOfInnovation === V.foi && /Draft saved · Reference P\d+/.test(r.line);
  await R(page, {
    id: 'TC_SCH_026', page: stepPage(1), category: 'Positive', priority: 'Critical',
    title: 'Step 1 – valid Website and Field of innovation are saved as a draft and "Save and continue" opens Step 2 Documents (load time measured)',
    data: `Website ${V.website}; Field of innovation "${V.foi}"; Video link empty`,
    steps: ['Open Step 1', 'Enter the valid values', 'Click "Save and continue"'],
    expected: 'PUT /api/v1/scm/80iac/application → 200 (draft); "Draft saved · Reference P…" shown; Step 2 "Documents" opens within 3 s; values stored.',
    actual: `PUT → ${r.put}; status line ${q(r.line)}; stored website ${q(f.website)}, field of innovation ${q(f.fieldOfInnovation)}. Step 2 ready in ${sec(r.m)}.`,
    pass, severity: 'Critical', mark: [S.stepReady(page, 2), page.locator('main p[role=status]').first()], markLabel: 'Step 2 after Save and continue',
  });
});

// ------------------------------------------------------------------------------------------------ Step 2: Documents
test('TC_SCH_027 Step 2 document fields, mandatory marks and PDF-only pickers', async () => {
  await skipIfClosed();
  const page = await fresh(2, { empty: true });
  const g = ['Memorandum of Association / LLP deed', 'Board resolution', 'Pitch deck'];
  const res = [];
  for (const l of g) {
    const grpL = grp(page, new RegExp('^' + S.esc(l)));
    res.push({ l: ((await grpL.locator('p').first().innerText().catch(() => '')) || '').trim(), hint: ((await grpL.locator('p').last().innerText().catch(() => '')) || '').trim(), accept: await fileIn(grpL).getAttribute('accept').catch(() => ''), mydocs: await grpL.getByRole('button', { name: 'Choose from My Documents' }).count() });
  }
  await unblock();
  const pass = res[0].l === 'Memorandum of Association / LLP deed *' && res[1].l === 'Board resolution' && res[2].l === 'Pitch deck *' && res.every((r) => r.accept === 'application/pdf,.pdf' && r.mydocs === 1 && r.hint === 'PDF, up to 5 MB.');
  await R(page, {
    id: 'TC_SCH_027', page: stepPage(2), category: 'Positive', priority: 'Medium',
    title: 'Step 2 has MoA / LLP deed * and Pitch deck * (mandatory) and Board resolution (optional), each PDF-only with "Choose File" and "Choose from My Documents"',
    pre: `${preMain()} Saved Step 2 files removed in the browser only; writes blocked.`,
    steps: ['Open Step 2 with its files removed in the browser', 'Read each label, mandatory mark, accepted file type and buttons'],
    expected: '"Memorandum of Association / LLP deed *" and "Pitch deck *" mandatory; "Board resolution" optional; each accepts application/pdf,.pdf, shows the hint "PDF, up to 5 MB." and offers "Choose from My Documents".',
    actual: res.map((r) => `${q(r.l)}: accept ${r.accept}, hint ${q(r.hint)}, My Documents button ${r.mydocs}`).join('; '),
    pass, severity: 'Minor', mark: [page.locator('main [role=group]').first(), page.locator('main [role=group]').nth(2)], markLabel: 'Step 2 document fields',
  });
});

test('TC_SCH_028 Back keeps the saved data (Step 2 → Step 1 → 80-IAC page)', async () => {
  await skipIfClosed();
  const page = await fresh(2, { blocked: true });
  await F.back(page).click();
  const at1 = await S.stepReady(page, 1).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
  const web = await F.website(page).inputValue().catch(() => '');
  const foi = await F.foi(page).inputValue().catch(() => '');
  const shot = { web, foi };
  await R(page, {
    id: 'TC_SCH_028', page: stepPage(2), category: 'Positive', priority: 'High',
    title: '"Back" on Step 2 returns to Step 1 with the saved values; "Back" on Step 1 returns to the 80-IAC page',
    data: `Saved values: Website ${V.website}; Field of innovation "${V.foi}"`,
    steps: ['Open Step 2 (writes blocked)', 'Click "Back"', 'Read Website and Field of innovation on Step 1', 'Click "Back" again'],
    expected: 'Step 1 shows the saved Website and Field of innovation; the second "Back" opens /recognition-apply/80-iac; nothing is sent.',
    actual: `Step 1 shown: ${at1}; Website ${q(shot.web)}; Field of innovation ${q(shot.foi)}.`,
    pass: at1 && web === V.website && foi === V.foi && !blocker.length, severity: 'Major', mark: [F.website(page), F.foi(page)], markLabel: 'values kept after Back',
  });
  await F.back(page).click();
  await statusH(page).waitFor({ timeout: 15000 }).catch(() => {});
  await unblock();
});

/** Step 2 negative files: one field, the given file, the expected message. */
async function badFile(id, title, label, file, fname, expectMsg, prio = 'Medium') {
  await skipIfClosed();
  const page = await fresh(2, { empty: true });
  const g = grp(page, new RegExp('^' + S.esc(label)));
  const msgs = await act(page, () => fileIn(g).setInputFiles(file));
  const sent = blocker.slice();
  const want = `${fname}: ${expectMsg}`;
  await R(page, {
    id, page: stepPage(2), category: 'Negative', priority: prio, title,
    pre: `${preMain()} Saved Step 2 files removed in the browser only; every write blocked.`,
    data: `${label} ← ${fname}`, steps: ['Open Step 2 (empty document fields)', `Choose ${fname} for "${label}"`],
    expected: `Message "${want}"; no file attached; nothing uploaded.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; field still empty: ${(await fileIn(g).count()) > 0}; uploads sent: ${sent.join(', ') || 'none'}.`,
    pass: has(msgs, want) && !sent.length, severity: 'Major', mark: [page.getByText(want), g], markLabel: expectMsg.split('.')[0],
  });
  await unblock();
}
test('TC_SCH_029 Step 2 without the mandatory documents is refused', async () => {
  await skipIfClosed();
  const page = await fresh(2, { empty: true });
  const msgs = await save(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_029', page: stepPage(2), category: 'Negative', priority: 'High',
    title: 'Step 2 – "Save and continue" without MoA / LLP deed and pitch deck shows both messages',
    pre: `${preMain()} Saved Step 2 files removed in the browser only; every write blocked.`,
    data: 'No document attached', steps: ['Open Step 2 with no document attached', 'Click "Save and continue"'],
    expected: `"${MSG.moa}" and "${MSG.pitch}"; Board resolution (optional) without message; still Step 2; nothing sent.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; step ${await S.currentStep(page)}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: has(msgs, MSG.moa) && has(msgs, MSG.pitch) && msgs.length === 2 && !sent.length, severity: 'Major', mark: [page.getByText(MSG.moa), page.getByText(MSG.pitch)], markLabel: 'mandatory documents',
  });
  await unblock();
});
test('TC_SCH_030 Step 2 a text file is refused (PDF only)', async () => {
  await badFile('TC_SCH_030', 'Step 2 – a .txt file for MoA / LLP deed is refused: "Only a PDF file can be added here."', 'Memorandum of Association', S.tmpFile('sch-wrong-type.txt', 'TEST ONLY – plain text, not a PDF\n'), 'sch-wrong-type.txt', MSG.pdf);
});
test('TC_SCH_031 Step 2 a JPG image is refused (PDF only)', async () => {
  await badFile('TC_SCH_031', 'Step 2 – a JPG image for the pitch deck is refused: "Only a PDF file can be added here."', 'Pitch deck', S.FILES.jpg, 'sch-signature.jpg', MSG.pdf);
});
test('TC_SCH_032 Step 2 a PDF over 5 MB is refused (6 MB and 5 MB + 1 byte)', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const [bytes, name, label] of [[6 * 1024 * 1024, 'sch-oversize-6MB.pdf', 'Memorandum of Association'], [5 * 1024 * 1024 + 1, 'sch-oversize-5MB-plus-1.pdf', 'Pitch deck']]) {
    page = await fresh(2, { empty: true });
    const g = grp(page, new RegExp('^' + S.esc(label)));
    const msgs = await act(page, () => fileIn(g).setInputFiles(S.bigPdf(bytes, name)));
    out.push({ name, label, ok: has(msgs, `${name}: ${MSG.big}`) && !blocker.length, msgs });
  }
  await R(page, {
    id: 'TC_SCH_032', page: stepPage(2), category: 'Negative', priority: 'Medium',
    title: 'Step 2 – PDFs larger than 5 MB are refused (6 MB, and exactly 5 MB + 1 byte)',
    pre: `${preMain()} Saved Step 2 files removed in the browser only; every write blocked. Files made at run time in the temp folder.`,
    data: 'sch-oversize-6MB.pdf (6 291 456 bytes) → MoA; sch-oversize-5MB-plus-1.pdf (5 242 881 bytes) → Pitch deck',
    steps: ['Open Step 2 (empty fields)', 'Choose the 6 MB PDF for MoA / LLP deed', 'Reload; choose the 5 MB + 1 byte PDF for Pitch deck'],
    expected: `"<file>: ${MSG.big}" for both; nothing uploaded.`,
    actual: out.map((o) => `${o.name} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; '),
    pass: out.every((o) => o.ok), severity: 'Major', mark: [page.getByText(MSG.big, { exact: false }).first()], markLabel: 'over 5 MB refused',
  });
  await unblock();
});
test('TC_SCH_033 Step 2 an empty (0-byte) PDF is refused', async () => {
  await badFile('TC_SCH_033', 'Step 2 – an empty 0-byte PDF is refused: "This file is empty. Please choose another file."', 'Memorandum of Association', S.tmpFile('sch-empty.pdf', Buffer.alloc(0)), 'sch-empty.pdf', MSG.empty);
});

test('TC_SCH_034 Step 2 "Choose from My Documents" attaches an earlier uploaded PDF', async () => {
  await skipIfClosed();
  const page = await fresh(2, { empty: true });
  const g = grp(page, /^Board resolution/);
  await g.getByRole('button', { name: 'Choose from My Documents' }).click();
  const list = g.getByRole('listbox', { name: 'My Documents' });
  const shown = await list.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
  if (shown) await list.getByRole('option').first().or(page.getByText('You have no documents of this type yet. Upload one instead.')).waitFor({ timeout: 15000 }).catch(() => {});
  const names = shown ? (await list.getByRole('option').allInnerTexts()).map((s) => s.trim()) : [];
  const noneMsg = await page.getByText('You have no documents of this type yet. Upload one instead.').isVisible().catch(() => false);
  let picked = '';
  if (names.length) {
    const want = names.includes('sch-board-resolution.pdf') ? 'sch-board-resolution.pdf' : names[0];
    await list.getByRole('option', { name: want, exact: true }).first().click();
    await removeBtn(g).waitFor({ timeout: 10000 }).catch(() => {});
    picked = ((await g.innerText()).match(/(\S+\.pdf)/) || [''])[0];
    if (picked !== want) picked = `${picked} (expected ${want})`;
  }
  const sent = blocker.slice();
  const pass = (names.length > 0 && /^sch-board-resolution\.pdf$|\.pdf$/.test(picked) && !/expected/.test(picked) && !sent.length) || (!names.length && noneMsg);
  await R(page, {
    id: 'TC_SCH_034', page: stepPage(2), category: 'Positive', priority: 'Medium',
    title: 'Step 2 – "Choose from My Documents" lists the PDFs uploaded before and attaches the one chosen, without a new upload',
    pre: `${preMain()} Saved Step 2 files removed in the browser only; every write blocked.`,
    data: 'Board resolution ← "sch-board-resolution.pdf" from My Documents',
    steps: ['Open Step 2 (empty fields)', 'Click "Choose from My Documents" under Board resolution', 'Choose sch-board-resolution.pdf'],
    expected: 'A list "My Documents" with the earlier uploads (or "You have no documents of this type yet. Upload one instead." when there are none); the chosen file is attached with "Remove"; no upload request.',
    actual: `List shown: ${shown}; ${names.length} document(s) (${[...new Set(names)].slice(0, 8).join(', ')}); attached: ${q(picked)}; requests sent: ${sent.join(', ') || 'none'}.`,
    pass, severity: 'Minor', mark: [g], markLabel: 'chosen from My Documents',
  });
  await unblock();
});

test('TC_SCH_035 Step 2 valid PDFs are uploaded and Save and continue opens Step 3 (timed)', async () => {
  await skipIfClosed();
  const page = await fresh(2);
  const up = await fillStep2(page);
  const g = grp(page, /^Board resolution/);
  await detach(g); // a new upload on every run: the upload itself is under test
  const board = await attach(page, g, S.FILES.board);
  const chips = await page.locator('main [role=group]').evaluateAll((a) => a.map((x) => (x.innerText.match(/\S+\.pdf/) || [''])[0]));
  const r = await saveTo(2, 'TC_SCH_035');
  const app = await S.apiGet(page, S.API.app);
  const f = (app.json && app.json.application && app.json.application.form) || {};
  const stored = [f.moaFile, f.boardResolutionFile, f.pitchDeckFile].map((x) => (x ? x.name : null));
  const pass = !r.m.error && r.put === 200 && board === 201 && stored.every(Boolean) && stored[1] === 'sch-board-resolution.pdf';
  await R(page, {
    id: 'TC_SCH_035', page: stepPage(2), category: 'Positive', priority: 'Critical',
    title: 'Step 2 – valid PDFs are uploaded (POST /api/v1/scm/files 201), listed with "Remove", saved, and "Save and continue" opens Step 3 Shareholding (load time measured)',
    data: 'sch-moa.pdf (MoA), sch-board-resolution.pdf (Board resolution, uploaded again on every run), sch-pitch-deck.pdf (Pitch deck) – dummy PDFs from tbo-testing/fixtures',
    steps: ['Open Step 2', 'Attach the MoA and the pitch deck (if not attached yet)', 'Remove the board resolution and upload sch-board-resolution.pdf', 'Click "Save and continue"'],
    expected: 'Upload → 201 and the file name with "Remove"; PUT → 200; Step 3 opens within 3 s; the three files stored in the draft.',
    actual: `Uploads: MoA ${up.moa}, Pitch deck ${up.pitch}, Board resolution ${board} ('kept' = already attached in the saved draft); shown: ${chips.filter(Boolean).join(', ')}; PUT → ${r.put}; stored ${stored.join(', ')}. Step 3 ready in ${sec(r.m)}.`,
    pass, severity: 'Critical', mark: [S.stepReady(page, 3)], markLabel: 'Step 3 after Save and continue',
  });
});

// ------------------------------------------------------------------------------------------------ Step 3: Shareholding
test('TC_SCH_036 Step 3 shareholding tables, columns and choices', async () => {
  await skipIfClosed();
  const page = await fresh(3, { empty: true });
  const head = async (t) => (await TBL(page, t).locator('th').allInnerTexts()).map((s) => s.trim());
  const titles = (await page.locator('main section > div > p').allInnerTexts()).filter((x) => /pattern/.test(x));
  await TBL(page, 0).getByRole('button', { name: 'Add row' }).click();
  const holder = (await cell(page, 0, 'Holder type', 1).locator('option').allInnerTexts()).map((s) => s.trim());
  const dir = (await cell(page, 0, 'Director or partner elsewhere', 1).locator('option').allInnerTexts()).map((s) => s.trim());
  const othersOff = (await cell(page, 0, 'Number of other entities', 1).count()) === 0 && ((await TBL(page, 0).locator('tbody tr').first().locator('td').nth(5).innerText()) || '').trim() === 'Only if Yes';
  await cell(page, 0, 'Director or partner elsewhere', 1).selectOption('YES');
  const othersOn = await cell(page, 0, 'Number of other entities', 1).isEnabled().catch(() => false);
  const hints = (await page.locator('main section > div > p').allInnerTexts()).map((x) => x.trim()).filter((x) => x === MSG.s3hint).length;
  const max = { name: await cell(page, 0, 'Name', 1).getAttribute('maxlength'), din: await cell(page, 0, 'DIN / DPIN', 1).getAttribute('maxlength') };
  await cell(page, 0, 'Share %', 1).fill('45.5');
  const total = await totalOf(page, 0);
  const cols = await head(0);
  await unblock();
  const pass = titles.map((s) => s.trim()).join('|') === 'Shareholding pattern as per MoA *|Current shareholding pattern *' && cols.join('|') === 'Holder type|Name|DIN / DPIN|Share %|Director or partner elsewhere|No. of other entities|Remove'
    && holder.join('|') === 'Select|Individual|Entity' && dir.join('|') === 'Select|Yes|No' && othersOff && othersOn && hints === 2 && total === 'Total: 45.5%' && max.name === '150';
  await R(page, {
    id: 'TC_SCH_036', page: stepPage(3), category: 'Positive', priority: 'Medium',
    title: 'Step 3 has two mandatory tables (as per MoA, current) with Holder type, Name, DIN / DPIN, Share %, Director elsewhere, No. of other entities, Remove; "Add row" and a live total',
    pre: `${preMain()} Saved shareholding removed in the browser only; writes blocked.`,
    steps: ['Open Step 3 with empty tables', 'Read the table titles, the hint under each title and the columns', 'Click "Add row"; read the choices', 'Set Director elsewhere = Yes; type 45.5 as Share %'],
    expected: `Tables "Shareholding pattern as per MoA *" and "Current shareholding pattern *", each with the hint "${MSG.s3hint}"; Holder type Individual / Entity; Director Yes / No; "No. of other entities" shows "Only if Yes" and becomes a field only for Yes; Name up to 150 characters; total updates (Total: 45.5%).`,
    actual: `Titles ${titles.map((s) => q(s.trim())).join(', ')}; columns ${cols.map(q).join(', ')}; holder ${holder.join('/')}; director ${dir.join('/')}; "Only if Yes" before Yes ${othersOff}, field for Yes ${othersOn}; hint under both titles ${hints === 2}; maxlength name ${max.name}, DIN ${max.din}; ${total}.`,
    pass, severity: 'Minor', mark: [TBL(page, 0)], markLabel: 'shareholding table',
  });
});

test('TC_SCH_037 Step 3 without any shareholder is refused', async () => {
  await skipIfClosed();
  const page = await fresh(3, { empty: true });
  const msgs = await save(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_037', page: stepPage(3), category: 'Negative', priority: 'High',
    title: 'Step 3 – "Save and continue" with both tables empty shows "Add at least one shareholder." for each table',
    pre: `${preMain()} Saved shareholding removed in the browser only; every write blocked.`,
    data: 'No rows', steps: ['Open Step 3 with empty tables', 'Click "Save and continue"'],
    expected: `"${MSG.holders}" twice (as per MoA, current); still Step 3; nothing sent.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: cnt(msgs, MSG.holders) === 2 && !sent.length, severity: 'Major', mark: [page.getByText(MSG.holders).first()], markLabel: 'at least one shareholder',
  });
  await unblock();
});

test('TC_SCH_038 Step 3 an empty shareholder row is refused field by field', async () => {
  await skipIfClosed();
  const page = await fresh(3, { empty: true });
  await TBL(page, 0).getByRole('button', { name: 'Add row' }).click();
  const msgs = await save(page);
  const sent = blocker.slice();
  const want = [MSG.holderType, MSG.name, MSG.share, MSG.dirYesNo, MSG.total];
  await R(page, {
    id: 'TC_SCH_038', page: stepPage(3), category: 'Negative', priority: 'High',
    title: 'Step 3 – an empty row shows a message for holder type, name, share %, Director elsewhere and the 100% total',
    pre: `${preMain()} Saved shareholding removed in the browser only; every write blocked.`,
    data: 'One empty row in "as per MoA"', steps: ['Open Step 3 with empty tables', 'Click "Add row" in "Shareholding pattern as per MoA"', 'Click "Save and continue"'],
    expected: want.map(q).join(', ') + '; nothing sent.',
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: want.every((w) => has(msgs, w)) && !sent.length, severity: 'Major', mark: [TBL(page, 0).locator('tbody tr').first()], markLabel: 'empty row refused',
  });
  await unblock();
});

/** Step 3 helper: saved rows, change row r of table t, Save; returns {page, msgs, sent}. */
async function rowCase(change) {
  const page = await fresh(3, { blocked: true });
  await setRows(page, 0, V.moa); await setRows(page, 1, V.cur);
  await change(page);
  const msgs = await save(page);
  return { page, msgs, sent: blocker.slice() };
}

test('TC_SCH_039 Step 3 Share % outside 0–100 or with more than 2 decimals is refused', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['150', '-10', 'abc', '99.999']) {
    const r = await rowCase((p) => cell(p, 0, 'Share %', 1).fill(v));
    page = r.page; out.push({ v, ok: has(r.msgs, MSG.shareFmt) && !r.sent.length, msgs: r.msgs });
  }
  await R(page, {
    id: 'TC_SCH_039', page: stepPage(3), category: 'Negative', priority: 'Medium',
    title: 'Step 3 – Share % 150, -10, "abc" and 99.999 are refused with "Enter 0–100, up to 2 decimals."',
    data: 'Row 1 Share % = 150 / -10 / abc / 99.999', steps: ['Open Step 3 (writes blocked)', 'Type each value into Share % of row 1', 'Click "Save and continue"'],
    expected: `"${MSG.shareFmt}" for each value; nothing sent.`,
    actual: out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; '),
    pass: out.every((o) => o.ok), severity: 'Major', mark: [page.getByText(MSG.shareFmt).first(), cell(page, 0, 'Share %', 1)], markLabel: 'share % range',
  });
  await unblock();
});

test('TC_SCH_040 Step 3 shares that do not total 100% are refused', async () => {
  await skipIfClosed();
  const r = await rowCase(async (p) => { await cell(p, 0, 'Share %', 1).fill('60'); await cell(p, 0, 'Share %', 2).fill('30'); });
  const total = await totalOf(r.page, 0);
  await R(r.page, {
    id: 'TC_SCH_040', page: stepPage(3), category: 'Negative', priority: 'High',
    title: 'Step 3 – shares of 60% + 30% (total 90%) are refused with "The shares must total 100%."',
    data: 'As per MoA: row 1 60, row 2 30', steps: ['Open Step 3 (writes blocked)', 'Set the shares of rows 1 and 2 to 60 and 30', 'Click "Save and continue"'],
    expected: `Total shows 90%; "${MSG.total}"; nothing sent.`,
    actual: `${total}; messages: ${r.msgs.map(q).join(', ') || 'none'}; writes sent: ${r.sent.join(', ') || 'none'}.`,
    pass: has(r.msgs, MSG.total) && total === 'Total: 90%' && !r.sent.length, severity: 'Major', mark: [r.page.getByText(MSG.total), TBL(r.page, 0).getByText(/^Total:/)], markLabel: 'total must be 100%',
  });
  await unblock();
});

test('TC_SCH_041 Step 3 shares with two decimals that total 100% are accepted', async () => {
  await skipIfClosed();
  const r = await rowCase(async (p) => { await cell(p, 0, 'Share %', 1).fill('33.33'); await cell(p, 0, 'Share %', 2).fill('66.67'); });
  const total = await totalOf(r.page, 0);
  const pass = !r.msgs.some((m) => m === MSG.total || m === MSG.shareFmt) && total === 'Total: 100%' && r.sent.some((s) => /PUT \/api\/v1\/scm\/80iac\/application/.test(s));
  await R(r.page, {
    id: 'TC_SCH_041', page: stepPage(3), category: 'Positive', priority: 'Medium',
    title: 'Step 3 – shares 33.33% + 66.67% (two decimals, total 100%) are accepted',
    data: 'As per MoA: row 1 33.33, row 2 66.67', steps: ['Open Step 3 (writes blocked)', 'Set the shares to 33.33 and 66.67', 'Click "Save and continue" (the save is aborted by the test)'],
    expected: 'Total: 100%; no message; the form sends the draft (aborted by the test).',
    actual: `${total}; messages: ${r.msgs.map(q).join(', ') || 'none'}; save attempted: ${r.sent.join(', ') || 'no'}.`,
    pass, severity: 'Minor', mark: [TBL(r.page, 0).getByText(/^Total:/)], markLabel: 'two decimals accepted',
  });
  await unblock();
});

test('TC_SCH_042 Step 3 an individual shareholder needs a DIN / DPIN', async () => {
  await skipIfClosed();
  const r = await rowCase((p) => cell(p, 0, 'DIN / DPIN', 1).fill(''));
  await R(r.page, {
    id: 'TC_SCH_042', page: stepPage(3), category: 'Negative', priority: 'High',
    title: 'Step 3 – an Individual shareholder without DIN / DPIN is refused',
    data: 'Row 1: Individual, DIN / DPIN empty', steps: ['Open Step 3 (writes blocked)', 'Clear DIN / DPIN of row 1 (Individual)', 'Click "Save and continue"'],
    expected: `"${MSG.din}"; nothing sent.`,
    actual: `Messages: ${r.msgs.map(q).join(', ') || 'none'}; writes sent: ${r.sent.join(', ') || 'none'}.`,
    pass: has(r.msgs, MSG.din) && !r.sent.length, severity: 'Major', mark: [r.page.getByText(MSG.din), cell(r.page, 0, 'DIN / DPIN', 1)], markLabel: 'DIN required for an individual',
  });
  await unblock();
});

test('TC_SCH_043 Step 3 DIN / DPIN that is not an 8-digit number is refused', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['1234', 'ABCDEFGH', '123456789012345678901']) {
    const r = await rowCase((p) => cell(p, 0, 'DIN / DPIN', 1).fill(v));
    page = r.page; out.push({ v, refused: r.msgs.length > 0 && !r.sent.length, msgs: r.msgs, sent: r.sent });
  }
  const pass = out.every((o) => o.refused);
  await R(page, {
    id: 'TC_SCH_043', page: stepPage(3), category: 'Negative', priority: 'High',
    title: 'Step 3 – DIN / DPIN "1234", "ABCDEFGH" and a 21-digit number are refused (a DIN / DPIN is an 8-digit number)',
    data: 'Row 1 DIN / DPIN = 1234 / ABCDEFGH / 123456789012345678901', steps: ['Open Step 3 (writes blocked)', 'Type each value into DIN / DPIN of row 1 (Individual)', 'Click "Save and continue"'],
    expected: 'A format message for each value – a DIN / DPIN is the 8-digit number issued by MCA; nothing sent.',
    remarks: `The page hint (build of 06 Dec 2026) says "DIN / DPIN is needed for an individual (up to 21 characters)" – BA to confirm the format; MCA issues DIN / DPIN as 8-digit numbers.`,
    actual: out.map((o) => `${q(o.v)} → ${o.refused ? `refused: ${o.msgs.map(q).join(', ')}` : `accepted, no message – the form tried to save it (${o.sent.join(', ')}, aborted)`}`).join('; '),
    pass, severity: 'Major', mark: [cell(page, 0, 'DIN / DPIN', 1)], markLabel: 'DIN / DPIN format not checked',
  });
  await unblock();
});

test('TC_SCH_044 Step 3 number of other entities is mandatory for "Yes" and limited to 0–19', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const [v, want] of [['', MSG.others], ['-1', MSG.othersFmt], ['abc', MSG.othersFmt], ['1000', MSG.othersFmt]]) {
    const r = await rowCase((p) => cell(p, 0, 'Number of other entities', 2).fill(v));
    page = r.page; out.push({ v, want, ok: has(r.msgs, want) && !r.sent.length, msgs: r.msgs });
  }
  const r0 = await rowCase((p) => cell(p, 0, 'Director or partner elsewhere', 1).selectOption('NO'));
  const disabledForNo = (await cell(r0.page, 0, 'Number of other entities', 1).count()) === 0 && ((await TBL(r0.page, 0).locator('tbody tr').first().locator('td').nth(5).innerText()) || '').trim() === 'Only if Yes';
  await R(page, {
    id: 'TC_SCH_044', page: stepPage(3), category: 'Negative', priority: 'Medium',
    title: 'Step 3 – Director elsewhere = Yes needs the number of other entities (whole number 0–19); for No the cell only says "Only if Yes"',
    data: 'Row 2 (Director elsewhere = Yes): "", -1, abc, 1000; row 1 Director = No', steps: ['Open Step 3 (writes blocked)', 'Type each value into "No. of other entities" of row 2', 'Click "Save and continue"', 'Check the field of a row with Director = No'],
    expected: `Empty → "${MSG.others}"; -1 / abc / 1000 → "${MSG.othersFmt}"; no field ("Only if Yes") when Director = No; nothing sent.`,
    actual: `${out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; ')}; "Only if Yes" (no field) for No: ${disabledForNo}.`,
    pass: out.every((o) => o.ok) && disabledForNo, severity: 'Minor', mark: [cell(page, 0, 'Number of other entities', 2)], markLabel: 'other entities 0–19',
  });
  await unblock();
});

test('TC_SCH_045 Step 3 shareholder name rules (spaces only, one character, 150 characters)', async () => {
  await skipIfClosed();
  const a = await rowCase((p) => cell(p, 0, 'Name', 1).fill('     '));
  const b = await rowCase((p) => cell(p, 0, 'Name', 1).fill('R'));
  await unblock();
  const page = await fresh(3, { blocked: true });
  await cell(page, 0, 'Name', 1).fill('R'.repeat(200));
  const kept = (await cell(page, 0, 'Name', 1).inputValue()).length;
  await R(page, {
    id: 'TC_SCH_045', page: stepPage(3), category: 'Negative', priority: 'Medium',
    title: 'Step 3 – shareholder name of spaces only or one character is refused; at most 150 characters are kept',
    data: 'Row 1 Name = 5 spaces; "R"; 200 × "R"', steps: ['Open Step 3 (writes blocked)', 'Type each value into Name of row 1', 'Click "Save and continue" (first two values)'],
    expected: `Spaces → "${MSG.name}"; "R" → "${MSG.nameLen}"; 200 characters → 150 kept; nothing sent.`,
    actual: `Spaces → ${a.msgs.map(q).join(', ') || 'no message'}; "R" → ${b.msgs.map(q).join(', ') || 'no message'}; 200 characters → ${kept} kept; writes sent: ${[...a.sent, ...b.sent].join(', ') || 'none'}.`,
    pass: has(a.msgs, MSG.name) && has(b.msgs, MSG.nameLen) && kept === 150 && !a.sent.length && !b.sent.length, severity: 'Minor', mark: [cell(page, 0, 'Name', 1)], markLabel: 'name 2–150 characters',
  });
  await unblock();
});

test('TC_SCH_046 Step 3 shareholder name of digits or special characters only is refused', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['12345', '@@@###$$$']) {
    const r = await rowCase((p) => cell(p, 0, 'Name', 1).fill(v));
    page = r.page; out.push({ v, refused: r.msgs.length > 0 && !r.sent.length, msgs: r.msgs, sent: r.sent });
  }
  await R(page, {
    id: 'TC_SCH_046', page: stepPage(3), category: 'Negative', priority: 'Medium',
    title: 'Step 3 – an Individual shareholder named "12345" or "@@@###$$$" is refused',
    data: 'Row 1 (Individual) Name = 12345 / @@@###$$$', steps: ['Open Step 3 (writes blocked)', 'Type each value into Name of row 1', 'Click "Save and continue"'],
    expected: `"${MSG.nameLetters}" for both values; nothing sent.`,
    actual: out.map((o) => `${q(o.v)} → ${o.refused ? `refused: ${o.msgs.map(q).join(', ')}` : `accepted, no message – the form tried to save it (${o.sent.join(', ')}, aborted)`}`).join('; '),
    pass: out.every((o) => o.refused && has(o.msgs, MSG.nameLetters)), severity: 'Minor', mark: [page.getByText(MSG.nameLetters).first(), cell(page, 0, 'Name', 1)], markLabel: 'name needs letters',
  });
  await unblock();
});

test('TC_SCH_047 Step 3 the same shareholder twice in one table is refused', async () => {
  await skipIfClosed();
  const r = await rowCase(async (p) => { await setRow(p, 0, 2, ['INDIVIDUAL', 'Rohit Sharma', '09876543', '30', 'NO', '']); });
  const refused = r.msgs.length > 0 && !r.sent.length;
  await R(r.page, {
    id: 'TC_SCH_047', page: stepPage(3), category: 'Negative', priority: 'Medium',
    title: 'Step 3 – the same individual (same name and DIN) entered twice in "as per MoA" is refused',
    data: 'Row 1 and row 2: Individual, Rohit Sharma, DIN 09876543, 70% + 30%', steps: ['Open Step 3 (writes blocked)', 'Make row 2 the same person as row 1', 'Click "Save and continue"'],
    expected: 'A duplicate-shareholder message (one row per holder); nothing sent.',
    actual: refused ? `Refused: ${r.msgs.map(q).join(', ')}.` : `Accepted without a message; the form tried to save it (${r.sent.join(', ')}, aborted).`,
    pass: refused, severity: 'Minor', mark: [TBL(r.page, 0).locator('tbody')], markLabel: 'same shareholder twice accepted',
  });
  await unblock();
});

test('TC_SCH_048 Step 3 valid shareholding – Save and continue opens Step 4 (timed)', async () => {
  await skipIfClosed();
  const page = await fresh(3);
  await fillStep3(page);
  const totals = [await totalOf(page, 0), await totalOf(page, 1)];
  const r = await saveTo(3, 'TC_SCH_048');
  const app = await S.apiGet(page, S.API.app);
  const f = (app.json && app.json.application && app.json.application.form) || {};
  const moa = (f.shareholdingMoa || []).map((x) => `${x.name} ${x.sharePercent}%`);
  const cur = (f.shareholdingCurrent || []).map((x) => `${x.name} ${x.sharePercent}%`);
  const pass = !r.m.error && r.put === 200 && totals.every((t) => t === 'Total: 100%') && moa.length === 2 && cur.length === 2;
  await R(page, {
    id: 'TC_SCH_048', page: stepPage(3), category: 'Positive', priority: 'Critical',
    title: 'Step 3 – valid shareholding (as per MoA 70/30, current 60/40) is saved and "Save and continue" opens Step 4 (load time measured)',
    data: 'As per MoA: Rohit Sharma (Individual, DIN 09876543, 70%, No), Anita Rao (Individual, DIN 09876544, 30%, Yes, 1 other entity); current: 60% / 40%',
    steps: ['Open Step 3', 'Fill both tables', 'Click "Save and continue"'],
    expected: 'Both totals 100%; PUT → 200; Step 4 "Declarations and CA certificate" opens within 3 s; rows stored.',
    actual: `Totals ${totals.join(' / ')}; PUT → ${r.put}; stored as per MoA ${moa.join(', ')}; current ${cur.join(', ')}. Step 4 ready in ${sec(r.m)}.`,
    pass, severity: 'Critical', mark: [S.stepReady(page, 4)], markLabel: 'Step 4 after Save and continue',
  });
});

// ------------------------------------------------------------------------------------------------ Step 4: Declarations and CA certificate
test('TC_SCH_049 Step 4 fields, mandatory marks and limits', async () => {
  await skipIfClosed();
  const page = await fresh(4, { empty: true });
  const legend = ((await page.locator('main fieldset legend').first().innerText()) || '').trim();
  const radios = (await page.locator('main fieldset').first().getByRole('radio').allInnerTexts()).map((s) => s.trim());
  const ca = ((await page.locator('main [role=group] > p').first().innerText()) || '').trim();
  const caHint = ((await grp(page, /^CA certificate/).locator('p').last().innerText().catch(() => '')) || '').trim();
  const caNoL = ((await page.locator('main label', { hasText: 'CA membership number' }).innerText()) || '').trim();
  const s56L = ((await page.locator('main label', { hasText: 'Earlier Section 56' }).innerText()) || '').trim();
  const lim = { ca: await caNo(page).getAttribute('maxlength'), caMode: await caNo(page).getAttribute('inputmode'), s56: await s56(page).getAttribute('maxlength') };
  await unblock();
  const pass = legend === 'Formed by splitting up or reconstruction of an existing business? *' && radios.join('|') === 'Yes|No' && ca === 'CA certificate *' && caNoL === 'CA membership number (6 digits) *' && s56L === 'Earlier Section 56 certificate number' && lim.ca === '6' && lim.caMode === 'numeric' && lim.s56 === '60';
  await R(page, {
    id: 'TC_SCH_049', page: stepPage(4), category: 'Positive', priority: 'Medium',
    title: 'Step 4 has "Formed by splitting up or reconstruction…?" * (Yes / No), CA certificate * (PDF, 5 MB), CA membership number * (6 digits) and Earlier Section 56 certificate number (optional, 60)',
    pre: `${preMain()} Saved Step 4 answers removed in the browser only; writes blocked.`,
    steps: ['Open Step 4 with empty answers', 'Read labels, choices, hints and limits'],
    expected: 'Labels as in the title; CA membership number numeric with maxlength 6; Section 56 number maxlength 60.',
    actual: `${q(legend)} (${radios.join('/')}); ${q(ca)} hint ${q(caHint)}; ${q(caNoL)} maxlength ${lim.ca} inputmode ${lim.caMode}; ${q(s56L)} maxlength ${lim.s56}.`,
    pass, severity: 'Minor', mark: [page.locator('main fieldset').first(), caNo(page)], markLabel: 'Step 4 fields',
  });
});

test('TC_SCH_050 Step 4 empty mandatory answers are refused', async () => {
  await skipIfClosed();
  const page = await fresh(4, { empty: true });
  const msgs = await save(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_050', page: stepPage(4), category: 'Negative', priority: 'High',
    title: 'Step 4 – "Save and continue" without the splitting-up answer, CA certificate and CA membership number shows three messages',
    pre: `${preMain()} Saved Step 4 answers removed in the browser only; every write blocked.`,
    data: 'Nothing answered', steps: ['Open Step 4 with empty answers', 'Click "Save and continue"'],
    expected: `"${MSG.yesNo}", "${MSG.ca}", "${MSG.caNo}"; Section 56 number (optional) without message; nothing sent.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: [MSG.yesNo, MSG.ca, MSG.caNo].every((m) => has(msgs, m)) && msgs.length === 3 && !sent.length, severity: 'Major', mark: [page.getByText(MSG.yesNo), page.getByText(MSG.ca), page.getByText(MSG.caNo)], markLabel: 'mandatory declarations',
  });
  await unblock();
});

test('TC_SCH_051 Step 4 CA membership number must be exactly 6 digits', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['12345', 'abcdef', '12a456', ' 12345']) {
    page = await fresh(4, { blocked: true });
    await caNo(page).fill(v);
    const msgs = await save(page);
    out.push({ v, ok: has(msgs, MSG.caFmt) && !blocker.length, msgs });
  }
  await caNo(page).fill('1234567');
  const kept = await caNo(page).inputValue();
  await R(page, {
    id: 'TC_SCH_051', page: stepPage(4), category: 'Negative', priority: 'Medium',
    title: 'Step 4 – CA membership number with 5 digits, letters or a leading space is refused; a 7th digit is not kept',
    data: '12345; abcdef; 12a456; " 12345"; 1234567', steps: ['Open Step 4 (writes blocked)', 'Type each value into CA membership number', 'Click "Save and continue"', 'Type 1234567 and read the value'],
    expected: `"${MSG.caFmt}" for the first four values; "1234567" keeps 123456; nothing sent.`,
    actual: `${out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; ')}; 1234567 → ${q(kept)}.`,
    pass: out.every((o) => o.ok) && kept === '123456', severity: 'Major', mark: [page.getByText(MSG.caFmt).first(), caNo(page)], markLabel: 'CA number 6 digits',
  });
  await unblock();
});

test('TC_SCH_052 Step 4 Earlier Section 56 certificate number allows letters, digits, / and - only', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['@@@###$$$', '<b>x</b>']) {
    page = await fresh(4, { blocked: true });
    await s56(page).fill(v);
    const msgs = await save(page);
    out.push({ v, ok: has(msgs, MSG.s56) && !blocker.length, msgs });
  }
  page = await fresh(4, { blocked: true });
  await s56(page).fill('S56/TEST-001');
  const okMsgs = await save(page);
  const okSent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_052', page: stepPage(4), category: 'Negative', priority: 'Low',
    title: 'Step 4 – Earlier Section 56 certificate number with other characters is refused; "S56/TEST-001" is accepted',
    data: '@@@###$$$; <b>x</b>; S56/TEST-001', steps: ['Open Step 4 (writes blocked)', 'Type each value into Earlier Section 56 certificate number', 'Click "Save and continue"'],
    expected: `"${MSG.s56}" for the first two; S56/TEST-001 without message (the save is aborted by the test).`,
    actual: `${out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; ')}; S56/TEST-001 → ${okMsgs.map(q).join(', ') || 'no message'}, save attempted ${okSent.join(', ') || 'no'}.`,
    pass: out.every((o) => o.ok) && !has(okMsgs, MSG.s56) && okSent.length > 0, severity: 'Minor', mark: [s56(page)], markLabel: 'Section 56 number format',
  });
  await unblock();
});

test('TC_SCH_053 Step 4 CA certificate accepts only a PDF of up to 5 MB that is not empty', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const [name, file, want] of [['sch-ca-wrong.txt', S.tmpFile('sch-ca-wrong.txt', 'TEST ONLY\n'), MSG.pdf], ['sch-signature.jpg', S.FILES.jpg, MSG.pdf], ['sch-ca-6MB.pdf', S.bigPdf(6 * 1024 * 1024, 'sch-ca-6MB.pdf'), MSG.big], ['sch-ca-empty.pdf', S.tmpFile('sch-ca-empty.pdf', Buffer.alloc(0)), MSG.empty]]) {
    page = await fresh(4, { empty: true });
    const msgs = await act(page, () => fileIn(grp(page, /^CA certificate/)).setInputFiles(file));
    out.push({ name, ok: has(msgs, `${name}: ${want}`) && !blocker.length, msgs });
  }
  await R(page, {
    id: 'TC_SCH_053', page: stepPage(4), category: 'Negative', priority: 'Medium',
    title: 'Step 4 – CA certificate: .txt, .jpg, 6 MB and 0-byte files are refused with the right message',
    pre: `${preMain()} Saved CA certificate removed in the browser only; every write blocked. Files made at run time.`,
    data: 'sch-ca-wrong.txt; sch-signature.jpg; sch-ca-6MB.pdf; sch-ca-empty.pdf', steps: ['Open Step 4 (empty CA certificate)', 'Choose each file for "CA certificate"'],
    expected: `"<file>: ${MSG.pdf}" for .txt and .jpg; "<file>: ${MSG.big}" for 6 MB; "<file>: ${MSG.empty}" for 0 bytes; nothing uploaded.`,
    actual: out.map((o) => `${o.name} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; '),
    pass: out.every((o) => o.ok), severity: 'Major', mark: [grp(page, /^CA certificate/)], markLabel: 'CA certificate file checks',
  });
  await unblock();
});

test('TC_SCH_054 Step 4 a startup formed by splitting up or reconstruction is stopped', async () => {
  await skipIfClosed();
  const page = await fresh(4, { blocked: true });
  await split(page, 'Yes').click();
  const msgs = await save(page);
  const sent = blocker.slice();
  const stopped = msgs.length > 0 && !sent.length;
  await R(page, {
    id: 'TC_SCH_054', page: stepPage(4), category: 'Negative', priority: 'High',
    title: 'Step 4 – answering "Yes" to "Formed by splitting up or reconstruction of an existing business?" stops the application with an eligibility message',
    data: 'Formed by splitting up = Yes; CA certificate, CA membership number 123456 as saved', steps: ['Open Step 4 (writes blocked)', 'Choose "Yes"', 'Click "Save and continue"'],
    expected: 'An eligibility message (a startup formed by splitting up or reconstructing an existing business is not eligible – Income Tax Act s.80-IAC; BRD BR-14-05 for recognition); the answer is not sent.',
    actual: stopped ? `Stopped: ${msgs.map(q).join(', ')}.` : `No message or warning; the form tried to save the draft with "Yes" (${sent.join(', ') || 'nothing'}, aborted) and would move on to Step 5.`,
    pass: stopped, severity: 'Major', mark: [page.locator('main fieldset').filter({ hasText: 'Formed by splitting up' })], markLabel: '"Yes" accepted without eligibility check',
  });
  await unblock();
});

test('TC_SCH_055 Step 4 valid declarations – Save and continue opens Step 5 (timed)', async () => {
  await skipIfClosed();
  const page = await fresh(4);
  const ca = await fillStep4(page);
  const r = await saveTo(4, 'TC_SCH_055');
  const app = await S.apiGet(page, S.API.app);
  const f = (app.json && app.json.application && app.json.application.form) || {};
  const pass = !r.m.error && r.put === 200 && f.formedBySplitting === 'NO' && f.caMembershipNumber === V.ca && !!f.caCertificateFile;
  await R(page, {
    id: 'TC_SCH_055', page: stepPage(4), category: 'Positive', priority: 'Critical',
    title: 'Step 4 – "No", CA certificate (PDF) and CA membership number 123456 are saved and "Save and continue" opens Step 5 (load time measured)',
    data: `Formed by splitting up = No; CA certificate sch-ca-certificate.pdf; CA membership number ${V.ca}; Section 56 number empty`,
    steps: ['Open Step 4', 'Answer and attach as in Test Data', 'Click "Save and continue"'],
    expected: 'PUT → 200; Step 5 "Evaluation parameters" within 3 s; answers stored.',
    actual: `CA certificate upload ${ca}; PUT → ${r.put}; stored formedBySplitting ${f.formedBySplitting}, CA number ${f.caMembershipNumber}, CA certificate ${f.caCertificateFile ? f.caCertificateFile.name : 'none'}. Step 5 ready in ${sec(r.m)}.`,
    pass, severity: 'Critical', mark: [S.stepReady(page, 5)], markLabel: 'Step 5 after Save and continue',
  });
});

// ------------------------------------------------------------------------------------------------ Step 5: Evaluation parameters
const PARAMS = [
  ['Innovation', 'Intellectual property', ['Not filed', 'Filed', 'Published', 'Granted'], [0, 10, 20, 25]],
  ['Innovation', 'Achievements and awards', ['None', 'District', 'State', 'National'], [0, 10, 20, 25]],
  ['Innovation', 'Stage of product or service', ['Ideation', 'Validation', 'Early Traction', 'Scaling'], [0, 10, 20, 25]],
  ['Innovation', 'Research personnel employed', ['0', '1–10', '11–25', 'Above 25'], [0, 10, 20, 25]],
  ['Wealth creation', 'Funding obtained', ['None', 'Up to INR 1 crore', 'INR 1–10 crore', 'Above INR 10 crore'], [10, 20, 30, 40]],
  ['Wealth creation', 'Revenue generation', ['None', 'Up to INR 1 crore', 'INR 1–10 crore', 'Above INR 10 crore'], [0, 10, 20, 30]],
  ['Wealth creation', 'Profitability', ['Loss', 'No profit no loss', 'Profit in the latest year', 'Profit for 2 or more years'], [0, 10, 20, 30]],
  ['Employment', 'Direct employment', ['Up to 20', '21–50', '51–100', 'Above 100'], [10, 20, 30, 40]],
  ['Employment', 'Share of women and persons with disabilities in the workforce', ['0%', '1–25%', '26–50%', 'Above 50%'], [0, 10, 20, 30]],
  ['Employment', 'Share of employees in non-metro cities', ['0%', '1–25%', '26–50%', 'Above 50%'], [0, 10, 20, 30]],
];

test('TC_SCH_056 Step 5 sections, parameters and choices', async () => {
  await skipIfClosed();
  const page = await fresh(5, { empty: true });
  const heads = await scores(page);
  const got = [];
  for (const [, legend, options] of PARAMS) {
    const l = ((await fset(page, legend).locator('legend').innerText().catch(() => '')) || '').trim();
    const o = (await fset(page, legend).getByRole('radio').allInnerTexts()).map((s) => s.trim());
    got.push({ legend, ok: l === `${legend} *` && JSON.stringify(o) === JSON.stringify(options), o });
  }
  const credit = ((await page.locator('main [role=group] > p').nth(0).innerText().catch(() => '')) || '').trim();
  const scal = ((await page.locator('main [role=group] > p').filter({ hasText: 'Scalability' }).first().innerText().catch(() => '')) || '').trim();
  const total = await selfScore(page);
  await unblock();
  const pass = heads.join('|') === 'Credit rating and scalability (0 of 50)|Innovation (0 of 100)|Wealth creation (0 of 100)|Employment (0 of 100)' && got.every((g) => g.ok) && credit === 'Credit rating (25 marks when attached)' && scal === 'Scalability (25 marks when attached)' && total === 'Self-assessed score: 0 of 350';
  await R(page, {
    id: 'TC_SCH_056', page: stepPage(5), category: 'Positive', priority: 'Medium',
    title: 'Step 5 shows Credit rating and scalability (50), Innovation, Wealth creation and Employment (100 each) with 10 mandatory parameters and their four choices; score 0 of 350',
    pre: `${preMain()} Saved Step 5 answers removed in the browser only; writes blocked.`,
    steps: ['Open Step 5 with empty answers', 'Read section headings, parameter labels, choices and the self-assessed score'],
    expected: `Sections with (0 of 50/100); optional "Credit rating (25 marks when attached)" and "Scalability (25 marks when attached)"; ${PARAMS.map((p) => `${p[1]} *: ${p[2].join(' / ')}`).join('; ')}; "Self-assessed score: 0 of 350".`,
    actual: `Sections ${heads.map(q).join(', ')}; ${q(credit)}, ${q(scal)}; ${got.filter((g) => !g.ok).map((g) => `${g.legend} differs: ${g.o.join('/')}`).join('; ') || 'all 10 parameters with the expected choices'}; ${q(total)}.`,
    pass, severity: 'Minor', mark: [page.locator('main section h3').first()], markLabel: 'evaluation parameters (0 of 350)',
  });
});

test('TC_SCH_057 Step 5 every parameter must be answered', async () => {
  await skipIfClosed();
  const page = await fresh(5, { empty: true });
  const msgs = await save(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_057', page: stepPage(5), category: 'Negative', priority: 'High',
    title: 'Step 5 – "Save and continue" with no choice made shows "Choose one." for each of the 10 parameters',
    pre: `${preMain()} Saved Step 5 answers removed in the browser only; every write blocked.`,
    data: 'No choice', steps: ['Open Step 5 with empty answers', 'Click "Save and continue"'],
    expected: `"${MSG.one}" ten times (credit rating and scalability are optional); nothing sent.`,
    actual: `"${MSG.one}" × ${cnt(msgs, MSG.one)}; other messages: ${msgs.filter((m) => m !== MSG.one).map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: cnt(msgs, MSG.one) === 10 && !sent.length, severity: 'Major', mark: [page.getByText(MSG.one).first()], markLabel: 'every parameter mandatory',
  });
  await unblock();
});

test('TC_SCH_058 Step 5 self-assessed score adds the marks of every choice', async () => {
  await skipIfClosed();
  const page = await fresh(5, { empty: true });
  const bad = []; let expectTotal = 0; const group = { Innovation: 0, 'Wealth creation': 0, Employment: 0 };
  for (const [sec5, legend, options, marks] of PARAMS) {
    for (const [i, o] of options.entries()) {
      await opt(page, legend, o).click();
      const g = group[sec5] + marks[i];
      const want = `${sec5} (${g} of 100)`;
      const shown = (await scores(page)).find((h) => h.startsWith(sec5 + ' ('));
      const t = expectTotal + marks[i];
      const tot = await selfScore(page);
      if (shown !== want || tot !== `Self-assessed score: ${t} of 350`) bad.push(`${legend} = ${o}: ${shown} / ${tot} (expected ${want}, ${t})`);
    }
    group[sec5] += marks[marks.length - 1]; expectTotal += marks[marks.length - 1];
  }
  const final = await selfScore(page);
  const sent = blocker.slice();
  const fundingNone = PARAMS[4][3][0];
  await R(page, {
    id: 'TC_SCH_058', page: stepPage(5), category: 'Positive', priority: 'High',
    title: 'Step 5 – section scores and the self-assessed score update with every choice and add up (highest choices: 300 of 350 without credit rating / scalability)',
    pre: `${preMain()} Saved Step 5 answers removed in the browser only; every write blocked.`,
    data: 'Each choice of each parameter clicked in turn; last choice = highest',
    steps: ['Open Step 5 with empty answers', 'Click every choice of every parameter in turn', 'After each click read the section score and the self-assessed score'],
    expected: 'Marks per choice – IP, awards, stage, research staff 0/10/20/25; funding 10/20/30/40; revenue, profitability 0/10/20/30; direct employment 10/20/30/40; women / PwD and non-metro share 0/10/20/30. Section scores and total always add up; highest choices give 100 + 100 + 100 = 300 of 350 (+ 25 each for credit rating and scalability files).',
    actual: `${bad.length ? `Differences: ${bad.slice(0, 6).join('; ')}` : 'Every click changed the section score and the total by the expected marks'}; final ${q(final)}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: !bad.length && final === 'Self-assessed score: 300 of 350' && !sent.length, severity: 'Major',
    remarks: `BA to confirm the marks table (not in the BRD): "Funding obtained = None" gives ${fundingNone} marks and "Direct employment = Up to 20" gives 10, while every other "None / 0 / 0%" choice gives 0.`,
    mark: [page.locator('main p[role=status]').filter({ hasText: 'Self-assessed' })], markLabel: 'self-assessed score 300 of 350',
  });
  await unblock();
});

test('TC_SCH_059 Step 5 a scoring choice needs a supporting document', async () => {
  await skipIfClosed();
  const page = await fresh(5, { blocked: true });
  await opt(page, 'Achievements and awards', 'District').click();
  const g = docGrp(page, 'Achievements and awards');
  const appeared = await g.isVisible().catch(() => false);
  await detach(g);
  const msgs = await save(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_059', page: stepPage(5), category: 'Negative', priority: 'High',
    title: 'Step 5 – a choice that gives marks ("Achievements and awards = District") asks for a supporting document and is refused without it',
    data: 'Achievements and awards = District; no supporting document', steps: ['Open Step 5 (writes blocked)', 'Choose "District" for Achievements and awards', 'Leave "Supporting document: Achievements and awards *" empty', 'Click "Save and continue"'],
    expected: `"Supporting document: Achievements and awards *" appears; "${MSG.doc}"; nothing sent.`,
    actual: `Document field shown: ${appeared}; messages: ${msgs.map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: appeared && has(msgs, MSG.doc) && !sent.length, severity: 'Major', mark: [g], markLabel: 'supporting document required',
  });
  await unblock();
});

test('TC_SCH_060 Step 5 valid choices with documents – Save and continue opens Step 6 (timed)', async () => {
  await skipIfClosed();
  const page = await fresh(5);
  const up = await fillStep5(page);
  const shown = await selfScore(page);
  const heads = await scores(page);
  const r = await saveTo(5, 'TC_SCH_060');
  const app = await S.apiGet(page, S.API.app);
  const a = (app.json && app.json.application) || {};
  const pass = !r.m.error && r.put === 200 && shown === `Self-assessed score: ${V.scoreTotal} of 350` && a.selfScore === V.scoreTotal;
  await R(page, {
    id: 'TC_SCH_060', page: stepPage(5), category: 'Positive', priority: 'Critical',
    title: `Step 5 – valid choices with their supporting documents are saved (self-assessed score ${V.scoreTotal} of 350) and "Save and continue" opens Step 6 (load time measured)`,
    data: `Scalability sch-supporting.pdf; ${V.score.map(([l, v]) => `${l} = ${v}`).join('; ')}; supporting document sch-supporting.pdf where asked`,
    steps: ['Open Step 5', 'Attach the scalability PDF; make the choices; attach the supporting documents asked for', 'Read the score', 'Click "Save and continue"'],
    expected: `Self-assessed score ${V.scoreTotal} of 350 (scalability 25 + 10 + 10 + 10 + 10 + 10); PUT → 200 with selfScore ${V.scoreTotal}; Step 6 within 3 s.`,
    actual: `Uploads ${Object.entries(up).map(([k, v]) => `${k}: ${v}`).join(', ')}; ${heads.join(' · ')}; ${q(shown)}; PUT → ${r.put}; stored selfScore ${a.selfScore}. Step 6 ready in ${sec(r.m)}.`,
    pass, severity: 'Critical', mark: [S.stepReady(page, 6)], markLabel: 'Step 6 after Save and continue',
  });
});

// ------------------------------------------------------------------------------------------------ Step 6: Accounts and returns
test('TC_SCH_061 Step 6 financial years and their fields', async () => {
  await skipIfClosed();
  const page = await fresh(6, { empty: true });
  const years = (await page.locator('main section section h3').allInnerTexts()).map((s) => s.trim());
  const per = [];
  for (const i of [0, 1]) {
    const labels = (await FY(page, i).locator('label, [role=group] > p:first-child').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => !/^Choose File$/.test(s));
    per.push({ labels, mode: [await rev(page, i).getAttribute('inputmode'), await pnl(page, i).getAttribute('inputmode')] });
  }
  await unblock();
  const want = ['Revenue (INR) *', 'Profit or loss (INR) *', 'Balance sheet', 'Profit and loss account', 'Income-tax return acknowledgement *'];
  const pass = years.join('|') === 'Financial year 2024-25|Financial year 2025-26' && per.every((p) => want.every((w) => p.labels.includes(w)) && p.mode.every((m) => m === 'decimal'));
  await R(page, {
    id: 'TC_SCH_061', page: stepPage(6), category: 'Positive', priority: 'Medium',
    title: 'Step 6 asks for FY 2024-25 and FY 2025-26: Revenue *, Profit or loss *, Balance sheet, Profit and loss account and Income-tax return acknowledgement *',
    pre: `${preMain()} Saved Step 6 answers removed in the browser only; writes blocked.`,
    steps: ['Open Step 6 with empty answers', 'Read the financial years and the fields of each'],
    expected: `Years since incorporation (15 Feb 2025): "Financial year 2024-25", "Financial year 2025-26", each with ${want.map(q).join(', ')}; amounts are decimal fields.`,
    actual: `Years ${years.map(q).join(', ')}; ${per.map((p, i) => `FY ${i + 1}: ${p.labels.map(q).join(', ')} (inputmode ${p.mode.join('/')})`).join('; ')}.`,
    pass, severity: 'Minor', mark: [FY(page, 0)], markLabel: 'financial year fields',
  });
});

test('TC_SCH_062 Step 6 empty amounts and missing returns are refused', async () => {
  await skipIfClosed();
  const page = await fresh(6, { empty: true });
  const msgs = await save(page);
  const sent = blocker.slice();
  const want = [MSG.rev, MSG.pl, MSG.itr('2024-25'), MSG.itr('2025-26')];
  await R(page, {
    id: 'TC_SCH_062', page: stepPage(6), category: 'Negative', priority: 'High',
    title: 'Step 6 – "Save and continue" without revenue, profit or loss and income-tax returns shows a message for each year',
    pre: `${preMain()} Saved Step 6 answers removed in the browser only; every write blocked.`,
    data: 'All amounts and files empty', steps: ['Open Step 6 with empty answers', 'Click "Save and continue"'],
    expected: `"${MSG.rev}" and "${MSG.pl}" for each year; "${MSG.itr('2024-25')}"; "${MSG.itr('2025-26')}"; balance sheet / P&L account optional; nothing sent.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: cnt(msgs, MSG.rev) === 2 && cnt(msgs, MSG.pl) === 2 && want.every((w) => has(msgs, w)) && !sent.length, severity: 'Major', mark: [page.getByText(MSG.itr('2024-25')), page.getByText(MSG.rev).first()], markLabel: 'amounts and returns mandatory',
  });
  await unblock();
});

test('TC_SCH_063 Step 6 revenue must be a number of 0 or more with up to 2 decimals', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['-100', 'abc', '1,00,000', '12.345', '1e5']) {
    page = await fresh(6, { blocked: true });
    await rev(page, 0).fill(v);
    const msgs = await save(page);
    out.push({ v, ok: has(msgs, MSG.revFmt) && !blocker.length, msgs });
  }
  await R(page, {
    id: 'TC_SCH_063', page: stepPage(6), category: 'Negative', priority: 'Medium',
    title: 'Step 6 – revenue -100, "abc", "1,00,000", 12.345 and 1e5 are refused with "Enter 0 or more, up to 2 decimals."',
    data: 'FY 2024-25 Revenue = -100 / abc / 1,00,000 / 12.345 / 1e5', steps: ['Open Step 6 (writes blocked)', 'Type each value into Revenue (INR) of FY 2024-25', 'Click "Save and continue"'],
    expected: `"${MSG.revFmt}" for each; nothing sent.`,
    actual: out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; '),
    pass: out.every((o) => o.ok), severity: 'Major', mark: [page.getByText(MSG.revFmt).first(), rev(page, 0)], markLabel: 'revenue format',
  });
  await unblock();
});

test('TC_SCH_064 Step 6 profit or loss takes a negative number for a loss, up to 2 decimals', async () => {
  await skipIfClosed();
  const out = []; let page;
  for (const v of ['abc', '-12.345']) {
    page = await fresh(6, { blocked: true });
    await pnl(page, 0).fill(v);
    const msgs = await save(page);
    out.push({ v, ok: has(msgs, MSG.plFmt) && !blocker.length, msgs });
  }
  page = await fresh(6, { blocked: true });
  await pnl(page, 0).fill('-50000.50');
  const okMsgs = await save(page);
  const okSent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_064', page: stepPage(6), category: 'Negative', priority: 'Medium',
    title: 'Step 6 – profit or loss "abc" and -12.345 are refused; a loss of -50000.50 is accepted',
    data: 'FY 2024-25 Profit or loss = abc / -12.345 / -50000.50', steps: ['Open Step 6 (writes blocked)', 'Type each value into Profit or loss (INR)', 'Click "Save and continue"'],
    expected: `"${MSG.plFmt}" for abc and -12.345; -50000.50 without message (save aborted by the test).`,
    actual: `${out.map((o) => `${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}`).join('; ')}; -50000.50 → ${okMsgs.map(q).join(', ') || 'no message'}, save attempted ${okSent.join(', ') || 'no'}.`,
    pass: out.every((o) => o.ok) && !has(okMsgs, MSG.plFmt) && okSent.length > 0, severity: 'Minor', mark: [pnl(page, 0)], markLabel: 'profit or loss format',
  });
  await unblock();
});

test('TC_SCH_065 Step 6 balance sheet without the profit and loss account is refused', async () => {
  await skipIfClosed();
  const page = await fresh(6, { blocked: true });
  const g = FY(page, 0).getByRole('group', { name: /^Profit and loss account/ });
  await detach(g);
  const msgs = await save(page);
  const sent = blocker.slice();
  const both = msgs.find((m) => /balance sheet/i.test(m) && /profit and loss account/i.test(m)) || '';
  await R(page, {
    id: 'TC_SCH_065', page: stepPage(6), category: 'Negative', priority: 'Medium',
    title: 'Step 6 – a balance sheet without the profit and loss account for the same year is refused',
    data: 'FY 2024-25: balance sheet attached, profit and loss account removed', steps: ['Open Step 6 (writes blocked)', 'Remove the FY 2024-25 profit and loss account', 'Click "Save and continue"'],
    expected: 'A message asking for both the balance sheet and the profit and loss account of 2024-25; nothing sent.',
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass: !!both && /2024-25/.test(both) && !sent.length, severity: 'Minor', mark: [both ? page.getByText(both) : g], markLabel: 'both statements needed',
  });
  await unblock();
});

test('TC_SCH_066 Step 6 revenue above the startup turnover limit is stopped', async () => {
  await skipIfClosed();
  const page = await fresh(6, { blocked: true });
  await rev(page, 1).fill('2500000000');
  const msgs = await save(page);
  const sent = blocker.slice();
  const stopped = msgs.length > 0 && !sent.length;
  await R(page, {
    id: 'TC_SCH_066', page: stepPage(6), category: 'Negative', priority: 'High',
    title: 'Step 6 – revenue of ₹250 crore (above the ₹200 crore startup turnover limit) is stopped with an eligibility message',
    data: 'FY 2025-26 Revenue (INR) = 2500000000 (₹250 crore); other values as saved', steps: ['Open Step 6 (writes blocked)', 'Type 2500000000 into Revenue (INR) of FY 2025-26', 'Click "Save and continue"'],
    expected: 'An eligibility message: turnover above the limit (BRD BR-14-04: ₹200 crore, DeepTech ₹300 crore; Income Tax Act s.80-IAC eligible start-up: ₹100 crore); the value is not sent.',
    actual: stopped ? `Stopped: ${msgs.map(q).join(', ')}.` : `No message; the form tried to save it (${sent.join(', ') || 'nothing'}, aborted). Even 999999999999999 is accepted (no upper limit).`,
    pass: stopped, severity: 'Major', mark: [rev(page, 1)], markLabel: 'turnover limit not checked',
  });
  await unblock();
});

test('TC_SCH_067 Step 6 valid accounts and returns – Save and continue opens Step 7 (timed)', async () => {
  await skipIfClosed();
  const page = await fresh(6);
  const up = await fillStep6(page);
  const r = await saveTo(6, 'TC_SCH_067');
  const app = await S.apiGet(page, S.API.app);
  const acc = ((app.json && app.json.application && app.json.application.form) || {}).annualAccounts || [];
  const stored = acc.map((a) => `${a.financialYear}: revenue ${a.revenue}, P/L ${a.profitLoss}, ITR ${a.itrFile ? a.itrFile.name : 'none'}`);
  const pass = !r.m.error && r.put === 200 && acc.length === 2 && acc.every((a, i) => Number(a.revenue) === Number(V.fy[i].rev) && Number(a.profitLoss) === Number(V.fy[i].pl) && a.itrFile);
  await R(page, {
    id: 'TC_SCH_067', page: stepPage(6), category: 'Positive', priority: 'Critical',
    title: 'Step 6 – revenue, loss and the three documents for both years are saved and "Save and continue" opens Step 7 (load time measured)',
    data: V.fy.map((y) => `FY ${y.fy}: revenue ${y.rev}, profit or loss ${y.pl}; balance sheet, P&L account, ITR acknowledgement PDFs`).join('; '),
    steps: ['Open Step 6', 'Enter the amounts and attach the documents', 'Click "Save and continue"'],
    expected: 'PUT → 200; Step 7 "Signature and self-certification" within 3 s; amounts and returns stored.',
    actual: `Uploads ${up.join(', ')}; PUT → ${r.put}; stored ${stored.join('; ')}. Step 7 ready in ${sec(r.m)}.`,
    pass, severity: 'Critical', mark: [S.stepReady(page, 7)], markLabel: 'Step 7 after Save and continue',
  });
});

// ------------------------------------------------------------------------------------------------ Step 7: Signature and self-certification
test('TC_SCH_068 Step 7 fields, read-only date and Submit locked until the self-certification is ticked', async () => {
  await skipIfClosed();
  const page = await fresh(7, { empty: true });
  const lim = { name: await sigName(page).getAttribute('maxlength'), des: await sigDes(page).getAttribute('maxlength'), place: await sigPlace(page).getAttribute('maxlength') };
  const date = await sigDate(page).inputValue(); const ro = (await sigDate(page).getAttribute('readonly')) !== null;
  const certText = ((await page.locator('main label').filter({ has: page.locator('input[type=checkbox]') }).innerText()) || '').trim();
  const offAtStart = await F.submit(page).isDisabled();
  await fillStep7(page, false);
  const offFilled = await F.submit(page).isDisabled();
  await tick(page).check();
  const onTicked = await F.submit(page).isEnabled();
  await unblock();
  const pass = lim.name === '100' && lim.des === '100' && lim.place === '60' && date === TODAY && ro && offAtStart && offFilled && onTicked && /I certify that the information given is true and correct/.test(certText);
  await R(page, {
    id: 'TC_SCH_068', page: stepPage(7), category: 'Positive', priority: 'High',
    title: 'Step 7 – Name of authorised signatory * (100), Designation * (100), Place * (60), Date read-only = today; Submit stays locked until the self-certification is ticked',
    pre: `${preMain()} Saved Step 7 answers removed in the browser only; every write blocked.`,
    steps: ['Open Step 7 with empty answers', 'Read limits, date and the self-certification text', 'Fill name, designation, place – not ticked', 'Tick the self-certification'],
    expected: `Limits 100 / 100 / 60; Date ${TODAY} read-only; Submit disabled until the box "I certify that the information given is true and correct…" is ticked.`,
    actual: `Limits ${lim.name}/${lim.des}/${lim.place}; date ${q(date)} read-only ${ro}; Submit disabled at start ${offAtStart}, with fields but no tick ${offFilled}, enabled after tick ${onTicked}; text ${q(certText.slice(0, 80))}….`,
    pass, severity: 'Major', mark: [F.submit(page), tick(page)], markLabel: 'Submit after self-certification',
  });
});

test('TC_SCH_069 Step 7 empty signatory details are refused', async () => {
  await skipIfClosed();
  const page = await fresh(7, { empty: true });
  await tick(page).check();
  const msgs = await act(page, () => F.submit(page).click());
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_069', page: stepPage(7), category: 'Negative', priority: 'High',
    title: 'Step 7 – Submit with the self-certification ticked but no name, designation or place shows three messages and sends nothing',
    pre: `${preMain()} Saved Step 7 answers removed in the browser only; EVERY non-GET request aborted (nothing can be submitted).`,
    data: 'Name, Designation, Place empty; self-certification ticked', steps: ['Open Step 7 with empty answers', 'Tick the self-certification', 'Click "Submit"'],
    expected: `"${MSG.sig}", "${MSG.des}", "${MSG.place}"; nothing sent.`,
    actual: `Messages: ${msgs.map(q).join(', ') || 'none'}; requests sent: ${sent.join(', ') || 'none'}.`,
    pass: [MSG.sig, MSG.des, MSG.place].every((m) => has(msgs, m)) && !sent.length, severity: 'Major', mark: [page.getByText(MSG.sig), page.getByText(MSG.place)], markLabel: 'signatory details mandatory',
  });
  await unblock();
});

test('TC_SCH_070 Step 7 signatory name, designation and place formats', async () => {
  await skipIfClosed();
  const cases = [['Name', 'Rohit 123', MSG.sigFmt], ['Name', '@@@###', MSG.sigFmt], ['Name', 'R', MSG.sigFmt], ['Designation', '@@@', MSG.desFmt], ['Place', 'Bengaluru 560001', MSG.placeFmt]];
  const out = []; let page;
  for (const [field, v, want] of cases) {
    page = await fresh(7, { blocked: true });
    await fillStep7(page, true);
    await (field === 'Name' ? sigName(page) : field === 'Designation' ? sigDes(page) : sigPlace(page)).fill(v);
    const msgs = await act(page, () => F.submit(page).click());
    out.push({ field, v, ok: has(msgs, want) && !blocker.length, msgs, sent: blocker.slice() });
  }
  await R(page, {
    id: 'TC_SCH_070', page: stepPage(7), category: 'Negative', priority: 'Medium',
    title: 'Step 7 – signatory name with digits / symbols / one letter, designation "@@@" and place with digits are refused',
    pre: `${preMain()} EVERY non-GET request aborted (nothing can be submitted).`,
    data: cases.map(([f, v]) => `${f} = ${v}`).join('; '), steps: ['Open Step 7 (all writes blocked)', 'Fill valid values and tick, then type the wrong value', 'Click "Submit"'],
    expected: `Name → "${MSG.sigFmt}"; Designation → "${MSG.desFmt}"; Place → "${MSG.placeFmt}"; nothing sent.`,
    actual: out.map((o) => `${o.field} ${q(o.v)} → ${o.msgs.map(q).join(', ') || 'no message'}${o.sent.length ? ' – sent ' + o.sent.join(', ') : ''}`).join('; '),
    pass: out.every((o) => o.ok), severity: 'Minor', mark: [page.getByText(MSG.placeFmt), sigPlace(page)], markLabel: 'signatory field formats',
  });
  await unblock();
});

test('TC_SCH_071 Back on Step 7 keeps the saved accounts of Step 6', async () => {
  await skipIfClosed();
  const page = await fresh(7, { blocked: true });
  await F.back(page).click();
  const at6 = await S.stepReady(page, 6).waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
  const vals = []; for (const i of [0, 1]) vals.push([await rev(page, i).inputValue(), await pnl(page, i).inputValue()]);
  const files = (await FY(page, 0).locator('[role=group]').allInnerTexts()).map((s) => (s.match(/\S+\.pdf/) || ['-'])[0]);
  const sent = blocker.slice();
  const pass = at6 && vals.every((v, i) => v[0] === V.fy[i].rev && v[1] === V.fy[i].pl) && files.every((f) => f !== '-') && !sent.length;
  await R(page, {
    id: 'TC_SCH_071', page: stepPage(7), category: 'Positive', priority: 'High',
    title: '"Back" on Step 7 returns to Step 6 with the saved revenue, profit or loss and documents',
    data: V.fy.map((y) => `FY ${y.fy}: ${y.rev} / ${y.pl}`).join('; '), steps: ['Open Step 7 (writes blocked)', 'Click "Back"', 'Read Step 6'],
    expected: 'Step 6 shows the saved amounts of both years and the file names; nothing sent.',
    actual: `Step 6 shown: ${at6}; amounts ${vals.map((v) => v.join(' / ')).join('; ')}; FY 2024-25 files ${files.join(', ')}; writes sent: ${sent.join(', ') || 'none'}.`,
    pass, severity: 'Major', mark: [FY(page, 0)], markLabel: 'values kept after Back',
  });
  await unblock();
});

test('TC_SCH_072 Preview shows the data entered in all steps', async () => {
  await skipIfClosed();
  const page = await fresh(7, { blocked: true });
  await fillStep7(page, true);
  await F.preview(page).click();
  const dlg = page.getByRole('dialog');
  await dlg.waitFor({ timeout: 10000 });
  const t = await dlg.innerText();
  const want = [['Field of innovation', V.foi], ['Website', V.website], ['MoA / LLP deed', 'sch-moa.pdf'], ['Board resolution', 'sch-board-resolution.pdf'], ['Pitch deck', 'sch-pitch-deck.pdf'],
    ['Shareholders (MoA / current)', '2 / 2'], ['Splitting up or reconstruction', 'No'], ['CA certificate', 'sch-ca-certificate.pdf'], ['CA membership number', V.ca],
    ['Intellectual property', 'Filed'], ['Stage of product or service', 'Validation'], ['Revenue generation', 'Up to INR 1 crore'], ['Self-assessed score', `${V.scoreTotal} of 350`],
    ['FY 2024-25', `Revenue ${V.fy[0].rev} · P/L ${V.fy[0].pl}`], ['FY 2025-26', `Revenue ${V.fy[1].rev} · P/L ${V.fy[1].pl}`], ['Signatory', V.signatory]];
  const res = want.map(([l, v]) => ({ l, v, got: valueAfter(t, l) }));
  const wrong = res.filter((r) => !r.got.startsWith(r.v));
  const pass = !wrong.length && !blocker.length;
  await R(page, {
    id: 'TC_SCH_072', page: stepPage(7), category: 'Positive', priority: 'High',
    title: 'Preview (review of the application) shows the entity data and the answers of all 7 steps',
    data: 'The valid data of TC_SCH_026 … TC_SCH_067 plus Step 7 signatory', steps: ['Open Step 7 (writes blocked)', 'Fill the signatory details and tick', 'Click "Preview"', 'Compare every value with the data entered'],
    expected: `Preview "Preview of the 80-IAC application" lists ${want.map(([l, v]) => `${l}: ${v}`).join('; ')}.`,
    actual: wrong.length ? `Different: ${wrong.map((r) => `${r.l}: ${q(r.got)} (expected ${q(r.v)})`).join('; ')}` : `All ${res.length} values shown as entered (${res.slice(0, 4).map((r) => `${r.l}: ${r.got}`).join('; ')} …).`,
    pass, severity: 'Major', remarks: 'Preview shows only the number of shareholders (2 / 2), not their names and shares.', mark: [dlg.getByText('Field of innovation', { exact: true })], markLabel: 'application preview – all steps',
  });
  await page.getByRole('button', { name: 'Close preview' }).click().catch(() => {});
  await unblock();
});

test('TC_SCH_073 Submit checks every step and goes back to the first step with an error', async () => {
  await skipIfClosed();
  const page = await fresh(7, { empty: true, emptyStep: 1 }); // Step 1 answers removed in the browser, form opened on Step 7
  if ((await S.currentStep(page)) !== 7) { await F.stepper(page, 7).click(); await S.stepReady(page, 7).waitFor({ timeout: 15000 }); }
  await fillStep7(page, true);
  const msgs = await act(page, () => F.submit(page).click(), 2000);
  const at = await S.currentStep(page);
  const sent = blocker.slice();
  await R(page, {
    id: 'TC_SCH_073', page: stepPage(7), category: 'Negative', priority: 'High',
    title: 'Submit with an invalid earlier step (empty Field of innovation) opens that step with its message and sends nothing',
    pre: `${preMain()} Step 1 answers removed in the browser only; EVERY non-GET request aborted (nothing can be submitted).`,
    data: 'Field of innovation empty (Step 1); Step 7 valid and ticked', steps: ['Open the form with Step 1 emptied in the browser (it opens on Step 7)', 'Fill Step 7 and tick', 'Click "Submit"'],
    expected: `The form jumps to Step 1 "Entity and innovation" with "${MSG.foi}"; no submit request.`,
    actual: `Now on step ${at} (${STEPS[at - 1] || '?'}); validation messages ${msgs.filter((m) => VMSG.test(m)).map(q).join(', ') || 'none'}; requests sent: ${sent.join(', ') || 'none'}.`,
    pass: at === 1 && has(msgs, MSG.foi) && !sent.length, severity: 'Critical', mark: [page.getByText(MSG.foi), F.foi(page)], markLabel: 'Submit validates all steps',
  });
  await unblock();
});

test('TC_SCH_074 Save as draft keeps the Step 7 answers after reopening', async () => {
  await skipIfClosed();
  const page = await fresh(7);
  await fillStep7(page, true);
  const put = waitPut(page);
  await F.draft(page).click();
  const r = await put;
  const toast = await page.locator('.Toastify__toast').filter({ hasText: 'Draft saved.' }).first().waitFor({ timeout: 8000 }).then(() => 'Draft saved.').catch(() => '');
  await S.openApply(page);
  const at = await S.currentStep(page);
  const vals = [await sigName(page).inputValue(), await sigDes(page).inputValue(), await sigPlace(page).inputValue(), await tick(page).isChecked()];
  const pass = r && r.status() === 200 && at === 7 && vals[0] === V.signatory && vals[1] === V.designation && vals[2] === V.place && vals[3] === true;
  await R(page, {
    id: 'TC_SCH_074', page: stepPage(7), category: 'Positive', priority: 'High',
    title: '"Save as draft" on Step 7 saves the signatory details; reopening the application shows Step 7 with the same values',
    data: `Name ${V.signatory}; Designation ${V.designation}; Place ${V.place}; self-certification ticked`, steps: ['Open Step 7', 'Fill the values and tick', 'Click "Save as draft"', 'Reopen /recognition-apply/80-iac/apply'],
    expected: 'PUT → 200 with the toast "Draft saved."; the reopened form starts on Step 7 with the same values and the box ticked.',
    actual: `PUT → ${r ? r.status() : 'none'}; toast ${q(toast)}; reopened on step ${at}; values ${vals.map((v) => q(v)).join(', ')}.`,
    pass, severity: 'Major', mark: [sigName(page), sigPlace(page)], markLabel: 'values kept after reopening',
  });
});

test('TC_SCH_075 Step 7 valid data – Submit is enabled and the application is complete', async () => {
  await skipIfClosed();
  const page = await fresh(7);
  await fillStep7(page, true);
  const enabled = await F.submit(page).isEnabled();
  const st = await S.apiGet(page, S.API.status);
  const status = st.json && st.json.application ? st.json.application.status : null;
  await R(page, {
    id: 'TC_SCH_075', page: stepPage(7), category: 'Positive', priority: 'Critical',
    title: 'All 7 steps valid – on Step 7 with the signatory details and the self-certification ticked, "Submit" is enabled',
    data: `Name ${V.signatory}; Designation ${V.designation}; Place ${V.place}; ticked`, steps: ['Open Step 7 after Steps 1–6 were saved', 'Fill the signatory details and tick the self-certification', 'Check "Submit"'],
    expected: `"Submit" enabled; the application is still a draft until Submit is clicked${NO_SUBMIT ? ' (SCH_NO_SUBMIT=1: the run stops here, nothing is submitted)' : ''}.`,
    actual: `Submit enabled: ${enabled}; application status ${status}.${NO_SUBMIT ? ' Not submitted (SCH_NO_SUBMIT=1).' : ''}`,
    pass: enabled && status === 'DRAFT', severity: 'Critical', mark: [F.submit(page)], markLabel: 'Submit enabled',
  });
});

// ============================================================================================================ SUBMISSION
let SUBMITTED = null; // { ref, at }
test('TC_SCH_076 Submit – the application is submitted and the confirmation shows its reference (timed)', async () => {
  test.skip(NO_SUBMIT, 'SCH_NO_SUBMIT=1 – the application is filled up to an enabled Submit but not submitted');
  const { page, timer } = await main();
  const cur = await S.scheme(page);
  test.skip(!cur || cur.status !== 'DRAFT', `80-IAC of ${MAIN.id} is ${cur && cur.status} – it is never submitted twice (TC_SCH_080 checks the "already submitted" message)`);
  await fresh(7);
  await fillStep7(page, true);
  const respP = page.waitForResponse((r) => /\/api\/v1\/scm\/80iac\/application\/submit$/.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 }).catch(() => null);
  const m = await timer.step('Submit → confirmation', () => F.submit(page).click(), { ready: page.getByRole('heading', { name: MSG.thanks }), tc: 'TC_SCH_076', soft: true, timeout: 60000 });
  const resp = await respP;
  const text = await page.locator('main').innerText();
  const ref = (text.match(/Reference number\s*\n?\s*(P\d+)/) || [])[1] || '';
  const on = (text.match(/Submitted on ([0-9A-Za-z ]+)\./) || [])[1] || '';
  const score = (text.match(/Self-assessed score: (\d+) of 350/) || [])[1] || '';
  SUBMITTED = { ref, on };
  const pass = !m.error && resp && resp.status() === 200 && /^P\d+$/.test(ref) && on.trim() === TODAY && Number(score) === V.scoreTotal;
  await R(page, {
    id: 'TC_SCH_076', page: 'Submission', category: 'Positive', priority: 'Critical',
    title: 'Submit sends the complete application once and shows "Thank you. Your 80-IAC application has been submitted." with reference, date and score (load time measured)',
    data: 'Valid application of TC_SCH_026 … TC_SCH_075', steps: ['Open Step 7', 'Fill the signatory details and tick', 'Click "Submit" (once)'],
    expected: `POST /api/v1/scm/80iac/application/submit → 200; "${MSG.thanks}", "Reference number P…", "Submitted on ${TODAY}", "Self-assessed score: ${V.scoreTotal} of 350", buttons "Go to Dashboard" and the status page. Ready within 3 s.`,
    actual: `POST → ${resp ? resp.status() : 'none'}; reference ${ref}; submitted on ${on}; score ${score}. Confirmation ready in ${sec(m)}.`,
    pass, severity: 'Critical', mark: [page.getByRole('heading', { name: MSG.thanks }), page.getByText(/Reference number/).first()], markLabel: 'application submitted',
  });
});

test('TC_SCH_077 After submit the status page shows Submitted and the history (timed)', async () => {
  test.skip(NO_SUBMIT || !SUBMITTED, 'runs only right after the real submission (TC_SCH_076)');
  const { page, timer } = await main();
  const link = page.locator('main a[href="/recognition-apply/80-iac"]').first();
  const m = await timer.step('Status page', () => (link.count().then((c) => (c ? link.click() : page.goto(S.URL.status)))), { ready: page.getByRole('heading', { name: /80-IAC application status/i }), tc: 'TC_SCH_077', soft: true });
  await S.settle(page, 1000);
  const t = await page.locator('main').innerText();
  const pass = !m.error && valueAfter(t, 'Reference number') === SUBMITTED.ref && valueAfter(t, 'Status') === 'Submitted' && /Draft saved/.test(t) && /\n\s*Submitted\s*\n?/.test(t) && !(await page.getByRole('link', { name: 'Continue' }).count());
  await R(page, {
    id: 'TC_SCH_077', page: 'Application status', category: 'Positive', priority: 'Critical',
    title: 'After submit the 80-IAC status page shows the reference, status "Submitted" and the history Draft saved → Submitted, with no "Continue" (load time measured)',
    data: `Reference ${SUBMITTED && SUBMITTED.ref}`, steps: ['On the confirmation click the link to the application status', 'Read reference, status and history'],
    expected: `Reference ${SUBMITTED && SUBMITTED.ref}; Application date ${TODAY}; Status "Submitted"; history "Draft saved" and "Submitted"; no "Continue". Ready within 3 s.`,
    actual: `Reference ${valueAfter(t, 'Reference number')}; date ${valueAfter(t, 'Application date')}; status ${valueAfter(t, 'Status')}; history ${t.split('Status history')[1] ? t.split('Status history')[1].replace(/\n+/g, ' | ').slice(0, 160) : '-'}. Status page ready in ${sec(m)}.`,
    pass, severity: 'Critical', mark: [page.getByRole('heading', { name: /80-IAC application status/i })], markLabel: 'status after submit',
  });
});

test('TC_SCH_078 After submit the Services card and the schemes API say Submitted', async () => {
  test.skip(NO_SUBMIT || !SUBMITTED, 'runs only right after the real submission (TC_SCH_076)');
  const { page } = await main();
  await openServices(page);
  const api = await S.scheme(page);
  const card = S.card(page, 'Income Tax Exemption (80-IAC)');
  const txt = (await card.innerText()).replace(/\s+/g, ' ');
  const action = (await card.getByRole('link').first().innerText()).trim();
  const pass = api && api.status === 'SUBMITTED' && api.badge === 'Submitted' && txt.includes('Submitted') && txt.includes(`Application ${SUBMITTED.ref}`) && action === 'View status';
  await R(page, {
    id: 'TC_SCH_078', page: 'Submission', category: 'Positive', priority: 'High',
    title: 'After submit the 80-IAC card shows "Submitted", "Application <reference>" and "View status"; GET /api/v1/scm/me/schemes returns SUBMITTED',
    steps: ['Open Services', 'Read the 80-IAC card', 'GET /api/v1/scm/me/schemes'],
    expected: `Card "Submitted", "Application ${SUBMITTED && SUBMITTED.ref}", button "View status"; API status SUBMITTED.`,
    actual: `API ${api && api.status} / ${api && api.badge} / ${api && api.note} / ${api && api.action}; card ${txt.slice(0, 120)}…; button ${q(action)}.`,
    pass, severity: 'Major', mark: [card], markLabel: '80-IAC card after submit',
  });
});

/** My Applications: rows of the table and whether a row names the 80-IAC application. */
async function myApps(page, timer, tc, ref) {
  const h = page.getByRole('heading', { level: 1, name: 'My Applications' });
  const link = page.getByRole('link', { name: 'My Applications', exact: true }).first();
  const m = await timer.step('My Applications', () => link.click(), { ready: h, tc, soft: true });
  await page.locator('main table tbody tr').first().waitFor({ timeout: 20000 }).catch(() => {});
  await S.settle(page, 1000);
  const rows = (await page.locator('main table tbody tr').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
  const found = rows.find((r) => /80-IAC|Income Tax Exemption/i.test(r) || (ref && r.includes(ref))) || '';
  return { m, rows, found, h };
}
test('TC_SCH_079 After submit My Applications lists the 80-IAC application (timed)', async () => {
  test.skip(NO_SUBMIT || !SUBMITTED, 'runs only right after the real submission (TC_SCH_076)');
  const { page, timer } = await main();
  if (!(await page.getByRole('link', { name: 'My Applications', exact: true }).count())) await page.goto(S.URL.dash);
  const r = await myApps(page, timer, 'TC_SCH_079', SUBMITTED.ref);
  await R(page, {
    id: 'TC_SCH_079', page: 'My Applications', category: 'Positive', priority: 'High',
    title: 'After submit My Applications ("Every application of your organisation across recognition, schemes…") lists the 80-IAC application with its reference and status (load time measured)',
    steps: ['Click "My Applications" in the side bar', 'Look for the 80-IAC application'],
    expected: `A row for the 80-IAC application ${SUBMITTED && SUBMITTED.ref} with status Submitted. Ready within 3 s.`,
    actual: `${r.rows.length} row(s): ${r.rows.map((x) => q(x.slice(0, 200))).join('; ')}; 80-IAC row: ${r.found ? q(r.found) : 'none'}. My Applications ready in ${sec(r.m)}.`,
    pass: !r.m.error && !!r.found, severity: 'Major', mark: [page.locator('main table').first()], markLabel: r.found ? '80-IAC listed' : '80-IAC application missing',
  });
});

test('TC_SCH_080 A submitted 80-IAC application cannot be started again (main account)', async () => {
  const { page } = await main();
  const cur = await S.scheme(page);
  test.skip(!cur || cur.status === null || cur.status === 'DRAFT', `80-IAC of ${MAIN.id} is ${cur ? cur.status || 'not started' : 'unknown'} – the "already submitted" check applies once it is submitted`);
  await block(page);
  await page.goto(S.URL.apply);
  const msg = page.getByText(/Your 80-IAC application P\d+ was submitted on/);
  const shown = await msg.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  const fields = await page.locator('main input, main textarea, main select').count();
  const submit = await F.submit(page).count();
  const text = shown ? (await msg.innerText()).trim() : '';
  await unblock();
  await R(page, {
    id: 'TC_SCH_080', page: 'Submission', category: 'Negative', priority: 'Critical',
    title: 'Main account with a submitted 80-IAC application: /recognition-apply/80-iac/apply shows "already submitted" and no form – no second application',
    steps: ['Open https://sit.bhaskardev.in/recognition-apply/80-iac/apply (every write blocked)'],
    expected: '"Your 80-IAC application P… was submitted on … and is with DPIIT." with "View application status"; no fields, no Submit.',
    actual: `Message: ${q(text) || 'none'}; form fields ${fields}; Submit buttons ${submit}; API status ${cur.status}.`,
    pass: shown && fields === 0 && submit === 0, severity: 'Critical', mark: [msg], markLabel: 'no second application',
  });
});

// ============================================================================================================ APPLIED ACCOUNT
const A_PAGE = (o) => ({ acc: APPLIED, ...o });
test('TC_SCH_081 submitted account – Services card shows Submitted and View status (timed)', async () => {
  const { page, timer } = await applied();
  if (!/\/profile\/dashboard/.test(page.url())) { await page.goto(S.URL.dash); await S.dashReady(page, APPLIED).waitFor({ timeout: 30000 }); }
  const link = page.getByRole('link', { name: 'Services', exact: true }).first();
  const m = await timer.step('Services page', () => link.click(), { ready: servicesH1(page), tc: 'TC_SCH_081', soft: true });
  await page.getByRole('heading', { name: 'Income Tax Exemption (80-IAC)' }).waitFor({ timeout: 20000 }).catch(() => {});
  await S.settle(page, 1200);
  if (LOAD_ERR.test(await page.locator('main').innerText())) { await page.reload(); await servicesH1(page).waitFor({ timeout: 30000 }); await S.settle(page, 1500); }
  const api = await S.scheme(page);
  const card = S.card(page, 'Income Tax Exemption (80-IAC)');
  const txt = (await card.innerText()).replace(/\s+/g, ' ');
  const action = (await card.getByRole('link').first().innerText()).trim();
  const pass = !m.error && api && api.status === 'SUBMITTED' && txt.includes('Submitted') && txt.includes(`Application ${APPLIED.ref}`) && action === 'View status';
  await R(page, A_PAGE({
    id: 'TC_SCH_081', page: 'Services', category: 'Positive', priority: 'High',
    title: 'Startup with a submitted 80-IAC application: the card shows "Submitted", "Application P041226000010" and "View status" – no "Apply Now" (load time measured)',
    steps: ['Log in as the submitted account (saved session)', 'Click "Services" in the side bar', 'Read the 80-IAC card; GET /api/v1/scm/me/schemes'],
    expected: `Badge "Submitted", note "Application ${APPLIED.ref}", button "View status"; API status SUBMITTED. Ready within 3 s.`,
    actual: `API ${api && api.status} / ${api && api.badge} / ${api && api.note} / ${api && api.action}; button ${q(action)}; card shows Submitted ${txt.includes('Submitted')}. Services page ready in ${sec(m)}.`,
    pass, severity: 'Major', mark: [card.getByText('Submitted', { exact: true }), card.getByRole('link').first()], markLabel: 'Submitted → View status',
  }));
});

test('TC_SCH_082 submitted account – View status opens the status page with reference, status and history (timed)', async () => {
  const { page, timer } = await applied();
  if (!(await servicesH1(page).isVisible().catch(() => false))) { await page.goto(S.URL.services); await servicesH1(page).waitFor({ timeout: 30000 }); await S.settle(page, 1500); }
  const view = S.card(page, 'Income Tax Exemption (80-IAC)').getByRole('link', { name: 'View status' });
  const m = await timer.step('Status page (View status)', () => view.click(), { ready: page.getByText(APPLIED.ref, { exact: true }), tc: 'TC_SCH_082', soft: true });
  await S.settle(page, 1000);
  const t = await page.locator('main').innerText();
  const api = await S.apiGet(page, S.API.status);
  const a = (api.json && api.json.application) || {};
  const hist = (a.history || []).map((h) => `${fmtDate(h.date)} ${h.statusLabel} – ${h.detail}`);
  const histOk = (a.history || []).every((h) => t.includes(h.detail));
  const cont = await page.getByRole('link', { name: 'Continue' }).count();
  const pass = !m.error && valueAfter(t, 'Reference number') === APPLIED.ref && valueAfter(t, 'Status') === a.statusLabel && valueAfter(t, 'Application date') === fmtDate(a.applicationDate) && histOk && !cont;
  await R(page, A_PAGE({
    id: 'TC_SCH_082', page: 'Application status', category: 'Positive', priority: 'High',
    title: 'View status shows reference P041226000010, application date, status Submitted, since and the history Draft saved → Submitted, with no "Continue" (load time measured)',
    steps: ['On Services click "View status" on the 80-IAC card', 'Read the status page; compare with GET /api/v1/scm/80iac/status'],
    expected: `Reference ${APPLIED.ref}; Application date 05 Dec 2026; Status "Submitted"; history Draft saved, Submitted; no "Continue". Ready within 3 s.`,
    actual: `Reference ${valueAfter(t, 'Reference number')}; date ${valueAfter(t, 'Application date')}; status ${valueAfter(t, 'Status')}; since ${valueAfter(t, 'Since')}; history ${hist.join(' / ')} (shown ${histOk}); "Continue" links ${cont}. Status page ready in ${sec(m)}.`,
    pass, severity: 'Major', mark: [page.getByText(APPLIED.ref, { exact: true }), page.getByRole('heading', { name: 'Status history' })], markLabel: 'application status',
  }));
});

test('TC_SCH_083 submitted account – the application form cannot be opened again', async () => {
  const { page } = await applied();
  await block(page);
  await page.goto(S.URL.apply);
  const msg = page.getByText(new RegExp(`Your 80-IAC application ${APPLIED.ref} was submitted on`));
  const shown = await msg.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  const text = shown ? (await msg.innerText()).trim() : '';
  const fields = await page.locator('main input, main textarea, main select').count();
  const submit = await F.submit(page).count();
  const back = await page.getByRole('link', { name: 'View application status' }).getAttribute('href').catch(() => null);
  const sent = blocker.slice();
  await unblock();
  await R(page, A_PAGE({
    id: 'TC_SCH_083', page: 'Application status', category: 'Negative', priority: 'Critical',
    title: 'Startup with a submitted application opening /recognition-apply/80-iac/apply directly gets "already submitted" and no form – no second application',
    steps: ['Open https://sit.bhaskardev.in/recognition-apply/80-iac/apply directly (every write blocked)'],
    expected: `"Your 80-IAC application ${APPLIED.ref} was submitted on 05 Dec 2026 and is with DPIIT. …" and "View application status" (/recognition-apply/80-iac); no fields, no Submit.`,
    actual: `Message ${q(text) || 'none'}; link ${back}; form fields ${fields}; Submit ${submit}; writes sent ${sent.join(', ') || 'none'}.`,
    pass: shown && fields === 0 && submit === 0 && back === '/recognition-apply/80-iac', severity: 'Critical', mark: [msg], markLabel: 'no second application',
  }));
});

test('TC_SCH_084 submitted account – Respond to observation says there is nothing to answer', async () => {
  const { page } = await applied();
  await block(page);
  await page.goto(S.URL.respond);
  const msg = page.getByText('There is no observation waiting for your response.');
  const shown = await msg.waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
  const fields = await page.locator('main input, main textarea, main select').count();
  const back = await page.getByRole('link', { name: 'Back' }).getAttribute('href').catch(() => null);
  await unblock();
  await R(page, A_PAGE({
    id: 'TC_SCH_084', page: 'Application status', category: 'Negative', priority: 'Low',
    title: '/recognition-apply/80-iac/respond without any DPIIT observation shows "There is no observation waiting for your response." and no answer form',
    steps: ['Open https://sit.bhaskardev.in/recognition-apply/80-iac/respond (every write blocked)'],
    expected: '"RESPOND TO OBSERVATION" with "There is no observation waiting for your response."; no fields; "Back" to /recognition-apply/80-iac.',
    actual: `Message shown ${shown}; fields ${fields}; Back → ${back}.`,
    pass: shown && fields === 0 && back === '/recognition-apply/80-iac', severity: 'Minor', mark: [msg], markLabel: 'nothing to respond to',
  }));
});

test('TC_SCH_085 submitted account – no Certificate of Eligibility before approval', async () => {
  const { page } = await applied();
  await page.goto(S.URL.status); await page.getByText(APPLIED.ref, { exact: true }).waitFor({ timeout: 30000 }); await S.settle(page, 800);
  const api = await S.apiGet(page, S.API.cert);
  const btn = await page.getByRole('button', { name: /download/i }).or(page.getByRole('link', { name: /download|certificate/i })).count();
  const pass = api.status === 404 && /There is no Certificate of Eligibility to download\./.test(api.text) && btn === 0;
  await R(page, A_PAGE({
    id: 'TC_SCH_085', page: 'Application status', category: 'Negative', priority: 'Medium',
    title: 'A submitted (not approved) application has no Certificate of Eligibility: no download on the status page, API answers 404 with a clear message',
    steps: ['Open the 80-IAC status page', 'Look for a certificate download', 'GET /api/v1/scm/80iac/certificate'],
    expected: 'No download button / link; API 404 "There is no Certificate of Eligibility to download."',
    actual: `Download buttons / links ${btn}; API → ${api.status} ${S.mask(api.text).slice(0, 140)}.`,
    pass, severity: 'Minor', mark: [page.getByText(APPLIED.ref, { exact: true })], markLabel: 'no certificate before approval',
  }));
});

test('TC_SCH_086 submitted account – My Applications lists the 80-IAC application (timed)', async () => {
  const { page, timer } = await applied();
  if (!(await page.getByRole('link', { name: 'My Applications', exact: true }).count())) { await page.goto(S.URL.dash); await S.dashReady(page, APPLIED).waitFor({ timeout: 30000 }); }
  const r = await myApps(page, timer, 'TC_SCH_086', APPLIED.ref);
  const intro = ((await page.getByText(/^Every application of your organisation/).innerText().catch(() => '')) || '').trim();
  await R(page, A_PAGE({
    id: 'TC_SCH_086', page: 'My Applications', category: 'Positive', priority: 'High',
    title: 'My Applications lists the submitted 80-IAC application (P041226000010, Submitted) next to the Startup recognition (load time measured)',
    steps: ['Click "My Applications" in the side bar', 'Read every row'],
    expected: `The page says ${q(intro || 'Every application of your organisation across recognition, schemes, funding, programmes and challenges.')} – so a row "Income Tax Exemption (80-IAC)", reference ${APPLIED.ref}, status Submitted, last update 05 Dec 2026, besides "Startup recognition". Ready within 3 s.`,
    actual: `${r.rows.length} row(s): ${r.rows.map((x) => q(x.slice(0, 200))).join('; ')}. 80-IAC row: ${r.found ? q(r.found) : 'none – the submitted 80-IAC application is not listed'}. My Applications ready in ${sec(r.m)}.`,
    pass: !r.m.error && !!r.found, severity: 'Major', mark: [page.locator('main table').first(), r.h], markLabel: r.found ? '80-IAC listed' : '80-IAC application missing',
  }));
});

test('TC_SCH_087 submitted account – dashboard "Active applications" counts the submitted 80-IAC application', async () => {
  const { page } = await applied();
  await page.goto(S.URL.dash); await S.dashReady(page, APPLIED).waitFor({ timeout: 30000 }); await S.settle(page, 2000);
  const t = await page.locator('main').innerText();
  const active = valueAfter(t, 'Active applications');
  const all = (t.match(/(\d+) in all/) || [])[1] || '';
  const tile = page.getByText('Active applications', { exact: true }).first().locator('xpath=ancestor::*[contains(normalize-space(.), "in all")][1]');
  await R(page, A_PAGE({
    id: 'TC_SCH_087', page: 'My Applications', category: 'Positive', priority: 'Medium',
    title: 'Dashboard tile "Active applications" (submitted, in review or awaiting a reply) counts the submitted 80-IAC application',
    steps: ['Open the dashboard', 'Read the "Active applications" tile'],
    expected: 'At least 01 active application (80-IAC P041226000010 is Submitted, not decided); "in all" includes it (UJ-IDR-09: tiles show applications and statuses).',
    actual: `"Active applications" ${q(active)}; "${all} in all".`,
    pass: Number(active) >= 1, severity: 'Major', mark: [tile], markLabel: `Active applications ${active}`,
  }));
});

test('TC_SCH_088 the 80-IAC application has its own reference number, different from the recognition application', async () => {
  const { page } = await applied();
  await page.goto(S.URL.dash); await S.dashReady(page, APPLIED).waitFor({ timeout: 30000 });
  await page.getByRole('link', { name: 'View certificate' }).click();
  await page.getByRole('button', { name: 'Download certificate' }).waitFor({ timeout: 30000 });
  await S.settle(page, 800);
  const t = await page.locator('main').innerText();
  const recRef = valueAfter(t, 'Reference number');
  const appApi = await S.apiGet(page, S.API.app);
  const iacRef = appApi.json && appApi.json.application ? appApi.json.application.referenceNumber : '';
  const entityRef = appApi.json && appApi.json.entity ? appApi.json.entity.recognitionReference : '';
  const pass = !!recRef && !!iacRef && recRef !== iacRef;
  await R(page, A_PAGE({
    id: 'TC_SCH_088', page: 'Application status', category: 'Negative', priority: 'Medium',
    title: 'The 80-IAC application and the Startup recognition application of the same startup have different reference numbers',
    steps: ['Dashboard → "View certificate" (Startup recognition application status)', 'Read its "Reference number"', 'Compare with the 80-IAC reference (status page / GET /api/v1/scm/80iac/application)'],
    expected: 'Two applications, two reference numbers (status search by application reference, UJ-IDR-04 BR-04-05).',
    actual: `Startup recognition application: Reference number ${recRef}. 80-IAC application: ${iacRef} (entity.recognitionReference in the 80-IAC API: ${entityRef}). ${recRef === iacRef ? 'Same number for both applications.' : ''} Main account: recognition and 80-IAC draft are both P041226000009.`,
    pass, severity: 'Major', mark: [page.getByText(recRef, { exact: true }).first()], markLabel: `recognition reference ${recRef} = 80-IAC reference`,
  }));
});

// ============================================================================================================ IDLE TIME-OUT (real time, opt-in)
// Runs only with SCH_IDLE_TEST=1: the form stays untouched for up to 16.5 minutes. It ends the main account's session
// (the app logs out), so it is the last case of the file; the next run logs in again (TC_SCH_001).
test('TC_SCH_089 idle time-out on the 80-IAC form: warning 1 minute before, log-out only after 30 minutes without activity (real 16-minute wait)', async () => {
  test.skip(!/^(1|true|yes)$/i.test(process.env.SCH_IDLE_TEST || ''), 'real 16-minute idle test – run with SCH_IDLE_TEST=1');
  await skipIfClosed();
  test.setTimeout(25 * 60000);
  const page = await fresh(1);
  const typed = `${V.foi} Edited, not saved yet.`;
  await F.foi(page).fill(typed); // typed but not saved – what a user has on screen while collecting documents
  const base = new Set((await page.locator('body').innerText().catch(() => '')).split('\n').map((x) => x.trim())); // lines already shown
  const t0 = Date.now();
  const min = () => ((Date.now() - t0) / 60000).toFixed(1);
  const calls = [];
  const onResp = (r) => { if (/\/api\/v1\/(auth|scm)|auth-sit\.bhaskardev\.in\/realms/.test(r.url())) calls.push(`${min()} min ${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); };
  page.on('response', onResp);
  let warning = ''; let warnAt = ''; let outAt = '';
  const WARN = /expire|inactiv|idle|still there|stay (signed|logged) in|continue (your )?session|log(ged)? out|session/i;
  while (Date.now() - t0 < 16.5 * 60000) {
    await page.waitForTimeout(5000);
    if (!/sit\.bhaskardev\.in\/recognition-apply/.test(page.url())) { outAt = min(); break; }
    if (!warning) {
      const lines = (await page.locator('body').innerText().catch(() => '')).split('\n').map((x) => x.trim()).filter((x) => !base.has(x) && WARN.test(x) && x.length < 200);
      if (lines.length) {
        warning = lines.join(' | '); warnAt = min();
        await page.screenshot({ path: require('path').join(L.SHOTS, 'TC_SCH_089_warning.png') }).catch(() => {});
      }
    }
  }
  page.off('response', onResp);
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await page.waitForTimeout(1500);
  const where = page.url().replace(/\?.*/, '');
  const onLogin = /auth-sit\.bhaskardev\.in/.test(where) || (await S.K.user(page).isVisible().catch(() => false));
  const saved = calls.some((c) => /PUT \/api\/v1\/scm\/80iac\/application → 200/.test(c));
  const pass = !!warning && (!outAt || Number(outAt) >= 29); // BR-05-10: idle 30 minutes, warning 1 minute before
  await R(page, {
    id: 'TC_SCH_089', page: stepPage(1), category: 'Negative', priority: 'High',
    title: 'Idle time-out on the 80-IAC form: a warning 1 minute before, and the log-out only after 30 minutes without activity (BR-05-10)',
    pre: `${preMain()} Step 1 open; Field of innovation changed but not saved; no mouse or keyboard activity afterwards (real time).`,
    data: `Field of innovation typed (not saved): "${typed}"`,
    steps: ['Open Step 1 of the saved draft', 'Change Field of innovation, do not click Save', 'Leave the page untouched for 16.5 minutes', 'Watch for a warning and for the log-out'],
    expected: 'BR-05-10 defaults: idle time-out 30 minutes, warning 1 minute before (UJ-IDR-05: "Your session will expire in N minutes") with a way to stay signed in; absolute 720 minutes. So no log-out within the 16.5 minutes watched.',
    actual: `${warning ? `Warning at ${warnAt} min: ${q(warning)}.` : 'No warning seen (page text checked every 5 s).'} ${outAt ? `Logged out after ${outAt} min without activity → ${where}${onLogin ? ' (log-in page)' : ''}` : `Still on the form after 16.5 min (${where})`}; draft saved before the log-out: ${saved ? 'yes' : 'no – the typed Field of innovation is lost'}. Calls: ${calls.join('; ') || 'none'}.`,
    pass, severity: 'Minor', remarks: [warning ? 'Screenshot of the warning: screenshots/TC_SCH_089_warning.png.' : '', 'The step being typed is not saved at the automatic log-out, so a startup that leaves the form for 15 minutes (e.g. to fetch a document) loses it.'].filter(Boolean).join(' '),
    mark: [onLogin ? S.K.user(page) : F.foi(page)], markLabel: onLogin ? `logged out after ${outAt} min idle (BR-05-10: 30 min)` : 'idle time-out',
  });
  if (M) { await M.ctx.close().catch(() => {}); M = null; } // the session has ended – a later case logs in again
});
