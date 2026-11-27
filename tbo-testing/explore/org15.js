// Finds the JS chunk of a page that contains given texts and prints the code around them (read-only).
//   node org15.js /profile/entity-verification "Submit for verification" "MB"
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const [url, ...needles] = process.argv.slice(2);

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  await page.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const scripts = new Map();
  page.on('response', async (r) => { if (/\.js(\?|$)/.test(r.url()) && r.url().includes('sit.bhaskardev.in')) { try { scripts.set(r.url(), await r.text()); } catch {} } });
  await page.goto(L.BASE + url); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2500);
  for (const [u, txt] of scripts) {
    for (const n of needles) {
      let i = txt.indexOf(n); let k = 0;
      while (i >= 0 && k < 3) { console.log(`\n=== ${u.replace(L.BASE, '')} :: "${n}" @${i}\n` + txt.slice(Math.max(0, i - 700), i + 700)); i = txt.indexOf(n, i + 1); k++; }
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
