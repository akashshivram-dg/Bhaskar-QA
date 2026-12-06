// Prints every registration button with the field it belongs to and whether it is enabled, after valid name + e-mail.
const { chromium } = require('@playwright/test'); const env = require('../Automation_Scripts/support/env');
(async () => { const b = await chromium.launch(); const p = await b.newPage(); await p.goto(env.BASE + '/register'); await p.waitForLoadState('networkidle');
  const dump = async (tag) => console.log(tag, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('form button')].map((x) => { let c = x; let inp = null; for (let i = 0; i < 6 && c && !inp; i++) { c = c.parentElement; inp = c && c.querySelector('input'); } return `${x.innerText.trim()}|${x.disabled ? 'disabled' : 'enabled'}|${inp ? inp.id : '-'}|${x.getAttribute('aria-pressed') || ''}`; }))));
  await dump('initial');
  await p.locator('#reg-first-name').fill('Ravi'); await p.locator('#reg-last-name').fill('Probe');
  await p.locator('#reg-email').fill(`qa.pt.probe.${Date.now()}@example.com`); await p.locator('#reg-email').blur(); await p.waitForTimeout(800); await dump('after email');
  await p.locator('#reg-email').press('Tab'); await p.waitForTimeout(500);
  console.log('email hint:', (await p.locator('#reg-email').locator('xpath=ancestor::div[3]').innerText()).replace(/\s+/g, ' ').slice(0, 300));
  await b.close(); })();
