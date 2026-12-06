// Test fixture "qa": every Playwright test is one test case (TC ID first in the title). The test records its real outcome:
//   qa.check(ok, actual, {marks, label, lines})  → Pass / Fail with a masked, red-boxed screenshot
//   qa.blocked(reason)                         → Blocked (test stops, reason in Actual Result)
// If a test ends with an error before recording (assertion / automation error), the fixture takes the failure screenshot
// itself and records Fail with the error – such rows are marked "needs triage": a failed test is NOT a bug until verified.
// Rows go to <run folder>/results.jsonl; screenshots to <run folder>/Screenshots/<page>/<TC ID>_<page>_<status>.png.
const fs = require('fs');
const path = require('path');
const base = require('@playwright/test');
const env = require('./env');
const ev = require('./evidence');
const session = require('./session');
const catalog = require('../../Test_Data/test-cases');

class QA {
  constructor(testInfo, page, browser) {
    this.info = testInfo; this.page = page; this.browser = browser; this.contexts = [];
    this.id = (testInfo.title.match(/^(TC_[A-Z0-9]+_\d+)/) || [])[1];
    this.tc = catalog.byId(this.id) || { id: this.id, sheet: 'Other', title: testInfo.title };
    this.recorded = false; this.dir = env.RUN_DIR;
  }
  shotFile(status, suffix = '') {
    const folder = catalog.shotFolder(this.tc.sheet); const dir = path.join(this.dir, 'Screenshots', folder); fs.mkdirSync(dir, { recursive: true });
    return path.join(dir, `${this.id}_${folder}${suffix ? '_' + suffix : ''}_${status.replace(/\s+/g, '')}.png`);
  }
  async record(status, actual, o = {}) {
    const page = o.page || this.page; let shot = '';
    if (page && !page.isClosed() && o.screenshot !== false) {
      const f = this.shotFile(status, o.suffix);
      await ev.shoot(page, f, { marks: o.marks || [], label: o.label || this.tc.title, title: `${this.id} – ${status}`, lines: o.lines || [String(actual).slice(0, 250)], status });
      if (fs.existsSync(f)) shot = path.relative(this.dir, f).replace(/\\/g, '/');
    }
    const row = { id: this.id, sheet: this.tc.sheet, status, actual: String(actual), remarks: o.remarks || '', screenshot: shot, url: page && !page.isClosed() ? page.url().replace(/[?&](code|state|session_state|session_code|execution|tab_id|client_data|nonce|code_challenge)=[^&]*/g, '') : '', at: new Date().toISOString(), triage: !!o.triage, data: o.data || '' };
    fs.appendFileSync(path.join(this.dir, 'results.jsonl'), JSON.stringify(row) + '\n');
    this.recorded = true; return row;
  }
  /** Pass when ok is true, otherwise Fail (soft assertion so the Playwright report shows it too). */
  async check(ok, actual, o = {}) {
    const row = await this.record(ok ? 'Pass' : 'Fail', actual, o);
    base.expect.soft(ok, `${this.id}: ${actual}`).toBeTruthy();
    return row;
  }
  async blocked(reason, o = {}) { await this.record('Blocked', reason, { ...o, screenshot: o.screenshot !== undefined ? o.screenshot : !!o.page }); base.test.skip(true, `Blocked: ${reason}`); }
  /** A new browser context signed in as the account (closed when the test ends). */
  async as(account) { const s = await session.signedIn(this.browser, account); this.contexts.push(s.ctx); return s; }
  async newContext() { const c = await this.browser.newContext({ viewport: { width: 1366, height: 900 } }); this.contexts.push(c); return c; }
  async finish() {
    if (!this.recorded && this.id) {
      const st = this.info.status;
      if (st === 'skipped') { /* skipped without reason recorded: Not Executed (nothing written) */ }
      else if (st !== 'passed') {
        const msg = (this.info.error && (this.info.error.message || this.info.error.value) || 'test did not finish').split('\n')[0].replace(/\u001b\[[0-9;]*m/g, '').slice(0, 400);
        const page = [...this.contexts.flatMap((c) => c.pages()), this.page].reverse().find((p) => p && !p.isClosed());
        await this.record('Fail', `Test stopped: ${msg}`, { page, triage: true, remarks: 'Automation stopped before the check finished – to be triaged (application defect or test/environment issue). No defect logged automatically.' });
      } else await this.record('Fail', 'Test finished without recording a result (test script issue).', { triage: true });
    }
    for (const c of this.contexts) await c.close().catch(() => {});
  }
}

const test = base.test.extend({
  qa: async ({ page, browser }, use, testInfo) => { const q = new QA(testInfo, page, browser); await use(q); await q.finish(); },
});
/** T('TC_REG_001') → 'TC_REG_001 <title from the catalogue>'  –  use as  test(T('TC_REG_001'), async ({ page, qa }) => {...}) */
const T = (id) => { const t = catalog.byId(id); if (!t) throw new Error(`TC ${id} is not in Test_Data/test-cases`); return `${id} ${t.title}`; };
module.exports = { test, T, expect: base.expect };
