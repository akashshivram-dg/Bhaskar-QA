// Persona selection – TC_PSL_001 … TC_PSL_005. Read-only checks: nothing is chosen or saved here.
const { test, T } = require('../support/fixture');
const accounts = require('../support/accounts');
const catalog = require('../../Test_Data/test-cases');
const flow = require('../support/persona-flow');
const PersonaPage = require('../pages/PersonaPage');

const NO_PERSONA = 'IN-1126-1000CH'; // dummy Individual account that has not chosen a persona
const ONBOARDED = 'IN-1126-1000CI'; // dummy Individual account with published personas
const ORG = 'OI-1126-1000DC'; // dummy Organisation account

async function onboarding(qa) {
  const a = accounts.byId(NO_PERSONA); if (!a) return { blocked: `Dummy account ${NO_PERSONA} missing.` };
  const s = await qa.as(a); const held = await flow.heldOf(s.page);
  if (held.length) return { blocked: `Dummy account ${NO_PERSONA} already holds a persona, so "Choose Persona" (onboarding) is not shown to it. Needs an account without persona.` };
  const p = new PersonaPage(s.page); await p.openOnboarding(); return { ...s, p, a };
}

test(T('TC_PSL_001'), async ({ qa }) => {
  const o = await onboarding(qa); if (o.blocked) return qa.blocked(o.blocked);
  const text = await o.page.locator('main').innerText();
  const missing = catalog.PERSONAS.filter((x) => !text.includes(x));
  await qa.check(!missing.length, `Opened ${o.p.path()}; personas shown: ${catalog.PERSONAS.filter((x) => text.includes(x)).join(', ')}${missing.length ? '; missing: ' + missing.join(', ') : ''}.`, { page: o.page, marks: [o.page.locator('main').first()], label: 'Choose Persona', data: o.a.userId });
});

test(T('TC_PSL_002'), async ({ qa }) => {
  const o = await onboarding(qa); if (o.blocked) return qa.blocked(o.blocked);
  const btn = o.p.saveContinue; const dis = await btn.isDisabled().catch(() => null);
  let moved = false;
  if (dis === false) { const u = o.page.url(); await btn.click(); await o.p.settle(); moved = o.page.url() !== u; }
  await qa.check(dis === true || (dis === false && !moved), `Save & Continue before choosing: ${dis === null ? 'not found' : dis ? 'disabled' : 'enabled'}${dis === false ? `; click moved on: ${moved}` : ''}.`, { page: o.page, marks: [btn], label: 'Needs a persona', data: o.a.userId });
});

test(T('TC_PSL_003'), async ({ qa }) => {
  const a = accounts.byId(ONBOARDED); if (!a) return qa.blocked(`Dummy account ${ONBOARDED} missing.`);
  const { page } = await qa.as(a); const held = await flow.heldOf(page);
  const p = new PersonaPage(page); await p.openAdd(); const offered = (await p.offered()).map((o) => o.text);
  const heldNames = catalog.PERSONAS.filter((x) => flow.holds(held, x)); const notHeld = catalog.PERSONAS.filter((x) => !heldNames.includes(x));
  const wrong = heldNames.filter((x) => offered.includes(x)); const absent = notHeld.filter((x) => !offered.includes(x));
  await qa.check(!wrong.length && !absent.length, `Held: ${heldNames.join(', ') || 'none'}. Offered: ${offered.join(', ')}.${wrong.length ? ' Held but offered: ' + wrong.join(', ') + '.' : ''}${absent.length ? ' Not held but missing: ' + absent.join(', ') + '.' : ''}`, { page, marks: [page.locator('main').first()], label: 'Unheld personas only', data: a.userId });
});

test(T('TC_PSL_004'), async ({ qa }) => {
  const a = accounts.byId(ONBOARDED); if (!a) return qa.blocked(`Dummy account ${ONBOARDED} missing.`);
  const { page } = await qa.as(a); const p = new PersonaPage(page); await p.openAdd();
  const dis = await p.continueBtn.isDisabled().catch(() => null);
  await qa.check(dis === true, `Continue before choosing a persona: ${dis === null ? 'not found' : dis ? 'disabled' : 'enabled'}.`, { page, marks: [p.continueBtn], label: 'Continue disabled', data: a.userId });
});

test(T('TC_PSL_005'), async ({ qa }) => {
  const a = accounts.byId(ORG); if (!a) return qa.blocked(`Dummy organisation account ${ORG} missing.`);
  const { page } = await qa.as(a); const p = new PersonaPage(page); await p.openAdd(); const offered = (await p.offered()).map((o) => o.text);
  const indiv = catalog.PERSONAS.filter((x) => offered.includes(x));
  await qa.check(!indiv.length && offered.length > 0, `Organisation account offered: ${offered.join(', ') || 'nothing'}.${indiv.length ? ' Individual personas offered: ' + indiv.join(', ') + '.' : ''}`, { page, marks: [page.locator('main').first()], label: 'Organisation personas only', data: a.userId });
});
