// @ts-check
/**
 * E2E functional testing, part A – pages "Dashboard" (TC_E2E_DSH_nnn) and "Profile – Edit and Save" (TC_E2E_PRF_nnn)
 * for the MAIN USER U1 after the Traditional Business Owner onboarding (e2e-a-u1-chain.spec.js).
 * Reuses U1's saved session (results/.auth-e2e-u1.json). Requests to hosts other than SIT are aborted.
 * Dashboard cards are only opened, never submitted. Negative profile cases block every write (blockWrites);
 * the positive edits really save U1's profile and are checked on the form, the profile pages, the dashboard and in the
 * database (read-only). U1's e-mail, mobile and password are never changed; the persona is never removed.
 *
 * Run (from the project root):
 *   npx.cmd playwright test -c tbo-testing/playwright.config.js tbo-testing/tests/e2e-dashboard-profile.spec.js
 */
const { test } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const A = require('./e2e-a-lib');
const { L, SCREEN, JOURNEY, FILES, rec, settle, bodyText, meStatus, lab, fbox, fld, yn, pick, unpickAll, selText, msBtn, errOf, msgIn, closeToasts, toasts } = A;
const { withDb } = require('../db-tools/db');

const DASH = L.BASE + '/profile/dashboard';
const PROFILE = L.BASE + '/profile';
const EDITP = L.BASE + '/profile/sih-profile';
const MANAGE = L.BASE + '/profile/manage-personas';
const PRIVACY = L.BASE + '/profile/visibility';
const NOTIF = L.BASE + '/profile/notification-settings';
const PIC = path.join(L.ROOT, 'fixtures', 'square-profile.png');
const u = A.DP();
const WHO = A.who(u);
const PRE = u.isU1 ? `U1 ${WHO} logged in (session from TC_E2E_LOG_021); Traditional Business Owner persona submitted (TC_E2E_PER_006).`
  : `U1 blocked by TC_E2E_PER_006 (Step 4 Submit refused with HTTP 400, no persona, Home not reachable); published Traditional Business Owner user ${WHO} used, logged in once (password + OTP 448844).`;
const ID_RE = /\b(IN|OI)-\d{4}-\d{4}[A-Z]{2}\b/;

/** New values written by the positive edit cases (every editable field changes). */
const NEW = {
  yob: '1988', gender: 'Others', pin: '400001', state: 'Maharashtra', district: 'Mumbai',
  addr1: '204, Nariman Point Business Centre', addr2: 'Nariman Point', addr3: 'Near Air India Building', secPhone: '9' + String(Date.now()).slice(-9),
  headline: 'Proprietor of Mehta Traders – FMCG distribution across Mumbai and Delhi',
  intro: 'Second-generation owner of an MSME-registered FMCG trading business; I mentor first-time retailers and work with startups on last-mile distribution.',
  primary: 'Consumer Goods', sectors: ['Export', 'Retail', 'Logistics & Warehousing'], years: '15 Years', stakeholders: ['Investors', 'Mentors'], stage: ['Early Traction', 'Scaling'],
  awards: 'MSME Excellence Award 2024 (state level)',
  website: 'https://mehtatraders.example.com', linkedin: 'https://www.linkedin.com/in/aarav-mehta-qa', x: 'https://x.com/aaravmehta_qa',
  facebook: 'https://www.facebook.com/aarav.mehta.qa', instagram: 'https://www.instagram.com/aarav.mehta.qa', youtube: 'https://www.youtube.com/@aaravmehtaqa',
  business: 'Mehta Traders and Distributors', bizPin: '400001', bizState: 'Maharashtra', bizDistrict: 'Mumbai', role: 'Owner',
};
const F = {
  yob: /^Year of Birth/, gender: /^Gender/, nationality: /^Nationality/, pan: /^PAN/, country: /^Country of residence/, pin: /^Pin Code/, state: /^State\s*\*?$/, district: /^District\s*\*?$/,
  addr1: /^Address line 1/, addr2: /^Address line 2/, addr3: /^Address line 3/, primaryMail: /^Is this your primary Email ID/, secMail: /^Secondary Email ID/, secPhone: /^Secondary Phone Number/,
  headline: /^Professional Headline/, intro: /^Brief Introduction/, prof: /^Are you a professional/, primary: /^Primary sector/, sectors: /^Additional sectors of interest/,
  stakeholder: /^What type of stakeholder/, stage: /^Stage of startups/, awards: /^Awards and recognition/,
  website: /^Website \/ blog/, linkedin: /^LinkedIn/, x: /^X \(in https/, facebook: /^Facebook/, instagram: /^Instagram/, youtube: /^YouTube/, pic: /^Profile picture/,
  business: /^Name of business/, hq: /^Country of headquarter/, bizPin: /^Pin code of the business/, bizState: /^State of the business/, bizDistrict: /^District of the business/, role: /^Current role/,
  first: /^First Name/, middle: /^Middle Name/, last: /^Last Name/, email: /^Email ID/, phone: /^Phone Number/,
};
const writesOf = (page) => { const w = []; page.on('response', (r) => { if (r.url().includes('/api/') && r.request().method() !== 'GET') w.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); }); return w; };
const failed = (w) => w.some((x) => /→ [45]\d\d/.test(x));

async function choose(p, re, text) {
  const s = fld(p, re);
  const opts = await s.evaluate((e) => [...e.options].map((o) => o.text.trim()));
  const hit = opts.find((o) => o === text) || opts.find((o) => o.includes(text));
  if (!hit) throw new Error(`option "${text}" not in ${re}: ${opts.slice(0, 8).join('/')}`);
  await s.selectOption({ label: hit });
}
/** Chip-style multi-select (buttons with aria-pressed) or listbox multi-select: make exactly `names` selected. */
async function setChips(scope, page, re, names) {
  const box = fbox(scope, re);
  if (await box.locator('button[aria-haspopup="listbox"]').count()) { await unpickAll(scope, re); await pick(scope, re, names); return; }
  const chips = box.locator('button[aria-pressed]');
  for (let i = 0; i < await chips.count(); i++) {
    const c = chips.nth(i); const t = (await c.innerText()).trim(); const on = (await c.getAttribute('aria-pressed')) === 'true';
    if (on !== names.includes(t)) await c.click();
  }
}
async function chipValues(scope, re) {
  const box = fbox(scope, re);
  if (await box.locator('button[aria-haspopup="listbox"]').count()) return (await box.locator('button[aria-haspopup="listbox"]').innerText()).replace(/\s+/g, ' ').trim();
  return (await box.locator('button[aria-pressed="true"]').allInnerTexts()).map((s) => s.trim()).join(', ');
}

// ---------------------------------------------------------------------------------------------------- session
let ctx; let page;
test.describe.configure({ mode: 'serial', timeout: 240_000 });
test.beforeAll(async ({ browser }) => {
  test.setTimeout(120_000);
  test.skip(!u.email, 'no Dashboard / Profile user available');
  ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(u.auth) ? { storageState: u.auth } : {}) });
  await A.guard(ctx);
  page = await ctx.newPage();
  await page.goto(DASH); await settle(page, 3000);
  if ((await meStatus(page)) !== 200) {
    // one log-in (password + OTP) for the whole spec; the session is kept in a git-ignored file
    await A.openLogin(page); await A.kcLogin(page, u.email, L.PW); await ctx.storageState({ path: u.auth });
  }
});
test.afterAll(async () => { if (ctx) { await ctx.storageState({ path: u.auth }).catch(() => {}); await ctx.close(); } });
const openDash = async () => { await page.goto(DASH); await settle(page, 3500); await closeToasts(page); };
const dsh = (o) => ({ page: 'Dashboard', area: 'Dashboard (Home)', journeyText: JOURNEY.dash, screenName: SCREEN.dash, testUser: WHO, pre: PRE, ...o });
const prf = (o) => ({ page: 'Profile – Edit and Save', area: 'Profile – Edit Startup India Profile', journeyText: JOURNEY.prof, screenName: SCREEN.prof, testUser: WHO, pre: PRE, ...o });

// ============================================================================================================ DASHBOARD
test('TC_E2E_DSH_001 header and greeting', async () => {
  await openDash();
  const t = await bodyText(page);
  const c = {
    greeting: new RegExp(`Hi ${u.first}`).test(t), id: ID_RE.test(t), search: (await page.locator('header input[type=search]').count()) > 0,
    language: (await page.getByRole('button', { name: 'Language' }).count()) > 0, bell: (await page.getByRole('button', { name: 'Notifications' }).count()) > 0,
    account: (await page.getByRole('button', { name: 'Open account menu' }).count()) > 0,
  };
  const status = (t.match(/Not verified|Verified|Verification pending/) || [''])[0];
  const errs = [...new Set(t.split('\n').filter((l) => /could not be loaded|went wrong|try again/i.test(l)).map((s) => s.trim()))];
  const pass = Object.values(c).every(Boolean) && !errs.length;
  await rec(page, dsh({ id: 'TC_E2E_DSH_001', category: 'Positive', priority: 'High', title: 'Dashboard shows the greeting, Startup India ID, search, language, bell and account menu without loading errors', data: '-',
    steps: ['Open https://sit.bhaskardev.in/profile/dashboard as U1', 'Read the header and the greeting'],
    expected: `Greeting "Hi ${u.first}…", ID ${u.id}, search box, language selector, bell and account avatar; every card loads (UJ-IDR-09, RTM-0173).`,
    actual: `${Object.entries(c).map(([k, v]) => `${k}=${v}`).join(', ')}; header status "${status}". Error texts on the page: ${errs.map((e) => '"' + e + '"').join(', ') || 'none'}.`,
    pass, severity: errs.length ? 'Major' : 'Minor', mark: errs.length ? errs.slice(0, 3).map((e) => page.getByText(e).first()) : [page.locator('header').first()], markLabel: errs.length ? 'dashboard card fails to load' : 'header and greeting' }));
});

test('TC_E2E_DSH_002 account menu', async () => {
  await openDash();
  await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(800);
  const menu = page.getByRole('menu').first();
  const items = await menu.locator('a, button, [role=menuitem]').evaluateAll((a) => a.map((e) => ({ t: (e.innerText || '').trim(), href: e.getAttribute('href') || '' }))).catch(() => []);
  const names = [...new Set(items.map((i) => i.t).filter(Boolean))];
  const need = ['Startup India Profile', 'Manage Personas', 'Change password', 'Account settings', 'Log out'];
  const missing = need.filter((n) => !names.some((x) => x.toLowerCase() === n.toLowerCase()));
  const orgOnly = names.filter((n) => /Manage Users/i.test(n));
  const res = [];
  for (const it of items.filter((i) => i.href && i.href !== '#')) {
    const p2 = await ctx.newPage(); await p2.goto(L.BASE + it.href.replace(L.BASE, '')).catch(() => {}); await settle(p2, 2000);
    const tt = await bodyText(p2); res.push(`${it.t} → ${new URL(p2.url()).pathname}${/Page not found/i.test(tt) ? ' (PAGE NOT FOUND)' : ''}`); await p2.close();
  }
  const pass = !missing.length && !orgOnly.length && !res.some((r) => /NOT FOUND/.test(r));
  await page.keyboard.press('Escape').catch(() => {});
  await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(600);
  await rec(page, dsh({ id: 'TC_E2E_DSH_002', category: 'Positive', priority: 'High', title: 'Account menu lists the individual\'s options and each opens its page', data: '-',
    steps: ['Click the account avatar ("Open account menu")', 'Read the items', 'Open each item (except Log out) in a new tab'],
    expected: 'Name and ID, "Startup India Profile", "Manage Personas", "Change password", "Account settings", "Log out" (UJ-IDR-09 / UJ-IDR-10 / UJ-IDR-26 entry points); no organisation-only item such as "Manage Users" for an individual (BR-12 applies to Entity Administrators).',
    actual: `Items: ${names.join(' | ')}.${missing.length ? ' Missing: ' + missing.join(', ') + '.' : ''}${orgOnly.length ? ' Organisation-only item shown: ' + orgOnly.join(', ') + '.' : ''} Destinations: ${res.join('; ')}.`,
    remarks: '"Account settings" and "Manage Personas" open the same page (/profile/manage-personas) whose "Settings" part holds password, contact, notifications, consents, privacy and account actions.',
    pass, severity: 'Minor', mark: [menu], markLabel: pass ? 'account menu' : (orgOnly.length ? '"Manage Users" shown to an individual' : 'account menu item missing / broken') }));
  await page.keyboard.press('Escape').catch(() => {});
});

test('TC_E2E_DSH_003 notifications bell', async () => {
  await openDash();
  const b0 = await bodyText(page);
  const api = []; const h = (x) => { if (/\/api\/.*notification/i.test(x.url())) api.push(`${x.request().method()} ${new URL(x.url()).pathname} → ${x.status()}`); };
  page.on('response', h);
  await page.getByRole('button', { name: 'Notifications' }).click();
  await page.waitForTimeout(3000);
  page.off('response', h);
  const nl = L.newLines(b0, await bodyText(page));
  const err = nl.filter((l) => /went wrong|unexpected error|could not be loaded|try again|not available right now|session has ended/i.test(l));
  const pass = !err.length && !api.some((x) => /→ [45]\d\d/.test(x));
  await rec(page, dsh({ id: 'TC_E2E_DSH_003', category: 'Positive', priority: 'Medium', title: 'Bell (Notifications) opens the list of in-app notifications', data: '-',
    steps: ['Open the dashboard', 'Click the bell icon'], expected: 'A notifications panel lists the user\'s notifications (e.g. the onboarding acknowledgement) or says there are none – no error (UJ-IDR-07 step 6, BR-10-07 in-app channel).',
    actual: `Notification API calls: ${api.join(', ') || 'none seen after the click'}. Panel / toast text: "${nl.join(' | ').slice(0, 300) || 'nothing new shown'}". (On page load GET /api/v1/me/notifications/unread-count already answers 401 although the user is logged in.)`,
    pass, severity: 'Major', mark: err.length ? [page.getByText(err[0]).first()] : [page.getByRole('button', { name: 'Notifications' })], markLabel: pass ? 'notifications shown' : 'bell panel shows an error' }));
});

test('TC_E2E_DSH_004 language selector', async () => {
  await openDash();
  const btn = page.getByRole('button', { name: 'Language' });
  const b0 = await bodyText(page);
  await btn.click(); await page.waitForTimeout(1200);
  const nl = L.newLines(b0, await bodyText(page));
  const opt = page.getByRole('menuitem', { name: /हिन्दी|Hindi/ }).or(page.getByRole('option', { name: /हिन्दी|Hindi/ })).or(page.getByRole('button', { name: /हिन्दी|Hindi/ })).first();
  const hasHi = await opt.isVisible().catch(() => false);
  let after = '';
  if (hasHi) {
    await opt.click(); await settle(page, 2000);
    after = (await page.locator('main h1, main h2').first().innerText().catch(() => '')).trim();
  }
  const translated = /[ऀ-ॿ]/.test(after);
  await rec(page, dsh({ id: 'TC_E2E_DSH_004', category: 'Positive', priority: 'Low', title: 'Language selector in the dashboard header offers Hindi and switches the page', data: '-',
    steps: ['Click "Language" in the header', 'Choose Hindi (if offered)', 'Read the greeting'], expected: 'The selector lists the available languages; choosing Hindi shows the dashboard in Hindi.',
    actual: `After clicking Language: "${nl.join(' | ').slice(0, 200) || 'nothing visible appeared'}". Hindi option: ${hasHi}. Heading after choosing it: "${after || 'n/a'}".`,
    pass: hasHi && translated, severity: 'Minor', mark: [btn], markLabel: hasHi ? (translated ? 'language switched' : 'page not translated') : 'Language button opens nothing' }));
  if (hasHi) { await btn.click().catch(() => {}); const en = page.getByRole('menuitem', { name: /English/ }).or(page.getByRole('option', { name: /English/ })).or(page.getByRole('button', { name: /^English$/ })).first(); await en.click().catch(() => {}); await settle(page, 1500); }
});

test('TC_E2E_DSH_005 search', async () => {
  await openDash();
  const s = page.locator('header input[type=search]').first();
  await s.fill('Mentor'); await page.waitForTimeout(1500);
  const sugg = await page.locator('[role=listbox] [role=option], [role=listbox] li, [role=dialog] a').count();
  const u0 = page.url();
  await s.press('Enter'); await settle(page, 2500);
  const moved = page.url() !== u0;
  const t = await bodyText(page);
  const pass = moved || sugg > 0;
  await rec(page, dsh({ id: 'TC_E2E_DSH_005', category: 'Positive', priority: 'Low', title: 'Header search finds results for a term', data: 'Search term "Mentor"',
    steps: ['Type "Mentor" in the header search box', 'Press Enter'], expected: 'Suggestions appear while typing and / or Enter opens a results page.',
    actual: `Suggestions shown: ${sugg}. After Enter: ${page.url()} (page changed: ${moved}). ${/no result/i.test(t) ? 'Text: no results.' : ''}`,
    pass, severity: 'Minor', mark: [s], markLabel: pass ? 'search works' : 'search does nothing' }));
});

test('TC_E2E_DSH_006 left menu', async () => {
  await openDash();
  const links = await page.locator('aside a, nav a').evaluateAll((a) => a.map((e) => [(e.innerText || '').replace(/\s+/g, ' ').trim(), e.getAttribute('href')]).filter((x) => x[0]));
  const res = []; const dead = []; const broken = [];
  for (const [name, href] of links) {
    if (!href || href === '#') { dead.push(name); continue; }
    const p2 = await ctx.newPage(); await p2.goto(href.startsWith('http') ? href : L.BASE + href).catch(() => {}); await settle(p2, 2000);
    const tt = await bodyText(p2); const h = (await p2.locator('main h1, main h2').first().innerText().catch(() => '')).trim();
    // loading errors of the opened pages are checked in their own cases (e.g. TC_E2E_DSH_015); this case checks that each item opens a page
    const bad = /Page not found/i.test(tt) ? 'PAGE NOT FOUND' : '';
    if (bad) broken.push(`${name}: ${bad.trim()}`);
    res.push(`${name} → ${new URL(p2.url()).pathname} "${h}"`); await p2.close();
  }
  const notInBuild = ['Recommended For You', 'Collaboration'].filter((n) => !links.some((l) => l[0] === n));
  const pass = !dead.length && !broken.length;
  await rec(page, dsh({ id: 'TC_E2E_DSH_006', category: 'Positive', priority: 'Medium', title: 'Every left-menu item opens a working page', data: links.map((l) => l[0]).join(', '),
    steps: ['Open the dashboard', 'Open each left-menu item'], expected: 'Each item opens its page without "Page not found" or loading errors; items not available in R1 are hidden or marked (UJ-IDR-09 BR-09-07: only R1 tiles).',
    actual: `Opened: ${res.join('; ')}.${dead.length ? ' No destination (href="#", nothing happens): ' + dead.join(', ') + '.' : ''}${broken.length ? ' Errors: ' + broken.join('; ') + '.' : ''}${notInBuild.length ? ' Not in this build: ' + notInBuild.join(', ') + '.' : ''}`,
    remarks: 'The menu differs from the earlier list (Dashboard, Worklist, Recommended For You, My Applications, Services, Collaboration, My Documents, Raise a Query); BA to confirm the R1 menu.',
    // one box around the menu group that holds the dead items (several boxes on the sticky menu are drawn at shifted places)
    pass, severity: 'Minor', mark: dead.length ? [page.locator('aside a, nav a').filter({ hasText: new RegExp('^\\s*' + A.esc(dead[0]) + '\\s*$') }).first().locator(`xpath=ancestor::*[.//a[normalize-space(.)="${dead[dead.length - 1]}"]][1]`)] : [page.locator('aside, nav').first()], markLabel: dead.length ? 'menu items with no destination (href="#")' : 'menu items open' }));
});

test('TC_E2E_DSH_007 my personas card', async () => {
  await openDash();
  const t = await bodyText(page);
  const blk = t.slice(t.indexOf('My personas'), t.indexOf('My personas') + 700);
  const line = (blk.match(/Traditional Business Owner[^\n]*\n\s*([^\n]+)\s*\n+\s*([^\n]*\d+% complete)/) || [''])[0].replace(/\s+/g, ' ').trim();
  const status = ((line.match(/\)\s*(\w[\w ]*?)\s*Since/) || [])[1] || '').trim();
  const pct = Number((line.match(/(\d+)% complete/) || ['', 'NaN'])[1]);
  const getNew = page.getByRole('link', { name: /Get a new persona/ });
  const href = await getNew.getAttribute('href').catch(() => '');
  const stFile = u.isU1 ? FILES.u1 : FILES.dp; const st = A.rd(stFile, {}); A.wr(stFile, { ...st, pctBeforeEdits: st.pctBeforeEdits || pct });
  const pass = !!line && pct >= 0 && /manage-personas\/add/.test(href || '');
  const brdStatus = /^(Verified|Under DPIIT review|Clarification asked|Rejected|Verification pending|Clarification sought)$/i.test(status);
  await rec(page, dsh({ id: 'TC_E2E_DSH_007', category: 'Positive', priority: 'High', title: '"My personas" shows Traditional Business Owner with status and profile completion, and "Get a new persona"', data: '-',
    steps: ['Open the dashboard', 'Read "My personas"'], expected: 'UJ-IDR-09 step 1: persona with status and completeness; "Get a new persona" opens Manage Personas > Add (UJ-IDR-08).',
    actual: `Persona line: "${line || 'not found'}" (status "${status}", ${pct}% complete). "Get a new persona" → ${href}.`,
    remarks: brdStatus ? '' : `Status word "${status}" is not one of the BRD statuses (BR-09-06: Verified, Under DPIIT review, Clarification asked, Rejected; UJ-IDR-07 step 7: Verification pending, Clarification sought, Verified) – BA to confirm.`,
    pass, severity: 'Major', mark: [page.getByText(/Traditional Business Owner \(MSME/).first().locator('xpath=ancestor::*[.//*[contains(text(),"complete")]][1]')], markLabel: pass ? `persona ${status}, ${pct}% complete` : 'persona card incomplete' }));
});

test('TC_E2E_DSH_008 pending actions and worklist', async () => {
  await openDash();
  const t = await bodyText(page);
  const action = page.getByRole('link', { name: /Complete your .*profile/i }).first();
  const txt = (await action.innerText().catch(() => '')).trim(); const href = await action.getAttribute('href').catch(() => '');
  const wrongPersona = /Startup profile/i.test(txt);
  let opened = '';
  if (href) { const p2 = await ctx.newPage(); await p2.goto(L.BASE + href).catch(() => {}); await settle(p2, 2500); opened = `${new URL(p2.url()).pathname + new URL(p2.url()).search} "${(await p2.locator('main h1, main h2').first().innerText().catch(() => '')).trim()}"`; await p2.close(); }
  const pass = !!txt && /TradBizOwner|Traditional/i.test((href || '') + txt) && !wrongPersona;
  await rec(page, dsh({ id: 'TC_E2E_DSH_008', category: 'Positive', priority: 'Medium', title: 'Pending action "Complete your … profile" refers to the Traditional Business Owner persona and opens its form', data: '-',
    steps: ['Open the dashboard', 'Read "Pending actions" / "Your Worklist"', 'Open the "Complete your … profile" link'],
    expected: 'UJ-IDR-09 step 2: "Complete now" / "Edit" for the user\'s own persona – here Traditional Business Owner.',
    actual: `Pending action "${txt || 'none'}" → ${href || 'no link'}; opened ${opened || '-'}. Pending count text: "${(t.match(/Pending actions\s*\n?\s*\d+/) || [''])[0].replace(/\s+/g, ' ')}".`,
    pass, severity: 'Minor', mark: [action], markLabel: pass ? 'pending action for TBO' : 'pending action for the wrong persona / missing' }));
});

test('TC_E2E_DSH_009 recognition and scheme cards (open only)', async () => {
  await openDash();
  const names = ['Apply for DPIIT Recognition', 'Apply for recognition', 'Already recognised? Link it', 'Apply Now', 'Download Certificate', 'Open Seed Fund portal', 'State recognition', 'Open the directory', 'Explore'];
  const res = [];
  for (const n of names) {
    const a = page.getByRole('link', { name: n, exact: true }).first();
    if (!(await a.count())) continue;
    const href = await a.getAttribute('href');
    if (/^https?:/.test(href) && !href.includes('bhaskardev.in')) { res.push(`${n} → external ${new URL(href).host} (not opened)`); continue; }
    const p2 = await ctx.newPage(); await p2.goto(L.BASE + href).catch(() => {}); await settle(p2, 2000);
    const tt = await bodyText(p2); const h = (await p2.locator('main h1, main h2').first().innerText().catch(() => '')).trim();
    res.push(`${n} → ${new URL(p2.url()).pathname} "${h}"${/Page not found/i.test(tt) ? ' (PAGE NOT FOUND)' : ''}${/could not be loaded|went wrong/i.test(tt) ? ' (loading error)' : ''}`); await p2.close();
  }
  const t = await bodyText(page);
  const startupCard = /Startup recognition/.test(t) && /Your startup is not recognised/.test(t);
  const bad = res.filter((r) => /NOT FOUND|loading error/.test(r));
  const pass = !bad.length;
  const firstBad = bad.length ? names.find((n) => bad[0].startsWith(n + ' ')) : '';
  if (firstBad) {
    // evidence: the dashboard card link, then the page it opens
    const a = page.getByRole('link', { name: firstBad, exact: true }).first();
    await L.highlight(page, [a], `"${firstBad}" opens "Page not found"`, false);
    await page.screenshot({ path: L.SHOTS + '/TC_E2E_DSH_009_link.png' }).catch(() => {});
    await page.goto(L.BASE + (await a.getAttribute('href').catch(() => '/digital-map'))); await settle(page, 2000);
  }
  await rec(page, dsh({ id: 'TC_E2E_DSH_009', category: 'Positive', priority: 'Medium', title: 'Recognition, schemes and network cards: each button opens its page (nothing submitted)', data: names.join(', '),
    steps: ['Open the dashboard', 'Open each card button in a new tab (no form is submitted; external sites are not opened)'],
    expected: 'Each button opens a working SIT page; external portals are links only. For an individual Traditional Business Owner only relevant tiles are shown (BR-09-07 R1 tiles per persona).',
    actual: `${res.join('; ')}. "Startup recognition – Your startup is not recognised" card shown to the individual TBO user: ${startupCard}.`,
    remarks: (startupCard ? 'The Startup recognition tile is shown although the user holds only individual personas – BA to confirm. ' : '') + (firstBad ? 'Screenshot: the page opened by the card; the link on the dashboard is in TC_E2E_DSH_009_link.png.' : ''),
    pass, severity: 'Minor', mark: firstBad ? [page.getByText(/Page not found/i).first()] : [page.getByText('Discover More').first().locator('xpath=..')], markLabel: pass ? 'cards open their pages' : `"${firstBad}" on the dashboard opens "Page not found"` }));
});

test('TC_E2E_DSH_010 empty applications state and view-only home', async () => {
  await openDash();
  const t = await bodyText(page);
  const empty = /You have not applied for any service yet/.test(t);
  const inputs = await page.locator('main input:not([type=search]), main textarea, main select').count();
  const pass = empty && inputs === 0;
  await rec(page, dsh({ id: 'TC_E2E_DSH_010', category: 'Positive', priority: 'Low', title: 'Home is view-only and shows the empty state "You have not applied for any service yet"', data: '-',
    steps: ['Open the dashboard', 'Read "Active applications"', 'Look for editable fields in the main area'],
    expected: 'BR-09-06 Home view-only (no editable fields); UJ-IDR-09 empty state "You have not applied for any service yet".',
    actual: `Empty-state text shown: ${empty}; editable fields in the main area: ${inputs}.`, pass, severity: 'Minor', mark: [page.getByText(/You have not applied/).first()], markLabel: 'empty state, view-only' }));
});

test('TC_E2E_DSH_011 manage personas – personas listed, last one cannot be removed', async () => {
  await page.goto(MANAGE); await settle(page, 3000); await closeToasts(page);
  const t = await bodyText(page);
  const known = ['Traditional Business Owner', 'Individual Investor', 'Startup Founder / Entrepreneur', 'Mentor', 'Enabler', 'Explorer', 'Student'];
  const sect = (t.split('You are onboarded as')[1] || '').split(/Password|Login and contact/)[0];
  const listed = known.filter((k) => sect.includes(k));
  const removes = page.getByRole('button', { name: /^Remove/ });
  const nRem = await removes.count(); const states = [];
  for (let i = 0; i < nRem; i++) states.push((await removes.nth(i).isDisabled()) ? 'disabled' : 'enabled');
  const single = listed.length === 1;
  const pass = listed.includes('Traditional Business Owner') && (single ? (!nRem || states.every((s) => s === 'disabled')) : true);
  await rec(page, dsh({ id: 'TC_E2E_DSH_011', category: single ? 'Negative' : 'Positive', priority: 'High', screenName: SCREEN.settings, title: 'Manage Personas lists every persona of the user; "Remove" is disabled when only one persona is left', data: '- (nothing is removed; Remove is never clicked)',
    steps: ['Account menu > Manage Personas', 'Read "You are onboarded as"', 'Read the state of each "Remove" button (not clicked)'],
    expected: 'All personas of the user are listed with their status (UJ-IDR-09 step 3); BR-09-01: at least one persona remains – "Remove" is disabled for the last persona.',
    actual: `Listed: ${listed.join(', ') || 'none'}. Remove buttons: ${nRem ? states.join(', ') : 'none shown'}.${single ? '' : ' The user holds more than one persona, so the last-persona rule (BR-09-01) cannot be shown with this account.'}`,
    pass, severity: 'Major', mark: nRem ? [removes.first()] : [page.getByText('You are onboarded as').first().locator('xpath=..')], markLabel: pass ? 'personas listed' : (single ? '"Remove" enabled on the last persona' : 'persona missing') }));
});

test('TC_E2E_DSH_012 navigate to the profile from the dashboard', async () => {
  await openDash();
  await page.getByRole('button', { name: 'Open account menu' }).click(); await page.waitForTimeout(700);
  await page.getByRole('menu').first().getByText('Startup India Profile', { exact: true }).click();
  await settle(page, 3000);
  const t = await bodyText(page);
  const c = { name: t.includes(u.first) && t.includes(u.last), id: ID_RE.test(t), persona: /Traditional Business Owner/.test(t) };
  const pass = /\/profile/.test(page.url()) && Object.values(c).every(Boolean);
  await rec(page, dsh({ id: 'TC_E2E_DSH_012', category: 'Positive', priority: 'High', screenName: 'Web (Desktop) – Startup India Profile  /profile', journeyText: 'UJ-IDR-09 / J-IDR-018 → UJ-IDR-26 / J-IDR-017 · Dashboard → account icon > "Startup India Profile"', title: 'Account menu > "Startup India Profile" opens the user\'s own profile with name, ID and the Traditional Business Owner section', data: '-',
    steps: ['On the dashboard click the account avatar', 'Click "Startup India Profile"'], expected: 'UJ-IDR-26 trigger: account icon > "Startup India Profile" opens the user\'s profile with name, ID and the Traditional Business Owner section.',
    actual: `Opened ${page.url()}; ${Object.entries(c).map(([k, v]) => `${k}=${v}`).join(', ')}.`, pass, severity: 'Major', mark: [page.locator('main h1, main h2').first()], markLabel: pass ? 'own profile opened' : 'profile incomplete' }));
});

test('TC_E2E_DSH_013 dashboard without a session', async ({ browser }) => {
  const c2 = await browser.newContext({ viewport: { width: 1366, height: 900 } }); await A.guard(c2);
  const p2 = await c2.newPage();
  await p2.goto(DASH); await settle(p2, 3000);
  const t = await bodyText(p2);
  const onLogin = /auth-sit/.test(p2.url()) || (await p2.locator('#kc-login').count()) > 0;
  const errs = [...new Set(t.split('\n').filter((l) => /could not be loaded|session has ended|went wrong/i.test(l)).map((s) => s.trim()))];
  await rec(p2, dsh({ id: 'TC_E2E_DSH_013', category: 'Negative', priority: 'High', testUser: 'None – new browser without a session', pre: 'New browser, not logged in.',
    title: 'Opening /profile/dashboard without a session redirects to the log-in page', data: DASH, steps: ['Open a new browser (no session)', 'Go to https://sit.bhaskardev.in/profile/dashboard'],
    expected: 'The user is sent to the log-in page; no dashboard shell with errors is shown.',
    actual: onLogin ? `Redirected to the log-in page (${p2.url().slice(0, 60)}…).` : `Stays on ${p2.url()} and shows the dashboard shell with: ${errs.map((e) => '"' + e + '"').join(', ') || 'no error text'}.`,
    pass: onLogin, severity: 'Minor', mark: errs.length ? errs.slice(0, 2).map((e) => p2.getByText(e).first()) : [p2.locator('body')], markLabel: onLogin ? 'redirected to log-in' : 'no redirect to log-in' }));
  await c2.close();
});

test('TC_E2E_DSH_014 ID shown after log-in is the ID issued at sign-up', async () => {
  await openDash();
  const t = await bodyText(page);
  const shownIds = [...new Set((t.match(new RegExp(ID_RE.source, 'g')) || []))];
  const db = await withDb(async (d) => {
    const [usr] = await d.q('SELECT user_id, bhaskar_id FROM uam_user WHERE lower(email) = lower($1)', [u.email]);
    const ent = await d.q('SELECT e.bhaskar_id FROM entity_member m JOIN entity e ON e.entity_id = m.entity_id WHERE m.user_id = $1', [usr.user_id]);
    return { user: usr.bhaskar_id, entity: ent.map((x) => x.bhaskar_id) };
  }).catch((e) => ({ err: e.message }));
  const issued = u.id; // shown in the sign-up pop-up and saved by the suite that registered the account
  const u1 = A.U1();
  const pass = shownIds.length > 0 && shownIds.every((x) => x === issued);
  const idLoc = page.getByText(shownIds[0] || 'Startup India ID').first();
  await rec(page, dsh({ id: 'TC_E2E_DSH_014', category: 'Validation', priority: 'High', title: 'The Startup India (BHASKAR) ID shown after log-in is the same ID the user received at sign-up', data: `ID issued at sign-up: ${issued}`,
    steps: ['Open the dashboard', 'Read the ID in the header / account menu', 'Compare it with the ID of the sign-up pop-up (and uam_user.bhaskar_id, read-only)'],
    expected: 'BR-01-09 / RTM-0136: one BHASKAR ID per user – the dashboard shows the same ID that the sign-up pop-up, e-mail and SMS gave (Entity ID and User ID are internal and never shown).',
    actual: `Shown on the dashboard: ${shownIds.join(', ') || 'none'}. Issued at sign-up: ${issued}. Database: uam_user.bhaskar_id ${db.user || db.err}, entity.bhaskar_id ${(db.entity || []).join(', ')}.${u1.id ? ` Same for U1: sign-up pop-up ${u1.id}, onboarding page shows "IN-1126-0001BA" (TC_E2E_PER_001).` : ''}`,
    remarks: 'The pages show the bhaskar_id of the individual\'s entity record (…-0001XX) instead of the user\'s BHASKAR ID (…-1000XX) given at sign-up.',
    pass, severity: 'Major', mark: [page.getByText(/^Startup India ID:/).first(), idLoc], markLabel: pass ? 'same ID as at sign-up' : `shows ${shownIds[0] || '?'} – sign-up gave ${issued}` }));
});

test('TC_E2E_DSH_015 services page loads the schemes', async () => {
  const fails = []; const h = (r) => { if (r.url().includes('/api/') && r.status() >= 400) fails.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()}`); };
  page.on('response', h);
  await page.goto(L.BASE + '/profile/services'); await settle(page, 4000);
  page.off('response', h);
  const t = await bodyText(page);
  const errs = [...new Set(t.split('\n').map((s) => s.trim()).filter((l) => /could not be loaded|went wrong/i.test(l)))];
  const heading = (await page.locator('main h1, main h2').first().innerText().catch(() => '')).trim();
  const pass = !errs.length && !fails.length;
  await rec(page, dsh({ id: 'TC_E2E_DSH_015', category: 'Positive', priority: 'Medium', screenName: 'Web (Desktop) – Services (Government Schemes)  /profile/services', title: 'Left menu "Services" opens Government Schemes with the user\'s scheme statuses (no loading error)', data: '-',
    steps: ['On the dashboard click "Services" in the left menu', 'Read the page'], expected: 'The page lists the schemes and the user\'s scheme statuses; no "could not be loaded" message (UJ-IDR-09 tiles, RTM-0018 applications and statuses).',
    actual: `Heading "${heading}". Error texts: ${errs.map((e) => '"' + e + '"').join(', ') || 'none'}. Failed API calls: ${fails.join(', ') || 'none'}.`,
    remarks: 'No request to another host was involved (external hosts are blocked by the test, none was requested by this page).',
    pass, severity: 'Major', mark: errs.length ? errs.map((e) => page.getByText(e).first()) : [page.locator('main').first()], markLabel: pass ? 'schemes loaded' : 'scheme statuses could not be loaded (API 404)' }));
});

test('TC_E2E_DSH_016 header search placeholder', async () => {
  await openDash();
  const s = page.locator('header input[type=search]').first();
  const ph = await s.getAttribute('placeholder');
  const garbled = /â€|Ã|�/.test(ph || '');
  await rec(page, dsh({ id: 'TC_E2E_DSH_016', category: 'Validation', priority: 'Low', title: 'Header search box shows a readable placeholder text', data: '-',
    steps: ['Open the dashboard', 'Read the placeholder of the search box in the header'], expected: 'A readable hint such as "Search…".',
    actual: `Placeholder shown: "${ph}"${garbled ? ' – the ellipsis character is double-encoded (UTF-8 shown as Windows-1252: "â€¦")' : ''}.`,
    pass: !garbled, severity: 'Minor', mark: [s], markLabel: garbled ? 'placeholder garbled "Searchâ€¦."' : 'placeholder readable' }));
});

// ============================================================================================================ PROFILE
/** Open /profile/sih-profile and the "Edit Profile" dialog on the given tab; waits until saved data is loaded. */
async function openEdit(tab = 'Basic Information') {
  await page.goto(EDITP); await settle(page, 3000); await closeToasts(page);
  await page.getByRole('button', { name: 'Edit', exact: true }).first().click();
  const dlg = page.locator('[role=dialog]').last();
  await dlg.waitFor({ timeout: 15000 });
  await dlg.getByRole('tab', { name: tab, exact: true }).click().catch(() => {});
  await page.waitForTimeout(1500);
  await page.waitForFunction(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return d && [...d.querySelectorAll('input:not([type=file]):not([type=radio]), textarea')].some((i) => i.value); }, null, { timeout: 15000 }).catch(() => {});
  return dlg;
}
const dlgSave = (dlg) => dlg.getByRole('button', { name: 'Save', exact: true });
/** Read a value shown on the view page by its label (on `p`, default the main page). */
async function shown(label, p = page) {
  const l = p.getByText(label, { exact: true }).first();
  return (await l.locator('xpath=following-sibling::*[1]').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
}
/** Click Save; return the write calls, toast, whether the dialog stayed open, the selected tab and the fields with an error. */
async function saveDialog(dlg) {
  const w = writesOf(page);
  await dlgSave(dlg).click(); await page.waitForTimeout(3000);
  const t = (await toasts(page)).filter(Boolean).join(' / ');
  const open = await dlg.isVisible().catch(() => false);
  const tab = open ? ((await dlg.locator('[role=tab][aria-selected=true]').first().innerText().catch(() => '')) || '').trim() : '';
  const errFields = open ? await dlg.evaluate((root) => [...root.querySelectorAll('*')].filter((e) => e.children.length === 0 && /is required|must|invalid|before you save/i.test(e.textContent) && e.getBoundingClientRect().width)
    .map((e) => { let n = e; let l = null; for (let i = 0; i < 6 && n && !l; i++) { n = n.parentElement; l = n && n.querySelector('label'); } return `${l ? l.innerText.replace(/\s*\*\s*$/, '').replace(/\s+/g, ' ').trim() : '?'}: "${e.textContent.trim()}"`; })).catch(() => []) : [];
  return { w, t, open, tab, errFields };
}
/** Remember which sections were really saved (used by the "shown everywhere" and database cases). */
const markSaved = (k, ok) => { const d = A.rd(FILES.dp, {}) || {}; d.saved = { ...(d.saved || {}), [k]: ok }; A.wr(FILES.dp, d); };
const blockedText = (s) => (s.open ? ` The dialog stayed open on the tab "${s.tab}" with ${s.errFields.join(', ') || 'messages'}.` : '');

test('TC_E2E_PRF_001 profile shows the saved values', async () => {
  // saved values come from the database (read-only), then the profile page is compared with them
  const db = await withDb(async (d) => {
    const [usr] = await d.q('SELECT user_id, first_name, middle_name, last_name, email FROM uam_user WHERE lower(email) = lower($1)', [u.email]);
    const [cc] = await d.q('SELECT year_of_birth, gender, pincode, pan FROM contact_card WHERE user_id = $1', [usr.user_id]);
    const [pp] = await d.q(`SELECT pp.data FROM user_persona up JOIN role_master r ON r.role_id = up.role_id JOIN persona_profile pp ON pp.user_persona_id = up.user_persona_id WHERE up.user_id = $1 AND r.role_code = 'TradBizOwner' AND up.deleted_at IS NULL`, [usr.user_id]);
    return { usr, cc: cc || {}, data: (pp || {}).data || {} };
  }).catch((e) => ({ err: e.message, usr: {}, cc: {}, data: {} }));
  const pick = (o, re) => { for (const [k, v] of Object.entries(o || {})) { if (re.test(k) && typeof v === 'string') return v; if (v && typeof v === 'object' && !Array.isArray(v)) { const x = pick(v, re); if (x) return x; } } return ''; };
  const headline = pick(db.data, /^headline$/i); const business = pick(db.data, /business|organisation|organization/i);
  await page.goto(EDITP); await settle(page, 3500); await closeToasts(page);
  const t = await bodyText(page);
  const exp = { 'First Name': db.usr.first_name, 'Last Name': db.usr.last_name, 'Email ID': db.usr.email, 'Year of Birth': String(db.cc.year_of_birth || ''), 'Gender': db.cc.gender || '', 'Pin Code': db.cc.pincode || '', 'Professional Headline': headline };
  const got = {}; const bad = [];
  for (const [k, v] of Object.entries(exp)) { got[k] = await shown(k); if (v && !got[k].toLowerCase().includes(String(v).toLowerCase())) bad.push(`${k}: saved "${v}", shown "${got[k] || 'blank'}"`); }
  const businessShown = !business || t.includes(business);
  const pass = !db.err && !bad.length && businessShown && /Traditional Business Owner/.test(t);
  await rec(page, prf({ id: 'TC_E2E_PRF_001', category: 'Positive', priority: 'High', title: 'Edit Startup India Profile page shows every saved value (names, e-mail, year of birth, gender, pin code, headline, name of business)', data: Object.values(exp).filter(Boolean).join(' / ') + (business ? ` / ${business}` : ''),
    steps: ['Read the saved values of the user (read-only database session)', 'Open https://sit.bhaskardev.in/profile/sih-profile', 'Compare each section with the saved values'], expected: 'RTM-0699: one profile with common and persona sections; every saved value is shown (no blank for a saved value).',
    actual: db.err ? `DB error: ${db.err}` : (bad.length ? `Wrong / blank: ${bad.join('; ')}.` : 'All compared values shown.') + ` Name of business "${business || 'not stored'}" shown: ${businessShown}.`,
    pass, severity: 'Major', mark: [page.getByText('Basic information').first().locator('xpath=ancestor::*[.//button][1]')], markLabel: pass ? 'saved values shown' : 'saved values not shown' }));
});

test('TC_E2E_PRF_002 edit dialog tabs and locked fields', async () => {
  const dlg = await openEdit('Basic Information');
  const tabs = (await dlg.locator('button').allInnerTexts()).map((s) => s.trim()).filter((s) => /^(Basic Information|Functional Details|Contact Details|Traditional Business Owner|Individual Investor|Mentor|Enabler|Explorer|Student|Startup Founder \/ Entrepreneur)$/.test(s));
  const need4 = ['Basic Information', 'Functional Details', 'Contact Details', 'Traditional Business Owner'];
  const note = (await dlg.innerText()).match(/Fields with a lock cannot be changed[^\n]*/);
  const lock = {};
  for (const k of ['first', 'middle', 'last', 'email', 'phone', 'nationality', 'country', 'pan']) {
    if (!(await lab(dlg, F[k]).count())) { lock[k] = 'not shown'; continue; }
    const f = fld(dlg, F[k]); lock[k] = (await f.isDisabled().catch(() => false)) || (await f.getAttribute('readonly').catch(() => null)) !== null ? 'locked' : 'EDITABLE';
  }
  const editable = Object.entries(lock).filter(([, v]) => v === 'EDITABLE').map(([k]) => k);
  const pass = need4.every((x) => tabs.includes(x)) && !editable.length;
  await rec(page, prf({ id: 'TC_E2E_PRF_002', category: 'Validation', priority: 'Critical', title: 'Edit Profile: names, e-mail, mobile, nationality and PAN are locked after submit (BR-07-07, BR-26-01)', data: '-',
    steps: ['Open /profile/sih-profile', 'Click "Edit"', 'Read the tabs and the state of each identity field'],
    expected: 'Tabs Basic Information, Functional Details, Contact Details, Traditional Business Owner. Names, e-mail ID, phone number, nationality and the saved PAN cannot be changed here (BR-07-07 / BR-26-01: saved PAN read-only, server-enforced).',
    actual: `Tabs: ${tabs.join(' | ')}. ${Object.entries(lock).map(([k, v]) => `${k}: ${v}`).join(', ')}. Note: "${note ? note[0].slice(0, 200) : 'none'}".`,
    pass, severity: 'Major', mark: editable.length ? editable.map((k) => fbox(dlg, F[k])) : [fbox(dlg, F.email), fbox(dlg, F.pan)], markLabel: editable.length ? `${editable.join(', ')} editable after submit` : 'identity fields locked' }));
  if (editable.includes('pan')) {
    // server side: is a changed PAN accepted? (the original PAN is put back at once if the change goes through)
    const origPan = await fld(dlg, F.pan).inputValue();
    const newPan = L.randPan();
    await fld(dlg, F.pan).fill(newPan);
    const s = await saveDialog(dlg);
    const panNow = async () => ((await withDb((d) => d.q('SELECT c.pan FROM contact_card c JOIN uam_user x ON x.user_id = c.user_id WHERE lower(x.email) = lower($1)', [u.email])).catch(() => [{}]))[0] || {}).pan;
    const after = await panNow();
    const accepted = after === newPan;
    await page.goto(EDITP); await settle(page, 2500);
    const shownPan = await shown('PAN');
    await rec(page, prf({ id: 'TC_E2E_PRF_003', category: 'Negative', priority: 'Critical', title: 'Server refuses a change of the saved PAN after submit', data: `PAN ${origPan} changed to ${newPan}`,
      steps: ['Open Edit Profile > Basic Information', 'Change PAN to another valid individual PAN', 'Click "Save"', 'Read PAN on the profile page and in contact_card (read-only)'],
      expected: 'BR-07-07 / BR-26-01: the saved PAN cannot change and the server enforces it – the save is refused and the old PAN stays.',
      actual: `Save calls: ${s.w.join(', ') || 'none'}; toast "${s.t || 'none'}"; dialog still open: ${s.open}. contact_card.pan after the save: ${after} → changed: ${accepted}; the profile page then shows PAN "${shownPan}".`,
      remarks: accepted ? `Test housekeeping: the original PAN ${origPan} is put back right after this screenshot (shared test user).` : '',
      pass: !accepted, severity: 'Critical', mark: [page.getByText('PAN', { exact: true }).first().locator('xpath=..')], markLabel: accepted ? 'PAN changed after submit (server accepted)' : 'PAN change refused' }));
    if (accepted) {
      const d2 = await openEdit('Basic Information'); await fld(d2, F.pan).fill(origPan); const s2 = await saveDialog(d2);
      console.log(`[housekeeping] PAN put back: ${s2.w.join(', ') || 'no request'} → contact_card.pan ${await panNow()}`);
      A.wr(FILES.dp, { ...A.rd(FILES.dp, {}), panRestore: `${new Date().toISOString()} ${await panNow()}` });
    }
  }
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

/** Answer a Yes/No question (buttons or radio inputs) inside scope. */
async function setYesNo(scope, re, v) {
  const box = fbox(scope, re);
  const b = box.getByRole('button', { name: v, exact: true });
  if (await b.count()) { await b.first().click(); return; }
  const r = box.getByRole('radio', { name: v, exact: true });
  if (await r.count()) await r.first().check({ force: true });
}
async function yearsSelect(scope) {
  const s = scope.locator('select', { has: scope.locator('option', { hasText: /^\s*\d+ Years?\s*$/ }) });
  return (await s.count()) ? s.first() : null;
}

// ------------------------------------------------------------------------------------------------ negative / boundary (writes blocked)
test('TC_E2E_PRF_030 basic information – mandatory and PIN rules', async () => {
  const dlg = await openEdit('Basic Information');
  const calls = await L.blockWrites(page);
  const out = {};
  await fld(dlg, F.addr1).fill(''); await fld(dlg, F.addr1).blur();
  await fld(dlg, F.pin).fill(''); await fld(dlg, F.pin).blur(); await page.waitForTimeout(500);
  await dlgSave(dlg).click(); await page.waitForTimeout(1500);
  out.addr1 = await errOf(dlg, F.addr1); out.pin = await errOf(dlg, F.pin); out.district = await errOf(dlg, F.district).catch(() => '');
  const pinRes = [];
  for (const v of ['12345', '012345', 'AB12CD']) {
    await fld(dlg, F.pin).fill(''); await fld(dlg, F.pin).pressSequentially(v); await fld(dlg, F.pin).blur(); await page.waitForTimeout(600);
    pinRes.push(`${v} → "${await fld(dlg, F.pin).inputValue()}" ${await errOf(dlg, F.pin) || 'no message'}`);
  }
  const pass = /required/i.test(out.addr1) && /required|enter/i.test(out.pin) && calls.length === 0 && /must|valid|6/i.test(pinRes[0]) && /must|valid|start|0/i.test(pinRes[1]) && !/[A-Z]/.test(pinRes[2].split('"')[1] || '');
  await rec(page, prf({ id: 'TC_E2E_PRF_030', category: 'Validation', priority: 'High', title: 'Edit Profile > Basic Information: empty Address line 1 / Pin Code and wrongly formatted pin codes are refused; nothing is saved', data: 'Address line 1 empty, Pin Code empty; pin codes 12345, 012345, AB12CD',
    steps: ['Open Edit Profile > Basic Information', 'Clear Address line 1 and Pin Code, click Save', 'Type each wrong pin code and click outside'],
    expected: 'Required messages under Address line 1 and Pin Code; 5 digits or a leading 0 are refused with a message, letters cannot be typed; no save request is sent (UJ-IDR-26 step 1: nothing saved until all pass).',
    actual: `Address line 1: "${out.addr1 || 'no message'}"; Pin Code: "${out.pin || 'no message'}"; District: "${out.district || '-'}". Pin checks: ${pinRes.join('; ')}. Save requests sent: ${calls.join(', ') || 'none'}.`,
    pass, severity: 'Major', mark: [fbox(dlg, F.addr1), fbox(dlg, F.pin)], markLabel: pass ? 'mandatory and pin rules enforced' : 'invalid basic information accepted' }));
  await page.unroute('**/api/**');
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_036 unknown pin code', async () => {
  const dlg = await openEdit('Basic Information');
  const calls = await L.blockWrites(page);
  const st0 = await selText(dlg, F.state); const di0 = await selText(dlg, F.district);
  const pinApi = []; const h = (r) => { if (/pincode|pin-code|pin_code/i.test(r.url())) pinApi.push(`${new URL(r.url()).pathname} → ${r.status()}`); };
  page.on('response', h);
  await fld(dlg, F.pin).fill(''); await fld(dlg, F.pin).pressSequentially('999999'); await fld(dlg, F.pin).blur(); await page.waitForTimeout(3500);
  page.off('response', h);
  const m = await errOf(dlg, F.pin); const st1 = await selText(dlg, F.state); const stEn = await fld(dlg, F.state).isEnabled(); const di1 = await selText(dlg, F.district);
  const told = /not found|choose the state|select the state|type the state/i.test(m + ' ' + (await toasts(page)).join(' '));
  const pass = told && stEn;
  await rec(page, prf({ id: 'TC_E2E_PRF_036', category: 'Negative', priority: 'Medium', title: 'Unknown pin code (999999) in Edit Profile tells the user to choose state and district', data: 'Pin Code 999999 (does not exist)',
    steps: ['Open Edit Profile > Basic Information', 'Replace Pin Code with 999999', 'Click outside and wait'],
    expected: 'UJ-IDR-07 exception flow "PIN not found: type state and district" – a message says the pin was not found and State / District can be chosen; the old state and district do not stay silently.',
    actual: `Pin look-up: ${pinApi.join(', ') || 'no call seen'}. Message under Pin Code: "${m || 'none'}". State before "${st0}", after "${st1}" (enabled ${stEn}); District before "${di0}", after "${di1}". Save requests: ${calls.join(', ') || 'none'} (nothing saved).`,
    pass, severity: 'Minor', mark: [fbox(dlg, F.pin), fbox(dlg, F.state)], markLabel: pass ? 'unknown pin handled' : (stEn ? 'pin not found – no message, State reset silently' : 'unknown pin: no message, old State kept') }));
  await page.unroute('**/api/**');
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_031 functional details – mandatory, length and sector limit', async () => {
  const dlg = await openEdit('Functional Details');
  const calls = await L.blockWrites(page);
  const ml = { headline: await fld(dlg, F.headline).getAttribute('maxlength'), intro: await fld(dlg, F.intro).getAttribute('maxlength'), awards: await fld(dlg, F.awards).getAttribute('maxlength').catch(() => null) };
  await fld(dlg, F.headline).fill('A'.repeat(260)); const hl = (await fld(dlg, F.headline).inputValue()).length;
  await fld(dlg, F.intro).fill('B'.repeat(1010)); const il = (await fld(dlg, F.intro).inputValue()).length;
  let al = 'n/a'; if (await lab(dlg, F.awards).count()) { await fld(dlg, F.awards).fill('C'.repeat(510)); al = (await fld(dlg, F.awards).inputValue()).length; }
  await fld(dlg, F.headline).fill('   '); await fld(dlg, F.intro).fill('');
  await dlgSave(dlg).click(); await page.waitForTimeout(1500);
  const m = { headline: await errOf(dlg, F.headline), intro: await errOf(dlg, F.intro) };
  const six = ['Export', 'Retail', 'Toys', 'Footwear', 'Glass', 'Gaming'];
  await setChips(dlg, page, F.sectors, six).catch(() => {});
  const chosen = await chipValues(dlg, F.sectors);
  const nChosen = chosen ? chosen.split(',').filter((s) => s.trim()).length : 0;
  const secMsg = await errOf(dlg, F.sectors);
  const pass = hl <= 250 && il <= 1000 && /required/i.test(m.headline) && /required/i.test(m.intro) && (nChosen <= 5 || /5/.test(secMsg)) && calls.length === 0;
  await rec(page, prf({ id: 'TC_E2E_PRF_031', category: 'Boundary', priority: 'High', title: 'Edit Profile > Functional Details: headline / introduction mandatory and limited (250 / 1000), at most 5 additional sectors', data: 'Headline 260 chars then spaces only; introduction 1010 chars then empty; awards 510 chars; 6 additional sectors',
    steps: ['Open Edit Profile > Functional Details', 'Paste 260 characters in Professional Headline and 1010 in Brief Introduction (and 510 in Awards)', 'Make the headline spaces-only and the introduction empty, click Save', 'Select 6 additional sectors'],
    expected: 'Headline keeps at most 250, introduction 1000, awards 500 characters; spaces-only / empty mandatory fields show "… is required"; no more than 5 additional sectors can be chosen ("Please select up to 5"); nothing is saved.',
    actual: `maxlength: headline ${ml.headline}, introduction ${ml.intro}, awards ${ml.awards}. Kept: headline ${hl}, introduction ${il}, awards ${al}. Messages: headline "${m.headline || 'none'}", introduction "${m.intro || 'none'}". Sectors selected after choosing 6: ${nChosen} (${chosen}); message "${secMsg || 'none'}". Save requests: ${calls.join(', ') || 'none'}.`,
    pass, severity: 'Major', mark: [fbox(dlg, F.headline), fbox(dlg, F.sectors)], markLabel: pass ? 'limits enforced' : 'limit not enforced' }));
  await page.unroute('**/api/**');
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_032 contact details – link formats and picture type / size', async () => {
  const dlg = await openEdit('Contact Details');
  const calls = await L.blockWrites(page);
  const cases = [[F.website, 'http://mehtatraders.example.com'], [F.linkedin, 'https://www.facebook.com/aarav'], [F.x, 'https://twitter.example.com/aarav'], [F.facebook, 'facebook.com/aarav'], [F.instagram, 'https://www.facebook.com/aarav.mehta.qa'], [F.youtube, 'not a link']];
  for (const [re, v] of cases) { await fld(dlg, re).fill(v); await fld(dlg, re).blur(); }
  await dlgSave(dlg).click(); await page.waitForTimeout(1500);
  const msgs = []; for (const [re, v] of cases) msgs.push(`${String(re).replace(/[\^\\/]/g, '').slice(0, 12)} "${v}" → ${await errOf(dlg, re) || 'no message'}`);
  const pic = dlg.locator('input[type=file]').first();
  const big = path.join(L.ROOT, 'fixtures', 'e2e-a-oversize-6MB.png');
  if (!fs.existsSync(big)) fs.writeFileSync(big, Buffer.concat([fs.readFileSync(PIC), Buffer.alloc(6 * 1024 * 1024)]));
  const picRes = [];
  for (const f of [path.join(L.ROOT, 'fixtures', 'org-wrong-type.txt'), path.join(L.ROOT, 'fixtures', 'org-certificate.pdf'), big]) {
    await pic.setInputFiles(f).catch(() => {}); await page.waitForTimeout(1500);
    const m = [...(await msgIn(fbox(dlg, F.pic))), ...(await toasts(page))].filter((x) => !A.HINT_RE.test(x)).join(' / ');
    picRes.push(`${path.basename(f)} → ${m || 'no message'}`); await page.waitForTimeout(5500);
  }
  const noMsg = msgs.filter((x) => /no message$/.test(x));
  const picOk = picRes.every((x) => !/no message$/.test(x));
  const pass = !noMsg.length && picOk && calls.length === 0;
  await rec(page, prf({ id: 'TC_E2E_PRF_032', category: 'Validation', priority: 'Medium', title: 'Edit Profile > Contact Details: links must be https addresses of the right site; picture must be JPG/PNG up to 5 MB', data: cases.map((c) => c[1]).join('; ') + '; picture .txt, .pdf, 6 MB PNG',
    steps: ['Open Edit Profile > Contact Details', 'Type each wrong link and click Save', 'Choose a .txt, a .pdf and a 6 MB PNG as profile picture'],
    expected: 'Each wrong link gets a message (https only; LinkedIn / X / Facebook / Instagram / YouTube address of that site); wrong file type and files over 5 MB are refused; nothing is saved.',
    actual: `${msgs.join('; ')}. Picture: ${picRes.join('; ')}. Save requests: ${calls.join(', ') || 'none'}.`,
    pass, severity: 'Major', mark: [fbox(dlg, F.website), fbox(dlg, F.x)], markLabel: pass ? 'wrong links / files refused' : 'wrong link or file accepted' }));
  await page.unroute('**/api/**');
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_033 secondary contact rules', async () => {
  const dlg = await openEdit('Basic Information');
  const calls = await L.blockWrites(page);
  const res = [];
  for (const v of ['12345', '5123456789', u.phone]) {
    await fld(dlg, F.secPhone).fill(''); await fld(dlg, F.secPhone).pressSequentially(v); await fld(dlg, F.secPhone).blur(); await page.waitForTimeout(500);
    res.push(`phone ${v === u.phone ? v + ' (own mobile)' : v} → ${await errOf(dlg, F.secPhone) || 'no message'}; Verify enabled ${await fbox(dlg, F.secPhone).getByRole('button', { name: /Verify/ }).isEnabled().catch(() => 'n/a')}`);
  }
  await fld(dlg, F.secPhone).fill('');
  for (const v of ['abc@', u.email]) {
    await fld(dlg, F.secMail).fill(v); await fld(dlg, F.secMail).blur(); await page.waitForTimeout(500);
    res.push(`e-mail ${v === u.email ? 'own e-mail' : v} → ${await errOf(dlg, F.secMail) || 'no message'}; Verify enabled ${await fbox(dlg, F.secMail).getByRole('button', { name: /Verify/ }).isEnabled().catch(() => 'n/a')}`);
  }
  const pass = res.every((r) => !/no message;/.test(r)) && calls.length === 0;
  await rec(page, prf({ id: 'TC_E2E_PRF_033', category: 'Validation', priority: 'Medium', title: 'Secondary phone / e-mail must be valid and different from the primary ones', data: 'Phones 12345, 5123456789, own mobile; e-mails "abc@", own e-mail',
    steps: ['Open Edit Profile > Basic Information', 'Type each secondary phone and click outside', 'Type each secondary e-mail and click outside'],
    expected: 'Short / wrong-start numbers and an invalid e-mail get a message; the user\'s own mobile / e-mail cannot be the secondary one; "Verify" stays disabled for invalid values.',
    actual: res.join('; ') + `. Save requests: ${calls.join(', ') || 'none'}.`, pass, severity: 'Minor', mark: [fbox(dlg, F.secPhone), fbox(dlg, F.secMail)], markLabel: pass ? 'secondary contact rules' : 'invalid secondary contact accepted' }));
  await page.unroute('**/api/**');
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_034 persona tab – mandatory fields', async () => {
  const dlg = await openEdit('Traditional Business Owner');
  const has = await lab(dlg, F.business).count();
  test.skip(!has, 'no Traditional Business Owner tab');
  const calls = await L.blockWrites(page);
  const ml = await fld(dlg, F.business).getAttribute('maxlength');
  await fld(dlg, F.business).fill('X'.repeat(300)); const bl = (await fld(dlg, F.business).inputValue()).length;
  const roleOpts = await fld(dlg, F.role).evaluate((s) => [...s.options].map((o) => (o.disabled ? '(disabled) ' : '') + o.text.trim()));
  await fld(dlg, F.business).fill('   ');
  await dlgSave(dlg).click(); await page.waitForTimeout(1500);
  const m = { business: await errOf(dlg, F.business) };
  const pass = /required/i.test(m.business) && calls.length === 0 && bl <= 150;
  await fld(dlg, F.business).fill('X'.repeat(300)); await fld(dlg, F.business).blur(); await page.waitForTimeout(300);
  await rec(page, prf({ id: 'TC_E2E_PRF_034', category: 'Boundary', priority: 'Medium', title: 'Edit Profile > Traditional Business Owner: Name of business is mandatory and has a length limit', data: 'Name of business spaces only; Name of business 300 characters',
    steps: ['Open Edit Profile > Traditional Business Owner tab', 'Make Name of business spaces only and click Save', 'Paste 300 characters in Name of business'],
    expected: 'Spaces only: "Name of business is required" and nothing is saved; the name is limited in length (other name fields stop at 150 characters, the sign-up entity name at 150).',
    actual: `Spaces only → "${m.business || 'no message'}"; save requests: ${calls.join(', ') || 'none'}. maxlength ${ml}; 300 typed → ${bl} kept, no message. Current role options: ${roleOpts.join(', ')} (the placeholder cannot be chosen again, so the role cannot be emptied).`,
    pass, severity: 'Minor', mark: [fbox(dlg, F.business)], markLabel: pass ? 'mandatory and limited' : (bl > 150 ? `no length limit on Name of business (${bl} characters kept)` : 'empty name of business accepted') }));
  await page.unroute('**/api/**');
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_035 cancel discards changes', async () => {
  let dlg = await openEdit('Functional Details');
  const before = await fld(dlg, F.headline).inputValue();
  await fld(dlg, F.headline).fill('Temporary headline that must not be saved');
  const w = writesOf(page);
  await dlg.getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(1200);
  dlg = await openEdit('Functional Details');
  const after = await fld(dlg, F.headline).inputValue();
  const pass = after === before && !w.length;
  await rec(page, prf({ id: 'TC_E2E_PRF_035', category: 'Negative', priority: 'Medium', title: '"Cancel" in Edit Profile discards the typed changes', data: 'Headline changed to "Temporary headline that must not be saved"',
    steps: ['Open Edit Profile > Functional Details', 'Change Professional Headline', 'Click Cancel', 'Open Edit Profile again'], expected: 'UJ-IDR-26 step 1: "Cancel" discards – the saved headline is shown again and nothing was sent.',
    actual: `Headline before "${before}", after reopening "${after}"; save requests: ${w.join(', ') || 'none'}.`, pass, severity: 'Major', mark: [fbox(dlg, F.headline)], markLabel: pass ? 'changes discarded' : 'cancelled change saved' }));
  await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

// ------------------------------------------------------------------------------------------------ positive edits (real saves)
/** Keep the values a shared user had before the edits (restored by the housekeeping step at the end). */
const saveOrig = (key, obj) => { if (u.isU1) return; const d = A.rd(FILES.dp, {}) || {}; d.orig = d.orig || {}; if (!d.orig[key]) { d.orig[key] = obj; A.wr(FILES.dp, d); } };
const chipArr = async (scope, re) => (await fbox(scope, re).locator('button[aria-pressed="true"]').allInnerTexts()).map((s) => s.trim());

test('TC_E2E_PRF_010 basic information edited and saved', async () => {
  const dlg = await openEdit('Basic Information');
  const old = { yob: await selText(dlg, F.yob), gender: await selText(dlg, F.gender), pin: await fld(dlg, F.pin).inputValue(), district: await selText(dlg, F.district), addr1: await fld(dlg, F.addr1).inputValue() };
  saveOrig('basic', { ...old, state: await selText(dlg, F.state), addr2: await fld(dlg, F.addr2).inputValue(), addr3: await fld(dlg, F.addr3).inputValue(), secPhone: await fld(dlg, F.secPhone).inputValue() });
  await choose(dlg, F.yob, NEW.yob); await choose(dlg, F.gender, NEW.gender);
  await fld(dlg, F.pin).fill(NEW.pin); await fld(dlg, F.pin).blur(); await page.waitForTimeout(3500);
  if (!(await selText(dlg, F.state)).includes(NEW.state) && await fld(dlg, F.state).isEnabled()) { await choose(dlg, F.state, NEW.state); await page.waitForTimeout(1500); }
  await page.waitForTimeout(1000);
  await choose(dlg, F.district, NEW.district);
  await fld(dlg, F.addr1).fill(NEW.addr1); await fld(dlg, F.addr2).fill(NEW.addr2); await fld(dlg, F.addr3).fill(NEW.addr3);
  const s = await saveDialog(dlg);
  markSaved('cc', s.w.some((x) => /contact-card → 2\d\d/.test(x)));
  markSaved('address', !s.open && !failed(s.w));
  // read what the profile page shows now (second tab, so the dialog with its messages stays visible for the evidence)
  const p2 = await ctx.newPage(); await p2.goto(EDITP); await settle(p2, 3000);
  const view = { yob: await shown('Year of Birth', p2), gender: await shown('Gender', p2), pin: await shown('Pin Code', p2), state: await shown('State', p2), district: await shown('District', p2), addr1: await shown('Address line 1', p2), addr2: await shown('Address line 2', p2), addr3: await shown('Address line 3', p2) };
  await p2.close();
  const ok = view.yob === NEW.yob && view.gender === NEW.gender && view.pin === NEW.pin && view.state.includes(NEW.state) && view.district.includes(NEW.district) && view.addr1 === NEW.addr1 && view.addr2 === NEW.addr2 && view.addr3 === NEW.addr3;
  const partial = !ok && view.yob === NEW.yob && view.addr1 !== NEW.addr1;
  await rec(page, prf({ id: 'TC_E2E_PRF_010', category: 'Positive', priority: 'Critical', title: 'Basic Information edited (year of birth, gender, pin code, state, district, address lines 1-3) is saved and shown', data: `${old.yob}→${NEW.yob}; ${old.gender}→${NEW.gender}; ${old.pin}→${NEW.pin} (${NEW.state}); ${old.district}→${NEW.district}; address "${NEW.addr1}", "${NEW.addr2}", "${NEW.addr3}"`,
    steps: ['Open /profile/sih-profile > Edit > Basic Information', `Change Year of Birth to ${NEW.yob} and Gender to ${NEW.gender}`, `Change Pin Code to ${NEW.pin} (state fills in) and District to ${NEW.district}`, 'Change Address lines 1-3', 'Click Save', 'Read the profile page'],
    expected: 'Save succeeds (HTTP 2xx, dialog closes); the profile page shows every new value (UJ-IDR-26 step 1: nothing saved until all pass; other changes publish at once, BR-26-03).',
    actual: `Save calls: ${s.w.join(', ') || 'none'}; toast "${s.t || 'none'}".${blockedText(s)} Profile page now shows: ${JSON.stringify(view)}${partial ? ' – year of birth, gender, pin, state and district were saved (Contact Card call) but the address lines were not: the save was split and half of it failed.' : '.'}`,
    pass: ok && !failed(s.w), severity: 'Major', mark: s.open ? [dlg.getByText(/is required/).first(), dlg.locator('[role=tab][aria-selected=true]').first()] : [page.getByText('Year of Birth', { exact: true }).first()],
    markLabel: ok ? 'new basic information saved' : (partial ? 'only half saved – Save stopped by "This field is required" on another tab' : 'basic information not saved') }));
  if (s.open) await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_011 functional details edited and saved', async () => {
  const dlg = await openEdit('Functional Details');
  const ys0 = await yearsSelect(dlg);
  saveOrig('func', { headline: await fld(dlg, F.headline).inputValue(), intro: await fld(dlg, F.intro).inputValue(), primary: await selText(dlg, F.primary), sectors: await chipArr(dlg, F.sectors),
    stakeholders: await chipArr(dlg, F.stakeholder), stage: await chipArr(dlg, F.stage), awards: await fld(dlg, F.awards).inputValue().catch(() => ''), years: ys0 ? await ys0.evaluate((e) => (e.selectedOptions[0] ? e.selectedOptions[0].text : '')) : '' });
  await fld(dlg, F.headline).fill(NEW.headline); await fld(dlg, F.intro).fill(NEW.intro);
  await choose(dlg, F.primary, NEW.primary);
  await setChips(dlg, page, F.sectors, NEW.sectors);
  if (await lab(dlg, F.prof).count()) { await setYesNo(dlg, F.prof, 'Yes'); await page.waitForTimeout(500); const ys = await yearsSelect(dlg); if (ys) await ys.selectOption({ label: NEW.years }).catch(() => {}); }
  await setChips(dlg, page, F.stakeholder, NEW.stakeholders);
  await setChips(dlg, page, F.stage, NEW.stage);
  if (await lab(dlg, F.awards).count()) await fld(dlg, F.awards).fill(NEW.awards);
  const s = await saveDialog(dlg);
  const saved = !s.open && !failed(s.w) && s.w.length > 0;
  markSaved('func', saved);
  await rec(page, prf({ id: 'TC_E2E_PRF_011', category: 'Positive', priority: 'Critical', title: 'Functional Details edited (headline, introduction, primary and additional sectors, professional, stakeholders, stage) are saved', data: `Headline "${NEW.headline}"; primary ${NEW.primary}; sectors ${NEW.sectors.join(', ')}; years ${NEW.years}; stakeholders ${NEW.stakeholders.join(', ')} (Startups removed); stage ${NEW.stage.join(', ')}`,
    steps: ['Open Edit Profile > Functional Details', 'Change every field', 'Click Save'],
    expected: 'Save succeeds (HTTP 2xx) and the dialog closes; the new values are kept (checked again in TC_E2E_PRF_015 / 016).',
    actual: `Save calls: ${s.w.join(', ') || 'none – nothing was sent'}; toast "${s.t || 'none'}".${blockedText(s)}`,
    remarks: s.open ? 'The blocking fields belong to the Traditional Business Owner tab; filling them makes the server refuse the save (HTTP 400, TC_E2E_PRF_013), so these details cannot be saved at all.' : '',
    pass: saved, severity: 'Major', mark: s.open ? [dlg.getByText(/is required/).first(), dlg.locator('[role=tab][aria-selected=true]').first()] : [page.locator('main').first()],
    markLabel: saved ? 'functional details saved' : 'Save blocked by "This field is required" on the Traditional Business Owner tab' }));
  if (s.open) await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_012 contact details and picture edited and saved', async () => {
  const dlg = await openEdit('Contact Details');
  const o = {}; for (const k of ['website', 'linkedin', 'x', 'facebook', 'instagram', 'youtube']) o[k] = await fld(dlg, F[k]).inputValue();
  saveOrig('contact', o);
  for (const k of ['website', 'linkedin', 'x', 'facebook', 'instagram', 'youtube']) await fld(dlg, F[k]).fill(NEW[k]);
  await dlg.locator('input[type=file]').first().setInputFiles(PIC).catch(() => {}); await page.waitForTimeout(2000);
  const s = await saveDialog(dlg);
  const saved = !s.open && !failed(s.w) && s.w.length > 0;
  markSaved('contact', saved);
  await rec(page, prf({ id: 'TC_E2E_PRF_012', category: 'Positive', priority: 'High', title: 'Contact Details edited (website, LinkedIn, X, Facebook, Instagram, YouTube, profile picture) are saved', data: `${NEW.website}; ${NEW.linkedin}; ${NEW.x}; ${NEW.facebook}; ${NEW.instagram}; ${NEW.youtube}; picture square-profile.png (square PNG)`,
    steps: ['Open Edit Profile > Contact Details', 'Type the six links and choose the square PNG as profile picture', 'Click Save'],
    expected: 'Save succeeds (HTTP 2xx) and the dialog closes; links and picture are kept (checked again in TC_E2E_PRF_015 / 016).',
    actual: `Save calls: ${s.w.join(', ') || 'none – nothing was sent'}; toast "${s.t || 'none'}".${blockedText(s)}`,
    remarks: s.open ? 'Same cause as TC_E2E_PRF_011: the mandatory State / District of the business (Traditional Business Owner tab) block the save and cannot be saved themselves (TC_E2E_PRF_013).' : '',
    pass: saved, severity: 'Major', mark: s.open ? [dlg.getByText(/is required/).first(), dlg.locator('[role=tab][aria-selected=true]').first()] : [page.locator('main').first()],
    markLabel: saved ? 'links and picture saved' : 'Save blocked by "This field is required" on the Traditional Business Owner tab' }));
  if (s.open) await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_013 persona tab edited and saved', async () => {
  const dlg = await openEdit('Traditional Business Owner');
  test.skip(!(await lab(dlg, F.business).count()), 'no Traditional Business Owner tab');
  saveOrig('tbo', { business: await fld(dlg, F.business).inputValue(), bizPin: await fld(dlg, F.bizPin).inputValue().catch(() => ''), bizState: await selText(dlg, F.bizState), bizDistrict: await selText(dlg, F.bizDistrict), role: await selText(dlg, F.role) });
  await fld(dlg, F.business).fill(NEW.business);
  if (await lab(dlg, F.bizPin).count()) { await fld(dlg, F.bizPin).fill(NEW.bizPin); await fld(dlg, F.bizPin).blur(); await page.waitForTimeout(3000); }
  if (!(await selText(dlg, F.bizState)).includes(NEW.bizState) && await fld(dlg, F.bizState).isEnabled()) { await choose(dlg, F.bizState, NEW.bizState); await page.waitForTimeout(1500); }
  await choose(dlg, F.bizDistrict, NEW.bizDistrict);
  await choose(dlg, F.role, NEW.role);
  const errs = []; const h = async (r) => { if (r.url().includes('/api/') && r.request().method() !== 'GET' && r.status() >= 400) errs.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()} ${(await r.text().catch(() => '')).replace(/"(correlationId|instance|type)":"[^"]*",?/g, '').slice(0, 400)}`); };
  page.on('response', h);
  const s = await saveDialog(dlg);
  page.off('response', h);
  const saved = !s.open && !failed(s.w) && s.w.length > 0;
  markSaved('tbo', saved);
  const toast = page.locator('.Toastify__toast').first();
  await rec(page, prf({ id: 'TC_E2E_PRF_013', category: 'Positive', priority: 'Critical', title: 'Traditional Business Owner details edited (name of business, pin, state, district of the business, current role) are saved', data: `"${NEW.business}", pin ${NEW.bizPin}, ${NEW.bizState} / ${NEW.bizDistrict}, role ${NEW.role}`,
    steps: ['Open Edit Profile > Traditional Business Owner tab', 'Change Name of business, Pin code, State and District of the business and Current role', 'Click Save'],
    expected: 'Save succeeds (HTTP 2xx) and the dialog closes (IDR-F018); the new values are kept.',
    actual: `Save calls: ${s.w.join(', ') || 'none'}. Refused: ${errs.join(' | ') || 'none'}. Toast: "${(s.t || 'none').replace(/\n+/g, ' ')}". Dialog still open: ${s.open}.`,
    pass: saved, severity: 'Critical', mark: (await toast.count()) ? [fbox(dlg, F.bizState), toast] : [fbox(dlg, F.bizState), fbox(dlg, F.bizDistrict)],
    markLabel: saved ? 'persona details saved' : 'HTTP 400: pin / state / district "is not a field of this form"' }));
  if (s.open) await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

test('TC_E2E_PRF_014 secondary phone saved', async () => {
  const dlg = await openEdit('Basic Information');
  await fld(dlg, F.secPhone).fill(NEW.secPhone); await fld(dlg, F.secPhone).blur(); await page.waitForTimeout(500);
  const verify = await fbox(dlg, F.secPhone).getByRole('button', { name: /Verify/ }).isEnabled().catch(() => 'n/a');
  const s = await saveDialog(dlg);
  const saved = !s.open && !failed(s.w) && s.w.length > 0;
  markSaved('secPhone', saved);
  const askedVerify = s.errFields.some((e) => /verify/i.test(e));
  await rec(page, prf({ id: 'TC_E2E_PRF_014', category: 'Positive', priority: 'Medium', title: 'Secondary Phone Number can be added and saved (or the form asks to verify it first)', data: `+91 ${NEW.secPhone} (no OTP requested)`,
    steps: ['Open Edit Profile > Basic Information', 'Type a secondary phone number', 'Click Save without "Verify"'],
    expected: 'Either the number is saved (shown again as unverified) or the form asks to verify it first with a clear message – never lost silently.',
    actual: `Verify enabled: ${verify}. Save calls: ${s.w.join(', ') || 'none – nothing was sent'}; toast "${s.t || 'none'}".${blockedText(s)}`,
    remarks: s.open && !askedVerify ? 'Same cause as TC_E2E_PRF_011: the save stops on the Traditional Business Owner tab (State / District of the business required, not savable – TC_E2E_PRF_013).' : '',
    pass: saved || askedVerify, severity: 'Major', mark: askedVerify ? [fbox(dlg, F.secPhone)] : s.open ? [dlg.getByText(/is required/).first(), dlg.locator('[role=tab][aria-selected=true]').first()] : [page.locator('main').first()],
    markLabel: saved ? 'secondary phone saved' : (askedVerify ? 'verification asked' : 'Save blocked by "This field is required" on the Traditional Business Owner tab') }));
  if (s.open) await dlg.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
});

/** Values that were really saved in TC_E2E_PRF_010-014 (sections whose save failed are listed separately). */
function expectedSaved() {
  const sv = (A.rd(FILES.dp, {}) || {}).saved || {};
  const view = []; const db = []; const blocked = [];
  if (sv.cc) { view.push(['Year of Birth', NEW.yob], ['Gender', NEW.gender], ['Pin Code', NEW.pin], ['District', NEW.district]); db.push('cc'); } else blocked.push('year of birth / gender / pin / district');
  if (sv.address) view.push(['Address line 1', NEW.addr1]); else blocked.push('address lines (TC_E2E_PRF_010)');
  if (sv.func) view.push(['Professional Headline', NEW.headline], ['Primary sector (of expertise / investment / focus)', NEW.primary]); else blocked.push('functional details (TC_E2E_PRF_011)');
  if (sv.contact) view.push(['Website / blog (https)', NEW.website], ['LinkedIn (in https format)', NEW.linkedin]); else blocked.push('links and picture (TC_E2E_PRF_012)');
  if (sv.tbo) view.push(['Name of business', NEW.business], ['Current role', NEW.role]); else blocked.push('Traditional Business Owner details (TC_E2E_PRF_013)');
  if (sv.secPhone) view.push(['Secondary Phone Number', NEW.secPhone]); else blocked.push('secondary phone (TC_E2E_PRF_014)');
  return { sv, view, blocked };
}

test('TC_E2E_PRF_015 new values shown on the profile and the dashboard', async () => {
  const { view, blocked } = expectedSaved();
  await page.goto(EDITP); await settle(page, 3500);
  const res = []; for (const [label, v] of view) { const got = await shown(label); res.push({ label, v, got, ok: got.toLowerCase().includes(String(v).toLowerCase()) }); }
  const bad = res.filter((r) => !r.ok);
  const nat = await shown('Nationality');
  await openDash();
  const dt = await bodyText(page);
  const pct = Number((dt.match(/Traditional Business Owner[\s\S]{0,160}?(\d+)% complete/) || ['', 'NaN'])[1]);
  const before = Number(A.rd(u.isU1 ? FILES.u1 : FILES.dp, {}).pctBeforeEdits);
  const pass = view.length > 0 && !bad.length && pct >= before;
  await page.goto(EDITP); await settle(page, 3000);
  await rec(page, prf({ id: 'TC_E2E_PRF_015', category: 'Positive', priority: 'High', screenName: `${SCREEN.prof}; ${SCREEN.dash}`, title: 'Every value that was saved is shown on the Edit Profile page and the dashboard still shows the persona completion', data: view.map(([l, v]) => `${l}: ${v}`).join('; ') || 'no section could be saved',
    steps: ['Open /profile/sih-profile and read each saved value', 'Open the dashboard and read the persona completion'],
    expected: 'Each saved value is shown on the profile page at once (BR-26-03: changes publish at once for individuals); the dashboard completion does not drop.',
    actual: `${res.map((r) => `${r.label} "${r.got || 'blank'}"${r.ok ? '' : ' (expected "' + r.v + '")'}`).join('; ') || 'nothing to compare'}. Nationality shown as "${nat}". Dashboard completion ${pct}% (before the edits ${before}%). Not saved and therefore not compared: ${blocked.join(', ') || 'none'}.`,
    remarks: blocked.length ? 'Only the Contact Card part could be saved; the persona sections are blocked by TC_E2E_PRF_011-014 (one root cause, TC_E2E_PRF_013).' : '',
    pass, severity: 'Major', mark: [page.getByText('Year of Birth', { exact: true }).first().locator('xpath=..'), page.getByText('District', { exact: true }).first().locator('xpath=..')], markLabel: pass ? 'saved values shown' : 'saved values not shown' }));
});

test('TC_E2E_PRF_016 database holds the new values', async () => {
  const { sv, blocked } = expectedSaved();
  const db = await withDb(async (d) => {
    const [usr] = await d.q('SELECT user_id, first_name, last_name, email, mobile_number FROM uam_user WHERE lower(email) = lower($1)', [u.email]);
    const [cc] = await d.q(`SELECT year_of_birth, gender, pincode, state_code, district_code, pan, secondary_phone, is_primary, to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS updated_utc FROM contact_card WHERE user_id = $1`, [usr.user_id]);
    const per = await d.q(`SELECT r.role_code, up.completion_pct, pp.data, to_char(pp.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS updated_utc
      FROM user_persona up JOIN role_master r ON r.role_id = up.role_id JOIN persona_profile pp ON pp.user_persona_id = up.user_persona_id WHERE up.user_id = $1 AND up.deleted_at IS NULL AND r.role_code = 'TradBizOwner'`, [usr.user_id]);
    return { usr, cc, per };
  }).catch((e) => ({ err: e.message }));
  const cc = db.cc || {}; const p = (db.per || [])[0] || {};
  const blob = JSON.stringify(p.data || {});
  const checks = [];
  if (sv.cc) checks.push(['contact_card.year_of_birth', String(cc.year_of_birth) === NEW.yob], ['contact_card.gender', /^o/i.test(cc.gender || '')], ['contact_card.pincode', cc.pincode === NEW.pin], ['contact_card.district_code set', !!cc.district_code]);
  if (sv.address) checks.push(['address line 1 in persona data', blob.includes(NEW.addr1)]);
  if (sv.func) checks.push(['headline in persona data', blob.includes(NEW.headline)]);
  if (sv.contact) checks.push(['website in persona data', blob.includes(NEW.website)]);
  if (sv.tbo) checks.push(['name of business in persona data', blob.includes(NEW.business)]);
  if (sv.secPhone) checks.push(['contact_card.secondary_phone', cc.secondary_phone === NEW.secPhone]);
  const notSaved = [['address line 1', NEW.addr1], ['headline', NEW.headline], ['name of business', NEW.business], ['website', NEW.website]].filter(([, v]) => !blob.includes(v)).map(([k]) => k);
  const identity = db.usr && db.usr.email === u.email && String(db.usr.mobile_number || '').endsWith(u.phone) && db.usr.first_name === u.first;
  const okChecks = checks.filter((c) => !c[1]).map((c) => c[0]);
  const rows = [{ table: 'contact_card', ...cc }, { table: 'persona_profile (TradBizOwner)', completion_pct: p.completion_pct, updated_utc: p.updated_utc, checks: checks.map((c) => `${c[0]}=${c[1]}`).join('; '), not_in_persona_data: notSaved.join(', ') || 'none' }];
  const hi = await A.showDb(page, `${u.id} – contact_card and persona_profile after the edits`, 'SELECT year_of_birth, gender, pincode, state_code, district_code, pan, secondary_phone … FROM contact_card WHERE user_id = <user>;\nSELECT r.role_code, up.completion_pct, pp.data FROM user_persona up JOIN role_master r … JOIN persona_profile pp … WHERE up.user_id = <user> AND r.role_code = \'TradBizOwner\'', rows, ['year_of_birth', 'pincode', 'checks']);
  const pass = !db.err && checks.length > 0 && !okChecks.length && !!identity && cc.pan === 'SAJPY9669Q';
  await rec(page, prf({ id: 'TC_E2E_PRF_016', category: 'Positive', priority: 'High', screenName: SCREEN.db, title: 'Database (read-only) holds every value that was saved; e-mail, mobile, names and PAN are unchanged', data: `contact_card and persona_profile of ${u.email}`,
    steps: ['Open a read-only database session', 'Read contact_card and persona_profile of the user', 'Compare with the values saved in TC_E2E_PRF_010-014'],
    expected: 'The saved values are stored (contact_card: year of birth 1988, gender Others, pin 400001, district; persona_profile: the persona sections that were saved); uam_user e-mail, mobile and names and the PAN are unchanged.',
    actual: db.err ? `DB error: ${db.err}` : `contact_card ${JSON.stringify(cc)}. Checks: ${checks.map((c) => `${c[0]}=${c[1]}`).join('; ')}. Not in the persona data (not saved): ${notSaved.join(', ') || 'none'}. Identity unchanged: ${!!identity}; PAN ${cc.pan}. Not compared (save blocked): ${blocked.join(', ') || 'none'}.`,
    pass, severity: 'Major', mark: hi, markLabel: pass ? 'database matches the saved values' : 'database differs from the saved values' }));
});

test('TC_E2E_PRF_020 privacy (visibility) settings saved', async () => {
  await page.goto(PRIVACY); await settle(page, 3000);
  const rows = page.locator('table tr').filter({ has: page.locator('select') });
  const n = await rows.count();
  const before = []; const opts = [];
  for (let i = 0; i < n; i++) { const name = (await rows.nth(i).innerText()).split('\n')[0].trim(); const s = rows.nth(i).locator('select'); before.push([name, await s.evaluate((e) => e.selectedOptions[0].text.trim())]); opts.push([name, await s.evaluate((e) => [...e.options].map((o) => o.text.trim()))]); }
  const panRow = opts.find((o) => /PAN/.test(o[0]));
  const target = { General: 'Logged-in users', Contact: 'Connections', 'Supporting documents': 'Private', 'Connection list': 'Logged-in users' };
  for (let i = 0; i < n; i++) { const name = before[i][0]; const k = Object.keys(target).find((x) => name.startsWith(x)); if (k) await rows.nth(i).locator('select').selectOption({ label: target[k] }); }
  const dir = page.locator('#privacy-directory'); const dir0 = await dir.isChecked().catch(() => null);
  if (!u.isU1) { const d = A.rd(FILES.dp, {}) || {}; d.orig = d.orig || {}; const op = d.orig.privacy || {}; d.orig.privacy = { rows: op.rows || before, directory: op.directory !== undefined ? op.directory : dir0 }; A.wr(FILES.dp, d); }
  if (dir0 !== null) await dir.click({ force: true });
  const w = writesOf(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click(); await page.waitForTimeout(2500);
  const t = (await toasts(page)).filter(Boolean).join(' / ');
  await page.goto(PRIVACY); await settle(page, 3000);
  const after = []; for (let i = 0; i < n; i++) after.push([(await rows.nth(i).innerText()).split('\n')[0].trim(), await rows.nth(i).locator('select').evaluate((e) => e.selectedOptions[0].text.trim())]);
  const dir1 = await dir.isChecked().catch(() => null);
  const kept = Object.entries(target).every(([k, v]) => after.some(([nm, val]) => nm.startsWith(k) && val === v));
  const noPublicPan = panRow ? !panRow[1].includes('Public') : false;
  const pass = kept && noPublicPan && !failed(w) && dir1 !== dir0;
  await rec(page, prf({ id: 'TC_E2E_PRF_020', category: 'Positive', priority: 'High', screenName: SCREEN.privacy, journeyText: JOURNEY.privacy, title: 'Privacy settings: section visibility and the directory choice are saved; PAN / turnover / revenue can never be Public', data: Object.entries(target).map(([k, v]) => `${k} → ${v}`).join('; ') + `; directory ${dir0} → ${!dir0}`,
    steps: ['Account menu > Account settings > Privacy settings (/profile/visibility)', 'Change the level of each section and the directory tick box', 'Click Save', 'Reload the page'],
    expected: 'BR-10-13 / BR-26-11: levels Public, Logged-in users, Connections, Private; PAN, turnover and revenue never Public; the choices are saved and shown again after reload (J-IDR-109, RTM-0746).',
    actual: `Before: ${before.map((b) => b.join('=')).join(', ')}. PAN row options: ${panRow ? panRow[1].join('/') : 'row not found'}. Save calls: ${w.join(', ') || 'none'}; toast "${t || 'none'}". After reload: ${after.map((b) => b.join('=')).join(', ')}; directory ${dir1}.`,
    pass, severity: 'Major', mark: [page.locator('table').first()], markLabel: pass ? 'visibility saved' : 'visibility not saved' }));
});

test('TC_E2E_PRF_021 notification settings', async () => {
  await page.goto(NOTIF); await settle(page, 3500);
  const t = await bodyText(page);
  const unavailable = /not available right now|could not be loaded|went wrong/i.test(t);
  const toggles = await page.locator('main input[type=checkbox], main [role=switch]').count();
  let saved = 'not tried';
  if (!unavailable && toggles) {
    const sw = page.locator('main input[type=checkbox]:not([disabled]), main [role=switch]:not([aria-disabled=true])').first();
    await sw.click({ force: true }); const w = writesOf(page);
    await page.getByRole('button', { name: /Save/ }).first().click().catch(() => {}); await page.waitForTimeout(2500);
    saved = `${w.join(', ') || 'no request'}; toast "${(await toasts(page)).join(' / ') || 'none'}"`;
  }
  const pass = !unavailable && toggles > 0;
  await rec(page, prf({ id: 'TC_E2E_PRF_021', category: 'Positive', priority: 'Medium', screenName: 'Web (Desktop) – Settings > Notification settings  /profile/notification-settings', journeyText: 'UJ-IDR-10 / J-IDR-008 · Notification settings',
    title: 'Notification settings open with e-mail / SMS / in-app switches per group and can be saved', data: 'One switch changed',
    steps: ['Account menu > Account settings > Notification settings', 'Change one switch', 'Click Save'],
    expected: 'UJ-IDR-10 step 5 / BR-10-07: one row per notification group with e-mail, SMS and in-app switches, mandatory ones fixed on ("Always sent"), digest choice; "Save" shows "Settings saved".',
    actual: unavailable ? `Page shows: "${(t.match(/[^\n]*(not available right now|could not be loaded|went wrong)[^\n]*/i) || [''])[0].trim()}"; switches: ${toggles}.` : `Switches: ${toggles}; save: ${saved}.`,
    pass, severity: 'Major', mark: [page.getByText(/not available right now|could not be loaded|went wrong/i).first().or(page.locator('main').first())], markLabel: pass ? 'notification settings' : 'notification settings not available' }));
});

// ------------------------------------------------------------------------------------------------ housekeeping (not a test case)
test('housekeeping – put back the values the shared user had before the edits (no record)', async () => {
  test.setTimeout(300_000);
  test.skip(u.isU1, 'the suite\'s own U1 keeps the edited values');
  const o = (A.rd(FILES.dp, {}) || {}).orig || {};
  const log = [];
  const tryStep = async (name, fn) => { try { const s = await fn(); log.push(`${name}: ${s ? (s.w.join(', ') || 'no request') + (s.open ? ' (dialog still open)' : '') : 'skipped'}`); } catch (e) { log.push(`${name}: ERROR ${e.message.split('\n')[0]}`); await page.keyboard.press('Escape').catch(() => {}); } };
  if (o.basic) await tryStep('basic', async () => {
    const dlg = await openEdit('Basic Information');
    await choose(dlg, F.yob, o.basic.yob); await choose(dlg, F.gender, o.basic.gender);
    await fld(dlg, F.pin).fill(o.basic.pin); await fld(dlg, F.pin).blur(); await page.waitForTimeout(3500);
    if (o.basic.state && !(await selText(dlg, F.state)).includes(o.basic.state) && await fld(dlg, F.state).isEnabled()) { await choose(dlg, F.state, o.basic.state); await page.waitForTimeout(1500); }
    await page.waitForTimeout(800); await choose(dlg, F.district, o.basic.district);
    await fld(dlg, F.addr1).fill(o.basic.addr1); await fld(dlg, F.addr2).fill(o.basic.addr2 || ''); await fld(dlg, F.addr3).fill(o.basic.addr3 || ''); await fld(dlg, F.secPhone).fill(o.basic.secPhone || '');
    return saveDialog(dlg);
  });
  if (o.func) await tryStep('functional', async () => {
    const dlg = await openEdit('Functional Details');
    await fld(dlg, F.headline).fill(o.func.headline); await fld(dlg, F.intro).fill(o.func.intro); await choose(dlg, F.primary, o.func.primary);
    await setChips(dlg, page, F.sectors, o.func.sectors); await setChips(dlg, page, F.stakeholder, o.func.stakeholders); await setChips(dlg, page, F.stage, o.func.stage);
    const ys = await yearsSelect(dlg); if (ys && o.func.years) await ys.selectOption({ label: o.func.years }).catch(() => {});
    if (await lab(dlg, F.awards).count()) await fld(dlg, F.awards).fill(o.func.awards || '');
    return saveDialog(dlg);
  });
  if (o.contact) await tryStep('contact', async () => {
    const dlg = await openEdit('Contact Details');
    for (const k of Object.keys(o.contact)) await fld(dlg, F[k]).fill(o.contact[k] || '');
    return saveDialog(dlg);
  });
  if (o.tbo) await tryStep('tbo', async () => {
    const dlg = await openEdit('Traditional Business Owner');
    await fld(dlg, F.business).fill(o.tbo.business); await choose(dlg, F.role, o.tbo.role);
    return saveDialog(dlg);
  });
  if (o.privacy) await tryStep('privacy', async () => {
    await page.goto(PRIVACY); await settle(page, 3000);
    const rows = page.locator('table tr').filter({ has: page.locator('select') });
    for (let i = 0; i < await rows.count(); i++) {
      const name = (await rows.nth(i).innerText()).split('\n')[0].trim();
      const want = (o.privacy.rows.find((r) => r[0] === name) || [])[1];
      if (want) await rows.nth(i).locator('select').selectOption({ label: want }).catch(() => {});
    }
    const dir = page.locator('#privacy-directory');
    if (o.privacy.directory !== null && (await dir.isChecked().catch(() => null)) !== o.privacy.directory) await dir.click({ force: true });
    const w = writesOf(page);
    const save = page.getByRole('button', { name: 'Save', exact: true });
    if (await save.isEnabled().catch(() => false)) { await save.click(); await page.waitForTimeout(2500); }
    return { w, open: false };
  });
  console.log('[housekeeping]', log.join(' | '));
  A.wr(FILES.dp, { ...(A.rd(FILES.dp, {}) || {}), restoredAt: new Date().toISOString(), restoreLog: log });
});
