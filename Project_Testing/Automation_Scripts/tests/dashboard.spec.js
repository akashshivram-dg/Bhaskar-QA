// Dashboard – TC_DSH_001 … TC_DSH_013 on one dummy Individual account with published personas.
// The headline edit (TC_DSH_008) is put back to the original value at the end. The password is never changed.
const { test, T } = require('../support/fixture');
const accounts = require('../support/accounts');
const session = require('../support/session');
const flow = require('../support/persona-flow');
const state = require('../support/run-state');
const DashboardPage = require('../pages/DashboardPage');
const SidebarPage = require('../pages/SidebarPage');

const USER = 'IN-1126-1000CI';
const NO_USER = `Dummy account ${USER} missing in Test_Data/accounts.local.json.`;
async function dash(qa) { const a = accounts.byId(USER); if (!a) return { blocked: NO_USER }; const s = await qa.as(a); const d = new DashboardPage(s.page); await d.open(); return { ...s, a, d, me: (await session.me(s.page)).body || {} }; }
const short = (name) => name.replace(/\s*\(.*$/, '').trim();

test(T('TC_DSH_001'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const g = (await o.d.greeting.innerText()).trim(); const id = await o.d.shownId();
  await qa.check(/^Hi\b/i.test(g) && g.includes(o.me.firstName || '§') && id === o.me.bhaskarId, `Greeting "${g}"; Startup India ID shown ${id || 'none'}; account ID (/api/v1/me) ${o.me.bhaskarId}.`, { page: o.page, marks: [o.d.greeting, o.d.accountButton], label: 'Greeting and ID', data: o.a.userId });
});

test(T('TC_DSH_002'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const held = await flow.heldOf(o.page); const cards = await o.d.personaCards();
  const rows = held.map((h) => ({ name: short(h.roleName), status: h.status, shown: cards.includes(short(h.roleName)), statusShown: new RegExp(h.status.replace(/_/g, ' '), 'i').test(cards) }));
  const bad = rows.filter((r) => !r.shown || !r.statusShown);
  await qa.check(held.length > 0 && !bad.length, `Personas held (server): ${rows.map((r) => `${r.name} – ${r.status}`).join('; ')}. On "My personas": ${rows.map((r) => `${r.name} ${r.shown ? 'shown' : 'MISSING'}${r.statusShown ? '' : ' (status not shown)'}`).join('; ')}.`, { page: o.page, marks: [o.d.personasHeading], label: 'My personas', data: o.a.userId });
});

test(T('TC_DSH_003'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  await o.d.getNewPersona.click(); await o.d.settle();
  await qa.check(/\/profile\/manage-personas\/add/.test(o.page.url()), `Get a new persona opened ${o.d.path()}.`, { page: o.page, marks: [o.page.locator('main').first()], label: 'Add persona page', data: o.a.userId });
});

test(T('TC_DSH_004'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const main = (await o.page.locator('main').innerText()).replace(/\s+/g, ' '); const n = Number((main.match(/Active applications (\d+)/i) || [])[1]);
  if (Number.isNaN(n)) return qa.blocked('"Active applications" count not found on the Dashboard.', { page: o.page });
  const s = new SidebarPage(o.page); await s.item('My Applications').click(); await s.settle(2000);
  const txt = (await o.page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' '); const rows = await o.page.locator('main table tbody tr, main [data-application-id], main li:has(a[href*="/applications/"])').count();
  const none = /no applications|not applied|haven.t applied|nothing here|no records/i.test(txt);
  const listed = none ? 0 : rows; const ok = listed === n;
  await qa.check(ok, `Dashboard "Active applications": ${n}. My Applications (${s.path()}): ${none ? 'empty-state text shown (0 applications)' : rows + ' application rows'}; page text "${txt.slice(0, 140)}".`, { page: o.page, marks: [o.page.locator('main').first()], label: 'Counts', data: o.a.userId });
});

test(T('TC_DSH_005'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const link = o.page.locator('main a[href*="manage-personas/add?role="], main a', { hasText: /^Complete your/ }).first();
  if (!(await link.count())) return qa.blocked('No pending action link on the Dashboard of this account.', { page: o.page });
  const href = await link.getAttribute('href'); await link.click(); await o.d.settle(2500);
  const s = new SidebarPage(o.page); const err = await s.errorShown(); const head = await s.heading();
  await qa.check(o.page.url().includes(href.split('?')[0]) && !err, `Pending action link ${href} opened ${o.page.url().replace(o.d.base, '')}; heading "${head}"; error shown: ${err}.`, { page: o.page, marks: [o.page.locator('main').first()], label: 'Pending action', data: o.a.userId });
});

test(T('TC_DSH_006'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  await o.d.openMenu(); const items = await o.d.menuItems();
  const want = ['Startup India Profile', 'Manage Personas', 'Change password', 'Account settings', 'Log out']; const missing = want.filter((w) => !items.includes(w));
  await qa.check(!missing.length, `Account menu: ${items.join(', ')}.${missing.length ? ' Missing: ' + missing.join(', ') : ''}`, { page: o.page, marks: [o.page.locator('[role=menu]').first()], label: 'Account menu', data: o.a.userId });
});

test(T('TC_DSH_007'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  await o.d.openMenu(); await o.d.menuItem('Startup India Profile').click(); await o.d.settle(2000);
  const txt = await o.page.locator('main').innerText(); const ok = /\/profile\/?$/.test(o.d.path()) && txt.includes(o.me.bhaskarId);
  await qa.check(ok, `Opened ${o.d.path()}; account ID ${o.me.bhaskarId} shown on the profile: ${txt.includes(o.me.bhaskarId)}.`, { page: o.page, marks: [o.page.getByText(o.me.bhaskarId || 'none').first()], label: 'Profile ID', data: o.a.userId });
});

test(T('TC_DSH_008'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const p = o.page; const base = o.d.base;
  const openEdit = async () => { // Edit Profile → section "Edit" (dialog with tabs Basic Information / Functional Details / Contact Details)
    await p.goto(base + '/profile/sih-profile'); await o.d.settle(2500);
    const edits = p.locator('main button.sih-profile__edit, main button:text-is("Edit")'); if (!(await edits.count())) return null;
    await edits.nth(Math.min(1, (await edits.count()) - 1)).click(); await p.waitForTimeout(1500);
    const f = p.getByLabel(/^Professional Headline/).first();
    if (!(await f.isVisible().catch(() => false))) await p.getByRole('dialog').getByRole('button', { name: 'Functional Details', exact: true }).click().catch(() => {});
    return (await f.isVisible().catch(() => false)) ? f : null;
  };
  const save = () => o.d.calls(async () => { await p.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(3000); });
  let f = await openEdit(); if (!f) return qa.blocked('"Professional Headline" field not found under Edit Profile.', { page: p });
  const original = await f.inputValue(); const edited = `${original.slice(0, 80)} (QA edit)`;
  await f.click(); await f.fill(''); await f.pressSequentially(edited, { delay: 10 }); const w1 = await save();
  const dlg = p.getByRole('dialog');
  if (!w1.length && (await dlg.isVisible().catch(() => false))) { // Save refused on the client – collect the messages of every tab
    const msgs = new Set();
    for (const tab of await dlg.getByRole('button').filter({ hasText: /^(Basic Information|Functional Details|Contact Details|.*\(MSME.*|Individual Investor|Startup Founder.*|Mentor|Enabler|Explorer|Student)$/ }).all()) {
      const name = (await tab.innerText()).trim(); await tab.click().catch(() => {}); await p.waitForTimeout(600);
      for (const l of (await dlg.innerText()).split('\n').map((x) => x.trim()).filter((x) => /required|please|invalid|must/i.test(x))) msgs.add(`${name}: ${l}`);
    }
    await qa.check(false, `Headline typed "${edited}" and Save clicked: the dialog stayed open and no save request was sent. Messages in the dialog: ${[...msgs].join(' / ') || 'none visible'}. Nothing was changed.`, { page: p, marks: [dlg], label: 'Save refused', data: o.a.userId, remarks: 'Save is blocked by a required field outside the edited section; the message is not shown on the open tab.' });
    await dlg.getByRole('button', { name: 'Cancel', exact: true }).click().catch(() => {});
    return;
  }
  await p.goto(base + '/profile'); await o.d.settle(2500); const shown = (await p.locator('main').innerText()).includes(edited);
  await qa.check(shown && w1.every((w) => w.status < 400), `Headline changed to "${edited}"; save requests: ${w1.map((w) => `${w.call} → ${w.status}`).join(', ') || 'none'}; new headline shown after reload: ${shown}.`, { page: p, marks: [p.getByText(edited).first()], label: 'Headline saved', data: o.a.userId, remarks: 'The original headline is put back right after this check.' });
  if (!w1.length) return; // nothing was saved – nothing to put back
  f = await openEdit(); let restored = false; if (f) { await f.fill(''); await f.pressSequentially(original, { delay: 10 }); const w2 = await save(); restored = w2.length > 0 && w2.every((w) => w.status < 400); }
  if (!restored) { const w = state.get('warnings') || []; w.push(`TC_DSH_008: the original headline of ${o.a.userId} could not be put back automatically – restore it by hand (Edit Profile → Functional Details).`); state.set('warnings', w); }
});

test(T('TC_DSH_009'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  await o.d.openMenu(); await o.d.menuItem('Change password').click(); await o.d.settle(2000);
  const txt = (await o.page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
  await qa.check(/change password/i.test(txt), `Opened ${o.d.path()}; text "${txt.slice(0, 160)}". (Password not changed.)`, { page: o.page, marks: [o.page.locator('main').first()], label: 'Change password page', data: o.a.userId });
});

test(T('TC_DSH_010'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  await o.d.openMenu(); await o.d.menuItem('Account settings').click(); await o.d.settle(2000);
  const head = await new SidebarPage(o.page).heading(); const txt = (await o.page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
  const details = ['Startup India ID', 'Password', 'Login and contact', 'E-mail ID', 'Mobile number'].filter((k) => txt.includes(k)); const idShown = txt.includes(o.me.bhaskarId);
  const ok = /settings/i.test(head) && idShown && details.length >= 4;
  await qa.check(ok, `"Account settings" opened ${o.d.path()} with heading "${head}"; account details shown: ${details.join(', ') || 'none'}; account ID shown: ${idShown}.`, { page: o.page, marks: [o.page.locator('main h1, main h2').first()], label: 'Account settings', data: o.a.userId });
});

test(T('TC_DSH_011'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const ph = await o.d.search.getAttribute('placeholder'); await o.d.search.fill('startup'); await o.d.search.press('Enter'); await o.d.settle(2500);
  const s = new SidebarPage(o.page); const err = await s.errorShown(); const txt = (await o.page.locator('main').innerText().catch(() => '')).replace(/\s+/g, ' ');
  await qa.check(/^Search/i.test(ph || '') && !err, `Placeholder "${ph}"; after searching "startup": ${o.d.path()}; error page: ${err}; text "${txt.slice(0, 140)}".`, { page: o.page, marks: [o.d.search], label: 'Search', data: o.a.userId });
});

test(T('TC_DSH_012'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const bell = o.page.getByRole('button', { name: /Notifications/i }).first(); const u0 = o.page.url(); await bell.click(); await o.page.waitForTimeout(1500);
  const panel = o.page.locator('[role=dialog], [role=menu], [data-radix-popper-content-wrapper]').filter({ hasText: /notification/i }).first();
  const open = (await panel.isVisible().catch(() => false)) || (o.page.url() !== u0 && /notification/i.test(o.page.url()));
  await qa.check(open, `Bell clicked: notification ${await panel.isVisible().catch(() => false) ? 'panel opened' : 'page ' + o.d.path()}.`, { page: o.page, marks: [panel, bell], label: 'Notifications', data: o.a.userId });
});

test(T('TC_DSH_013'), async ({ qa }) => {
  const o = await dash(qa); if (o.blocked) return qa.blocked(o.blocked);
  const id = o.me.bhaskarId; const ctx = await qa.newContext(); const p = await ctx.newPage();
  await p.goto(`${o.d.base}/profiles/${id}`); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(2500);
  const txt = (await p.locator('body').innerText()).replace(/\s+/g, ' '); const nf = /page not found|404|does not exist/i.test(txt);
  await qa.check(!nf && txt.includes(id) && !/auth-sit/.test(p.url()), `Logged out, /profiles/${id} opened ${p.url().replace(o.d.base, '')}; not-found page: ${nf}; ID shown: ${txt.includes(id)}.`, { page: p, marks: [p.locator('main, body').first()], label: 'Public profile', data: o.a.userId });
});
