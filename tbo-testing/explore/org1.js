// Explore the Organisation sign-up form on /register (read-only: no OTP sent, nothing submitted).
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const BASE = 'https://sit.bhaskardev.in';
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });

const dumpControls = (page) => page.evaluate(() => {
  const out = [];
  document.querySelectorAll('form input, form select, form textarea, form button, form [role="radio"], form [role="radiogroup"], form a').forEach((el) => {
    const lab = el.id ? document.querySelector(`label[for="${el.id}"]`) : null;
    const box = el.closest('div');
    out.push({
      tag: el.tagName, type: el.type || '', name: el.name || '', id: el.id || '', role: el.getAttribute('role') || '',
      label: (lab && lab.innerText) || el.getAttribute('aria-label') || '', placeholder: el.placeholder || '',
      autocomplete: el.getAttribute('autocomplete') || '', maxlength: el.getAttribute('maxlength') || '', minlength: el.getAttribute('minlength') || '',
      pattern: el.getAttribute('pattern') || '', required: el.required || el.getAttribute('aria-required') || '', disabled: el.disabled || false,
      checked: el.checked ?? '', ariaChecked: el.getAttribute('aria-checked') || '', text: (el.innerText || el.value || '').slice(0, 60),
      href: el.getAttribute('href') || '', target: el.getAttribute('target') || '', visible: !!(el.offsetWidth || el.offsetHeight),
    });
  });
  return out;
});

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const net = [];
  page.on('request', (r) => { if (r.url().includes('/api/')) net.push(r.method() + ' ' + r.url()); });
  await page.goto(BASE + '/register'); await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(OUT, 'org01_default.png'), fullPage: true });
  console.log('=== DEFAULT (Individual) labels:', (await page.locator('form label').allTextContents()).join(' | '));
  // what is the account type control?
  const typeHtml = await page.evaluate(() => {
    const el = [...document.querySelectorAll('*')].find((n) => n.childElementCount === 0 && /^Organisation$/.test((n.innerText || '').trim()));
    let p = el; for (let i = 0; i < 4 && p; i++) p = p.parentElement;
    return p ? p.outerHTML.slice(0, 2500) : 'not found';
  });
  console.log('=== account type html:', typeHtml);
  await page.getByText('Organisation', { exact: true }).first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, 'org02_organisation.png'), fullPage: true });
  console.log('=== ORGANISATION labels:', (await page.locator('form label').allTextContents()).join(' | '));
  console.log('=== controls:'); for (const c of await dumpControls(page)) console.log(JSON.stringify(c));
  console.log('=== form text:\n' + (await page.locator('form').innerText()));
  console.log('=== page text (outside form):\n' + (await page.locator('body').innerText()).slice(0, 2500));
  console.log('=== submit disabled:', await page.getByRole('button', { name: /Create Your BHASKAR Account/ }).isDisabled().catch((e) => e.message));
  console.log('=== API calls so far:', net.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
