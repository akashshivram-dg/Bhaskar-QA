// Startup side after DPIIT's "Incomplete" (read-only: every non-GET request to SIT is aborted after the session check):
// Services card, status page, correction form and its steps.   node tbo-testing/explore/sch-adm-st2.js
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
    out.status = (await S.apiGet(page, S.API.status)).json;
    out.schemes = (await S.apiGet(page, S.API.schemes)).json;
    const app = (await S.apiGet(page, S.API.app)).json || {};
    out.appKeys = Object.keys(app); out.correction = app.correction; out.appStatus = app.application && app.application.status;
    await page.goto(S.PAGE.services); await page.getByRole('heading', { name: 'Income Tax Exemption (80-IAC)' }).waitFor({ timeout: 30000 }); await page.waitForTimeout(1500);
    out.card = ((await S.card(page, 'Income Tax Exemption (80-IAC)').innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    out.cardLinks = await S.card(page, 'Income Tax Exemption (80-IAC)').getByRole('link').evaluateAll((a) => a.map((e) => `${e.innerText.trim()} → ${e.getAttribute('href')}`));
    await page.goto(S.PAGE.status); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
    out.statusPage = await U.dump(page, 'status');
    await page.screenshot({ path: U.OUTDIR + '/st2-status.png', fullPage: true });
    await page.goto(S.PAGE.apply); await page.locator('main h2').first().waitFor({ timeout: 45000 }).catch(() => {}); await page.waitForTimeout(2500);
    out.form = await U.dump(page, 'correction form');
    out.aside = await page.locator('aside').first().innerText().catch(() => '');
    await page.screenshot({ path: U.OUTDIR + '/st2-form.png', fullPage: true });
    // clarification step
    const clar = page.locator('aside').getByRole('button', { name: /Clarification documents/ }).first();
    if (await clar.count()) { await clar.click(); await page.waitForTimeout(2000); out.clar = await U.dump(page, 'clarifications'); await page.screenshot({ path: U.OUTDIR + '/st2-clar.png', fullPage: true }); }
    const last = page.locator('aside').getByRole('button', { name: /Signature and self-certification/ }).first();
    if (await last.count()) { await last.click(); await page.waitForTimeout(2000); out.last = await U.dump(page, 'signature'); }
    out.blocked = blocked.slice();
    await s.ctx.storageState({ path: S.ACC.main.auth });
  } catch (e) { out.FAILED = e.message.split('\n')[0]; } finally {
    U.save('st2.json', U.mask(JSON.stringify(out, null, 1)));
    await browser.close();
  }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
