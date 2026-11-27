// Searches the SIT front-end JavaScript (as loaded by the onboarding pages) for the duplicate / "Request to join" texts.
const { chromium } = require('@playwright/test');
const path = require('path');
const L = require('../tests/lib');
const STATE = path.join(L.OUT, '.auth-org-explore.json');
const NEEDLES = [/Request to join/gi, /already on BHASKAR/gi, /already used by another BHASKAR ID/gi, /join-requests/gi, /entity_cin_llpin|cinLlpin/g, /already registered/gi, /DUPLICATE[_A-Z]*/g];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, storageState: STATE });
  const page = await ctx.newPage();
  await page.route(/^https?:\/\/(?!sit\.bhaskardev\.in|auth-sit\.bhaskardev\.in)/, (r) => r.abort());
  const scripts = new Map();
  page.on('response', async (r) => { if (/\.js(\?|$)/.test(r.url()) && r.url().includes('sit.bhaskardev.in')) { try { scripts.set(r.url(), await r.text()); } catch {} } });
  for (const u of ['/register/basic-information?role=Startup', '/register/complete-profile?role=Startup', '/profile/entity-members', '/profile/dashboard']) {
    await page.goto(L.BASE + u); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000);
  }
  console.log('scripts loaded:', scripts.size);
  for (const [url, txt] of scripts) {
    for (const re of NEEDLES) {
      const hits = [...txt.matchAll(re)];
      if (!hits.length) continue;
      const ctxs = [...new Set(hits.slice(0, 6).map((m) => txt.slice(Math.max(0, m.index - 140), m.index + 160).replace(/\s+/g, ' ')))];
      console.log(`\n${url.replace(L.BASE, '')} :: ${re} x${hits.length}`);
      ctxs.slice(0, 4).forEach((c) => console.log('   …' + c + '…'));
    }
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
