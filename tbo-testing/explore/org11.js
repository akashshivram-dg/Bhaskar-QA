// After-submit, part 2 (writes blocked): Entity verification page (documents), Users > Invitations, Apply Now, Edit Startup
// (entity field locks) and Edit Profile > Basic Information (PAN lock).
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const { dump, print } = require('./orgdump');
const OUT = path.join(__dirname, 'shots');
const STATE = path.join(L.OUT, '.auth-org-explore.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || /fonts|reference\/|chatbot|site-stats|notifications/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 600); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')} res: ${body}`);
  });
  const settle = async () => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500); };
  await page.goto(L.BASE + '/profile/manage-personas'); await settle();
  const calls = await L.blockWrites(page);
  // 1. Entity verification
  await page.getByRole('button', { name: 'View status' }).or(page.getByRole('link', { name: 'View status' })).first().click(); await settle();
  console.log('=== ENTITY VERIFICATION', page.url(), '\n' + (await page.locator('main').innerText().catch(() => '')).slice(0, 3000));
  await page.screenshot({ path: path.join(OUT, 'org26_entity_verification.png'), fullPage: true });
  print((await dump(page)).filter((o) => o.tag !== 'a' || /verif|upload|document/i.test(o.text || '')));
  // 2. Users > Invitations
  await page.goto(L.BASE + '/profile/entity-members'); await settle();
  for (const tab of ['Invitations', 'Join requests']) {
    const t = page.getByRole('tab', { name: tab }).or(page.getByRole('button', { name: tab, exact: true })).first();
    if (await t.count()) { await t.click(); await page.waitForTimeout(1500); console.log(`=== TAB ${tab}:`, (await page.locator('main').innerText()).slice(0, 1200).replace(/\n+/g, ' | ')); }
    print((await dump(page)).filter((o) => o.tag === 'button' && /invite|add|send|approve|reject/i.test(o.text || '')));
  }
  await page.screenshot({ path: path.join(OUT, 'org27_invitations.png'), fullPage: true });
  const inv = page.getByRole('button', { name: /Invite|Add new user|Add user/ }).first();
  if (await inv.count()) { console.log('Invite button disabled?', await inv.isDisabled()); await inv.click().catch(() => {}); await page.waitForTimeout(1200); console.log('after invite click:', (await page.locator('body').innerText()).slice(0, 1500).replace(/\n+/g, ' | ')); await page.screenshot({ path: path.join(OUT, 'org28_invite.png'), fullPage: true }); }
  // 3. Apply Now
  await page.goto(L.BASE + '/apply-for-recognition'); await settle();
  const applyNow = page.getByRole('button', { name: 'Apply Now' }).or(page.getByRole('link', { name: 'Apply Now' })).first();
  console.log('Apply Now disabled?', await applyNow.isDisabled().catch(() => 'n/a'), 'href', await applyNow.getAttribute('href').catch(() => ''));
  await applyNow.click().catch((e) => console.log('click failed', e.message)); await settle();
  console.log('=== AFTER APPLY NOW', page.url(), '\n' + (await page.locator('main').innerText().catch(() => page.locator('body').innerText())).slice(0, 2000).replace(/\n+/g, ' | '));
  await page.screenshot({ path: path.join(OUT, 'org29_apply_now.png'), fullPage: true });
  // 4. Edit Startup (entity field locks)
  await page.goto(L.BASE + '/profile/manage-personas/add?role=Startup'); await settle();
  console.log('=== EDIT STARTUP', page.url());
  const prof = await dump(page); const j = prof.findIndex((x) => /^Type of entity/.test(x.label));
  print(prof.slice(Math.max(0, j), j + 8));
  await page.screenshot({ path: path.join(OUT, 'org30_edit_startup.png'), fullPage: true });
  // 5. Edit profile > Basic information
  await page.goto(L.BASE + '/profile/sih-profile'); await settle();
  const edit = page.getByRole('button', { name: 'Edit' }).first();
  await edit.click(); await settle();
  console.log('=== EDIT BASIC INFO', page.url());
  print((await dump(page)).filter((o) => /^(input|select|textarea)$/.test(o.tag)).map((o) => ({ label: o.label.slice(0, 60), disabled: o.disabled, readOnly: o.readOnly, value: o.value })));
  await page.screenshot({ path: path.join(OUT, 'org31_edit_basic.png'), fullPage: true });
  console.log('blocked calls:', calls.filter((c) => !/site-stats/.test(c)));
  console.log('\n=== API\n' + api.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
