// Probe: are Additional sectors / Possible roles / Stage saved by the server, and shown again in the edit form?
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const AUTH = path.join(L.OUT, '.dash-auth.json');
const EDIT = L.BASE + '/profile/manage-personas/add?role=TradBizOwner';
const KEYS = ['sectorsOfInterest', 'possibleRoleForCollaboration', 'startupConnectionStage'];

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  await L.openTBO(page); // login
  const api = async () => {
    const j = await page.evaluate(async () => (await fetch('/api/v1/me/personas/TradBizOwner', { credentials: 'include' })).json());
    return KEYS.map((k) => k + '=' + JSON.stringify((j.profile || {})[k])).join(', ') + ' | completion ' + j.completionPct;
  };
  const openDetails = async () => {
    await page.goto(EDIT); await page.waitForLoadState('networkidle'); await page.waitForTimeout(2000);
    await page.getByRole('button', { name: 'Save and continue' }).click();
    await page.waitForFunction(() => { const e = document.querySelector('input[placeholder^="Please add a brief professional headline"]'); return e && e.value; }, null, { timeout: 20000 });
    await page.waitForTimeout(1500);
  };
  const labels = async () => (await Promise.all([0, 1, 3].map((i) => L.S4.ms(page, i).innerText()))).join(' | ');
  const checked = async (i) => {
    await L.S4.ms(page, i).click(); await page.waitForTimeout(300);
    const c = await page.locator('ul[role="listbox"]:visible [aria-selected="true"], ul[role="listbox"]:visible [aria-checked="true"], ul[role="listbox"]:visible input:checked').count();
    await L.S4.ms(page, i).click(); await page.waitForTimeout(200);
    return c;
  };

  console.log('1. API now:', await api());
  await openDetails();
  console.log('2. Edit form labels:', await labels(), '| checked in lists:', await checked(0), await checked(1), await checked(3));
  await L.pickMulti(page, 0, ['Consumer Goods', 'Export']);
  await L.pickMulti(page, 1, ['Mentor', 'Advisor']);
  await L.pickMulti(page, 3, ['Early Traction']);
  console.log('3. After picking:', await labels());
  let sent = null;
  page.on('request', (r) => { if (r.method() === 'PUT' && r.url().includes('/me/personas/TradBizOwner')) sent = r.postData(); });
  await page.getByRole('button', { name: 'Submit', exact: true }).click();
  await page.waitForTimeout(4000);
  if (sent) { const p = JSON.parse(sent).profile || JSON.parse(sent); console.log('4. Sent:', KEYS.map((k) => k + '=' + JSON.stringify(p[k])).join(', ')); }
  console.log('5. API after save:', await api());
  await openDetails();
  console.log('6. Edit form labels after reopen:', await labels(), '| checked in lists:', await checked(0), await checked(1), await checked(3));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'ms_reopen.png') });
  await ctx.storageState({ path: AUTH });
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
