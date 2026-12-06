// Read-only look at the 80-IAC pages (every non-GET API call is aborted, so nothing is saved):
//   node tbo-testing/explore/sch-explore-form.js [main|applied] [route ...]      OUTDIR=<folder> for screenshots
// Prints headings, step labels, every form control (label, type, maxlength, required, disabled, options) and buttons.
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
// e-mail addresses (the account's own included) are never printed
const _log = console.log; console.log = (...a) => _log(...a.map((x) => (typeof x === 'string' ? x.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>') : x)));

const who = process.argv[2] || 'main';
const routes = process.argv.slice(3).length ? process.argv.slice(3) : ['/recognition-apply/80-iac', '/recognition-apply/80-iac/apply'];
const AUTH = path.join(__dirname, '..', 'results', who === 'applied' ? '.auth-sch-applied.json' : '.auth-sch.json');
const OUT = process.env.OUTDIR || __dirname;
const SIT_ONLY = /^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/;

async function dumpForm(page) {
  return page.evaluate(() => {
    const main = document.querySelector('main') || document.body;
    const labelOf = (el) => {
      if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return l.innerText.trim(); }
      const wrap = el.closest('label'); if (wrap) return wrap.innerText.trim();
      let p = el.parentElement; for (let i = 0; i < 5 && p; i++, p = p.parentElement) { const l = p.querySelector('label'); if (l) return l.innerText.trim(); }
      return el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
    };
    const ctrls = [...main.querySelectorAll('input, select, textarea, button[aria-haspopup], [role=radio], [role=checkbox], [role=combobox]')].map((el) => ({
      tag: el.tagName.toLowerCase(), type: el.getAttribute('type') || '', id: el.id || '', name: el.getAttribute('name') || '',
      label: labelOf(el).replace(/\s+/g, ' ').slice(0, 120), ph: el.getAttribute('placeholder') || '', max: el.getAttribute('maxlength') || '',
      min: el.getAttribute('min') || '', maxv: el.getAttribute('max') || '', accept: el.getAttribute('accept') || '', pattern: el.getAttribute('pattern') || '', mode: el.getAttribute('inputmode') || '',
      req: el.required || el.getAttribute('aria-required') === 'true', dis: el.disabled || el.getAttribute('aria-disabled') === 'true', ro: el.readOnly || false,
      val: el.type === 'password' ? '***' : (el.type === 'checkbox' || el.type === 'radio') ? String(el.checked) : String(el.value || '').slice(0, 80),
      opts: el.tagName === 'SELECT' ? [...el.options].map((o) => o.text.trim()).slice(0, 60) : undefined,
      vis: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
    }));
    return {
      url: location.href,
      heads: [...main.querySelectorAll('h1,h2,h3,h4,h5,legend')].map((h) => h.tagName + ': ' + h.innerText.trim().replace(/\s+/g, ' ')).slice(0, 60),
      buttons: [...main.querySelectorAll('button, a')].map((b) => `${b.tagName === 'A' ? 'a' : 'btn'}${b.disabled ? '(disabled)' : ''}: ${(b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')}${b.tagName === 'A' ? ' → ' + b.getAttribute('href') : ''}`).filter((s) => !/: $/.test(s)).slice(0, 80),
      ctrls,
      text: main.innerText.replace(/\n{2,}/g, '\n').slice(0, 6000),
    };
  });
}

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ storageState: AUTH, viewport: { width: 1366, height: 900 } });
  await ctx.route(SIT_ONLY, (r) => r.abort());
  const page = await ctx.newPage();
  const blocked = [];
  await page.route('**/api/**', (r) => { if (r.request().method() === 'GET') return r.continue(); blocked.push(r.request().method() + ' ' + new URL(r.request().url()).pathname); return r.abort(); });
  const apis = [];
  page.on('response', (r) => { if (r.url().includes('/api/') && !/notifications|fonts/.test(r.url())) apis.push(`${r.request().method()} ${new URL(r.url()).pathname}${new URL(r.url()).search} → ${r.status()}`); });
  for (const [i, route] of routes.entries()) {
    apis.length = 0;
    await page.goto(L.BASE + route);
    await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(3000);
    const d = await dumpForm(page);
    console.log(`\n===================== ${route}\nURL ${d.url}\nHEADS ${JSON.stringify(d.heads, null, 0)}\nBUTTONS ${JSON.stringify(d.buttons, null, 0)}`);
    for (const c of d.ctrls) console.log('  CTRL', JSON.stringify(c));
    console.log('--- text ---\n' + d.text);
    console.log('APIs:', apis.join(' | '));
    await page.screenshot({ path: path.join(OUT, `sch-form-${who}-${i}.png`), fullPage: true });
  }
  for (const api of ['/api/v1/scm/80iac/application', '/api/v1/scm/80iac/status']) {
    const r = await page.evaluate((u) => fetch(u).then(async (x) => ({ s: x.status, b: await x.text() })), api);
    console.log(`\nGET ${api} → ${r.s}\n${r.b.slice(0, 4000)}`);
  }
  console.log('blocked:', blocked.join(', ') || 'none');
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message.split('\n')[0]); process.exit(1); });
