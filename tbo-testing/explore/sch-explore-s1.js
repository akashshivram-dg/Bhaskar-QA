// Step 1 (Entity and innovation) field rules with every write blocked: Website / Video link formats, Field of innovation
// spaces only, special characters, length.   node tbo-testing/explore/sch-explore-s1.js
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
// e-mail addresses (the account's own included) are never printed
const _log = console.log; console.log = (...a) => _log(...a.map((x) => (typeof x === 'string' ? x.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>') : x)));

const AUTH = path.join(__dirname, '..', 'results', '.auth-sch.json');
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ storageState: AUTH, viewport: { width: 1366, height: 900 } });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const blocked = [];
  await page.route('**/api/**', (r) => { if (r.request().method() === 'GET') return r.continue(); blocked.push(r.request().method() + ' ' + new URL(r.request().url()).pathname); return r.abort(); });
  await page.goto(L.BASE + '/recognition-apply/80-iac/apply');
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
  const web = page.getByLabel('Website'); const foi = page.getByLabel(/Field of innovation/); const vid = page.getByLabel('Video link');
  const boxText = (loc) => loc.locator('xpath=ancestor::div[.//label][1]').innerText().catch(() => '');
  const cases = [
    ['web', 'abc'], ['web', 'www.kaverirobotics.com'], ['web', 'http://kaverirobotics.com'], ['web', 'ftp://kaverirobotics.com'], ['web', 'https://kaverirobotics'], ['web', 'https://kaveri robotics.com'], ['web', '   '],
    ['vid', 'not a link'], ['vid', 'https://www.youtube.com/watch?v=abc123'], ['vid', 'http://vimeo.com/123'], ['vid', 'https://example.com/video.mp4'],
    ['foi', '     '], ['foi', '<script>alert(1)</script>'], ['foi', '@@@###$$$'], ['foi', 'x'], ['foi', 'A'.repeat(250)], ['foi', 'रोबोटिक्स नवाचार'],
  ];
  for (const [f, v] of cases) {
    await web.fill('https://kaverirobotics.example.com'); await vid.fill(''); await foi.fill('Warehouse robots');
    const loc = f === 'web' ? web : f === 'vid' ? vid : foi;
    await loc.fill(v); await loc.blur(); await page.waitForTimeout(400);
    const inline = await boxText(loc);
    blocked.length = 0;
    await page.getByRole('button', { name: 'Save and continue' }).click(); await page.waitForTimeout(1500);
    const after = await boxText(loc);
    const val = await loc.inputValue();
    const h = (await page.locator('main h2').first().innerText()).trim();
    console.log(JSON.stringify({ f, v: v.length > 40 ? v.slice(0, 20) + `…(${v.length})` : v, kept: val.length, inlineAfterBlur: inline.split('\n').slice(1).join(' | '), afterSubmit: after.split('\n').slice(1).join(' | '), heading: h, writes: blocked.slice() }));
    if (h !== 'ENTITY AND INNOVATION') { console.log('moved on – reload'); await page.goto(L.BASE + '/recognition-apply/80-iac/apply'); await page.waitForTimeout(2500); }
  }
  // Save as draft with writes blocked: what message?
  await foi.fill('Warehouse robots'); blocked.length = 0;
  await page.getByRole('button', { name: 'Save as draft' }).click(); await page.waitForTimeout(2000);
  console.log('Save as draft (blocked) →', JSON.stringify(blocked), JSON.stringify(await page.locator('[role=alert], [role=status], .Toastify__toast').allInnerTexts()));
  console.log('main text tail:', (await page.locator('main').innerText()).split('\n').slice(-8).join(' | '));
  // Back button
  await page.getByRole('button', { name: 'Back' }).click(); await page.waitForTimeout(2000);
  console.log('Back →', page.url());
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message.split('\n')[0]); process.exit(1); });
