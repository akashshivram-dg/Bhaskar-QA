// Organisation persona retest driver (one stored account without a persona, one persona).
//   node retest/org-persona.js <accountId> "<Persona name>" cc       → choose persona, fill + save the Contact Card, list the Step 4 fields
//   node retest/org-persona.js <accountId> "<Persona name>" submit   → fill Step 4 and submit; record server answer, errors, pop-up ID, Home status
// Output: retest/out/org-<accountId>.json (all observations) + screenshots in retest/out/shots (prefix ORG_<persona>_).
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const R = require('./retest-lib');
const F = require('./org-fill');
const [id, persona, mode] = process.argv.slice(2);
const acc = R.accounts().find((u) => u.id === id);
const OBS = path.join(R.OUT, `org-${id}.json`);
const obs = fs.existsSync(OBS) ? JSON.parse(fs.readFileSync(OBS, 'utf8')) : { id, persona };
const save = () => fs.writeFileSync(OBS, JSON.stringify(obs, null, 1));
const tag = persona.replace(/\W+/g, '');
const shot = async (page, name, title, lines, ok, marks = []) => { await page.evaluate(() => document.querySelectorAll('.__qa_mark').forEach((e) => e.remove())).catch(() => {}); if (marks.length) await R.L.highlight(page, marks, title, ok); await R.panel(page, title, lines, ok); const f = path.join(R.SHOTS, `ORG_${tag}_${name}.png`); await page.screenshot({ path: f }); await page.evaluate(() => document.querySelectorAll('.__qa_mark, .__qa_panel').forEach((e) => e.remove())).catch(() => {}); return `shots/${path.basename(f)}`; };
const labels = (page) => page.evaluate(() => [...document.querySelectorAll('main label')].map((l) => l.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const shownId = async (page) => ((await page.locator('main').innerText().catch(() => '')).match(/Startup India ID\s*:?\s*((?:OI|IN)-\d{4}-\w+)/) || [])[1] || '';

(async () => {
  const b = await chromium.launch(); const { page, save: keep } = await R.asAccount(b, acc);
  const writes = []; page.on('response', async (r) => { if (r.url().includes('/api/') && !['GET', 'OPTIONS'].includes(r.request().method())) { let body = ''; try { body = (await r.text()).slice(0, 600); } catch {} writes.push({ call: `${r.request().method()} ${new URL(r.url()).pathname.replace(/[0-9a-f-]{36}/g, '{id}')}`, status: r.status(), body, req: (r.request().postData() || '').slice(0, 6000) }); } });
  const meId = (await R.me(page)).body.bhaskarId; obs.meId = meId;
  if (mode === 'cc') {
    await page.goto(R.BASE + '/register/account-type'); await R.settle(page, 2500);
    await page.getByRole('radio', { name: new RegExp('^' + persona) }).first().click();
    await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForURL(/basic-information/, { timeout: 20000 }).catch(() => {}); await R.settle(page, 3000);
    obs.ccUrl = page.url().replace(R.BASE, ''); obs.ccIdShown = await shownId(page); obs.ccLabels = await labels(page);
    obs.ccFill = await F.fillAll(page, { pan: F.orgPan(/Government/.test(persona) ? 'G' : /Association|Academic|Institution/.test(persona) ? 'A' : 'C'), cin: F.newCin(), legal: 'QA Retest ' + tag + ' Private Limited' });
    writes.length = 0;
    await page.getByRole('button', { name: /Save & Continue/ }).click(); await page.waitForTimeout(3000);
    obs.ccErrors = await F.errorsShown(page); await page.waitForURL(/complete-profile/, { timeout: 20000 }).catch(() => {}); await R.settle(page, 3000);
    obs.ccWrites = writes.splice(0); obs.s4Url = page.url().replace(R.BASE, ''); obs.s4IdShown = await shownId(page); obs.s4Labels = await labels(page);
    obs.ccShot = await shot(page, 'step4_open', `${persona}: Step 4 opened after Contact Card`, [`Contact Card save: ${obs.ccWrites.map((w) => w.call + ' → ' + w.status).join('; ') || 'no call'}`, `ID on form: ${obs.s4IdShown}; account ID (/me): ${meId}`], /complete-profile/.test(obs.s4Url));
    console.log(JSON.stringify({ ccUrl: obs.ccUrl, ccErrors: obs.ccErrors, ccWrites: obs.ccWrites.map((w) => w.call + ' ' + w.status + ' ' + w.body.slice(0, 160)), s4Url: obs.s4Url, s4IdShown: obs.s4IdShown, meId, ccFill: obs.ccFill }, null, 1));
    console.log('STEP4 LABELS\n - ' + obs.s4Labels.join('\n - '));
  } else if (mode === 'submit' || mode === 'later') {
    await page.goto(R.BASE + obs.s4Url); await R.settle(page, 3500);
    obs.s4IdShown2 = await shownId(page); obs.s4Labels2 = await labels(page);
    // the draft re-load shows the saved "Type of entity" but does not send it (observed 03-12): choose it again so the form state is set
    const toe = page.locator('label', { hasText: /^Type of entity/ }).first().locator('xpath=ancestor::div[.//select][1]').locator('select').first();
    if (await toe.count()) { const cur = await toe.evaluate((e) => e.options[e.selectedIndex].text); const other = await toe.evaluate((e) => [...e.options].map((o) => o.text).find((x) => !/^Select/i.test(x) && x !== e.options[e.selectedIndex].text));
      obs.typeOfEntityRestored = cur; if (other) { await toe.selectOption({ label: other }); await page.waitForTimeout(500); } await toe.selectOption({ label: /^Select/i.test(cur) ? 'Private Limited Company' : cur }); await page.waitForTimeout(800); }
    obs.s4Fill = await F.fillAll(page, { pan: F.orgPan('C'), cin: F.newCin(), legal: 'QA Retest ' + tag + ' Private Limited', also: process.env.ALSO || '' });
    writes.length = 0;
    if (mode === 'later') { for (const t of await page.locator('main input[type=tel]').all()) await t.fill(''); obs.laterNote = 'contact number left empty (no safe test mobile)'; }
    const btn = mode === 'later' ? page.getByRole('button', { name: /^Do it later/ }).last() : page.getByRole('button', { name: /Save & Publish|^Submit|Save & Submit|Submit for verification/ }).last();
    obs.submitButton = (await btn.innerText().catch(() => '')).trim();
    await btn.click(); await page.waitForTimeout(4000);
    obs.s4Errors = await F.errorsShown(page);
    const popup = (await page.locator('[role=dialog], .modal, [class*="modal" i]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
    obs.popup = popup; obs.popupId = (popup.match(/(?:OI|IN)-\d{4}-\w+/) || [''])[0];
    obs.afterSubmitUrl = page.url().replace(R.BASE, '');
    obs.submitShot = await shot(page, mode, `${persona}: after ${obs.submitButton}`, [`Submit calls: ${writes.map((w) => w.call + ' → ' + w.status).join('; ') || 'none'}`, ...(obs.s4Errors.length ? ['Errors: ' + obs.s4Errors.join(' / ').slice(0, 300)] : ['No error shown']), obs.popupId ? `Pop-up ID ${obs.popupId}; account ID (/me) ${meId}` : `URL ${obs.afterSubmitUrl}`], !obs.s4Errors.length && writes.some((w) => w.status < 300),
      obs.popupId ? [page.getByText(obs.popupId).first()] : obs.s4Errors.length ? [page.locator('.Toastify__toast, [role=alert]').first()] : []);
    obs.s4Writes = writes.splice(0);
    // close the pop-up and read Home
    const close = page.getByRole('button', { name: /Go to|Dashboard|Continue|Close|OK/i }).first(); if (await close.count()) await close.click().catch(() => {});
    await page.goto(R.BASE + '/profile/dashboard'); await R.settle(page, 3500);
    const me = (await R.me(page)).body; obs.personasAfter = (me.personas || []).map((p) => ({ role: p.roleCode, status: p.status, verification: p.verificationStatus }));
    obs.homeText = (await page.locator('main').innerText()).replace(/\s+/g, ' ').slice(0, 900);
    obs.homeShot = await shot(page, 'home', `${persona}: Home after Submit`, [`Personas: ${obs.personasAfter.map((p) => `${p.role} ${p.status} / ${p.verification}`).join(', ') || 'none'}`], /pending|review/i.test(JSON.stringify(obs.personasAfter) + obs.homeText), [page.getByText(/My personas/).first()]);
    console.log(JSON.stringify({ submitButton: obs.submitButton, s4Errors: obs.s4Errors, s4Writes: obs.s4Writes.map((w) => w.call + ' ' + w.status + ' ' + w.body.slice(0, 220)), popup: obs.popup, popupId: obs.popupId, meId, personasAfter: obs.personasAfter, afterSubmitUrl: obs.afterSubmitUrl, fill: obs.s4Fill }, null, 1));
  }
  save(); await keep(); await b.close();
})();
