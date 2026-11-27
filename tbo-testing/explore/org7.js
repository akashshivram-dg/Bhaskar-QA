// Step 4 (Startup persona) for the exploration org account: dump PROFILE section, conditional fields per entity type,
// and messages on an empty Save & Publish. Writes are blocked – nothing saved.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const { dump, print } = require('./orgdump');
const OUT = path.join(__dirname, 'shots');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const role = process.argv[2] || 'Startup';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || /fonts|reference\/states/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 500); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')} res: ${body}`);
  });
  await page.goto(L.BASE + '/register/complete-profile?role=' + role); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  const calls = await L.blockWrites(page);
  const all = await dump(page);
  const i = all.findIndex((o) => /^GSTIN/.test(o.label));
  console.log('=== CONTROLS from GSTIN on'); print(all.slice(Math.max(0, i - 4)).map((o) => (o.options && o.options.length > 15 ? { ...o, options: o.options.slice(0, 5).concat(['…' + o.options.length]) } : o)));
  // multi-select options
  const ms = page.locator('button[aria-haspopup="listbox"]');
  const n = await ms.count();
  for (let k = 0; k < n; k++) {
    const t = ms.nth(k); const label = await t.evaluate((b) => { let p = b.parentElement; for (let i = 0; i < 6 && p; i++, p = p.parentElement) { const l = p.querySelector('label'); if (l) return l.innerText.replace(/\s+/g, ' ').slice(0, 70); } return ''; });
    await t.scrollIntoViewIfNeeded(); await t.click(); await page.waitForTimeout(400);
    const opts = await page.locator('ul[role="listbox"]:visible').first().locator('button, li').allInnerTexts().catch(() => []);
    console.log(`MULTI[${k}] ${label} => ${opts.map((s) => s.trim()).filter(Boolean).join(' | ')}`);
    if (await page.locator('ul[role="listbox"]:visible').count()) await t.click();
  }
  // entity types -> conditional fields
  const typeSel = page.locator('label', { hasText: /^Type of entity/ }).first().locator('xpath=ancestor::div[.//select][1]').locator('select');
  const opts = await typeSel.evaluate((s) => [...s.options].map((o) => o.text));
  let prev = (await page.locator('main').innerText()).split('\n');
  for (const o of opts.slice(1)) {
    await typeSel.selectOption({ label: o }); await page.waitForTimeout(800);
    const txt = (await page.locator('main').innerText()).split('\n');
    const added = txt.filter((l) => !prev.includes(l)); const removed = prev.filter((l) => !txt.includes(l));
    console.log(`TYPE "${o}" => added: ${JSON.stringify(added.slice(0, 15))} removed: ${JSON.stringify(removed.slice(0, 15))}`);
    const prof = await dump(page); const j = prof.findIndex((x) => /^Type of entity/.test(x.label));
    console.log('   controls after type:', JSON.stringify(prof.slice(j, j + 8).map((x) => `${x.tag}:${x.type}:${x.label.slice(0, 40)}${x.disabled ? ':DISABLED' : ''}${x.readOnly ? ':RO' : ''}${x.maxlength ? ':max' + x.maxlength : ''}${x.value ? '=' + x.value : ''}`)));
    prev = txt;
  }
  await page.screenshot({ path: path.join(OUT, 'org16_step4_full.png'), fullPage: true });
  // empty Save & Publish
  await typeSel.selectOption({ index: 0 });
  await page.getByRole('button', { name: /Save & Publish/ }).click(); await page.waitForTimeout(2000);
  const errs = (await page.locator('main').innerText()).split('\n').filter((l) => /required|invalid|must|select|please enter/i.test(l) && l.length < 140);
  console.log('EMPTY SUBMIT messages:', JSON.stringify([...new Set(errs)], null, 0));
  console.log('toasts:', await page.locator('.Toastify__toast').allInnerTexts().catch(() => []));
  console.log('blocked calls:', calls);
  await page.screenshot({ path: path.join(OUT, 'org17_step4_empty_submit.png'), fullPage: true });
  console.log('\n=== API\n' + api.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
