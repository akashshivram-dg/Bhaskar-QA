const { chromium } = require('@playwright/test'); const session = require('../Automation_Scripts/support/session'); const accounts = require('../Automation_Scripts/support/accounts');
(async () => { const b = await chromium.launch(); const s = await session.signedIn(b, accounts.byId('IN-1126-1000CI')); const p = s.page;
 await p.goto('https://sit.bhaskardev.in/profile/sih-profile'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(3000);
 await p.locator('main button.sih-profile__edit').nth(1).click(); await p.waitForTimeout(1500);
 const dlg = p.getByRole('dialog'); const f = p.getByLabel(/^Professional Headline/).first();
 await f.click(); await p.keyboard.press('End'); await p.keyboard.type(' (QA edit)');
 await dlg.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(3000);
 for (const t of ['Basic Information', 'Functional Details', 'Contact Details', 'Traditional Business Owner (MSME, trader, retailer)', 'Individual Investor']) {
  await dlg.getByRole('button', { name: new RegExp('^' + t.replace(/[()]/g, '.')) }).first().click().catch(() => {}); await p.waitForTimeout(800);
  const txt = (await dlg.innerText()).split('\n').map((x) => x.trim()).filter((x) => /required|please|invalid|must|select at least|enter/i.test(x));
  console.log(t, '=>', JSON.stringify([...new Set(txt)].slice(0, 8)));
 }
 await dlg.getByRole('button', { name: 'Cancel', exact: true }).click().catch(() => {}); await b.close(); })();
