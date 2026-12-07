// What "OK" on "You were logged out because you logged in elsewhere" does: does the Keycloak SSO session bring the admin
// back without a password? (no password is typed here)   node tbo-testing/explore/sch-adm-relog.js
const U = require('./sch-adm-util');

(async () => {
  const { browser, ctx, page, log } = await U.open({ allowWrites: true });
  try {
    await page.goto(U.BASE + '/admin/operations/tax-exemptions?tab=queue');
    await page.getByRole('heading', { name: '80-IAC tax exemption' }).waitFor({ timeout: 60000 });
    await page.waitForTimeout(2500);
    const modal = page.getByText('You were logged out because you logged in elsewhere');
    const shown = await modal.isVisible().catch(() => false);
    console.log('modal shown:', shown);
    if (shown) {
      const t0 = Date.now();
      await page.getByRole('button', { name: 'OK' }).click();
      const r = await Promise.race([
        page.locator('#username').waitFor({ timeout: 45000 }).then(() => 'keycloak form'),
        page.waitForURL(/tax-exemptions/, { timeout: 45000 }).then(async () => { await page.waitForTimeout(3000); return 'admin page'; }),
      ]).catch(() => 'nothing');
      console.log('after OK:', r, Date.now() - t0, 'ms', page.url().replace(/\?.*/, ''));
      await page.waitForTimeout(3000);
      const s = await page.context().request.get(U.BASE + '/admin/api/v1/auth/session', { failOnStatusCode: false });
      console.log('session now', s.status(), page.url().replace(/\?.*/, ''));
      if (s.status() === 200) { await ctx.storageState({ path: U.AUTH }); console.log('session saved'); }
    }
    console.log(log.filter((l) => /auth|session|realms/.test(l)).join('\n'));
  } finally { await browser.close(); }
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });
