// Exploration helpers for the 80-IAC admin review (read-only): open the super admin's saved session with EVERY non-GET
// request to SIT aborted, log the API calls, and dump what a screen shows (headings, tabs, buttons, fields, tables).
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE = 'https://sit.bhaskardev.in';
const AUTH = path.join(__dirname, '..', 'results', '.auth-sch-admin.json');
const AUTH_STARTUP = path.join(__dirname, '..', 'results', '.auth-sch.json');
// outputs may show other startups' data: they are written outside the project (temp folder), masked
const OUTDIR = process.env.SCH_ADM_OUT || path.join(require('os').tmpdir(), 'bhaskar-sch-adm');
fs.mkdirSync(OUTDIR, { recursive: true });

async function open({ auth = AUTH, allowWrites = false } = {}) {
  const browser = await chromium.launch({ headless: !process.env.HEADED });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true, ...(fs.existsSync(auth) ? { storageState: auth } : {}) });
  // never leave SIT
  await ctx.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)[^/]+/, (r) => r.abort());
  const page = await ctx.newPage();
  const log = [];
  const blocked = [];
  if (!allowWrites) {
    await page.route('**/*', (route) => {
      const q = route.request();
      if (q.method() === 'GET' || q.method() === 'HEAD' || q.method() === 'OPTIONS') return route.fallback();
      blocked.push(`${q.method()} ${q.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 160)} ${q.headers()['next-action'] ? '[server action]' : ''} ${String(q.postData() || '').slice(0, 300)}`);
      return route.abort();
    });
  }
  page.on('response', (r) => {
    const t = r.request().resourceType();
    if (['xhr', 'fetch', 'document'].includes(t)) log.push(`${r.request().method()} ${r.url().replace(/^https?:\/\/sit\.bhaskardev\.in/, '').slice(0, 200)} → ${r.status()}`);
  });
  return { browser, ctx, page, log, blocked };
}

/** Valid admin session or one password log-in (values from .env, never printed); the session is saved. */
async function ensureAdmin(page) {
  const s = await page.context().request.get(BASE + '/admin/api/v1/auth/session', { failOnStatusCode: false });
  if (s.status() === 200) return 'saved session';
  const { need } = require('../tests/env');
  await page.goto(BASE + '/admin/operations/tax-exemptions?tab=queue');
  const modal = page.getByRole('button', { name: 'OK' });
  const r = await Promise.race([
    page.locator('#username').waitFor({ timeout: 60000 }).then(() => 'form'),
    modal.waitFor({ timeout: 60000 }).then(() => 'modal'),
  ]);
  if (r === 'modal') { await modal.click(); await page.locator('#username').waitFor({ timeout: 60000 }); }
  await page.locator('#username').fill(need('SCHEME_ADMIN_USER'));
  await page.locator('#password').fill(need('SCHEME_ADMIN_PASS'));
  await page.locator('#kc-login').click();
  await page.getByRole('heading', { name: '80-IAC tax exemption' }).waitFor({ timeout: 90000 });
  await page.context().storageState({ path: AUTH });
  return 'password log-in';
}

async function dump(page, title = '') {
  return page.evaluate((title) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const T = (e) => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
    const labelOf = (el) => {
      if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return T(l); }
      const al = el.getAttribute('aria-label'); if (al) return al;
      const lb = el.getAttribute('aria-labelledby'); if (lb) return lb.split(' ').map((i) => T(document.getElementById(i) || document.createElement('i'))).join(' ');
      const p = el.closest('label'); if (p) return T(p);
      return el.getAttribute('placeholder') || el.name || '';
    };
    const main = document.querySelector('main') || document.body;
    return {
      title, url: location.href,
      headings: [...document.querySelectorAll('h1,h2,h3,h4')].filter(vis).map((h) => `${h.tagName}: ${T(h)}`),
      tabs: [...document.querySelectorAll('[role=tab]')].filter(vis).map((t) => `${T(t)}${t.getAttribute('aria-selected') === 'true' ? ' [selected]' : ''}`),
      buttons: [...main.querySelectorAll('button, a[href], [role=button]')].filter(vis).map((b) => `${b.tagName === 'A' ? 'link' : 'button'}: ${T(b) || b.getAttribute('aria-label') || b.title}${b.disabled || b.getAttribute('aria-disabled') === 'true' ? ' [disabled]' : ''}${b.tagName === 'A' ? ' → ' + b.getAttribute('href') : ''}`),
      fields: [...main.querySelectorAll('input, select, textarea')].filter((e) => vis(e) || e.type === 'file').map((e) => ({
        tag: e.tagName.toLowerCase(), type: e.type, label: labelOf(e), name: e.name, id: e.id, placeholder: e.placeholder || '', value: e.type === 'password' ? '***' : (e.value || '').slice(0, 80),
        maxlength: e.maxLength > 0 ? e.maxLength : '', minlength: e.minLength > 0 ? e.minLength : '', required: e.required || e.getAttribute('aria-required') === 'true', disabled: e.disabled, readonly: e.readOnly,
        checked: ['checkbox', 'radio'].includes(e.type) ? e.checked : undefined, accept: e.accept || undefined, multiple: e.multiple || undefined,
        options: e.tagName === 'SELECT' ? [...e.options].map((o) => `${o.value}=${T(o)}`) : undefined,
      })),
      tables: [...main.querySelectorAll('table')].filter(vis).map((t) => ({
        caption: T(t.querySelector('caption') || document.createElement('i')),
        head: [...t.querySelectorAll('thead th')].map((th) => `${T(th)}${th.getAttribute('aria-sort') ? ' {' + th.getAttribute('aria-sort') + '}' : ''}`),
        rows: [...t.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td,th')].map((c) => T(c)).join(' | ')),
      })),
      text: T(main).slice(0, 6000),
      dialogs: [...document.querySelectorAll('[role=dialog], dialog[open]')].filter(vis).map((d) => T(d).slice(0, 2000)),
      toasts: [...document.querySelectorAll('[role=status], [role=alert], .Toastify__toast')].filter(vis).map((d) => T(d)).filter(Boolean),
    };
  }, title);
}

function save(name, obj) {
  const f = path.join(OUTDIR, name);
  fs.writeFileSync(f, typeof obj === 'string' ? obj : JSON.stringify(obj, null, 1));
  return f;
}
const mask = (s) => String(s == null ? '' : s)
  .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '<e-mail>')
  .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '<PAN>')
  .replace(/(?<!\d)[6-9]\d{9}(?!\d)/g, '<mobile>');

module.exports = { BASE, AUTH, AUTH_STARTUP, OUTDIR, open, ensureAdmin, dump, save, mask };
