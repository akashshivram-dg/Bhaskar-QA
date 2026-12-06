// Sidebar – one TC per sidebar item found by "npm run inspect" (Test_Data/app-map.json) + access / error cases.
// Link items: URL, heading, active highlight, no error, browser Back. Group items ("#"): the submenu opens and each submenu page opens.
const { test, T } = require('../support/fixture');
const accounts = require('../support/accounts');
const catalog = require('../../Test_Data/test-cases');
const SidebarPage = require('../pages/SidebarPage');

const USER = 'IN-1126-1000CI';
const items = catalog.list.filter((t) => t.sheet === 'Sidebar_Modules' && !/^(Access|Error handling)$/.test(t.area));
const signed = async (qa) => { const a = accounts.byId(USER); if (!a) return { blocked: `Dummy account ${USER} missing.` }; const s = await qa.as(a); const sb = new SidebarPage(s.page); await sb.goto('/profile/dashboard'); return { ...s, a, sb }; };

for (const tc of items) {
  const name = tc.area; const group = tc.data === 'submenu';
  test(T(tc.id), async ({ qa }) => {
    const o = await signed(qa); if (o.blocked) return qa.blocked(o.blocked);
    const { page, sb } = o; const item = sb.item(name);
    if (!group && tc.data === '/profile/dashboard') await sb.item('My Documents').click().then(() => sb.settle()).catch(() => {}); // start on another page so Back can be checked
    if (!(await item.isVisible().catch(() => false))) return qa.check(false, `Sidebar item "${name}" is not shown for this account.`, { page, marks: [sb.root], label: name, data: o.a.userId });
    if (!group) {
      const from = sb.path(); await item.click(); await sb.settle(2000);
      const path = sb.path(); const head = await sb.heading(); const active = await sb.active(); const err = await sb.errorShown(); const errTxt = err ? await sb.errorText() : '';
      const expected = tc.data; const urlOk = path === expected || (expected.startsWith('/') && path.startsWith(expected));
      await page.goBack(); await sb.settle(1500); const back = sb.path();
      await page.goForward().catch(() => {}); await sb.settle(1000);
      const ok = urlOk && !err && !!head && back === from;
      await qa.check(ok, `"${name}" opened ${path} (expected ${expected}); heading "${head}"; highlighted item "${active || 'none'}"; error shown: ${err}${errTxt ? ' ("' + errTxt + '")' : ''}; ${head ? '' : 'page empty (no heading, main text ' + (await page.locator('main').innerText().catch(() => '')).trim().length + ' chars); '}Back returned to ${back}.`, { page, marks: [item, page.locator('main h1, main h2').first()], label: name, data: o.a.userId, remarks: active && active.startsWith(name) ? '' : 'Active highlight not detected for this item (checked by aria-current / active class).' });
    } else {
      const before = await sb.items(); await item.click(); await page.waitForTimeout(1200); const after = await sb.items();
      const sub = after.filter((x) => !before.some((b) => b.href === x.href && b.text === x.text) && x.href && x.href !== '#');
      if (!sub.length) return qa.check(false, `"${name}" clicked: no submenu links appeared (links before ${before.length}, after ${after.length}).`, { page, marks: [item], label: name, data: o.a.userId });
      const res = [];
      for (const s of sub) { await sb.goto(s.href); res.push(`${s.text} → ${sb.path()}${(await sb.errorShown()) ? ' (ERROR)' : ''} "${await sb.heading()}"`); }
      const bad = res.filter((r) => /ERROR|""$/.test(r));
      await sb.goto('/profile/dashboard'); await sb.item(name).click().catch(() => {}); await page.waitForTimeout(800);
      await qa.check(!bad.length, `"${name}" submenu (${sub.length}): ${res.join('; ')}.`, { page, marks: [sb.item(name)], label: `${name} submenu`, data: o.a.userId });
    }
  });
}

const [tAccess, tAdmin, tUnknown] = catalog.list.filter((t) => t.sheet === 'Sidebar_Modules' && /^(Access|Error handling)$/.test(t.area)).map((t) => t.id);
test(T(tAccess), async ({ page, qa }) => {
  const sb = new SidebarPage(page); const urls = [...new Set(catalog.SIDEBAR.map((s) => s.href).filter((h) => /^\/(profile|network)\//.test(h)))];
  const res = []; for (const u of urls) { await sb.goto(u); await page.waitForURL(/auth-sit|\/realms\//, { timeout: 8000 }).catch(() => {}); res.push({ u, login: sb.onLoginPage(), at: sb.path() }); }
  const open = res.filter((r) => !r.login);
  await qa.check(!open.length, `Logged out: ${res.map((r) => `${r.u} → ${r.login ? 'log-in' : r.at}`).join('; ')}.`, { marks: [page.locator('#username, main').first()], label: 'Log-in required' });
});
test(T(tAdmin), async ({ qa }) => {
  const o = await signed(qa); if (o.blocked) return qa.blocked(o.blocked);
  await o.sb.goto('/admin'); const txt = (await o.page.locator('body').innerText()).replace(/\s+/g, ' ');
  const refused = o.sb.onLoginPage() || /not authori[sz]ed|access denied|forbidden|not found|404|permission/i.test(txt) || !/\/admin/.test(o.page.url());
  const adminData = /admin (portal|dashboard)|user management|all users/i.test(txt) && !refused;
  await qa.check(refused && !adminData, `Individual user opened /admin → ${o.page.url().replace(o.sb.base, '')}; page text "${txt.slice(0, 150)}".`, { page: o.page, marks: [o.page.locator('main, body').first()], label: 'Admin refused', data: o.a.userId });
});
test(T(tUnknown), async ({ qa }) => {
  const o = await signed(qa); if (o.blocked) return qa.blocked(o.blocked);
  await o.sb.goto('/profile/qa-unknown-page'); const txt = (await o.page.locator('body').innerText()).replace(/\s+/g, ' ');
  const nf = /not found|404|does not exist|doesn.t exist/i.test(txt); const way = await o.page.locator('a[href="/"], a[href*="dashboard"], button', { hasText: /home|dashboard|back/i }).count();
  await qa.check(nf && way > 0, `/profile/qa-unknown-page: not-found text ${nf}; link / button back ${way > 0}; text "${txt.slice(0, 140)}".`, { page: o.page, marks: [o.page.locator('main, body').first()], label: 'Not found', data: o.a.userId });
});
