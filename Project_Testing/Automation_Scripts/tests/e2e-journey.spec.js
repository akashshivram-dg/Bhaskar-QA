// End-to-end journeys – TC_E2E_001 (new user, needs a safe test mobile) and one journey per persona on its own dummy account:
// log-in (e-mail, password, SIT test OTP) → Dashboard shows the submitted persona → every sidebar page opens → log out.
const { test, T } = require('../support/fixture');
const accounts = require('../support/accounts');
const session = require('../support/session');
const state = require('../support/run-state');
const flow = require('../support/persona-flow');
const catalog = require('../../Test_Data/test-cases');
const data = require('../../Test_Data/test-data');
const RegistrationPage = require('../pages/RegistrationPage');
const LoginPage = require('../pages/LoginPage');
const DashboardPage = require('../pages/DashboardPage');
const SidebarPage = require('../pages/SidebarPage');

const short = (n) => n.replace(/\s*\(.*$/, '').trim();
const links = () => [...new Map(catalog.SIDEBAR.filter((s) => s.href && s.href !== '#').map((s) => [s.href, s.text.replace(/\s*\d+$/, '')])).entries()];

/** Log in fresh, check the dashboard, open every sidebar page, log out. Returns { ok, steps, page }. */
async function journey(qa, a, persona) {
  const steps = []; const ctx = await qa.newContext(); const page = await ctx.newPage(); const l = new LoginPage(page);
  await l.open(); const r = await l.login(a.email, accounts.passwordOf(a)); const m = await session.me(page);
  steps.push(`Log-in: OTP asked ${r.askedOtp}, /api/v1/me ${m.status}`); if (m.status !== 200) return { ok: false, steps, page };
  const d = new DashboardPage(page); await d.open(); const cards = await d.personaCards();
  const shown = persona ? cards.includes(short(persona)) : cards.length > 20; steps.push(`Dashboard: ${persona ? `"${short(persona)}" shown ${shown}` : 'My personas shown ' + shown}`);
  const sb = new SidebarPage(page); const bad = [];
  for (const [href, name] of links()) { await sb.goto(href); if (sb.onLoginPage() || (await sb.errorShown())) bad.push(`${name} (${href})`); }
  steps.push(`Sidebar pages opened: ${links().length - bad.length}/${links().length}${bad.length ? ' – problem: ' + bad.join(', ') : ''}`);
  await d.open(); const out = await d.logout(); session.forget(a); const after = await session.me(page);
  steps.push(`Log out: confirm ${out.confirm}, /api/v1/me afterwards ${after.status}`);
  return { ok: shown && !bad.length && after.status !== 200, steps, page, ctx };
}

test(T('TC_E2E_001'), async ({ page, qa }) => {
  test.setTimeout(10 * 60 * 1000);
  const mobile = data.nextSafeMobile(); if (!mobile) return qa.blocked('Registration needs a verified mobile OTP and no safe test mobile is configured (SAFE_TEST_MOBILES in .env). Needs a safe test mobile range from the dev team.');
  const r = new RegistrationPage(page); const email = data.dummyEmail('e2e');
  const reg = await r.registerNew({ first: 'Qa', last: 'Journey', email, mobile }).catch((e) => ({ error: e.message }));
  if (reg.error) return qa.check(false, `Registration step failed: ${reg.error}.`, { marks: [page.locator('form').first()], label: 'Registration' });
  const a = { userId: reg.id, kind: 'Individual', email, mobile, label: 'E2E new user' }; accounts.addAccount(a);
  const j = await journey(qa, a, null);
  await qa.check(j.ok, `Registered ${reg.id}. ${j.steps.join('. ')}. (Persona onboarding for a new user is covered by TC_PSL / TC_IPF.)`, { page: j.page, marks: [j.page.locator('#username, main').first()], label: 'Journey', data: reg.id });
});

for (const persona of catalog.PERSONAS) {
  const id = catalog.list.find((t) => t.sheet === 'E2E_Journey' && t.persona === persona).id;
  test(T(id), async ({ qa }) => {
    test.setTimeout(8 * 60 * 1000);
    const done = (state.get('personaDone') || {})[persona];
    let a = done && accounts.byId(done); let how = a ? `submitted in this run by ${done}` : '';
    if (!a) { // an account that already holds the persona as Published / Under review
      for (const c of accounts.all().filter((x) => x.kind === 'Individual')) {
        let s; try { s = await qa.as(c); } catch { continue; }
        const h = flow.holds(await flow.heldOf(s.page), persona); await s.ctx.close().catch(() => {});
        if (h && !/DRAFT/i.test(h.status)) { a = c; how = `held as ${h.status} by ${c.userId}`; break; }
      }
    }
    if (!a) return qa.blocked(`No dummy account holds a submitted "${persona}" persona (see the TC_IPF submit case of this persona).`);
    const j = await journey(qa, a, persona);
    await qa.check(j.ok, `Persona ${how}. ${j.steps.join('. ')}.`, { page: j.page, marks: [j.page.locator('#username, main').first()], label: `${short(persona)} journey`, data: a.userId });
  });
}
