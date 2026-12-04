// Shared helpers for the 03-12-2026 retest of the Critical / High and Developer-Status-Done bugs in ABC.xlsx
// (Organisation + Individual sheets). Results: retest/out/retest-results.jsonl (latest per bug wins); evidence: retest/out/shots.
// Verdicts: Fixed (retest passed) / Not Fixed (bug reproduced) / Partially Fixed / Blocked (could not be retested – reason given).
const fs = require('fs');
const path = require('path');
const L = require('../tests/lib');
const OUT = path.join(__dirname, 'out'); const SHOTS = path.join(OUT, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const RESULTS = path.join(OUT, 'retest-results.jsonl');
const BASE = 'https://sit.bhaskardev.in';
const RES = path.join(__dirname, '..', 'results');
const STATE = (id) => path.join(RES, `.auth-retest-${id}.json`);
const settle = async (p, ms = 2000) => { await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(ms); };
const me = (p) => p.evaluate(() => fetch('/api/v1/me').then(async (r) => ({ status: r.status, body: r.status === 200 ? await r.json() : null })).catch(() => ({ status: 0 })));

/** Info panel (top-right) on the page for the screenshot: bug, verdict and the observed values. No credentials. */
async function panel(page, title, lines, ok) {
  // mask e-mail addresses (login IDs) and 10-digit mobile numbers on the page before any screenshot
  await page.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const re = /[\w.+-]+@[\w-]+\.[\w.]+/g; const mob = /(\+91[\s-]?)?\b[6-9]\d{9}\b/g; let n;
    while ((n = w.nextNode())) if (re.test(n.nodeValue) || mob.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, '«e-mail masked»').replace(mob, '«mobile masked»');
    document.querySelectorAll('input').forEach((i) => { if (/@/.test(i.value) || /^[6-9]\d{9}$/.test(i.value)) { i.setAttribute('data-qa-mask', '1'); i.style.color = 'transparent'; i.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); i.style.background = '#222'; } });
  }).catch(() => {});
  await page.evaluate(({ title, lines, ok }) => {
    document.querySelectorAll('.__qa_panel').forEach((e) => e.remove());
    const d = document.createElement('div'); d.className = '__qa_panel';
    Object.assign(d.style, { position: 'fixed', right: '12px', bottom: '12px', zIndex: 2147483647, maxWidth: '520px', background: '#fff', border: `3px solid ${ok ? '#2E7D32' : '#FF0000'}`, borderRadius: '8px', padding: '8px 12px', font: '12px Arial', color: '#111', boxShadow: '0 2px 10px rgba(0,0,0,.25)' });
    const h = document.createElement('div'); h.textContent = title; Object.assign(h.style, { font: 'bold 13px Arial', color: ok ? '#2E7D32' : '#C00000', marginBottom: '4px' }); d.appendChild(h);
    for (const l of lines) { const x = document.createElement('div'); x.textContent = '• ' + String(l).replace(/\s+/g, ' '); d.appendChild(x); }
    document.body.appendChild(d);
  }, { title, lines: lines.slice(0, 12), ok }).catch(() => {});
}

/** Save one retest result with a red-boxed screenshot. r: {bug, sheet, title, verdict, steps[], expected, actual, account?, marks?: Locator[], markLabel?, remarks?, shotSuffix?} */
async function record(page, r) {
  await page.evaluate(() => document.querySelectorAll('.__qa_mark').forEach((e) => e.remove())).catch(() => {});
  const ok = r.verdict === 'Fixed';
  if (r.marks && r.marks.length) await L.highlight(page, r.marks, r.markLabel || r.title, ok);
  await panel(page, `${r.bug} – retest: ${r.verdict}`, r.panel || [r.actual.slice(0, 240)], ok);
  const file = `${r.bug}${r.shotSuffix ? '_' + r.shotSuffix : ''}_${r.verdict.replace(/\s+/g, '')}.png`;
  await page.screenshot({ path: path.join(SHOTS, file), timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.querySelectorAll('.__qa_mark, .__qa_panel').forEach((e) => e.remove())).catch(() => {});
  const row = { ...r, marks: undefined, panel: undefined, shot: `shots/${file}`, url: page.url().replace(/[?&](code|session_state|state|execution|tab_id|client_data|session_code)=[^&]*/g, ''), at: new Date().toISOString() };
  fs.appendFileSync(RESULTS, JSON.stringify(row) + '\n');
  console.log(`   == ${r.bug}: ${r.verdict} – ${r.actual.slice(0, 220)}`);
  return row;
}
/** Record a result that has no page (Blocked before anything could be opened). */
function note(r) { const row = { ...r, shot: r.shot || '', at: new Date().toISOString() }; fs.appendFileSync(RESULTS, JSON.stringify(row) + '\n'); console.log(`   == ${r.bug}: ${r.verdict} – ${r.actual.slice(0, 220)}`); return row; }

/** New context for a stored account, reusing the saved session; logs in (one OTP attempt) only if the session expired. */
let lastOtp = 0;
async function asAccount(browser, acc) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...(fs.existsSync(STATE(acc.id)) ? { storageState: STATE(acc.id) } : {}) });
  const page = await ctx.newPage();
  await page.goto(BASE + '/profile/dashboard'); await settle(page, 1500);
  if ((await me(page)).status !== 200) {
    const wait = lastOtp + 42000 - Date.now(); if (wait > 0) await page.waitForTimeout(wait);
    if (!/auth-sit/.test(page.url())) await page.goto(BASE + '/api/v1/auth/login');
    await page.getByRole('textbox', { name: 'Email ID' }).waitFor({ timeout: 30000 });
    await L.loginIfNeeded(page, { email: acc.email, password: L.PW }); lastOtp = Date.now();
    if ((await me(page)).status !== 200) { await ctx.close(); throw new Error(`log-in failed for ${acc.id}`); }
  }
  await ctx.storageState({ path: STATE(acc.id) });
  return { ctx, page, save: () => ctx.storageState({ path: STATE(acc.id) }).catch(() => {}) };
}
const accounts = () => {
  const rd = (f) => JSON.parse(fs.readFileSync(path.join(RES, f), 'utf8'));
  return [...rd('org-users.json'), ...rd('e2e-a-users.json'), ...rd('e2e-b-users.json'), ...rd('psn-users.json')].filter((u, i, a) => u.email && a.findIndex((x) => x.email === u.email) === i);
};
const state = () => { const f = path.join(OUT, 'accounts-state.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; };

module.exports = { L, BASE, OUT, SHOTS, RESULTS, settle, me, panel, record, note, asAccount, accounts, state, STATE };
