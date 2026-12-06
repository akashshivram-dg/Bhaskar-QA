// Individual persona forms – 4 TCs per persona (TC_IPF_001 … TC_IPF_028), each persona on its own dummy account where possible.
// Order per persona: (1) form opens, (2) empty Submit, (3) URL validation, (4) valid Submit + saved data.
// Fields that need a mobile number are never filled (no safe test mobile) – such a Submit is Blocked.
const { test, T } = require('../support/fixture');
const catalog = require('../../Test_Data/test-cases');
const state = require('../support/run-state');
const flow = require('../support/persona-flow');

const ids = catalog.list.filter((t) => t.sheet === 'Individual_Persona_Forms');

for (const persona of catalog.PERSONAS) {
  const [tForm, tEmpty, tUrl, tSubmit] = ids.filter((t) => t.persona === persona).map((t) => t.id);
  const ready = async (qa) => {
    const s = await flow.pickAccount(qa, persona); if (s.blocked) return s;
    const d = await flow.toDetails(s.page, persona); return { ...s, d };
  };

  test(T(tForm), async ({ qa }) => {
    const r = await ready(qa); if (r.blocked) return qa.blocked(r.blocked);
    const labels = r.d.atDetails ? await r.d.p.labels() : []; const mand = labels.filter((l) => l.includes('*'));
    const refused = (r.d.writes || []).filter((w) => w.status >= 400);
    await qa.check(r.d.atDetails && mand.length > 0, `Offered: ${r.d.offered.join(', ')}; Continue disabled before choosing: ${r.d.contDisabled}. Basic information: ${(r.d.basicLog || []).join(', ') || 'pre-filled'}; "Save and continue": ${(r.d.writes || []).map((w) => `${w.call} → ${w.status}`).join(', ') || 'no request'}${refused.length ? ' (refused: ' + refused.map((w) => w.body.slice(0, 120)).join(' | ') + ')' : ''}. Details step reached: ${r.d.atDetails}; mandatory fields (${mand.length}): ${mand.slice(0, 12).join(', ')}.`, { page: r.page, marks: [r.page.locator('main h1, main h2').first()], label: `${persona} form`, data: r.a.userId });
  });

  test(T(tEmpty), async ({ qa }) => {
    const r = await ready(qa); if (r.blocked) return qa.blocked(r.blocked); if (!r.d.atDetails) return qa.blocked(`Details step of "${persona}" not reached (see ${tForm}).`, { page: r.page });
    const before = (await flow.heldOf(r.page)).map((x) => x.roleCode).join(',');
    // Empty every mandatory text field (some are pre-filled from the profile) so the form really is empty.
    const cleared = await r.page.evaluate(() => {
      const out = [];
      for (const l of document.querySelectorAll('main label')) {
        const t = l.innerText.replace(/\s+/g, ' ').trim(); if (!t.includes('*')) continue;
        const el = (l.htmlFor && document.getElementById(l.htmlFor)) || l.closest('div')?.querySelector('input[type=text], input:not([type]), textarea');
        if (!el || el.disabled || el.readOnly || !el.value || !/^(INPUT|TEXTAREA)$/.test(el.tagName) || !/^(text|)$/.test(el.type || '')) continue;
        el.setAttribute('data-qa-clear', '1'); out.push(t.replace(/\s*\*.*$/, ''));
      }
      return out;
    });
    for (const el of await r.page.locator('[data-qa-clear="1"]').all()) { await el.fill(''); await el.blur(); }
    // Safety net: if the form is accepted anyway, the save requests are stopped so no persona is created by this negative test.
    const stopped = [];
    await r.page.route('**/api/v1/me/personas**', (route) => { const m = route.request().method(); if (m === 'GET') return route.continue(); stopped.push(`${m} ${new URL(route.request().url()).pathname}`); return route.abort(); });
    await r.d.p.submit.click(); await r.page.waitForTimeout(2500);
    await r.page.unroute('**/api/v1/me/personas**');
    const msgs = (await r.d.p.messages('main')).filter((m) => m.replace(/[*\s]/g, '').length > 1);
    const after = await flow.heldOf(r.page); const added = flow.holds(after, persona);
    await qa.check(msgs.length > 0 && !stopped.length && !added, `Mandatory fields emptied (${cleared.length ? cleared.join(', ') : 'none were pre-filled'}), Submit clicked: messages (${msgs.length}): ${msgs.slice(0, 8).join(' / ') || 'none'}; save requests attempted: ${stopped.join(', ') || 'none'}${stopped.length ? ' (stopped by the test)' : ''}; "${persona}" added: ${added ? added.status : 'no'} (held before: ${before}).`, { page: r.page, marks: [r.page.locator('main').first()], label: 'Mandatory messages', data: r.a.userId });
  });

  test(T(tUrl), async ({ qa }) => {
    const r = await ready(qa); if (r.blocked) return qa.blocked(r.blocked); if (!r.d.atDetails) return qa.blocked(`Details step of "${persona}" not reached (see ${tForm}).`, { page: r.page });
    const field = r.page.locator('main input[type=url], main input[placeholder*="https" i], main input[name*="url" i], main input[name*="link" i], main input[name*="website" i]').first();
    if (!(await field.count())) return qa.blocked(`The "${persona}" form has no link / URL field, so this check does not apply.`, { page: r.page });
    await field.fill(''); await field.pressSequentially('example', { delay: 20 }); await field.blur(); await r.page.waitForTimeout(800);
    const near = (await field.evaluate((el) => { let c = el.parentElement; for (let i = 0; i < 4 && c; i++, c = c.parentElement) if (c.querySelector('label')) break; return (c ? c.innerText : '').replace(/\s+/g, ' ').trim(); })).slice(0, 200);
    const native = await field.evaluate((e) => e.validationMessage).catch(() => '');
    const ok = /valid|url|https|format|link/i.test(near.replace(/https:\/\/example\.com/g, '')) || !!native;
    await field.fill('').catch(() => {});
    await qa.check(ok, `Typed "example" in the link field: text near the field "${near}"${native ? `; browser message "${native}"` : ''}.`, { page: r.page, marks: [field], label: 'URL format', data: r.a.userId });
  });

  test(T(tSubmit), async ({ qa }) => {
    test.setTimeout(6 * 60 * 1000);
    const r = await ready(qa); if (r.blocked) return qa.blocked(r.blocked); if (!r.d.atDetails) return qa.blocked(`Details step of "${persona}" not reached (see ${tForm}).`, { page: r.page });
    const ctx = {}; const log = await r.d.p.fillRequired(ctx);
    if (ctx.needsMobile) return qa.blocked(`The "${persona}" form asks a mobile number; no safe test mobile is configured (SAFE_TEST_MOBILES). Filled: ${log.join(', ')}.`, { page: r.page });
    const writes = await r.d.p.calls(async () => { await r.d.p.submit.click(); await r.page.getByRole('dialog').filter({ hasText: /added successfully/i }).first().waitFor({ timeout: 30000 }).catch(() => {}); await r.d.p.settle(2000); });
    const dlg = (await r.page.getByRole('dialog').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    const held = await flow.heldOf(r.page); const mine = flow.holds(held, persona);
    const refused = writes.filter((w) => w.status >= 400); const msgs = (await r.d.p.messages('main')).filter((m) => m.replace(/[*\s]/g, '').length > 1);
    const ok = !!mine && !/DRAFT/i.test(mine.status || '') && !refused.length;
    if (ok) { const done = state.get('personaDone') || {}; done[persona] = r.a.userId; state.set('personaDone', done); }
    await qa.check(ok, `Filled: ${log.join(', ') || 'nothing needed'}. Submit requests: ${writes.map((w) => `${w.call} → ${w.status}`).join(', ') || 'none'}${refused.length ? ' – refused: ' + refused.map((w) => w.body.slice(0, 160)).join(' | ') : ''}. Dialog: "${dlg.slice(0, 120) || 'none'}". Saved on the server (/api/v1/me/personas): ${mine ? `${mine.status}, ${mine.completionPct}% complete` : 'NOT held'}.${msgs.length && !ok ? ' Messages: ' + msgs.slice(0, 5).join(' / ') : ''}`, { page: r.page, marks: [dlg ? r.page.getByRole('dialog').first() : r.d.p.submit], label: ok ? `${persona} submitted` : 'Submit not accepted', data: r.a.userId });
  });
}
