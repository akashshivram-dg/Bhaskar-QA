// Adds a persona to a published dummy organisation through Manage Personas > Get a new persona, fills every required
// field with dummy data and submits. Records each step's server calls, errors and the resulting persona status.
//   node retest/add-persona.js <accountId> "<Persona>"          (env ALSO = regex of optional labels to fill too)
// Output: retest/out/add-<accountId>.json; screenshots retest/out/shots/ADD_<persona>_<stage>.png
// A field that needs a mobile number gets 5555500000 (not an Indian mobile range); if the form insists on a real
// mobile the case stops there (no number that could belong to a person is entered, no OTP is sent).
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const R = require('./retest-lib');
const F = require('./org-fill');
const [id, persona] = process.argv.slice(2);
const acc = R.accounts().find((u) => u.id === id);
const tag = persona.replace(/\W+/g, '');
const obs = { id, persona, stages: [] };
const shot = async (page, name, title, lines, ok, marks = []) => { await page.evaluate(() => document.querySelectorAll('.__qa_mark').forEach((e) => e.remove())).catch(() => {}); if (marks.length) await R.L.highlight(page, marks, title, ok).catch(() => {}); await R.panel(page, title, lines, ok); const f = path.join(R.SHOTS, `ADD_${tag}_${name}.png`); await page.screenshot({ path: f }); await page.evaluate(() => document.querySelectorAll('.__qa_mark, .__qa_panel').forEach((e) => e.remove())).catch(() => {}); return `shots/${path.basename(f)}`; };

(async () => {
  const b = await chromium.launch(); const { page, save } = await R.asAccount(b, acc);
  const writes = []; page.on('response', async (r) => { if (r.url().includes('/api/') && !['GET', 'OPTIONS'].includes(r.request().method()) && !/site-stats/.test(r.url())) { let body = ''; try { body = (await r.text()).slice(0, 500); } catch {} writes.push({ call: `${r.request().method()} ${new URL(r.url()).pathname.replace(/[0-9a-f-]{36}/g, '{id}')}`, status: r.status(), body }); } });
  const m0 = (await R.me(page)).body; obs.meId = m0.bhaskarId; obs.personasBefore = (m0.personas || []).map((p) => `${p.roleCode} ${p.status}/${p.verificationStatus}`);
  await page.goto(R.BASE + '/profile/manage-personas/add'); await R.settle(page, 2500);
  const choice = page.getByRole('button', { name: new RegExp('^' + persona) }).first();
  obs.offered = await choice.isEnabled().catch(() => false);
  if (!obs.offered) { obs.result = 'persona not offered'; obs.stages.push({ shot: await shot(page, 'not_offered', `${persona}: not offered`, ['Persona button missing or disabled'], false, [page.getByText(persona).first()]) }); }
  else {
    await choice.click(); await page.getByRole('button', { name: /^Continue$/ }).last().click(); await R.settle(page, 3000);
    for (let i = 0; i < 5; i++) {
      const url = page.url().replace(R.BASE, ''); const head = (await page.locator('main h1, main h2').first().innerText().catch(() => '')).trim();
      const fill = await F.fillAll(page, { pan: F.orgPan('C'), cin: F.newCin(), legal: 'QA Retest ' + tag + ' Private Limited', also: process.env.ALSO || '' });
      const btn = page.getByRole('button', { name: /^(Submit|Save & Continue|Continue|Next|Save and continue)\b/ }).last();
      const name = (await btn.innerText().catch(() => '')).trim(); if (!name) { obs.stages.push({ url, head, fill, note: 'no continue / submit button' }); break; }
      writes.length = 0; await btn.click(); await page.waitForTimeout(4500); await R.settle(page, 1500);
      const errs = await F.errorsShown(page); const st = { url, head, button: name, fill, errors: errs, calls: writes.map((w) => `${w.call} → ${w.status}${w.status >= 400 ? ' ' + w.body.replace(/.*?"detail":"([^"]+)".*/s, '$1').slice(0, 160) : ''}`), errBodies: writes.filter((w) => w.status >= 400).map((w) => w.body.slice(0, 400)), after: page.url().replace(R.BASE, '') };
      const failed = errs.length > 0 || writes.some((w) => w.status >= 400);
      st.shot = await shot(page, `stage${i + 1}_${name.replace(/\W+/g, '')}`, `${persona}: ${head || url} → ${name}`, [`Calls: ${st.calls.join('; ').slice(0, 300) || 'none'}`, errs.length ? 'Errors: ' + errs.join(' / ').slice(0, 260) : 'No error shown', `Now on ${st.after}`], !failed,
        failed ? [page.locator('.Toastify__toast, .field-error, .idr-page__error, [role=alert]').first()] : []);
      obs.stages.push(st); console.log(JSON.stringify({ stage: i + 1, head, button: name, errors: errs, calls: st.calls, after: st.after }, null, 0));
      if (failed || /^Submit/.test(name) || !/manage-personas|register|complete|persona/.test(st.after)) break;
    }
  }
  await page.goto(R.BASE + '/profile/dashboard'); await R.settle(page, 3000);
  const m1 = (await R.me(page)).body; obs.personasAfter = (m1.personas || []).map((p) => ({ role: p.roleCode, status: p.status, verification: p.verificationStatus }));
  const added = obs.personasAfter.find((p) => new RegExp(tag.slice(0, 6), 'i').test(p.role) || (persona === 'Traditional Businesses' && /TraditionalBiz/.test(p.role)) || (persona === 'Academic Institution' && /Academic/.test(p.role)));
  obs.added = added || null;
  obs.homeShot = await shot(page, 'home', `${persona}: Home after Submit`, [`New persona: ${added ? `${added.role} ${added.status} / ${added.verification}` : 'not added'}`], !!added && /SUBMITTED|PUBLISHED/.test(added.status), [page.getByText(/My personas/).first()]);
  fs.writeFileSync(path.join(R.OUT, `add-${id}.json`), JSON.stringify(obs, null, 1));
  console.log('RESULT', JSON.stringify({ meId: obs.meId, before: obs.personasBefore, added }));
  await save(); await b.close();
})();
