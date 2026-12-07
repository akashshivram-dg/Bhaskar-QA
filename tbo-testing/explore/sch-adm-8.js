// 80-IAC admin: side bar navigation Home → Ops → Tax Exemptions → 80-IAC tax exemption (read-only).
//   node tbo-testing/explore/sch-adm-8.js
const U = require('./sch-adm-util');

(async () => {
  const { browser, ctx, page } = await U.open({ allowWrites: true });
  console.log('admin:', await U.ensureAdmin(page));
  await page.route('**/*', (route) => (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) ? route.fallback() : route.abort()));
  const out = {};
  try {
    await page.goto(U.BASE + '/admin'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    out.home = { url: page.url(), h: await page.locator('h1, h2').allInnerTexts(), rail: await page.locator('nav button, aside button').evaluateAll((a) => a.map((x) => `${x.innerText.trim().replace(/\s+/g, ' ')}|${x.getAttribute('aria-label') || ''}|${x.getAttribute('aria-expanded') || ''}`).slice(0, 30)) };
    const ops = page.getByRole('button', { name: /^Ops$/ }).first();
    out.opsCount = await page.getByRole('button', { name: /^Ops$/ }).count();
    await ops.click(); await page.waitForTimeout(1200);
    out.afterOps = { h: await page.locator('h2').allInnerTexts(), menu: await page.getByRole('button', { name: 'Tax Exemptions' }).count() };
    await page.getByRole('button', { name: 'Tax Exemptions' }).first().click(); await page.waitForTimeout(1000);
    out.taxLinks = await page.getByRole('link', { name: /80-IAC|Certificate cancellation/ }).evaluateAll((a) => a.map((x) => `${x.innerText.trim()} → ${x.getAttribute('href')}`));
    const t0 = Date.now();
    await page.getByRole('link', { name: '80-IAC tax exemption', exact: true }).first().click();
    await page.getByRole('heading', { name: '80-IAC tax exemption', level: 1 }).waitFor({ timeout: 30000 });
    await page.locator('main tbody tr').first().waitFor({ timeout: 30000 });
    out.navMs = Date.now() - t0; out.url = page.url();
    await page.screenshot({ path: U.OUTDIR + '/nav.png' });
    // the other Tax Exemptions links (SIH reference pages) – what they show
    for (const name of ['80-IAC timers and data sharing (system)', 'Assign reviewers or technical agency']) {
      await page.getByRole('link', { name, exact: true }).first().click().catch(() => {}); await page.waitForTimeout(2500);
      out['link ' + name] = { url: page.url(), h: await page.locator('main h1, main h2').allInnerTexts(), text: (await page.locator('main').innerText()).slice(0, 500) };
    }
  } catch (e) { out.FAILED = e.message.split('\n')[0]; await page.screenshot({ path: U.OUTDIR + '/fail8.png' }).catch(() => {}); } finally {
    U.save('adm8.json', U.mask(JSON.stringify(out, null, 1)));
    await ctx.storageState({ path: U.AUTH }).catch(() => {}); await browser.close();
  }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
