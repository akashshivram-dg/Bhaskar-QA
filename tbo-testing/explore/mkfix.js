// Creates fixtures/square-profile.png (400x400) for the profile-picture tests.
const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  await p.setContent('<div style="width:400px;height:400px;background:#C4400D;color:#fff;font:bold 120px Arial;display:flex;align-items:center;justify-content:center">RT</div>');
  const dir = path.join(__dirname, '..', 'fixtures');
  fs.mkdirSync(dir, { recursive: true });
  await p.screenshot({ path: path.join(dir, 'square-profile.png') });
  await b.close();
})();
