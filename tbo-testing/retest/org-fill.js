// Generic filler for the organisation onboarding screens (Contact Card and Step 4 persona forms): fills every EMPTY, ENABLED,
// REQUIRED (label with "*") field with valid dummy data, repeats until nothing required is empty (answers can reveal new fields).
// Dummy data only: generated organisation PAN / CIN / GSTIN, Pin 110001 (New Delhi), https://example.com URLs, fixture PDFs.
// Secondary e-mail / phone are never filled (no OTP is sent).
const path = require('path');
const FIX = path.join(__dirname, '..', 'fixtures');
const letter = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));
const orgPan = (t = 'C') => letter() + letter() + letter() + t + letter() + String(Math.floor(Math.random() * 9000) + 1000) + letter();
const newCin = () => 'U72900DL2021PTC' + String(Math.floor(Math.random() * 900000) + 100000);
function gstinFor(pan, state = '07') {
  const C = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const body = state + pan + '1Z'; let sum = 0;
  [...body].forEach((ch, i) => { const p = C.indexOf(ch) * ((i % 2) + 1); sum += Math.floor(p / 36) + (p % 36); });
  return body + C[(36 - (sum % 36)) % 36];
}

/** Value for a text field from its label. */
function textFor(label, ctx) {
  const l = label.toLowerCase();
  if (/\bpan\b/.test(l)) return ctx.pan;
  if (/\bcin\b|llpin|registration number|identifier/.test(l)) return ctx.cin;
  if (/gstin/.test(l)) return gstinFor(ctx.pan);
  if (/pin ?code|zip/.test(l)) return '110001';
  if (/contact number|phone|mobile/.test(l)) return '5555500000'; // not an Indian mobile range (mobiles start 6-9); plain contact field, no OTP
  if (/headline/.test(l)) return 'QA retest organisation - dummy profile on SIT';
  if (/introduction|about|description|brief/.test(l)) return 'Dummy organisation created by QA for the SIT retest of reported defects. Please ignore.';
  if (/website|blog|linkedin|https|url|link/.test(l)) return 'https://example.com';
  if (/legal name|name of (the )?(organisation|entity|institution)/.test(l)) return ctx.legal;
  if (/address/.test(l)) return 'Plot 12, Okhla Industrial Area Phase 3, New Delhi 110020';
  if (/date/.test(l)) return '2021-04-15';
  if (/number of|employees|count|how many|amount|size|capacity|year/.test(l)) return '12';
  if (/designation/.test(l)) return 'Director';
  if (/name/.test(l)) return 'Asha Verma';
  if (/city/.test(l)) return 'New Delhi';
  return 'QA retest';
}
const PREF_SELECT = [[/state/i, 'Delhi'], [/district/i, 'New Delhi'], [/year/i, '2021'], [/country/i, 'India'], [/gender/i, 'Female']];

/** One pass: returns the number of fields filled. */
async function pass(page, ctx, log) {
  const fields = await page.evaluate((also) => {
    const out = []; const alsoRe = also ? new RegExp(also, 'i') : null;
    [...document.querySelectorAll('main label')].forEach((l, i) => {
      const text = l.innerText.replace(/\s+/g, ' ').trim(); if (!/\*/.test(text) && !/^(State|City|District)$/.test(text) && !(alsoRe && alsoRe.test(text))) return;
      const box = l.closest('div'); if (!box) return;
      const el = (l.htmlFor && document.getElementById(l.htmlFor)) || box.querySelector('input:not([type=hidden]), select, textarea, button[aria-haspopup="listbox"]');
      const yn = [...box.querySelectorAll('button')].filter((b) => /^(Yes|No)$/.test(b.innerText.trim()));
      l.setAttribute('data-qa-l', String(i));
      if (yn.length) { const sel = yn.some((b) => /active|selected|bg-|primary|checked/.test(b.className) && b.getAttribute('aria-pressed') !== 'false' && (b.getAttribute('aria-pressed') === 'true' || /selected|active/.test(b.className))); out.push({ i, text, kind: 'yn', empty: !sel }); return; }
      if (!el || el.disabled || el.offsetParent === null) return;
      let empty = false; let kind = el.tagName.toLowerCase();
      if (kind === 'select') empty = !el.value || /^select/i.test(el.options[el.selectedIndex]?.text || '');
      else if (kind === 'button') { kind = 'listbox'; empty = /^select/i.test(el.innerText.trim()) || !el.innerText.trim(); }
      else if (el.type === 'file') { kind = 'file'; empty = !el.files || !el.files.length; }
      else if (el.type === 'checkbox' || el.type === 'radio') { kind = el.type; empty = !box.querySelector('input:checked'); }
      else empty = !el.value;
      if (/secondary (e-?mail|phone)/i.test(text)) return;
      out.push({ i, text, kind, type: el.type || '', empty });
    });
    return out;
  }, ctx.also || "");
  let n = 0;
  for (const f of fields.filter((x) => x.empty)) {
    const lab = page.locator(`[data-qa-l="${f.i}"]`); const box = lab.locator('xpath=ancestor::div[.//select or .//input or .//textarea or .//button][1]');
    try {
      if (f.kind === 'yn') { const want = /primary e-?mail|same as|founding year the same/i.test(f.text) ? 'Yes' : 'No'; await box.getByRole('button', { name: want, exact: true }).first().click(); }
      else if (f.kind === 'select') {
        const s = box.locator('select').first(); const opts = await s.evaluate((e) => [...e.options].map((o) => o.text.trim()));
        const pref = PREF_SELECT.find(([re]) => re.test(f.text)); const real = opts.filter((o) => o && !/^select/i.test(o));
        const pick = pref && real.includes(pref[1]) ? pref[1] : real[0]; if (!pick) continue; await s.selectOption({ label: pick }); await page.waitForTimeout(700);
      } else if (f.kind === 'listbox') {
        const t = box.locator('button[aria-haspopup="listbox"]').first(); await t.click(); const lb = page.locator('ul[role="listbox"]:visible').first();
        await lb.locator('button, li[role=option], [role=option]').first().click(); if (await page.locator('ul[role="listbox"]:visible').count()) await t.click();
      } else if (f.kind === 'file') {
        const file = /pan/i.test(f.text) ? 'org-certificate.pdf' : /authori[sz]ation|letter|board/i.test(f.text) ? 'org-authorisation.pdf' : 'org-certificate.pdf';
        await box.locator('input[type=file]').first().setInputFiles(path.join(FIX, file)); await page.waitForTimeout(1500);
      } else if (f.kind === 'checkbox' || f.kind === 'radio') { await box.locator(`input[type=${f.kind}]`).first().check({ force: true }); }
      else { const el = box.locator('input, textarea').first(); const v = f.type === 'date' ? '2021-04-15' : f.type === 'number' ? '12' : f.type === 'tel' ? textFor(f.text, ctx) : f.type === 'email' ? `qa.retest.${Date.now()}@example.com` : textFor(f.text, ctx); await el.fill(v); await el.blur(); await page.waitForTimeout(/pin|cin|llpin|pan/i.test(f.text) ? 3000 : 250); }
      n++; log.push(`${f.text.replace(/\s*\*.*$/, '')}: filled (${f.kind})`);
    } catch (e) { log.push(`${f.text.slice(0, 60)}: could not fill (${String(e.message).split('\n')[0].slice(0, 80)})`); }
  }
  // un-labelled required declarations (checkbox at the end of the form)
  for (const cb of await page.locator('main input[type=checkbox]:not(:checked)').all()) { const t = await cb.evaluate((e) => (e.closest('label') || e.parentElement).innerText); if (/declare|confirm|agree|certify/i.test(t)) { await cb.check({ force: true }).catch(() => {}); n++; log.push('Declaration: ticked'); } }
  return n;
}
async function fillAll(page, ctx) { const log = []; for (let i = 0; i < 4; i++) { const n = await pass(page, ctx, log); if (!n) break; await page.waitForTimeout(600); } return log; }

/** Field errors and toasts currently shown. */
async function errorsShown(page) {
  return page.evaluate(() => {
    const re = /required|invalid|must|not a field|please|already|error|refused|not complete|cannot|pick|enter|select/i;
    const red = [...document.querySelectorAll('main p, main span, main div')].filter((e) => !e.children.length && /rgb\((1[5-9]\d|2\d\d), ([0-6]?\d), ([0-6]?\d)\)/.test(getComputedStyle(e).color));
    const t = [...document.querySelectorAll('.field-error, .idr-page__error, .Toastify__toast, [role=alert], .text-red-500, .text-red-600, .text-danger, [class*="error" i]'), ...red].map((e) => e.innerText.trim()).filter((x) => x && x.length < 400 && re.test(x));
    return [...new Set(t)];
  });
}
module.exports = { fillAll, errorsShown, orgPan, newCin, gstinFor };
