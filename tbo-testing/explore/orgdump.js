// Shared dump helper for exploration scripts: prints every visible control with its label, type, limits and options.
module.exports.dump = async function dump(page, scope = 'main, form, body') {
  return page.evaluate((scopeSel) => {
    const root = document.querySelector(scopeSel.split(',')[0].trim()) || document.body;
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const labelOf = (el) => {
      if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) return l.innerText.trim(); }
      const al = el.getAttribute('aria-label'); if (al) return al;
      const lb = el.getAttribute('aria-labelledby'); if (lb) { const n = document.getElementById(lb); if (n) return n.innerText.trim(); }
      let p = el.parentElement;
      for (let i = 0; i < 6 && p; i++, p = p.parentElement) { const l = p.querySelector(':scope > label, :scope > div > label, :scope > p, :scope > span'); if (l && l.innerText.trim()) return l.innerText.trim().slice(0, 80); }
      return '';
    };
    const out = [];
    root.querySelectorAll('input, select, textarea, button, [role="radio"], [role="checkbox"], [role="switch"], [role="combobox"], a[href]').forEach((el) => {
      if (!vis(el) && el.type !== 'file' && el.type !== 'checkbox' && el.type !== 'radio') return;
      const o = { tag: el.tagName.toLowerCase(), type: el.type || el.getAttribute('role') || '', label: labelOf(el).replace(/\s+/g, ' ') };
      if (el.id) o.id = el.id; if (el.name) o.name = el.name;
      if (el.placeholder) o.ph = el.placeholder;
      ['maxlength', 'minlength', 'pattern', 'accept', 'inputmode', 'min', 'max', 'aria-haspopup', 'aria-expanded', 'aria-pressed', 'aria-checked'].forEach((a) => { const v = el.getAttribute(a); if (v !== null && v !== '') o[a] = v; });
      if (el.required || el.getAttribute('aria-required') === 'true') o.required = true;
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') o.disabled = true;
      if (el.readOnly) o.readOnly = true;
      if (el.multiple) o.multiple = true;
      if (el.tagName === 'SELECT') { o.options = [...el.options].map((x) => x.text.trim()); o.value = el.value; }
      else if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') { if (el.value && el.type !== 'file') o.value = el.value.slice(0, 60); if (el.type === 'checkbox' || el.type === 'radio') o.checked = el.checked; }
      else o.text = (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (el.tagName === 'A') { o.href = el.getAttribute('href'); o.target = el.getAttribute('target') || ''; }
      out.push(o);
    });
    return out;
  }, scope);
};
module.exports.print = (arr) => arr.forEach((o) => console.log(JSON.stringify(o)));
