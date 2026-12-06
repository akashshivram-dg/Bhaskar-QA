// Screenshot evidence: masks e-mail addresses and mobile numbers on the page, draws red boxes around the element under
// test and a small result panel, then takes the screenshot. Nothing secret is ever drawn (no password, no OTP).
async function mask(page) {
  await page.evaluate(() => {
    const re = /[\w.+-]+@[\w-]+\.[\w.]+/g; const mob = /(\+91[\s-]?)?\b[6-9]\d{9}\b/g;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (re.test(n.nodeValue) || mob.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, '«e-mail masked»').replace(mob, '«mobile masked»');
    document.querySelectorAll('input').forEach((i) => {
      if (i.type === 'password' || /@/.test(i.value) || /^\+?\d{10,12}$/.test(i.value.replace(/\s/g, ''))) {
        i.style.setProperty('color', 'transparent', 'important'); i.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); i.style.setProperty('background', '#222', 'important');
      }
    });
  }).catch(() => {});
}
async function clear(page) { await page.evaluate(() => document.querySelectorAll('.__qa_mark, .__qa_panel').forEach((e) => e.remove())).catch(() => {}); }
/** Red boxes around locators; the first gets a label. */
async function highlight(page, locators, label, ok) {
  let first = true;
  for (const loc of locators.filter(Boolean)) {
    const el = loc.first(); if (first) await el.scrollIntoViewIfNeeded({ timeout: 2500 }).catch(() => {});
    const box = await el.boundingBox({ timeout: 2500 }).catch(() => null); if (!box) continue;
    await page.evaluate(({ box, label, ok, first }) => {
      const d = document.createElement('div'); d.className = '__qa_mark';
      Object.assign(d.style, { position: 'absolute', zIndex: 2147483646, pointerEvents: 'none', left: box.x + scrollX - 6 + 'px', top: box.y + scrollY - 6 + 'px', width: box.width + 12 + 'px', height: box.height + 12 + 'px', border: '4px solid #FF0000', borderRadius: '6px' });
      if (first && label) { const t = document.createElement('div'); t.textContent = (ok ? 'VERIFIED: ' : 'CHECK: ') + label; Object.assign(t.style, { position: 'absolute', left: '-4px', bottom: '100%', marginBottom: '3px', background: '#FF0000', color: '#fff', font: 'bold 12px Arial', padding: '2px 7px', borderRadius: '4px', whiteSpace: 'nowrap', maxWidth: '900px', overflow: 'hidden' }); d.appendChild(t); }
      document.body.appendChild(d);
    }, { box, label: String(label || '').slice(0, 110), ok, first });
    first = false;
  }
}
async function panel(page, title, lines, status) {
  const color = status === 'Pass' ? '#2E7D32' : status === 'Blocked' ? '#7F6000' : '#C00000';
  await page.evaluate(({ title, lines, color }) => {
    const d = document.createElement('div'); d.className = '__qa_panel';
    Object.assign(d.style, { position: 'fixed', right: '12px', bottom: '12px', zIndex: 2147483647, maxWidth: '520px', background: '#fff', border: `3px solid ${color}`, borderRadius: '8px', padding: '7px 11px', font: '12px Arial', color: '#111', boxShadow: '0 2px 10px rgba(0,0,0,.25)' });
    const h = document.createElement('div'); h.textContent = title; Object.assign(h.style, { font: 'bold 13px Arial', color, marginBottom: '3px' }); d.appendChild(h);
    for (const l of lines) { const x = document.createElement('div'); x.textContent = '• ' + String(l).replace(/\s+/g, ' ').slice(0, 260); d.appendChild(x); }
    document.body.appendChild(d);
  }, { title, lines: lines.slice(0, 8), color }).catch(() => {});
}
/** Masked, annotated screenshot → file. */
async function shoot(page, file, { marks = [], label = '', title = '', lines = [], status = 'Pass' } = {}) {
  await clear(page); await mask(page);
  if (marks.length) await highlight(page, marks, label, status === 'Pass');
  if (title) await panel(page, title, lines, status);
  await page.screenshot({ path: file, timeout: 20000 }).catch(() => {});
  await clear(page);
}
module.exports = { mask, highlight, panel, shoot, clear };
