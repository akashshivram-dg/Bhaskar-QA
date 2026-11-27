// Registers ONE Organisation account on SIT (dummy data) and opens "Complete Your Profile" to see the onboarding start.
// Saves the session to results/.auth-org-explore.json (git-ignored) and the account (no password) to results/org-users.json.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const USERS = path.join(L.OUT, 'org-users.json');
const STATE = path.join(L.OUT, '.auth-org-explore.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || r.request().method() === 'GET' && !/registration|persona|role|entity|profile/i.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 600); } catch {}
    let req = r.request().postData() || '';
    req = req.replace(/("(password|confirmPassword)"\s*:\s*")[^"]*"/gi, '$1***"');
    api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')}\n   req: ${req.slice(0, 600)}\n   res: ${body}`);
  });
  const ts = Date.now();
  const email = `qa.org.${ts}@example.com`;
  let phone = '9' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');
  await page.goto(L.BASE + '/register'); await page.waitForLoadState('networkidle');
  await page.getByRole('radio', { name: /Organisation/ }).click();
  const f = page.locator('form');
  const otp = async () => { const d = f.locator('input[autocomplete="one-time-code"]'); await d.first().waitFor(); for (let i = 0; i < 6; i++) await d.nth(i).fill(L.OTP[i]); await page.waitForTimeout(2500); };
  await page.locator('#reg-entity-name').fill('QA Explore Organisation ' + String(ts).slice(-5));
  await page.locator('#reg-email').fill(email);
  await f.getByRole('button', { name: 'Verify' }).first().click();
  await page.screenshot({ path: path.join(OUT, 'org05_email_otp.png') });
  await otp();
  console.log('after email OTP:', (await f.innerText()).replace(/\n+/g, ' | ').slice(0, 600));
  await page.locator('#reg-mobile').fill(phone);
  const r = await Promise.all([page.waitForResponse((x) => x.url().includes('/registration/mobile/otp')), f.getByRole('button', { name: 'Verify' }).last().click()]).then((a) => a[0]);
  if (r.status() === 409) { phone = '8' + phone.slice(1); await page.locator('#reg-mobile').fill(phone); await f.getByRole('button', { name: 'Verify' }).last().click(); }
  await otp();
  await page.locator('#reg-password').fill(L.PW);
  await page.locator('#reg-confirm-password').fill(L.PW);
  await f.locator('input[type="checkbox"]').check({ force: true });
  await page.screenshot({ path: path.join(OUT, 'org06_ready.png') });
  await page.getByRole('button', { name: /Create Your BHASKAR Account/ }).click();
  const idText = page.getByText(/BHASKAR ID\s*:/).first();
  await idText.waitFor({ timeout: 25000 });
  const id = (await idText.innerText()).replace(/.*:\s*/, '').trim();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, 'org07_popup.png') });
  const dlg = page.locator('[role="dialog"]');
  console.log('POPUP text:', (await (await dlg.count() ? dlg.first() : page.locator('body')).innerText()).replace(/\n+/g, ' | ').slice(0, 800));
  console.log('CREATED', id, email, phone);
  const list = fs.existsSync(USERS) ? JSON.parse(fs.readFileSync(USERS, 'utf8')) : [];
  list.push({ id, email, phone, label: 'Exploration account (org3.js) – onboarding exploration' });
  fs.writeFileSync(USERS, JSON.stringify(list, null, 2));
  await ctx.storageState({ path: STATE });
  await page.getByRole('button', { name: /Complete Your Profile/ }).click();
  await page.waitForLoadState('networkidle'); await page.waitForTimeout(3000);
  console.log('URL after Complete Your Profile:', page.url());
  await page.screenshot({ path: path.join(OUT, 'org08_choose_persona.png'), fullPage: true });
  console.log((await page.locator('body').innerText()).slice(0, 4000));
  const radios = await page.getByRole('radio').evaluateAll((a) => a.map((x) => (x.getAttribute('aria-label') || x.innerText || x.value || '').replace(/\s+/g, ' ').trim()));
  console.log('RADIOS:', JSON.stringify(radios));
  await ctx.storageState({ path: STATE });
  console.log('\n=== API calls\n' + api.join('\n'));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
