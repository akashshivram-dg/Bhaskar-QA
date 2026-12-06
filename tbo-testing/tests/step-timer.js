// Load time of every step of a journey: measured, shown live in the browser (panel at the bottom left) and in the
// terminal, and saved to results/step-timings.jsonl for the load-time report (report-tools/build-load-times.js).
//
//   const timer = require('./step-timer').create(page, { suite: 'SCH', journey: 'Income Tax Exemption (80-IAC)' });
//   await timer.step('Services page', () => page.getByRole('link', { name: 'Services' }).click(),
//                    { ready: page.getByRole('heading', { name: 'Services' }) });
//
// Ready     = from the action (click / goto) until the step's "ready" element is visible – what the user waits for.
// Settled   = until no network request is pending for 0.5 s (capped at 10 s; pages that keep polling never settle).
// Page load = browser load event of a full page load (only when a new document was opened).
// Rating    = Good (Ready ≤ 3 s), Slow (≤ 8 s), Very slow (> 8 s); change with STEP_GOOD_MS / STEP_SLOW_MS.
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'results', 'step-timings.jsonl');
const RUN = process.env.STEP_RUN_ID || new Date().toISOString(); // one id per test run (one worker)
const GOOD = Number(process.env.STEP_GOOD_MS || 3000);
const SLOW = Number(process.env.STEP_SLOW_MS || 8000);
// watch mode (.\bhaskar … --watch): Playwright's slow-motion delay is not page loading, so it is taken off the step
// that has an action; STEP_PAUSE_MS keeps each finished step on screen a moment (not counted)
const SLOWMO = Number(process.env.SLOWMO || 0);
const PAUSE = Number(process.env.STEP_PAUSE_MS || 0);
const rating = (ms) => (ms <= GOOD ? 'Good' : ms <= SLOW ? 'Slow' : 'Very slow');
// page address without query string / hash: log-in pages carry one-time state, nonce and session parameters
const plainUrl = (u) => { try { const x = new URL(u); return x.origin + x.pathname; } catch { return String(u).split(/[?#]/)[0]; } };
const sec = (ms) => (ms == null ? '–' : (ms / 1000).toFixed(2) + ' s');

// the live panel in the page (pointer-events: none, so it never blocks a click)
async function paint(page, rows, title) {
  await page.evaluate(({ rows, title }) => {
    let box = document.getElementById('__qa_timer');
    if (!box) {
      box = document.createElement('div');
      box.id = '__qa_timer';
      Object.assign(box.style, {
        position: 'fixed', left: '12px', bottom: '12px', zIndex: '2147483645', pointerEvents: 'none', width: '330px',
        background: 'rgba(17,24,39,0.92)', color: '#f9fafb', font: '12px/1.45 Segoe UI, Arial, sans-serif',
        borderRadius: '8px', padding: '8px 10px', boxShadow: '0 4px 14px rgba(0,0,0,.3)',
      });
      document.body.appendChild(box);
    }
    box.textContent = '';
    const h = document.createElement('div');
    h.textContent = `⏱ Load time per step – ${title}`;
    Object.assign(h.style, { fontWeight: '700', marginBottom: '4px' });
    box.appendChild(h);
    for (const r of rows) {
      const line = document.createElement('div');
      Object.assign(line.style, { display: 'flex', gap: '6px', alignItems: 'baseline' });
      const dot = document.createElement('span');
      dot.textContent = r.rating === 'Good' ? '●' : r.rating === 'Slow' ? '▲' : '■';
      dot.style.color = r.rating === 'Good' ? '#22c55e' : r.rating === 'Slow' ? '#fab219' : '#f87171';
      const name = document.createElement('span');
      name.textContent = `${r.n}. ${r.step}`;
      Object.assign(name.style, { flex: '1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
      const val = document.createElement('span');
      val.textContent = `${r.s} ${r.rating}`;
      Object.assign(val.style, { fontWeight: r.last ? '700' : '400', whiteSpace: 'nowrap' });
      line.append(dot, name, val);
      box.appendChild(line);
    }
  }, { rows, title }).catch(() => {});
}

function create(page, { suite = 'GEN', journey = '', show = true, keep = 7 } = {}) {
  let n = 0;
  const history = [];
  const timer = {
    history,
    /**
     * Time one step. action: async function doing the click / goto (optional). opts.ready: Locator or async function
     * that resolves when the step is usable; opts.tc: test case ID; opts.timeout (ms, default 60 000).
     * Returns the measurement { n, step, ms, settledMs, pageLoadMs, rating, url, error }.
     */
    async step(name, action, opts = {}) {
      n += 1;
      const origin0 = await page.evaluate(() => performance.timeOrigin).catch(() => 0);
      const t0 = Date.now();
      let error = '';
      try {
        if (action) await action();
        const r = opts.ready;
        if (r && typeof r.waitFor === 'function') await r.waitFor({ state: 'visible', timeout: opts.timeout || 60000 });
        else if (typeof r === 'function') await r();
        else await page.waitForLoadState('domcontentloaded', { timeout: opts.timeout || 60000 });
      } catch (e) { error = String(e.message || e).split('\n')[0].slice(0, 200); }
      const ms = Math.max(0, Date.now() - t0 - (action ? SLOWMO : 0));
      let settledMs = null;
      if (!error) {
        const idle = await page.waitForLoadState('networkidle', { timeout: 10000 }).then(() => true).catch(() => false);
        if (idle) settledMs = Math.max(0, Date.now() - t0 - (action ? SLOWMO : 0));
      }
      // a new document was opened: take the browser's own load event time as well
      const nav = await page.evaluate((o) => {
        if (!o || performance.timeOrigin === o) return null;
        const e = performance.getEntriesByType('navigation')[0];
        return e && e.loadEventEnd > 0 ? Math.round(e.loadEventEnd) : null;
      }, origin0).catch(() => null);
      const m = { run: RUN, suite, journey, tc: opts.tc || '', n, step: name, ms, settledMs, pageLoadMs: nav, rating: error ? 'Failed' : rating(ms),
        url: plainUrl(page.url()), at: new Date().toISOString(), error, ...(SLOWMO ? { slowMoRemoved: SLOWMO } : {}) };
      history.push(m);
      fs.appendFileSync(OUT, JSON.stringify(m) + '\n');
      console.log(`  ⏱ ${String(n).padStart(2)}. ${name}: ${sec(ms)} (${m.rating})${settledMs ? ` · settled ${sec(settledMs)}` : ''}${nav ? ` · page load ${sec(nav)}` : ''}${error ? ` · ERROR ${error}` : ''}`);
      if (show) await timer.paint();
      if (PAUSE) await page.waitForTimeout(PAUSE);
      if (error && !opts.soft) throw new Error(`Step "${name}" did not finish: ${error}`);
      return m;
    },
    /** Repaint the panel (e.g. after a full page load removed it). */
    async paint() {
      const rows = history.slice(-keep).map((h, i, a) => ({ n: h.n, step: h.step, s: sec(h.ms), rating: h.rating, last: i === a.length - 1 }));
      await paint(page, rows, journey || suite);
    },
    /** Remove the panel (e.g. before a screenshot that must not show it). */
    async hide() { await page.evaluate(() => { const b = document.getElementById('__qa_timer'); if (b) b.remove(); }).catch(() => {}); },
    /** One line per step, for test case "Actual result" fields. */
    summary() { return history.map((h) => `${h.n}. ${h.step} ${sec(h.ms)} (${h.rating})`).join('; '); },
  };
  return timer;
}

module.exports = { create, RUN, GOOD, SLOW, rating, OUT };
