// 80-IAC admin: pager with a larger total (the GET answer is changed in the browser only), dashboard date filter, export
// files (temp folder, deleted at once) – read-only.   node tbo-testing/explore/sch-adm-7.js
const fs = require('fs');
const path = require('path');
const U = require('./sch-adm-util');

const Q = '/admin/operations/tax-exemptions?tab=queue';

(async () => {
  const { browser, ctx, page, log } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  const blocked = [];
  await page.route('**/*', (route) => { const q = route.request(); if (['GET', 'HEAD', 'OPTIONS'].includes(q.method())) return route.fallback(); blocked.push(q.method() + ' ' + q.url()); return route.abort(); });
  const out = {};
  const reqs = [];
  page.on('request', (r) => { if (/80iac\/applications\?/.test(r.url())) reqs.push(decodeURIComponent(r.url().replace(/^.*applications\?/, ''))); });
  try {
    // pager: total 45 in the browser only
    await page.route('**/admin/api/v1/scm/admin/80iac/applications?*', async (route) => {
      const r = await route.fetch(); let j = null; try { j = await r.json(); } catch { return route.fulfill({ response: r }); }
      if (j && typeof j.total === 'number') j.total = 45;
      return route.fulfill({ response: r, json: j });
    });
    await page.goto(U.BASE + Q); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1500);
    out.pager = { text: (await page.locator('main').innerText()).split('\n').filter((l) => /Page|Next|Previous|applications$/i.test(l)), buttons: await page.locator('main button, main a').evaluateAll((a) => a.map((x) => `${x.innerText.trim() || x.getAttribute('aria-label')}${x.disabled ? ' [disabled]' : ''}`).filter((t) => /next|prev|page|first|last|›|‹|»|«/i.test(t))) };
    const next = page.locator('main').getByRole('button', { name: /next/i }).first();
    if (await next.count()) { const n = reqs.length; await next.click(); await page.waitForTimeout(2000); out.pagerNext = { reqs: reqs.slice(n), text: (await page.locator('main').innerText()).split('\n').filter((l) => /Page/.test(l)) }; }
    await page.unroute('**/admin/api/v1/scm/admin/80iac/applications?*');
    await page.screenshot({ path: U.OUTDIR + '/pager.png' });
    // exports
    const tmp = path.join(require('os').tmpdir(), 'bhaskar-sch-adm-dl'); fs.mkdirSync(tmp, { recursive: true });
    await page.goto(U.BASE + Q); await page.locator('main tbody tr').first().waitFor({ timeout: 60000 }); await page.waitForTimeout(1200);
    for (const name of ['Export (Excel)', 'Export (CSV)']) {
      const link = page.getByRole('link', { name });
      const at = { target: await link.getAttribute('target'), download: await link.getAttribute('download') };
      const dlP = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
      await link.click();
      const dl = await dlP;
      const info = { at, download: !!dl };
      if (dl) {
        const f = path.join(tmp, dl.suggestedFilename()); await dl.saveAs(f);
        const buf = fs.readFileSync(f);
        Object.assign(info, { name: dl.suggestedFilename(), size: buf.length, head: buf.subarray(0, 4).toString('latin1') });
        if (/CSV/.test(name)) { const ls = buf.toString('utf8').split(/\r?\n/).filter(Boolean); info.lines = ls.length; info.header = ls[0]; info.bom = buf[0] === 0xef; }
        else { const ExcelJS = require('../report-tools/node_modules/exceljs'); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf); const ws = wb.worksheets[0]; info.sheets = wb.worksheets.map((w) => w.name); info.rows = ws.rowCount; info.header = (ws.getRow(1).values || []).slice(1); }
        fs.unlinkSync(f); info.deleted = !fs.existsSync(f);
      } else info.page = page.url();
      out[name] = info;
    }
    // dashboard date filter
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=dashboard'); await page.getByRole('heading', { name: 'Applications by status' }).waitFor({ timeout: 60000 }); await page.waitForTimeout(1200);
    await page.getByRole('button', { name: 'Date filter' }).click(); await page.waitForTimeout(600);
    await page.getByLabel('Received from').fill('2026-12-06'); await page.getByLabel('Received to').fill('2026-12-06');
    await page.locator('main').getByRole('button', { name: 'Apply', exact: true }).click(); await page.waitForTimeout(2500);
    out.dash06 = (await page.locator('main').innerText()).slice(0, 900);
    out.dash06links = await page.locator('main a[href*="dashboard/export"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')));
    await page.getByLabel('Received from').fill('2026-12-07').catch(async () => { await page.getByRole('button', { name: 'Date filter' }).click(); await page.getByLabel('Received from').fill('2026-12-07'); });
    await page.getByLabel('Received to').fill('2026-12-01');
    const before = (await page.locator('main').innerText()).split('\n');
    await page.locator('main').getByRole('button', { name: 'Apply', exact: true }).click(); await page.waitForTimeout(2500);
    out.dashBad = (await page.locator('main').innerText()).split('\n').filter((l) => !before.includes(l));
    for (const name of ['Download summary (Excel)', 'CSV']) {
      const link = page.getByRole('link', { name, exact: true });
      const dlP = page.waitForEvent('download', { timeout: 30000 }).catch(() => null);
      await link.click(); const dl = await dlP; const info = { download: !!dl };
      if (dl) { const f = path.join(tmp, dl.suggestedFilename()); await dl.saveAs(f); const buf = fs.readFileSync(f); Object.assign(info, { name: dl.suggestedFilename(), size: buf.length, head: buf.subarray(0, 4).toString('latin1'), first: /CSV/.test(name) ? buf.toString('utf8').split(/\r?\n/).slice(0, 6) : undefined }); if (!/CSV/.test(name)) { const ExcelJS = require('../report-tools/node_modules/exceljs'); const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf); info.sheets = wb.worksheets.map((w) => `${w.name}:${w.rowCount}`); info.firstRows = [1, 2, 3, 4].map((i) => (wb.worksheets[0].getRow(i).values || []).slice(1).join(' | ')); } fs.unlinkSync(f); info.deleted = !fs.existsSync(f); }
      out['dash ' + name] = info;
    }
    out.blocked = blocked;
  } catch (e) { out.FAILED = e.message.split('\n')[0]; out.failedAt = page.url(); await page.screenshot({ path: U.OUTDIR + '/fail7.png' }).catch(() => {}); } finally {
    U.save('adm7.json', U.mask(JSON.stringify(out, null, 1)));
    await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close();
  }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
