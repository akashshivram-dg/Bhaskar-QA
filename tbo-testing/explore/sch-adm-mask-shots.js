// Paints over personal data (PAN, mobile, e-mail) in evidence screenshots that cannot be taken again (the application has
// moved past the screen). The original pixels are replaced in place; nothing else in the image changes.
//   node tbo-testing/explore/sch-adm-mask-shots.js
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'results', 'screenshots');
const facts = (y) => [
  { x: 948, y: y - 2, w: 120, h: 26, t: '<PAN>' },
  { x: 703, y: y + 79, w: 245, h: 66, t: '<mobile> · <e-mail>' },
];
const JOBS = {
  'TC_SCH_167_PASS.png': facts(396),
  'TC_SCH_168_PASS.png': facts(237),
  'TC_SCH_169_PASS.png': facts(237),
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  for (const [file, boxes] of Object.entries(JOBS)) {
    const f = path.join(DIR, file);
    if (!fs.existsSync(f)) { console.log('missing', file); continue; }
    const b64 = fs.readFileSync(f).toString('base64');
    const out = await page.evaluate(async ({ b64, boxes }) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      for (const r of boxes) {
        g.fillStyle = '#eef0f3'; g.fillRect(r.x, r.y, r.w, r.h);
        g.fillStyle = '#555'; g.font = 'bold 14px Arial'; g.fillText(r.t, r.x + 4, r.y + 18);
      }
      return c.toDataURL('image/png').split(',')[1];
    }, { b64, boxes });
    fs.writeFileSync(f, Buffer.from(out, 'base64'));
    console.log('masked', file);
  }
  await browser.close();
})();
