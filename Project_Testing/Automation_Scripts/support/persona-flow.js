// Add-persona flow on a dummy Individual account: Manage Personas → Add (/profile/manage-personas/add) → choose → Continue →
// Basic information (pre-filled; PAN typed only if asked and empty) → "Save and continue" → persona Details → Submit.
// The account for each persona is picked at run time: an onboarded Individual dummy account that does not hold the persona,
// a different account per persona where possible (Test_Data/accounts.local.json). Choices are kept in run-state.json.
const accounts = require('./accounts');
const session = require('./session');
const state = require('./run-state');
const PersonaPage = require('../pages/PersonaPage');

const api = (page, url) => page.evaluate((u) => fetch(u).then(async (r) => ({ status: r.status, j: r.status === 200 ? await r.json() : null })).catch(() => ({ status: 0, j: null })), url);
const heldOf = async (page) => { const r = await api(page, '/api/v1/me/personas'); return Array.isArray(r.j) ? r.j : []; };
const holds = (held, persona) => held.find((x) => (x.roleName || '').startsWith(persona));

/** Individual dummy account that is onboarded and does not hold `persona`; prefers accounts not used for another persona. */
async function pickAccount(qa, persona) {
  const chosen = state.get('personaAccounts') || {};
  if (chosen[persona]) { const a = accounts.byId(chosen[persona]); if (a) { const s = await qa.as(a); return { a, ...s }; } }
  const used = new Set(Object.values(chosen));
  const list = accounts.all().filter((a) => a.kind === 'Individual');
  const order = [...list.filter((a) => !used.has(a.userId)), ...list.filter((a) => used.has(a.userId))];
  const tried = [];
  for (const a of order) {
    let s; try { s = await qa.as(a); } catch (e) { tried.push(`${a.userId}: log-in failed`); continue; }
    const m = await session.me(s.page); const held = await heldOf(s.page);
    const onboarded = m.body && m.body.onboarding && m.body.onboarding.nextStep === 'DONE' && held.length > 0;
    if (onboarded && !holds(held, persona)) { chosen[persona] = a.userId; state.set('personaAccounts', chosen); return { a, ...s, held }; }
    tried.push(`${a.userId}: ${onboarded ? 'already holds it' : 'not onboarded'}`); await s.ctx.close().catch(() => {});
  }
  return { blocked: `No onboarded Individual dummy account without "${persona}" is left (${tried.join('; ')}). Needs a new dummy account (registration needs a safe test mobile).` };
}

/** From the Add page to the persona Details step. Returns { atDetails, offered, contDisabled, basicLog, writes }. */
async function toDetails(page, persona) {
  const p = new PersonaPage(page); await p.openAdd();
  const offered = (await p.offered()).map((o) => o.text); const contDisabled = await p.continueBtn.isDisabled().catch(() => null);
  const btn = page.getByRole('button', { name: persona, exact: true }); if (!(await btn.count())) return { atDetails: false, offered, contDisabled, reason: `"${persona}" not offered` };
  await btn.click(); await p.continueBtn.click(); await p.settle(2500);
  await p.saveContinue.waitFor({ timeout: 20000 }).catch(() => {});
  await page.waitForFunction(() => [...document.querySelectorAll('main input[disabled]')].some((i) => i.value && i.value.includes('@')), null, { timeout: 15000 }).catch(() => {});
  const basicLog = await p.fillRequired({});
  const writes = await p.calls(async () => { await p.saveContinue.click(); await p.settle(3000); });
  await p.submit.waitFor({ timeout: 25000 }).catch(() => {});
  const atDetails = await p.submit.isVisible().catch(() => false);
  return { atDetails, offered, contDisabled, basicLog, writes, p };
}
module.exports = { pickAccount, toDetails, heldOf, holds, api };
