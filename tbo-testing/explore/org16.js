// Entity verification documents for the exploration org account: oversize + wrong type (negative), then real upload + submit.
const { chromium } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const L = require('../tests/lib');
const OUT = path.join(__dirname, 'shots');
const FIX = path.join(__dirname, '..', 'fixtures');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const doSubmit = process.argv.includes('--submit');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  await page.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const api = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || /fonts|reference\/|chatbot|site-stats|notifications/.test(r.url())) return;
    let body = ''; try { body = (await r.text()).slice(0, 700); } catch {}
    const pd = r.request().postData(); api.push(`${r.request().method()} ${r.status()} ${r.url().replace(L.BASE, '')} req: ${(pd && pd.length < 600 ? pd : (pd ? '[' + pd.length + ' bytes]' : '')).replace(/\s+/g, ' ')} res: ${body}`);
  });
  const settle = async () => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000); };
  await page.goto(L.BASE + '/profile/entity-verification'); await settle();
  const file = (label) => page.getByLabel(label, { exact: true });
  const fieldText = async (label) => (await file(label).locator('xpath=ancestor::div[contains(@class,"idr-page__field")][1]').innerText().catch(() => '')).replace(/\n+/g, ' | ');
  const submitBtn = page.getByRole('button', { name: /Submit for verification/ });
  // oversize
  await file('Certificate of incorporation').setInputFiles(path.join(FIX, 'org-oversize-5_2MB.pdf')); await page.waitForTimeout(800);
  console.log('OVERSIZE:', await fieldText('Certificate of incorporation'), '| submit disabled:', await submitBtn.isDisabled());
  await page.screenshot({ path: path.join(OUT, 'org35_oversize.png') });
  // wrong type
  await file('PAN card').setInputFiles(path.join(FIX, 'org-wrong-type.txt')); await page.waitForTimeout(800);
  console.log('WRONG TYPE:', await fieldText('PAN card'), '| submit disabled:', await submitBtn.isDisabled(), '| files:', await file('PAN card').evaluate((e) => e.files.length));
  if (!doSubmit) {
    const calls = await L.blockWrites(page);
    await submitBtn.click().catch(() => {}); await page.waitForTimeout(1500);
    console.log('submit with txt only -> blocked calls', calls, '| page:', (await page.locator('main').innerText()).slice(0, 600).replace(/\n+/g, ' | '));
  } else {
    await file('PAN card').setInputFiles(path.join(FIX, 'org-pan-card.png'));
    await file('Certificate of incorporation').setInputFiles(path.join(FIX, 'org-certificate.pdf'));
    await file('Authorisation letter').setInputFiles(path.join(FIX, 'org-authorisation.pdf'));
    await page.getByLabel('Note').fill('QA SIT test – dummy documents, please ignore.');
    await page.waitForTimeout(500);
    await submitBtn.click(); await page.waitForTimeout(3000); await settle();
    console.log('AFTER SUBMIT URL', page.url(), '\n' + (await page.locator('main').innerText()).slice(0, 2000));
    await page.screenshot({ path: path.join(OUT, 'org36_after_verif_submit.png'), fullPage: true });
    for (const u of ['/profile/entity-members', '/profile/dashboard', '/profile/manage-personas', '/profile/documents']) {
      await page.goto(L.BASE + u); await settle();
      console.log(`\n=== ${u}\n` + (await page.locator('main').innerText().catch(() => '')).slice(0, 1200).replace(/\n+/g, ' | '));
    }
  }
  console.log('\n=== API\n' + api.join('\n'));
  await ctx.storageState({ path: STATE });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
