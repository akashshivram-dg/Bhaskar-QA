// Persona selection (/register/account-type during onboarding; /profile/manage-personas/add later) and the persona forms
// (Basic information → Details → Submit). The filler fills every EMPTY, ENABLED, mandatory (label with *) field with
// dummy data, repeating while answers reveal new fields. Mobile / phone fields are never filled (no number of a real
// person is used); secondary e-mail / phone (OTP) are skipped.
const path = require('path');
const BasePage = require('./BasePage');
const data = require('../../Test_Data/test-data');

class PersonaPage extends BasePage {
  get continueBtn() { return this.page.getByRole('button', { name: /^Continue$/ }).last(); }
  get saveContinue() { return this.page.getByRole('button', { name: /^(Save and continue|Save & Continue)$/i }).last(); }
  get submit() { return this.page.getByRole('button', { name: /^(Submit|Save & Publish|Save & Submit)$/ }).last(); }
  option(name) { return this.page.getByRole('button', { name: new RegExp('^' + name.replace(/[/()]/g, '.')) }).first(); }
  radio(name) { return this.page.getByRole('radio', { name: new RegExp('^' + name.replace(/[/()]/g, '.')) }).first(); }
  async openAdd() { await this.goto('/profile/manage-personas/add'); }
  async offered() { return this.page.locator('main button').evaluateAll((bs) => bs.map((b) => ({ text: b.innerText.replace(/\s+/g, ' ').trim(), disabled: b.disabled })).filter((b) => b.text && !/^Continue$/.test(b.text))); }
  async openOnboarding() { await this.goto('/register/account-type'); }
  async radios() { return this.page.getByRole('radio').evaluateAll((rs) => rs.map((r) => (r.closest('label') || r.parentElement).innerText.split('\n')[0].trim())); }
  async labels() { return this.page.evaluate(() => [...document.querySelectorAll('main label')].map((l) => l.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)); }
  async heading() { return (await this.page.locator('main h1, main h2').first().innerText().catch(() => '')).trim(); }

  /** One fill pass; returns number of fields filled. */
  async fillPass(log, ctx) {
    const fields = await this.page.evaluate(() => {
      const out = [];
      [...document.querySelectorAll('main label')].forEach((l, i) => {
        const text = l.innerText.replace(/\s+/g, ' ').trim(); if (!/\*/.test(text) && !/^(State|City|District)$/.test(text)) return;
        const box = l.closest('div'); if (!box) return;
        const el = (l.htmlFor && document.getElementById(l.htmlFor)) || box.querySelector('input:not([type=hidden]), select, textarea, button[aria-haspopup="listbox"]');
        const yn = [...box.querySelectorAll('button')].filter((b) => /^(Yes|No)$/.test(b.innerText.trim()));
        l.setAttribute('data-qa-l', String(i));
        if (yn.length) { const sel = yn.some((b) => b.getAttribute('aria-pressed') === 'true' || /selected|active|bg-\[#C4400D\]|bg-orange|text-white/.test(b.className)); out.push({ i, text, kind: 'yn', empty: !sel }); return; }
        if (!el || el.disabled || el.readOnly || el.offsetParent === null) return;
        let kind = el.tagName.toLowerCase(); let empty;
        if (kind === 'select') empty = !el.value || /^select/i.test(el.options[el.selectedIndex]?.text || '');
        else if (kind === 'button') { kind = 'listbox'; empty = /^select/i.test(el.innerText.trim()) || !el.innerText.trim(); }
        else if (el.type === 'file') { kind = 'file'; empty = !el.files || !el.files.length; }
        else if (el.type === 'checkbox' || el.type === 'radio') { kind = el.type; empty = !box.querySelector('input:checked'); }
        else empty = !el.value;
        out.push({ i, text, kind, type: el.type || '', empty });
      });
      return out;
    });
    let n = 0;
    for (const f of fields.filter((x) => x.empty)) {
      if (/secondary (e-?mail|phone)/i.test(f.text)) continue;
      const lab = this.page.locator(`[data-qa-l="${f.i}"]`); const box = lab.locator('xpath=ancestor::div[.//select or .//input or .//textarea or .//button][1]');
      try {
        if (f.type === 'tel' || /mobile|phone|contact number/i.test(f.text) && f.kind === 'input') { if (!log.some((l) => l.startsWith(f.text))) log.push(`${f.text}: NOT filled – needs a mobile number (no safe test mobile)`); ctx.needsMobile = true; continue; }
        if (f.kind === 'yn') await box.getByRole('button', { name: /primary e-?mail|same as/i.test(f.text) ? 'Yes' : 'No', exact: true }).first().click();
        else if (f.kind === 'select') { const s = box.locator('select').first(); const opts = await s.evaluate((e) => [...e.options].map((o) => o.text.trim())); const real = opts.filter((o) => o && !/^select/i.test(o)); const pref = data.selectPreference(f.text, real); if (!pref) continue; await s.selectOption({ label: pref }); await this.page.waitForTimeout(600); }
        else if (f.kind === 'listbox') { const t = box.locator('button[aria-haspopup="listbox"]').first(); await t.click(); const lb = this.page.locator('ul[role="listbox"]:visible').first(); await lb.locator('button, li[role=option], [role=option]').first().click(); if (await this.page.locator('ul[role="listbox"]:visible').count()) await t.click(); }
        else if (f.kind === 'file') await box.locator('input[type=file]').first().setInputFiles(path.join(data.FIXTURES, /photo|picture|logo/i.test(f.text) ? 'photo.png' : 'document.pdf'));
        else if (f.kind === 'checkbox' || f.kind === 'radio') await box.locator(`input[type=${f.kind}]`).first().check({ force: true });
        else { const el = box.locator('input, textarea').first(); const v = f.type === 'date' ? '2021-04-15' : f.type === 'number' ? '12' : f.type === 'email' ? data.dummyEmail('contact') : data.textFor(f.text, ctx); await el.fill(v); await el.blur(); await this.page.waitForTimeout(/pin|pan/i.test(f.text) ? 2500 : 200); }
        n++; log.push(`${f.text.replace(/\s*\*.*$/, '')}: filled`);
      } catch (e) { log.push(`${f.text.slice(0, 60)}: could not fill (${String(e.message).split('\n')[0].slice(0, 80)})`); }
    }
    for (const cb of await this.page.locator('main input[type=checkbox]:not(:checked)').all()) { const t = await cb.evaluate((e) => (e.closest('label') || e.parentElement).innerText).catch(() => ''); if (/declare|confirm|agree|certify/i.test(t)) { await cb.check({ force: true }).catch(() => {}); n++; log.push('Declaration: ticked'); } }
    return n;
  }
  async fillRequired(ctx = {}) { const log = []; ctx.headline = ctx.headline || data.headline(); for (let i = 0; i < 4; i++) { if (!(await this.fillPass(log, ctx))) break; await this.page.waitForTimeout(500); } return log; }
}
module.exports = PersonaPage;
