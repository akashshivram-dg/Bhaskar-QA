// Common page helpers (all page objects extend this).
const env = require('../support/env');

class BasePage {
  constructor(page) { this.page = page; this.base = env.BASE; }
  async goto(url) { await this.page.goto(url.startsWith('http') ? url : this.base + url); await this.settle(); }
  async settle(ms = 1200) { await this.page.waitForLoadState('networkidle').catch(() => {}); await this.page.waitForTimeout(ms); }
  path() { return this.page.url().replace(this.base, '').replace(/\?.*$/, '') || '/'; }
  /** Visible validation / alert / toast messages on the page. */
  async messages(scope = 'body') {
    return this.page.evaluate((scope) => {
      const root = document.querySelector(scope) || document.body;
      const sel = '[role=alert], .field-error, .idr-page__error, [id$="-error"], [class*="error" i], .Toastify__toast, .alert, .pf-c-alert, .kc-feedback-text, #input-error';
      const red = [...root.querySelectorAll('p, span, div')].filter((e) => !e.children.length && e.offsetParent !== null && /rgb\((1[5-9]\d|2\d\d), ([0-6]?\d), ([0-6]?\d)\)/.test(getComputedStyle(e).color));
      return [...new Set([...root.querySelectorAll(sel), ...red].filter((e) => e.offsetParent !== null).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => t && t.length < 300))];
    }, scope);
  }
  /** Record non-GET API calls made while fn runs. */
  async calls(fn, filter = /\/api\//) {
    const out = []; const h = async (r) => { if (filter.test(r.url()) && r.request().method() !== 'GET' && r.request().method() !== 'OPTIONS') { let body = ''; try { body = (await r.text()).slice(0, 400); } catch {} out.push({ call: `${r.request().method()} ${new URL(r.url()).pathname}`, status: r.status(), body }); } };
    this.page.on('response', h); try { await fn(); await this.page.waitForTimeout(800); } finally { this.page.off('response', h); } return out;
  }
  async me() { return this.page.evaluate(() => fetch('/api/v1/me').then(async (r) => ({ status: r.status, body: r.status === 200 ? await r.json() : null })).catch(() => ({ status: 0, body: null }))); }
  onLoginPage() { return /auth-sit|\/realms\/|bhaskar-login(?!\?view)/.test(this.page.url()); }
}
module.exports = BasePage;
