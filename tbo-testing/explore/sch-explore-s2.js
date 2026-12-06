// Step 2 (Documents) of the 80-IAC form: uploads. Writes are blocked for the negative files; with "save" as argument the
// valid dummy PDFs are uploaded and "Save and continue" is clicked (draft saved), then step 3 is printed.
//   node tbo-testing/explore/sch-explore-s2.js [probe|save]
const { chromium } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const L = require('../tests/lib');

const mode = process.argv[2] || 'probe';
const AUTH = path.join(__dirname, '..', 'results', '.auth-sch.json');
const FIX = path.join(__dirname, '..', 'fixtures');
const OUT = process.env.OUTDIR || __dirname;
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
const mask = (s) => String(s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>');
const TMP = path.join(os.tmpdir(), 'sch-explore'); fs.mkdirSync(TMP, { recursive: true });
const tmp = (name, buf) => { const f = path.join(TMP, name); fs.writeFileSync(f, buf); return f; };

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ storageState: AUTH, viewport: { width: 1366, height: 900 } });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  let block = false; const writes = [];
  await page.route('**/api/**', (r) => {
    if (r.request().method() === 'GET') return r.continue();
    writes.push(`${block ? 'BLOCKED ' : ''}${r.request().method()} ${new URL(r.request().url()).pathname}`);
    return block ? r.abort() : r.continue();
  });
  page.on('response', async (r) => { if (r.url().includes('/api/') && r.request().method() !== 'GET') { let b = ''; try { b = (await r.text()).slice(0, 400); } catch { /* */ } console.log(`   ← ${r.request().method()} ${new URL(r.url()).pathname} ${r.status()} ${mask(b)}`); } });
  await page.goto(L.BASE + '/recognition-apply/80-iac/apply');
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(3000);
  let h = (await page.locator('main h2').first().innerText()).trim();
  console.log('opened at:', h);
  if (/ENTITY AND INNOVATION/.test(h)) {
    console.log('step 1 values:', await page.getByLabel(/Field of innovation/).inputValue());
    // stepper: try clicking "Documents"
    await page.getByText('Documents', { exact: true }).first().click().catch((e) => console.log('stepper click failed', e.message.split('\n')[0]));
    await page.waitForTimeout(2000);
    h = (await page.locator('main h2').first().innerText()).trim();
    console.log('after stepper click:', h);
    if (/ENTITY AND INNOVATION/.test(h)) { await page.getByRole('button', { name: 'Save and continue' }).click(); await page.waitForTimeout(3000); h = (await page.locator('main h2').first().innerText()).trim(); }
  }
  console.log('now at:', h);
  const files = page.locator('main input[type=file]');
  const boxOf = (i) => files.nth(i).locator('xpath=ancestor::div[.//label][1]');
  const box = async (i) => (await boxOf(i).innerText().catch(() => '')).replace(/\s+/g, ' ');
  let base = '';
  const diff = async () => L.newLines(base, await page.locator('main').innerText()).join(' | ');
  if (mode === 'probe') {
    block = true;
    const before = await page.locator('main').innerText();
    await page.getByRole('button', { name: 'Save and continue' }).click(); await page.waitForTimeout(2000);
    console.log('EMPTY Save and continue → new text:', JSON.stringify(L.newLines(before, await page.locator('main').innerText())), 'writes:', JSON.stringify(writes));
    const big = Buffer.alloc(6 * 1024 * 1024, 0x20); Buffer.from('%PDF-1.4\n% TEST ONLY oversize\n').copy(big, 0);
    const just5 = Buffer.alloc(5 * 1024 * 1024 + 1, 0x20); Buffer.from('%PDF-1.4\n% TEST ONLY 5MB+1\n').copy(just5, 0);
    const cases = [
      ['wrong type .txt', tmp('wrong-type.txt', 'TEST ONLY plain text\n')],
      ['jpg in a PDF field', path.join(FIX, 'sch-signature.jpg')],
      ['over-size 6 MB pdf', tmp('oversize-6MB.pdf', big)],
      ['5 MB + 1 byte pdf', tmp('oversize-5MB-plus1.pdf', just5)],
      ['empty 0-byte pdf', tmp('empty.pdf', Buffer.alloc(0))],
      ['text renamed .pdf', tmp('fake.pdf', 'This is not a PDF. TEST ONLY\n')],
      ['exe renamed .pdf', tmp('program.exe.pdf', Buffer.from('MZ\x90\x00TEST ONLY'))],
    ];
    for (const [name, file] of cases) {
      for (const i of [0, 2]) {
        await page.goto(L.BASE + '/recognition-apply/80-iac/apply'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000);
        base = await page.locator('main').innerText();
        writes.length = 0;
        await files.nth(i).setInputFiles(file); await page.waitForTimeout(1500);
        console.log(`[${i}] ${name}: new="${await diff()}" box="${await box(i)}" writes=${JSON.stringify(writes)} toasts=${JSON.stringify(await page.locator('.Toastify__toast, [role=alert]').allInnerTexts())}`);
      }
    }
    await page.screenshot({ path: path.join(OUT, 'sch-s2-probe.png'), fullPage: true });
    // valid file with writes blocked
    writes.length = 0;
    await files.nth(0).setInputFiles(path.join(FIX, 'sch-moa.pdf')); await page.waitForTimeout(2000);
    console.log(`valid moa (blocked): box="${await box(0)}" writes=${JSON.stringify(writes)} toasts=${JSON.stringify(await page.locator('.Toastify__toast, [role=alert]').allInnerTexts())}`);
    // Choose from My Documents
    base = await page.locator('body').innerText(); await page.getByRole('button', { name: 'Choose from My Documents' }).first().click(); await page.waitForTimeout(2500);
    console.log('after My Documents click, new body text:', mask(L.newLines(base, await page.locator('body').innerText()).join(' | ')).slice(0, 2000));
    const dlg = page.locator('[role=dialog]');
    console.log('My Documents dialog:', mask((await dlg.innerText().catch(() => '(no dialog)')).replace(/\n+/g, ' | ').slice(0, 1500)));
    await page.screenshot({ path: path.join(OUT, 'sch-s2-mydocs.png'), fullPage: false });
  } else {
    block = false; writes.length = 0;
    await files.nth(0).setInputFiles(path.join(FIX, 'sch-moa.pdf')); await page.waitForTimeout(2500);
    await files.nth(1).setInputFiles(path.join(FIX, 'sch-board-resolution.pdf')); await page.waitForTimeout(2500);
    await files.nth(2).setInputFiles(path.join(FIX, 'sch-pitch-deck.pdf')); await page.waitForTimeout(2500);
    console.log('after uploads:', await box(0), '||', await box(1), '||', await box(2), 'writes:', JSON.stringify(writes));
    writes.length = 0;
    await page.getByRole('button', { name: 'Save and continue' }).click(); await page.waitForTimeout(3500);
    console.log('Save and continue writes:', JSON.stringify(writes));
    const d = await page.evaluate(() => {
      const root = document.querySelector('main');
      const labelOf = (el) => { let p = el.parentElement; for (let i = 0; i < 6 && p; i++, p = p.parentElement) { const l = p.querySelector('label'); if (l) return l.innerText.trim(); } return el.getAttribute('aria-label') || el.getAttribute('placeholder') || ''; };
      return {
        heads: [...root.querySelectorAll('h1,h2,h3,h4,h5,legend,th')].map((x) => x.tagName + ': ' + x.innerText.trim().replace(/\s+/g, ' ')),
        ctrls: [...root.querySelectorAll('input, select, textarea, button')].map((el) => ({ tag: el.tagName.toLowerCase(), type: el.getAttribute('type') || el.getAttribute('role') || '', label: labelOf(el).replace(/\s+/g, ' ').slice(0, 100), text: el.tagName === 'BUTTON' ? el.innerText.trim().replace(/\s+/g, ' ').slice(0, 60) : '', ph: el.getAttribute('placeholder') || '', max: el.getAttribute('maxlength') || '', min: el.getAttribute('min') || '', maxv: el.getAttribute('max') || '', mode: el.getAttribute('inputmode') || '', accept: el.getAttribute('accept') || '', req: el.required, dis: el.disabled, val: String(el.value || '').slice(0, 40), opts: el.tagName === 'SELECT' ? [...el.options].map((o) => o.text.trim()).slice(0, 30) : undefined })),
        text: root.innerText.replace(/\n{2,}/g, '\n').slice(0, 5000),
      };
    });
    console.log(JSON.stringify(d.heads));
    for (const c of d.ctrls) console.log('  CTRL', mask(JSON.stringify(c)));
    console.log('--- text ---\n' + mask(d.text));
    await page.screenshot({ path: path.join(OUT, 'sch-s3.png'), fullPage: true });
  }
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message.split('\n')[0]); process.exit(1); });
