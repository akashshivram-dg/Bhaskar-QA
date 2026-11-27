// Account A (pre-submit), writes blocked: (a) is the saved Contact Card shown when onboarding is resumed,
// (b) tooltip visibility before / after hover, (c) controls of the 2nd founding team member block.
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const STATE = path.join(L.OUT, '.auth-org-a.json');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  await ctx.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const page = await ctx.newPage();
  const settle = async (ms = 2500) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms); };
  const blocked = [];
  await page.route('**/api/**', (route) => { const r = route.request(); if (r.method() !== 'GET') { blocked.push(r.method() + ' ' + new URL(r.url()).pathname); return route.abort(); } return route.continue(); });
  const ccVals = () => page.evaluate(() => [...document.querySelectorAll('main input, main select')].map((e) => `${(document.querySelector(`label[for="${e.id}"]`) || {}).innerText?.split('\n')[0] || e.placeholder}=${e.tagName === 'SELECT' ? (e.options[e.selectedIndex] || {}).text : e.value}`).join(' | '));
  // (a) resume through Choose persona
  await page.goto(L.BASE + '/register/account-type'); await settle();
  console.log('me.onboarding:', JSON.stringify((await page.evaluate(() => fetch('/api/v1/me').then((r) => r.json()))).onboarding));
  const card = page.getByRole('radio', { name: /^Startup/ }).first();
  console.log('Startup preselected:', await card.getAttribute('aria-checked'));
  await card.click(); await page.getByRole('button', { name: /Save & Continue/ }).click(); await settle(6000);
  console.log('URL', page.url(), '\nCC via wizard:', await ccVals());
  // direct load
  await page.goto(L.BASE + '/register/basic-information?role=Startup'); await settle(8000);
  console.log('CC direct:', await ccVals());
  console.log('GET contact-card:', JSON.stringify(await page.evaluate(() => fetch('/api/v1/me/contact-card').then((r) => r.json()))));
  // (b) tooltip
  await page.goto(L.BASE + '/register/account-type'); await settle();
  const tipInfo = () => page.evaluate(() => { const el = [...document.querySelectorAll('*')].find((n) => n.childElementCount === 0 && /^Any business activity that is currently engaged/.test(n.textContent || '')); if (!el) return 'not found'; let p = el; const out = []; for (let i = 0; i < 4 && p; i++, p = p.parentElement) { const cs = getComputedStyle(p); out.push(`${p.tagName}.${(p.className || '').toString().slice(0, 60)} op=${cs.opacity} vis=${cs.visibility} disp=${cs.display} role=${p.getAttribute('role') || ''}`); } return out.join(' <- '); });
  console.log('TIP before:', await tipInfo());
  await page.getByRole('radio', { name: /^Startup/ }).first().hover(); await page.waitForTimeout(700);
  console.log('TIP after :', await tipInfo());
  // (c) founding team member 2 block
  await page.goto(L.BASE + '/register/complete-profile?role=Startup'); await settle();
  await page.getByRole('button', { name: /Add another founding team member/ }).click(); await page.waitForTimeout(600);
  const html = await page.locator('label', { hasText: /^Name of founding team member/ }).nth(1).evaluate((l) => { let p = l; for (let i = 0; i < 8 && p; i++, p = p.parentElement) { if (p.querySelectorAll('label').length >= 4) return p.outerHTML.replace(/class="[^"]*"/g, '').slice(0, 3000); } return 'n/a'; });
  console.log('MEMBER2 block:', html.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>').slice(0, 2500));
  console.log('buttons near founding team:', JSON.stringify(await page.locator('main button').evaluateAll((a) => a.map((b) => ({ t: b.innerText.trim(), al: b.getAttribute('aria-label'), title: b.getAttribute('title') })).filter((b) => /remove|delete|founding/i.test((b.t || '') + (b.al || '') + (b.title || ''))))));
  console.log('blocked:', blocked);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
