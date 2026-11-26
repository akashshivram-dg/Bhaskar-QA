// Probe: does the onboarding Save & Publish (Step 4) save Additional sectors / Possible roles / Stage?
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const L = require('../tests/lib');
const KEYS = ['sectorsOfInterest', 'possibleRoleForCollaboration', 'startupConnectionStage'];

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  // keep the Step-4 test user file untouched
  const userFile = path.join(L.OUT, 's4-user.json');
  const keep = fs.readFileSync(userFile, 'utf8');
  const u = await L.newUserToStep4(page);
  fs.writeFileSync(userFile, keep);
  fs.writeFileSync(path.join(L.OUT, 'publish-probe-user.json'), JSON.stringify({ email: u.email, id: u.id }, null, 2));
  console.log('user', u.id);

  await L.S4.headline(page).waitFor();
  await L.fillValidTBO(page);
  await L.pickMulti(page, 0, ['Consumer Goods', 'Export']);
  await L.pickMulti(page, 1, ['Mentor', 'Advisor']);
  await L.pickMulti(page, 3, ['Early Traction']);
  console.log('labels before publish:', (await Promise.all([0, 1, 3].map((i) => L.S4.ms(page, i).innerText()))).join(' | '));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'publish_before.png') });
  const sent = [];
  page.on('request', (r) => { if (r.method() !== 'GET' && r.url().includes('/me/personas')) sent.push(r.method() + ' ' + new URL(r.url()).pathname + ' ' + (r.postData() || '').slice(0, 2000)); });
  await L.S4.submit(page).click();
  await page.waitForTimeout(6000);
  for (const s of sent) {
    const body = s.slice(s.indexOf('{'));
    let info = '';
    try { const j = JSON.parse(body); const p = j.profile || j; info = KEYS.map((k) => k + '=' + JSON.stringify(p[k])).join(', '); } catch { info = '(no JSON body)'; }
    console.log('SENT', s.split(' ').slice(0, 2).join(' '), '->', info);
  }
  console.log('URL after publish:', page.url());
  const j = await page.evaluate(async () => (await fetch('/api/v1/me/personas/TradBizOwner', { credentials: 'include' })).json());
  console.log('API after publish:', KEYS.map((k) => k + '=' + JSON.stringify((j.profile || {})[k])).join(', '), '| status', j.status, '| completion', j.completionPct);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
