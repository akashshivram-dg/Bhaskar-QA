// Remaining unknowns (EVERY non-GET request aborted, downloads deleted at once):
//  - pages without a session; Section 56 page; Get Recognised page; owner's certificate download (PDF check)
//  - Save as draft message, Remove on an attached file, Choose from My Documents with uploaded files
//  - applied account dashboard counters
//   node tbo-testing/explore/sch-misc.js
const { chromium } = require('@playwright/test');
const path = require('path');
const S = require('../tests/scheme-lib');
const L = S.L;
const OUT = process.env.OUTDIR || __dirname;
const txt = async (p, sel = 'main') => S.mask((await p.locator(sel).first().innerText().catch(() => '')).replace(/\n{2,}/g, '\n'));

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  // 1. no session
  const anon = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await S.guard(anon);
  const ap = await anon.newPage();
  for (const u of [S.URL.services, S.URL.apply, S.URL.status]) {
    const seen = [];
    ap.on('response', (r) => { if (r.url().includes('/api/') && r.status() >= 400) seen.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    await ap.goto(u).catch(() => {}); await S.settle(ap, 3000);
    console.log(`\nNO SESSION ${u}\n → ${ap.url().replace(/\?.*/, '')}\n heads ${JSON.stringify(await ap.locator('h1,h2').allInnerTexts())}\n ${(await txt(ap, 'body')).slice(0, 400).replace(/\n/g, ' | ')}\n api errors ${[...new Set(seen)].join(', ')}`);
    await ap.screenshot({ path: path.join(OUT, `sch-anon-${u.split('/').pop()}.png`) });
  }
  await anon.close();

  // 2. main account
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  await L.blockWrites(page); const calls = await S.blockAll(page);
  await page.goto(S.URL.s56); await S.settle(page, 2500);
  console.log('\nSECTION 56', page.url(), '\n', (await txt(page)).slice(0, 1500));
  console.log(' controls:', JSON.stringify(await page.locator('main input, main select, main textarea, main button, main a').evaluateAll((a) => a.map((x) => `${x.tagName}:${(x.innerText || x.placeholder || '').trim().slice(0, 40)}${x.getAttribute('href') ? '→' + x.getAttribute('href') : ''}`))));
  await page.goto(S.URL.getRecognised); await S.settle(page, 2500);
  console.log('\nGET RECOGNISED', page.url(), JSON.stringify(await page.locator('main h1, main h2').allInnerTexts()), (await txt(page)).slice(0, 600).replace(/\n/g, ' | '));
  // owner certificate download
  await page.goto(S.URL.dash); await S.settle(page, 2000);
  const href = await page.getByRole('link', { name: 'View certificate' }).getAttribute('href');
  await page.goto(L.BASE + href); await S.settle(page, 2000);
  const certResp = page.waitForResponse((r) => /certificate/i.test(r.url()) && r.request().method() === 'GET', { timeout: 20000 }).catch(() => null);
  const dl = page.waitForEvent('download', { timeout: 20000 }).catch(() => null);
  await page.getByRole('button', { name: 'Download certificate' }).click();
  const [r, d] = await Promise.all([certResp, dl]);
  if (r) { const b = await r.body().catch(() => Buffer.alloc(0)); console.log('\nCERT response', r.status(), new URL(r.url()).pathname, r.headers()['content-type'], r.headers()['content-disposition'] || '', 'bytes', b.length, 'head', JSON.stringify(b.subarray(0, 5).toString('latin1'))); }
  if (d) { console.log('download event:', d.suggestedFilename()); await d.delete().catch(() => {}); }
  // Save as draft message on the form; Remove; My Documents
  await S.openApply(page);
  await S.F.stepper(page, 2).click(); await page.waitForTimeout(1500);
  console.log('\nat', await S.curHeading(page));
  calls.off(); // let the draft save through for this one click (valid unchanged data)
  const [put] = await Promise.all([page.waitForResponse((x) => x.url().includes('/scm/80iac/application') && x.request().method() === 'PUT', { timeout: 15000 }).catch(() => null), S.F.draft(page).click()]);
  await page.waitForTimeout(500);
  console.log('Save as draft →', put && put.status(), 'toasts', JSON.stringify(await page.locator('.Toastify__toast').allInnerTexts()), 'status line', JSON.stringify(await page.locator('main p[role=status]').allInnerTexts()));
  const calls2 = await S.blockAll(page);
  const g = page.getByRole('group', { name: /Board resolution/ });
  await g.getByRole('button', { name: /^Remove/ }).click(); await page.waitForTimeout(800);
  console.log('after Remove:', (await g.innerText()).replace(/\n/g, ' | '), 'aborted calls', JSON.stringify(calls2));
  await g.getByRole('button', { name: 'Choose from My Documents' }).click(); await page.waitForTimeout(2000);
  const dlg = page.locator('[role=dialog]');
  console.log('My Documents:', (await dlg.count()) ? S.mask((await dlg.first().innerText()).replace(/\n+/g, ' | ')).slice(0, 1500) : '(no dialog) ' + S.mask(L.newLines('', await page.locator('body').innerText()).slice(-12).join(' | ')));
  await page.screenshot({ path: path.join(OUT, 'sch-mydocs2.png') });
  await ctx.storageState({ path: S.ACC.main.auth });
  await ctx.close();

  // 3. applied account dashboard
  const ap2 = await S.openSession(browser, S.ACC.applied);
  await L.blockWrites(ap2.page);
  console.log('\nAPPLIED DASHBOARD\n', (await txt(ap2.page)).slice(0, 1400));
  await ap2.ctx.storageState({ path: S.ACC.applied.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
