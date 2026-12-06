// Step-by-step exploration of the 80-IAC form for the main Scheme Management account.
//   node tbo-testing/explore/sch-explore-steps.js <mode>
//   mode "empty"  – writes blocked: click "Save and continue" on the current (empty) step and print the messages
//   mode "walk"   – fill each known step with valid data (FILL below) and click "Save and continue" (drafts ARE saved),
//                   dump every new step; stops at the first step without fill data. Never clicks a final Submit.
// Account values are read from .env by the saved session only; e-mail addresses are masked in the printed text.
const { chromium } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const L = require('../tests/lib');

const mode = process.argv[2] || 'empty';
const AUTH = path.join(__dirname, '..', 'results', '.auth-sch.json');
const OUT = process.env.OUTDIR || __dirname;
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;
const mask = (s) => String(s).replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>');
const PDF = path.join(os.tmpdir(), 'sch-explore.pdf');
fs.writeFileSync(PDF, '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

async function dump(page, tag) {
  const d = await page.evaluate(() => {
    const root = document.querySelector('main') || document.body;
    const labelOf = (el) => {
      if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return l.innerText.trim(); }
      const wrap = el.closest('label'); if (wrap) return wrap.innerText.trim();
      let p = el.parentElement; for (let i = 0; i < 5 && p; i++, p = p.parentElement) { const l = p.querySelector('label'); if (l) return l.innerText.trim(); }
      return el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
    };
    return {
      url: location.href,
      steps: [...document.querySelectorAll('aside li, nav li, [aria-current]')].map((x) => x.innerText.trim().replace(/\s+/g, ' ') + (x.getAttribute('aria-current') ? ' [current]' : '')).slice(0, 20),
      heads: [...root.querySelectorAll('h1,h2,h3,h4,h5,legend')].map((h) => h.tagName + ': ' + h.innerText.trim().replace(/\s+/g, ' ')).slice(0, 60),
      buttons: [...root.querySelectorAll('button, a')].map((b) => `${b.tagName === 'A' ? 'a' : 'btn'}${b.disabled ? '(disabled)' : ''}: ${(b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')}`).filter((s) => !/: $/.test(s)).slice(0, 80),
      ctrls: [...root.querySelectorAll('input, select, textarea, button[aria-haspopup], [role=radio], [role=checkbox], [role=combobox], [role=switch]')].map((el) => ({
        tag: el.tagName.toLowerCase(), type: el.getAttribute('type') || el.getAttribute('role') || '', id: el.id || '', name: el.getAttribute('name') || '',
        label: labelOf(el).replace(/\s+/g, ' ').slice(0, 140), ph: el.getAttribute('placeholder') || '', max: el.getAttribute('maxlength') || '',
        min: el.getAttribute('min') || '', maxv: el.getAttribute('max') || '', accept: el.getAttribute('accept') || '', mode: el.getAttribute('inputmode') || '',
        req: el.required || el.getAttribute('aria-required') === 'true', dis: el.disabled || el.getAttribute('aria-disabled') === 'true', ro: el.readOnly || false,
        val: (el.type === 'checkbox' || el.type === 'radio') ? String(el.checked) : String(el.value || el.getAttribute('aria-checked') || '').slice(0, 80),
        opts: el.tagName === 'SELECT' ? [...el.options].map((o) => o.text.trim()).slice(0, 40) : undefined,
      })),
      text: root.innerText.replace(/\n{2,}/g, '\n').slice(0, 7000),
    };
  });
  console.log(`\n===================== ${tag}\nURL ${d.url}\nSTEPS ${JSON.stringify(d.steps)}\nHEADS ${JSON.stringify(d.heads)}\nBUTTONS ${JSON.stringify(d.buttons)}`);
  for (const c of d.ctrls) console.log('  CTRL', mask(JSON.stringify(c)));
  console.log('--- text ---\n' + mask(d.text));
  await page.screenshot({ path: path.join(OUT, `sch-step-${tag.replace(/\W+/g, '_')}.png`), fullPage: true });
}

// valid data per step heading (filled in "walk" mode); extended as the steps become known
const FILL = {
  'ENTITY AND INNOVATION': async (p) => {
    await p.getByLabel('Website').fill('https://kaverirobotics.example.com');
    await p.getByLabel(/Field of innovation/).fill('Autonomous warehouse robots with vision-based picking for small manufacturers.');
  },
};

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED, slowMo: Number(process.env.SLOWMO || 0) });
  const ctx = await browser.newContext({ storageState: AUTH, viewport: { width: 1366, height: 900 } });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const calls = [];
  page.on('response', async (r) => {
    if (!r.url().includes('/api/') || r.request().method() === 'GET') return;
    let body = ''; try { body = (await r.text()).slice(0, 600); } catch { /* */ }
    calls.push(`${r.request().method()} ${new URL(r.url()).pathname} → ${r.status()} ${mask(body)}`);
  });
  page.on('requestfailed', (r) => { if (r.url().includes('/api/')) calls.push(`FAILED ${r.method()} ${new URL(r.url()).pathname} (${r.failure() && r.failure().errorText})`); });
  let blocked = mode === 'empty';
  await page.route('**/api/**', (r) => (blocked && r.request().method() !== 'GET' ? r.abort() : r.continue()));
  await page.goto(L.BASE + '/recognition-apply/80-iac/apply');
  await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(3000);
  await dump(page, 'start');
  if (mode === 'empty') {
    const before = await page.locator('main').innerText();
    await page.getByRole('button', { name: 'Save and continue' }).click();
    await page.waitForTimeout(2500);
    const after = await page.locator('main').innerText();
    console.log('\nNEW TEXT after empty Save and continue:', JSON.stringify(L.newLines(before, after)));
    console.log('toasts:', JSON.stringify(await page.locator('[role=alert], [role=status], .Toastify__toast').allInnerTexts()));
    console.log('aria-invalid:', JSON.stringify(await page.locator('[aria-invalid=true]').evaluateAll((a) => a.map((e) => e.id || e.name))));
    await dump(page, 'after-empty');
    // Preview and Save as draft with writes blocked
    await page.getByRole('button', { name: 'Preview' }).click(); await page.waitForTimeout(2000);
    await dump(page, 'preview');
  } else {
    for (let i = 0; i < 8; i++) {
      const h = (await page.locator('main h2').first().innerText().catch(() => '')).trim();
      if (!FILL[h]) { console.log(`\nNo fill data for "${h}" – stop.`); break; }
      await FILL[h](page, PDF);
      calls.length = 0;
      await page.getByRole('button', { name: 'Save and continue' }).click();
      await page.waitForTimeout(3500);
      console.log('\nAPI writes:', calls.join('\n  '));
      await dump(page, `after-${h}`);
      const nh = (await page.locator('main h2').first().innerText().catch(() => '')).trim();
      if (nh === h) { console.log('Still on the same step – stop.'); break; }
    }
  }
  console.log('\nAPI writes (end):', calls.join('\n  '));
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message.split('\n')[0]); process.exit(1); });
