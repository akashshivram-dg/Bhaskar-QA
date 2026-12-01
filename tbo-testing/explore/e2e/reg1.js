// Explore /register (Individual): labels, inputs, buttons, messages. No OTP requests.
const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('https://sit.bhaskardev.in/register'); await page.waitForLoadState('networkidle');
  console.log('TITLE', await page.title(), page.url());
  const dump = await page.evaluate(() => {
    const out = [];
    for (const e of document.querySelectorAll('input,button,select,textarea,a,[role=radio]')) {
      const r = e.getBoundingClientRect(); if (!r.width) continue;
      out.push([e.tagName, e.type || '', 'id=' + e.id, 'name=' + (e.name || ''), 'ac=' + (e.getAttribute('autocomplete') || ''), 'ml=' + (e.getAttribute('maxlength') || ''), 'minl=' + (e.getAttribute('minlength') || ''),
        'req=' + (e.required || e.getAttribute('aria-required')), 'dis=' + e.disabled, 'ph=' + (e.getAttribute('placeholder') || ''), 'aria=' + (e.getAttribute('aria-label') || ''), 'checked=' + (e.getAttribute('aria-checked') || e.checked),
        'href=' + (e.getAttribute('href') || ''), 'target=' + (e.getAttribute('target') || ''), 'inputmode=' + (e.getAttribute('inputmode') || ''), 'pattern=' + (e.getAttribute('pattern') || ''),
        'txt=' + (e.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 60)].join(' | '));
    }
    return out;
  });
  console.log(dump.join('\n'));
  console.log('LABELS', (await page.locator('form label').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ')).join(' || '));
  console.log('FORM TEXT\n', (await page.locator('main').first().innerText().catch(() => page.locator('body').innerText())));
  await page.screenshot({ path: __dirname + '/reg1.png', fullPage: true });
  await b.close();
})();
