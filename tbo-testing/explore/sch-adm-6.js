// 80-IAC admin: date filter From after To, 101-character search, comment limit, documents (link attributes and file
// answers), thread PDF, exports (read-only; downloads go to the temp folder and are deleted).  node tbo-testing/explore/sch-adm-6.js
const fs = require('fs');
const path = require('path');
const U = require('./sch-adm-util');

const Q = '/admin/operations/tax-exemptions?tab=queue';
const ID = '845fd397-63e2-40f6-9ad0-dbb9d5cea4ee';
const REC = Q + '&ref=P041226000009&id=' + ID;

(async () => {
  const { browser, ctx, page, log } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  const blocked = [];
  await page.route('**/*', (route) => { const q = route.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return route.fallback(); blocked.push(q.method() + ' ' + q.url()); return route.abort(); });
  const out = {};
  const resp = [];
  page.on('response', async (r) => { if (/80iac\/applications\?/.test(r.url())) resp.push({ url: decodeURIComponent(r.url().replace(/^.*applications\?/, '')).slice(0, 300), status: r.status(), body: r.status() >= 400 ? (await r.text().catch(() => '')).slice(0, 600) : '' }); });
  try {
    await page.goto(U.BASE + Q); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
    // a) date From after To
    await page.locator('main').getByRole('button', { name: 'Filters' }).first().click(); await page.waitForTimeout(600);
    await page.getByLabel('Application date from').fill('2026-12-07');
    await page.getByLabel('Application date to').fill('2026-12-01');
    const n0 = resp.length;
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForTimeout(3000);
    out.dates = { resp: resp.slice(n0), rows: await page.locator('main tbody tr').allInnerTexts(), text: (await page.locator('main').innerText()).slice(0, 1500), alerts: await page.locator('[role=alert], [role=status]').allInnerTexts() };
    await page.screenshot({ path: U.OUTDIR + '/dates2.png' });
    // a2) valid single day 2026-12-06
    await page.getByLabel('Application date from').fill('2026-12-06').catch(async () => { await page.locator('main').getByRole('button', { name: 'Filters' }).first().click(); await page.getByLabel('Application date from').fill('2026-12-06'); });
    await page.getByLabel('Application date to').fill('2026-12-06');
    const n1 = resp.length;
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForTimeout(3000);
    out.dateOk = { resp: resp.slice(n1), rows: await page.locator('main tbody tr').allInnerTexts(), counts: (await page.locator('main').innerText()).match(/Total:[^\n]*/g) };
    // b) 101-character search
    await page.goto(U.BASE + Q); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1200);
    await page.getByRole('searchbox', { name: 'Search applications' }).fill('A'.repeat(101));
    const n2 = resp.length;
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForTimeout(3000);
    out.search101 = { resp: resp.slice(n2), rows: await page.locator('main tbody tr').count(), text: (await page.locator('main').innerText()).slice(0, 600), alerts: await page.locator('[role=alert], [role=status]').allInnerTexts() };
    await page.screenshot({ path: U.OUTDIR + '/search101.png' });
    await page.getByRole('searchbox', { name: 'Search applications' }).fill('A'.repeat(100));
    const n3 = resp.length;
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForTimeout(3000);
    out.search100 = { resp: resp.slice(n3), text: (await page.locator('main').innerText()).slice(0, 400) };
    // spaces only, special characters
    await page.getByRole('searchbox', { name: 'Search applications' }).fill('     ');
    const n4 = resp.length;
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForTimeout(3000);
    out.spaces = { resp: resp.slice(n4), rows: await page.locator('main tbody tr').count() };
    await page.getByRole('searchbox', { name: 'Search applications' }).fill("<script>alert(1)</script>' OR 1=1 --");
    const n5 = resp.length;
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForTimeout(3000);
    out.special = { resp: resp.slice(n5), text: (await page.locator('main').innerText()).slice(0, 500) };
    // CIN search and mobile/e-mail search from the case detail
    const det = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications/' + ID)).json();
    out.detailKeys = Object.keys(det);
    out.detail = JSON.stringify(det).slice(0, 6000);
    // cancelled applications
    out.cancelled = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications?status=CANCELLED&status=ARCHIVED&status=APPROVED&status=REJECTED&status=EXPIRED')).json().catch(() => null);
    out.page2 = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications?status=SUBMITTED&status=INCOMPLETE&page=2&size=2')).json().catch(() => null);
    out.page0 = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications?status=SUBMITTED&status=INCOMPLETE&page=0&size=2', { failOnStatusCode: false })).text().catch(() => null);
    out.size500 = await (await page.context().request.get(U.BASE + '/admin/api/v1/scm/admin/80iac/applications?status=SUBMITTED&page=1&size=500', { failOnStatusCode: false })).text().then((t) => t.slice(0, 300)).catch(() => null);
    // c) record: documents
    await page.goto(U.BASE + REC); await page.getByRole('heading', { name: 'Screening', exact: true }).waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
    out.docLinks = await page.locator('main a[href*="/files/"]').evaluateAll((a) => a.map((x) => ({ text: x.innerText.trim(), href: x.getAttribute('href'), target: x.getAttribute('target'), rel: x.getAttribute('rel'), download: x.getAttribute('download'), label: x.getAttribute('aria-label'), ctx: (x.closest('tr, dd, div, li') || x.parentElement).innerText.replace(/\s+/g, ' ').trim().slice(0, 120) })));
    out.docFiles = [];
    for (const l of out.docLinks.slice(0, 20)) {
      const r = await page.context().request.get(U.BASE + l.href, { failOnStatusCode: false });
      const b = await r.body().catch(() => Buffer.alloc(0));
      out.docFiles.push({ text: l.text, status: r.status(), type: r.headers()['content-type'], disp: r.headers()['content-disposition'], size: b.length, head: b.subarray(0, 5).toString('latin1'), cache: r.headers()['cache-control'] });
    }
    const th = await page.context().request.get(U.BASE + `/admin/api/v1/scm/admin/80iac/applications/${ID}/comments/export`, { failOnStatusCode: false });
    const tb = await th.body();
    out.threadPdf = { status: th.status(), type: th.headers()['content-type'], disp: th.headers()['content-disposition'], size: tb.length, head: tb.subarray(0, 5).toString('latin1') };
    // d) comment limit
    const ta = page.locator('main textarea').last();
    out.commentTa = await ta.evaluate((e) => ({ max: e.maxLength, label: e.labels && e.labels[0] ? e.labels[0].innerText : '', aria: e.getAttribute('aria-label') }));
    await ta.fill('x'.repeat(1001)); await page.waitForTimeout(400);
    out.comment1001 = { len: (await ta.inputValue()).length, counter: (await page.locator('main').innerText()).match(/\d+ \/ 1000/g) };
    // e) exports (downloads go to the temp folder, deleted at once)
    const tmp = path.join(require('os').tmpdir(), 'bhaskar-sch-adm-dl'); fs.mkdirSync(tmp, { recursive: true });
    await page.goto(U.BASE + Q); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1200);
    for (const name of ['Export (Excel)', 'Export (CSV)']) {
      const link = page.getByRole('link', { name });
      const at = { href: await link.getAttribute('href'), target: await link.getAttribute('target'), download: await link.getAttribute('download') };
      const dlP = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
      await link.click();
      const dl = await dlP;
      let info = { at };
      if (dl) {
        const f = path.join(tmp, dl.suggestedFilename()); await dl.saveAs(f);
        const buf = fs.readFileSync(f);
        info = { ...info, name: dl.suggestedFilename(), size: buf.length, head: buf.subarray(0, 4).toString('latin1') };
        if (/csv/i.test(name)) info.firstLines = buf.toString('utf8').split(/\r?\n/).slice(0, 2).map((l) => l.slice(0, 400));
        else {
          const ExcelJS = require('../report-tools/node_modules/exceljs');
          const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
          const ws = wb.worksheets[0];
          info.sheets = wb.worksheets.map((w) => w.name); info.rows = ws.rowCount; info.header = (ws.getRow(1).values || []).slice(1);
        }
        fs.unlinkSync(f); info.deleted = !fs.existsSync(f);
      }
      out[name] = info;
    }
    out.blocked = blocked;
  } catch (e) { out.FAILED = e.message.split('\n')[0]; out.failedAt = page.url(); await page.screenshot({ path: U.OUTDIR + '/fail6.png' }).catch(() => {}); } finally {
    out.log = log.filter((l) => /api/.test(l));
    U.save('adm6.json', U.mask(JSON.stringify(out, null, 1)));
    await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close();
  }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
