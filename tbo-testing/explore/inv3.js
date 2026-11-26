// Dump the Individual Investor PROFILE section: labels, control types, options, conditional fields.
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const AUTH = path.join(L.OUT, '.dash-auth.json');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, storageState: AUTH });
  const page = await ctx.newPage();
  await page.goto(L.BASE + '/profile/manage-personas/add'); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
  await page.getByRole('button', { name: 'Individual Investor', exact: true }).click();
  await page.getByRole('button', { name: 'Continue' }).click(); await page.waitForTimeout(2500);
  await page.getByRole('button', { name: /Save and continue/ }).click(); await page.waitForTimeout(3500);
  const dumpProfile = () => page.evaluate(() => {
    const h = [...document.querySelectorAll('label')].find((e) => /Actively investing since/.test(e.textContent));
    let sec = h; while (sec && !/Total number of startups/.test(sec.innerText)) sec = sec.parentElement;
    const out = [];
    sec.querySelectorAll('label, select, button, input, p').forEach((e) => {
      if (!e.offsetParent) return;
      if (e.tagName === 'LABEL') out.push('LABEL: ' + e.innerText.replace(/\s+/g, ' ').trim());
      else if (e.tagName === 'SELECT') out.push('  SELECT opts: ' + [...e.options].map((o) => o.text).filter((t) => !/^\d{4}$/.test(t)).join(' | ') + ([...e.options].some((o) => /^\d{4}$/.test(o.text)) ? ' | (years ' + [...e.options].filter((o) => /^\d{4}$/.test(o.text)).map((o) => o.text).slice(-1)[0] + '–' + [...e.options].filter((o) => /^\d{4}$/.test(o.text)).map((o) => o.text)[0] + ')' : ''));
      else if (e.tagName === 'BUTTON') out.push('  BUTTON: ' + e.innerText.trim() + (e.getAttribute('aria-haspopup') ? ' [multi]' : ''));
      else if (e.tagName === 'INPUT') out.push('  INPUT ' + e.type + ' ph=' + e.placeholder + ' max=' + e.maxLength);
      else if (e.tagName === 'P' && e.innerText.trim()) out.push('  P: ' + e.innerText.trim());
    });
    return out.join('\n');
  });
  console.log(await dumpProfile());
  // click every "Yes" in the PROFILE section to reveal conditional fields
  const before = await page.locator('body').innerText();
  const yes = page.getByRole('button', { name: 'Yes', exact: true });
  const cnt = await yes.count();
  for (let i = 4; i < cnt; i++) { await yes.nth(i).click().catch(() => {}); await page.waitForTimeout(300); }
  console.log('\nAFTER YES ->', L.newLines(before, await page.locator('body').innerText()).filter((l) => !/^\d/.test(l)).join(' | '));
  console.log('\n' + (await dumpProfile()));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'inv_profile.png'), fullPage: true });
  await ctx.storageState({ path: AUTH });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
