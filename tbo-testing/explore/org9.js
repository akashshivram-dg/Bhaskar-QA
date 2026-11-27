// Fills Step 4 (Startup) with valid dummy data and REALLY submits (Save & Publish) for the exploration org account.
// Prints the write calls and responses, the page after submit and the dashboard.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const OUT = path.join(__dirname, 'shots');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const role = process.argv[2] || 'Startup';
const dryRun = process.argv.includes('--dry');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || r.request().method() === 'GET' && !/me$|me\/personas|dashboard|entity|verification/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 1500); } catch {}
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')}\n   req: ${(r.request().postData() || '').slice(0, 3000)}\n   res: ${body}`);
  });
  await page.goto(L.BASE + '/register/complete-profile?role=' + role); await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  const calls = dryRun ? await L.blockWrites(page) : [];
  const lab = (re) => page.locator('label', { hasText: re }).first();
  const box = (re) => lab(re).locator('xpath=ancestor::div[.//select or .//input or .//textarea or .//button][1]');
  const G = (re) => box(re).locator('input, select, textarea').first();
  const yn = (re, v) => box(re).getByRole('button', { name: v, exact: true });
  const pick = async (re, names) => {
    const t = box(re).locator('button[aria-haspopup="listbox"]'); await t.scrollIntoViewIfNeeded(); await t.click();
    const lb = page.locator('ul[role="listbox"]:visible');
    for (const n of names) await lb.locator('button').filter({ hasText: new RegExp('^\\s*' + n.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\s*$') }).first().click();
    if (await lb.count()) await t.click();
  };
  // common
  await page.locator('input[placeholder^="Please add a brief professional headline"]').fill('DPIIT-recognised style SaaS startup for MSME invoicing');
  await page.locator('textarea').first().fill('We build a cloud invoicing and GST compliance platform for small businesses across India.');
  await G(/^Primary Sector of Expertise/).selectOption({ label: 'Information Technology, SAAS, Software, Information Technology Enabled Services' });
  await yn(/^Are you a professional/, 'Yes').click(); await page.waitForTimeout(500);
  const years = page.locator('select', { has: page.locator('option', { hasText: '0 Years' }) });
  if (await years.count()) await years.first().selectOption({ label: '5 Years' });
  await pick(/^What type of stakeholder/, ['Investors']);
  await page.locator('input[placeholder="House / building / street"]').fill('Plot 12, Okhla Industrial Area Phase 3');
  // startup
  await G(/^Type of entity/).selectOption({ label: 'Private Limited Company' }); await page.waitForTimeout(500);
  await G(/^CIN of the registered/).fill('U72900DL2020PTC' + String(Math.floor(Math.random() * 900000) + 100000));
  await G(/^Legal name of organisation/).fill('QA Explore Organisation Private Limited');
  await G(/^Date of incorporation/).fill('2020-05-10');
  await G(/^Registered address/).fill('Plot 12, Okhla Industrial Area Phase 3, New Delhi 110020');
  await yn(/^Is the founding year the same/, 'Yes').click();
  await G(/^Correspondence address/).fill('Plot 12, Okhla Industrial Area Phase 3, New Delhi 110020');
  await G(/^Country$/).selectOption({ label: 'India' }); await page.waitForTimeout(800);
  await G(/^State$/).selectOption({ label: 'Delhi' }); await page.waitForTimeout(500);
  if (await G(/^City$/).isEnabled()) await G(/^City$/).fill('New Delhi');
  await G(/^Name of founding team member/).fill('Asha Verma');
  await G(/^Designation of the founding team member/).fill('Director');
  await G(/^Role of the founding team member/).selectOption({ label: 'Founder' });
  await G(/^Gender of the founding team member/).selectOption({ label: 'Female' });
  await G(/^Direct/).fill('12');
  await pick(/^What type of business does your startup/, ['B2B']);
  await pick(/^What kind of products/, ['Software / SaaS']);
  await G(/^Indicate the funding stage/).selectOption({ label: 'Bootstrapped' });
  await pick(/^What is the business model/, ['Subscription']);
  await pick(/^Who is the target audience/, ['MSMEs']);
  await G(/^Select the appropriate annual revenue range/).selectOption({ label: 'Pre-revenue' });
  await G(/^Select the appropriate funding range/).selectOption({ label: 'Not raised' });
  await page.screenshot({ path: path.join(OUT, 'org19_step4_filled.png'), fullPage: true });
  await page.getByRole('button', { name: /Save & Publish/ }).click();
  await page.waitForTimeout(1500);
  console.log('toasts:', await page.locator('.Toastify__toast').allInnerTexts().catch(() => []));
  await page.screenshot({ path: path.join(OUT, 'org20_after_publish.png'), fullPage: false });
  const errs = (await page.locator('main').innerText().catch(() => '')).split('\n').filter((l) => /required|invalid|must|error|already/i.test(l) && l.length < 160);
  console.log('errors on page:', JSON.stringify([...new Set(errs)]));
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(4000);
  console.log('URL after submit:', page.url());
  console.log((await page.locator('body').innerText()).slice(0, 2500));
  await page.screenshot({ path: path.join(OUT, 'org21_after_publish2.png'), fullPage: true });
  console.log('blocked:', calls);
  await ctx.storageState({ path: STATE });
  console.log('\n=== API\n' + api.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
