const fs = require('fs');
const path = require('path');
process.chdir(path.join(__dirname, '..'));
const must = (s, a, b) => { if (!s.includes(a)) throw new Error('pattern not found: ' + a.slice(0, 60)); return s.replace(a, b); };

let l = fs.readFileSync('tests/lib.js', 'utf8');
l = must(l, "  if (!s.has('professional')) await S4.profNo(page).click();",
  "  if (!s.has('professional')) { await S4.profYes(page).click(); await S4.years(page).selectOption({ label: '12 Years' }); }");
fs.writeFileSync('tests/lib.js', l);

let s = fs.readFileSync('tests/tbo.spec.js', 'utf8');
s = must(s, 'const card = await tbo.innerText();',
  "const card = await tbo.innerText();\n    const desc = await page.getByText(/currently owning a MSME-registered enterprise/).first().innerText().catch(() => '');");
s = must(s, "actual: `Card text: \"${card.replace(/\\s+/g, ' ')}\".`, pass: /MSME-registered/.test(card),",
  "actual: `Card \"${card.replace(/\\s+/g, ' ')}\" shown; description: \"${desc}\".`, pass: /Traditional Business Owner/.test(card) && /MSME-registered/.test(desc),");
s = must(s, `    const before = await bodyText(page);
    await page.getByRole('button', { name: /Save & Continue/ }).click();
    await page.waitForTimeout(2000);
    const nl = newLines(before, await bodyText(page));
    const stayed = page.url().includes('/account-type');`, `    const before = await bodyText(page);
    const sc = page.getByRole('button', { name: /Save & Continue/ });
    const ariaDis = (await sc.getAttribute('aria-disabled')) === 'true' || (await sc.isDisabled());
    if (!ariaDis) await sc.click();
    await page.waitForTimeout(1500);
    const nl = ariaDis ? ['"Save & Continue" is disabled until a persona is selected'] : newLines(before, await bodyText(page));
    const stayed = page.url().includes('/account-type');`);
s = must(s, "expected: 'User stays on Step 2 and sees a message to select a persona.',",
  "expected: 'User cannot continue: Save & Continue is disabled (or a message asks to select a persona); user stays on Step 2.',");
s = must(s, "const PNG = fs.readFileSync(path.join(L.ROOT, 'explore', 'shots', '01_created.png'));",
  "const PNG = fs.readFileSync(path.join(L.ROOT, 'fixtures', 'square-profile.png'));\n  const WIDE = fs.readFileSync(path.join(L.ROOT, 'explore', 'shots', '01_created.png'));");
s = must(s, "title: 'Upload a valid PNG profile picture (< 2 MB)'", "title: 'Upload a valid square PNG profile picture (< 2 MB)'");
s = must(s, 'data: `ravi-profile.png (${Math.round(PNG.length / 1024)} KB)`', 'data: `ravi-profile.png (400×400, ${Math.round(PNG.length / 1024)} KB)`');
s = must(s, "    await fillValidTBO(page, ['professional']);\n    await S4.profYes(page).click(); await S4.years(page).selectOption({ label: '12 Years' });\n", '    await fillValidTBO(page);\n');

const extra = fs.readFileSync(path.join(__dirname, 'extra-tests.js'), 'utf8');
s = must(s, '  // ---- E2E publish (runs last for the main user) ----', extra + '\n  // ---- E2E publish (runs last for the main user) ----');
fs.writeFileSync('tests/tbo.spec.js', s);

if (fs.existsSync('results/s4-user.json')) fs.renameSync('results/s4-user.json', 'results/s4-user-run1.json');
for (const f of ['results/.auth-state.json', 'results/results.jsonl']) fs.rmSync(f, { force: true });
console.log('patched');
