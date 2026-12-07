// 80-IAC admin: every screening option of Kaveri's application – the fields each option shows and the messages of an empty
// Submit (read-only: every non-GET request to SIT is aborted and listed).   node tbo-testing/explore/sch-adm-4.js
const U = require('./sch-adm-util');

const REC = '/admin/operations/tax-exemptions?tab=queue&ref=P041226000009&id=845fd397-63e2-40f6-9ad0-dbb9d5cea4ee';
const section = (page, name) => page.locator('main section, main div').filter({ has: page.getByRole('heading', { name, exact: true }) }).last();

(async () => {
  const { browser, ctx, page, log, blocked } = await U.open();
  const out = {};
  try {
    // scripts of the admin page (for the API endpoints of the actions)
    const scripts = new Set();
    page.on('response', (r) => { if (/\.js(\?|$)/.test(r.url())) scripts.add(r.url()); });
    for (const opt of ['Verify documents', 'Incomplete', 'Reject', 'Archive']) {
      await page.goto(U.BASE + REC);
      await page.getByRole('heading', { name: 'Screening', exact: true }).waitFor({ timeout: 60000 });
      await page.waitForTimeout(1500);
      const sec = section(page, 'Screening');
      const before = (await sec.innerText()).split('\n').map((s) => s.trim());
      await sec.getByRole('radio', { name: opt, exact: true }).check();
      await page.waitForTimeout(1200);
      const afterPick = await sec.evaluate((s) => s.outerHTML.length);
      const d1 = await U.dump(page, opt + ' picked');
      const shown = (await sec.innerText()).split('\n').map((x) => x.trim()).filter((x) => x && !before.includes(x));
      const fields = d1.fields.filter((f) => !/IMB meeting|Cut-off|NRDC|TIFAC|Comment|Linked observation|Reply to|Search applications/.test(f.label));
      await page.screenshot({ path: `${U.OUTDIR}/scr-${opt.replace(/\W+/g, '_')}.png`, fullPage: false });
      // empty submit
      const nb = blocked.length;
      await sec.getByRole('button', { name: 'Submit', exact: true }).click();
      await page.waitForTimeout(2000);
      const afterSubmit = (await sec.innerText()).split('\n').map((x) => x.trim()).filter((x) => x && !before.includes(x));
      const d2 = await U.dump(page, opt + ' empty submit');
      out[opt] = { shownOnPick: shown, fields, emptySubmitShows: afterSubmit, dialogs: d2.dialogs, toasts: d2.toasts, blockedOnSubmit: blocked.slice(nb), html: afterPick };
      await page.screenshot({ path: `${U.OUTDIR}/scr-${opt.replace(/\W+/g, '_')}-submit.png`, fullPage: false });
      // keep the HTML of the section for the field structure
      out[opt].sectionHtml = (await sec.evaluate((s) => s.outerHTML)).replace(/class="[^"]*"/g, '').slice(0, 9000);
    }
    out.scripts = [...scripts].filter((u) => /admin/.test(u));
    out.log = log; out.blocked = blocked;
    U.save('adm4.json', U.mask(JSON.stringify(out, null, 1)));
    console.log('saved');
  } finally { await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close(); }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
