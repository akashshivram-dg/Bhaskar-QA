// Startup side of the 80-IAC review (Kaveri Robotics, OI-1226-0001HW): status page, respond page, form, APIs, the bare
// Keycloak address and the admin pages with the startup's session (read-only: every non-GET request to SIT is aborted
// after the log-in).   node tbo-testing/explore/sch-adm-st1.js
const { chromium } = require('@playwright/test');
const S = require('../tests/scheme-lib');
const U = require('./sch-adm-util');

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const out = {};
  try {
    const s = await S.openSession(browser, S.ACC.main);
    out.relogged = s.relogged;
    const page = s.page;
    const blocked = await S.blockAll(page);
    const log = [];
    page.on('response', (r) => { if (['xhr', 'fetch', 'document'].includes(r.request().resourceType())) log.push(`${r.request().method()} ${r.url().replace(/^https?:\/\/sit\.bhaskardev\.in/, '').slice(0, 160)} → ${r.status()}`); });
    out.statusApi = await S.apiGet(page, S.API.status);
    out.schemes = await S.apiGet(page, S.API.schemes);
    out.appApiKeys = Object.keys((await S.apiGet(page, S.API.app)).json || {});
    await page.goto(S.PAGE.status); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    out.statusPage = await U.dump(page, 'status');
    await page.goto(S.PAGE.respond); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    out.respondPage = await U.dump(page, 'respond');
    await page.goto(S.PAGE.services); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    out.servicesCard = ((await S.card(page, 'Income Tax Exemption (80-IAC)').innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    out.sideBar = await page.evaluate(() => [...document.querySelectorAll('aside a, nav a')].map((a) => `${a.innerText.trim().replace(/\s+/g, ' ')} → ${a.getAttribute('href')}`).filter((x) => x.length > 4).slice(0, 40));
    // admin pages with the startup's session
    const adminApi = await page.context().request.get(S.L.BASE + '/admin/api/v1/scm/admin/80iac/applications', { failOnStatusCode: false, maxRedirects: 0 });
    out.adminApi = { status: adminApi.status(), type: adminApi.headers()['content-type'], location: adminApi.headers().location, body: (await adminApi.text()).slice(0, 300) };
    await page.goto(S.L.BASE + '/admin/operations/tax-exemptions?tab=queue').catch((e) => { out.adminGotoErr = e.message.split('\n')[0]; });
    await page.waitForLoadState('domcontentloaded').catch(() => {}); await page.waitForTimeout(4000);
    out.adminPage = { url: page.url().replace(/\?.*/, ''), title: await page.title(), h: await page.locator('h1').allInnerTexts().catch(() => []), user: await page.locator('#username').isVisible().catch(() => false) };
    await page.screenshot({ path: U.OUTDIR + '/st-admin.png' });
    out.blocked = blocked.slice(); out.log = log;
    await s.ctx.storageState({ path: S.ACC.main.auth });
    await s.ctx.close();
    // the bare Keycloak address (new browser, nothing typed)
    const c2 = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const p2 = await c2.newPage();
    const r2 = await p2.goto('https://auth-sit.bhaskardev.in/').catch((e) => ({ err: e.message }));
    await p2.waitForTimeout(2500);
    out.authRoot = { status: r2 && r2.status ? r2.status() : r2, url: p2.url(), title: await p2.title(), text: (await p2.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600), links: await p2.locator('a').evaluateAll((a) => a.map((x) => `${x.innerText.trim()} → ${x.getAttribute('href')}`)).catch(() => []) };
    await p2.screenshot({ path: U.OUTDIR + '/auth-root.png' });
    for (const p of ['/admin/', '/admin/master/console/', '/realms/bhaskar/account', '/realms/bhaskar-admin/account']) {
      const r = await c2.request.get('https://auth-sit.bhaskardev.in' + p, { failOnStatusCode: false, maxRedirects: 0 });
      out['auth ' + p] = `${r.status()} ${r.headers().location || ''} ${(await r.text()).replace(/\s+/g, ' ').slice(0, 160)}`;
    }
    await c2.close();
  } catch (e) { out.FAILED = e.message.split('\n')[0]; } finally {
    U.save('st1.json', U.mask(JSON.stringify(out, null, 1)));
    await browser.close();
  }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
