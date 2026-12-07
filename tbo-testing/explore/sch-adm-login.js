// Super admin log-in (one attempt, values from .env, never printed), then the 80-IAC queue is opened with every write
// blocked and the session is saved to results/.auth-sch-admin.json.   node tbo-testing/explore/sch-adm-login.js
const { need } = require('../tests/env');
const U = require('./sch-adm-util');

(async () => {
  const { browser, ctx, page, log, blocked } = await U.open({ auth: '__none__', allowWrites: true });
  try {
    const t0 = Date.now();
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=queue');
    await page.locator('#username').waitFor({ timeout: 60000 });
    console.log('log-in page after', Date.now() - t0, 'ms', page.url().replace(/\?.*/, ''));
    const kc = await U.dump(page, 'keycloak');
    console.log(JSON.stringify({ headings: kc.headings, fields: kc.fields.map((f) => `${f.type} ${f.label} ${f.id}`), buttons: kc.buttons }, null, 1));
    await page.locator('#username').fill(need('SCHEME_ADMIN_USER'));
    await page.locator('#password').fill(need('SCHEME_ADMIN_PASS'));
    const t1 = Date.now();
    await page.locator('#kc-login').click();
    const h = page.getByRole('heading', { name: '80-IAC tax exemption' });
    const r = await Promise.race([
      h.waitFor({ timeout: 90000 }).then(() => 'admin'),
      page.locator('#otp').waitFor({ timeout: 90000 }).then(() => 'otp'),
      page.locator('#input-error, .kc-feedback-text, .alert-error').first().waitFor({ timeout: 90000 }).then(() => 'error'),
    ]).catch(() => 'nothing');
    console.log('after log-in:', r, Date.now() - t1, 'ms', page.url().replace(/\?.*/, ''));
    if (r === 'error') { console.log('KC message:', await page.locator('#input-error, .kc-feedback-text, .alert-error').first().innerText()); return; }
    if (r === 'otp') {
      await page.locator('#otp').fill(require('../tests/lib').OTP);
      await page.locator('#kc-login').click();
      await h.waitFor({ timeout: 90000 });
    }
    await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const d = await U.dump(page, 'queue');
    console.log(JSON.stringify({ headings: d.headings, dialogs: d.dialogs, toasts: d.toasts }, null, 1));
    console.log(log.filter((l) => /api/.test(l)).join('\n'));
    if (!d.dialogs.some((x) => /logged out/i.test(x))) { await ctx.storageState({ path: U.AUTH }); console.log('session saved'); }
    await page.screenshot({ path: U.OUTDIR + '/login.png' });
  } finally { await browser.close(); }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
