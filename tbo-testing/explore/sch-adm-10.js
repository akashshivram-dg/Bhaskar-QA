// 80-IAC admin after the startup's re-submission (read-only): queue row, record, screening and agency sections.
//   node tbo-testing/explore/sch-adm-10.js
const U = require('./sch-adm-util');

const ID = '845fd397-63e2-40f6-9ad0-dbb9d5cea4ee';
const REC = '/admin/operations/tax-exemptions?tab=queue&ref=P041226000009&id=' + ID;
(async () => {
  const { browser, ctx, page } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  const blocked = [];
  await page.route('**/*', (route) => { const q = route.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return route.fallback(); blocked.push(`${q.method()} ${q.url()} ${q.postData() || ''}`); return route.abort(); });
  const out = {};
  try {
    const d = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications/' + ID)).json();
    out.api = { status: d.status, statusLabel: d.statusLabel, edited: d.edited, returnedCount: d.returnedCount, since: d.since, appliedOn: d.appliedOn, reasons: d.reasons, history: d.history, screening: d.screening && { allowed: d.screening.allowed, actions: d.screening.actions }, assignment: d.assignment, clarifications: d.clarifications, form: d.form && d.form.fieldOfInnovation, keys: Object.keys(d) };
    const q = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications?q=P041226000009&status=SUBMITTED&status=UNDER_SCREENING&status=INCOMPLETE')).json();
    out.row = q.rows;
    const rr = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications?responseReceived=true&status=SUBMITTED&status=INCOMPLETE')).json();
    out.responseReceived = rr.rows.map((r) => `${r.referenceNumber} ${r.status}`);
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=queue'); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1200);
    out.queueRows = await page.locator('main tbody tr').allInnerTexts();
    out.counts = (await page.locator('main').innerText()).split('\n').filter((l) => /^[A-Z][A-Za-z ()]+: \d+$/.test(l.trim()));
    await page.goto(U.BASE + REC); await page.getByRole('heading', { name: 'Audit history' }).waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
    const dd = await U.dump(page, 'record');
    out.record = { headings: dd.headings, text: dd.text.slice(0, 2500), fields: dd.fields.map((f) => `${f.type} ${f.label.slice(0, 50)} dis=${f.disabled} min=${f.minlength}`) };
    out.screening = await page.getByTestId('screening').innerText().catch(() => 'none');
    out.agencyHtml = await page.locator('section').filter({ has: page.getByRole('heading', { name: /^Assign to technical agency/ }) }).last().evaluate((s) => s.outerHTML.replace(/class="[^"]*"/g, '').slice(0, 4000)).catch(() => 'none');
    await page.screenshot({ path: U.OUTDIR + '/adm10.png', fullPage: true });
    out.blocked = blocked;
  } catch (e) { out.FAILED = e.message.split('\n')[0]; } finally {
    U.save('adm10.json', U.mask(JSON.stringify(out, null, 1)));
    await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close();
  }
})();
