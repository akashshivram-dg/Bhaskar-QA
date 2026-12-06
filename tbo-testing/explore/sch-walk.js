// Walks the 80-IAC form of the main Scheme Management account with VALID dummy data (drafts are saved), dumping the
// first step that has no fill data yet (HTML + controls). Never clicks a final Submit.
//   node tbo-testing/explore/sch-walk.js [maxSteps]      OUTDIR=<folder> for screenshots
const { chromium } = require('@playwright/test');
const path = require('path');
const S = require('../tests/scheme-lib');

const OUT = process.env.OUTDIR || __dirname;
const MAX = Number(process.argv[2] || 7);
const grp = (p, re) => p.getByRole('group', { name: re });
async function attach(p, re, file) {
  const g = grp(p, re);
  const inp = g.locator('input[type=file]');
  if (!(await inp.count())) { console.log('   (no file input in', re, '– already attached?)', (await g.innerText()).replace(/\s+/g, ' ')); return; }
  const [resp] = await Promise.all([p.waitForResponse((r) => r.url().includes('/api/v1/scm/files') && r.request().method() === 'POST', { timeout: 30000 }).catch(() => null), inp.setInputFiles(file)]);
  console.log('   upload', re, '→', resp ? resp.status() : 'no request');
  await p.waitForTimeout(800);
}
const FILL = {
  1: async (p) => { await S.F.website(p).fill('https://kaverirobotics.example.com'); await S.F.foi(p).fill('Autonomous warehouse robots with vision-based picking for small manufacturers.'); },
  2: async (p) => { await attach(p, /Memorandum of Association/, S.FILES.moa); await attach(p, /Board resolution/, S.FILES.board); await attach(p, /Pitch deck/, S.FILES.pitch); },
  3: async (p) => {
    const tbl = (i) => p.locator('main section > div').filter({ has: p.locator('table') }).nth(i);
    const cell = (t, label, r) => tbl(t).getByLabel(`${label}, row ${r}`, { exact: true });
    const rows = [[['INDIVIDUAL', 'Rohit Sharma', '09876543', '70', 'NO', ''], ['INDIVIDUAL', 'Anita Rao', '09876544', '30', 'YES', '1']],
      [['INDIVIDUAL', 'Rohit Sharma', '09876543', '60', 'NO', ''], ['INDIVIDUAL', 'Anita Rao', '09876544', '40', 'YES', '1']]];
    for (const t of [0, 1]) {
      while ((await tbl(t).locator('tbody tr').count()) < rows[t].length) await tbl(t).getByRole('button', { name: 'Add row' }).click();
      for (const [i, [ht, name, din, share, dir, other]] of rows[t].entries()) {
        const r = i + 1;
        await cell(t, 'Holder type', r).selectOption(ht); await cell(t, 'Name', r).fill(name); await cell(t, 'DIN / DPIN', r).fill(din);
        await cell(t, 'Share %', r).fill(share); await cell(t, 'Director or partner elsewhere', r).selectOption(dir);
        if (other) await cell(t, 'Number of other entities', r).fill(other);
      }
    }
  },
  4: async (p) => {
    await p.getByRole('radiogroup').getByRole('radio', { name: 'No' }).click();
    await attach(p, /CA certificate/, S.FILES.ca);
    await p.getByLabel(/^CA membership number/).fill('123456');
  },
  5: async (p) => {
    const choose = async (legend, option) => p.locator('main fieldset').filter({ has: p.locator('legend', { hasText: legend }) }).getByRole('radio', { name: option, exact: true }).click();
    await attach(p, /^Scalability/, S.FILES.support);
    await choose('Intellectual property', 'Filed'); await attach(p, /Supporting document: Intellectual property/, S.FILES.support);
    await choose('Achievements and awards', 'None');
    await choose('Stage of product or service', 'Validation'); await attach(p, /Supporting document: Stage of product/, S.FILES.support);
    await choose('Research personnel employed', '0');
    await choose('Funding obtained', 'None'); await choose('Revenue generation', 'None'); await choose('Profitability', 'Loss');
    await choose('Direct employment', 'Up to 20'); await choose('Share of women and persons with disabilities in the workforce', '0%'); await choose('Share of employees in non-metro cities', '0%');
    console.log('   score:', await p.locator('main p[role=status]').last().innerText());
  },
  6: async (p) => {
    const fy = (i) => p.locator('main section section').nth(i);
    const vals = [['250000', '-180000'], ['1500000', '-250000']];
    for (const i of [0, 1]) {
      await fy(i).getByLabel(/^Revenue \(INR\)/).fill(vals[i][0]); await fy(i).getByLabel(/^Profit or loss \(INR\)/).fill(vals[i][1]);
      const g = (re) => fy(i).getByRole('group', { name: re });
      for (const [re, f] of [[/^Balance sheet/, S.FILES.bs], [/^Profit and loss account/, S.FILES.pl], [/^Income-tax return acknowledgement/, S.FILES.itr]]) {
        const inp = g(re).locator('input[type=file]');
        if (await inp.count()) { const [r] = await Promise.all([p.waitForResponse((x) => x.url().includes('/scm/files'), { timeout: 30000 }).catch(() => null), inp.setInputFiles(f)]); console.log('   upload FY', i, re, r && r.status()); await p.waitForTimeout(600); }
      }
    }
  },
};

async function dump(p, tag) {
  const html = await p.locator('main').evaluate((m) => { const c = m.cloneNode(true); c.querySelectorAll('svg').forEach((s) => s.replaceWith('[svg]')); return c.innerHTML.replace(/ class="[^"]*"/g, '').replace(/ style="[^"]*"/g, ''); });
  console.log(`\n===== ${tag}\n${S.mask(html).slice(0, Number(process.env.MAXLEN || 15000))}`);
  const sel = await p.locator('main select').evaluateAll((a) => a.map((s) => `${s.id} [${s.getAttribute('aria-labelledby') || ''}] ${[...s.options].map((o) => o.text.trim()).join(' / ')}`));
  if (sel.length) console.log('SELECTS\n' + sel.join('\n'));
  console.log('\nTEXT\n' + S.mask(await p.locator('main').innerText()).replace(/\n{2,}/g, '\n').slice(0, 5000));
  await p.screenshot({ path: path.join(OUT, `sch-walk-${tag}.png`), fullPage: true });
}

(async () => {
  const browser = await chromium.launch({ headless: !process.env.HEADED, slowMo: Number(process.env.SLOWMO || 0) });
  const { ctx, page } = await S.openSession(browser, S.ACC.main);
  page.on('response', async (r) => { if (r.url().includes('/scm/') && r.request().method() !== 'GET' && !r.url().includes('/files')) { let b = ''; try { b = (await r.text()).slice(0, 300); } catch { /* */ } console.log(`   ← ${r.request().method()} ${new URL(r.url()).pathname} ${r.status()} ${S.mask(b)}`); } });
  if (!(await S.openApply(page))) throw new Error('form could not be opened');
  for (let i = 0; i < MAX; i++) {
    const n = await S.currentStep(page);
    console.log(`\nAt step ${n}: ${await S.curHeading(page)}`);
    if (!FILL[n]) { await dump(page, `step${n}`); break; }
    await FILL[n](page);
    await S.F.save(page).click();
    const moved = await S.stepReady(page, n + 1).waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    if (!moved) { console.log('did not move on:', S.mask((await page.locator('main').innerText()).split('\n').filter((l) => /enter|attach|choose|select|must|use |only|between|least|more|less|invalid|required/i.test(l)).join(' | '))); await dump(page, `stuck${n}`); break; }
  }
  await ctx.storageState({ path: S.ACC.main.auth });
  await browser.close();
})().catch((e) => { console.error('FAILED:', S.mask(e.message.split('\n')[0])); process.exit(1); });
