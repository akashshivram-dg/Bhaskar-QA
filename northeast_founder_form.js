const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------
const LOGIN_EMAIL = process.env.LOGIN_EMAIL;
const LOGIN_PASSWORD = process.env.LOGIN_PASSWORD;

if (!LOGIN_EMAIL || !LOGIN_PASSWORD) {
  throw new Error('Set LOGIN_EMAIL and LOGIN_PASSWORD environment variables before running this script.');
}

// Upload files: keep them in the same folder as this script.
const RECOGNITION_CERTIFICATE = path.join(__dirname, 'recognition-certificate.png');
const STARTUP_DOCUMENTS = path.join(__dirname, 'startup-documents.pdf');

// ---------------------------------------------------------------------------
// Logging helpers
// ---------------------------------------------------------------------------
let stepNo = 0;
const results = []; // { no, name, status, ms, error }

function time() {
  return new Date().toLocaleTimeString();
}

// Short, readable version of a Playwright error (first line only)
function shortError(err) {
  return String(err && err.message ? err.message : err).split('\n')[0];
}

// Read any visible error / alert messages shown on the page
async function pageMessages(page) {
  return page
    .evaluate(() => {
      const sel = [
        '[role="alert"]',
        '#nsa-alert',
        '.nsa-alert',
        '.nsa-success',
        '.invalid-feedback',
        '.error',
        '.error-msg',
        '.nsa-error',
        '[class*="error"]',
        '.toast',
        '.swal2-popup',
      ].join(',');
      const isVisible = (e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
      };
      const texts = [...document.querySelectorAll(sel)]
        .filter(isVisible)
        .map((e) => e.innerText.trim().replace(/\s+/g, ' '))
        .filter((t) => t.length > 0 && t.length < 300);
      return [...new Set(texts)];
    })
    .catch(() => []);
}

// Run one action: print start, success or failure, and keep a result record.
// On failure: print the error, any messages on the page, save a screenshot,
// then stop the script (later actions depend on this one).
async function step(page, name, action) {
  stepNo += 1;
  const no = stepNo;
  const start = Date.now();
  console.log(`[${time()}] ▶ Step ${no}: ${name} ...`);

  try {
    await action();
    const ms = Date.now() - start;
    console.log(`[${time()}] ✔ Step ${no}: ${name} — done (${ms} ms)`);
    results.push({ no, name, status: 'PASS', ms });
  } catch (err) {
    const ms = Date.now() - start;
    console.error(`[${time()}] ✖ Step ${no}: ${name} — FAILED (${ms} ms)`);
    console.error(`    Error: ${shortError(err)}`);

    const msgs = await pageMessages(page);
    if (msgs.length) {
      console.error('    Messages on the page:');
      msgs.forEach((m) => console.error(`      - ${m}`));
    }

    const shot = path.join(__dirname, `northeast-error-step${no}.png`);
    await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
    console.error(`    Screenshot: ${path.basename(shot)}`);

    results.push({ no, name, status: 'FAIL', ms, error: shortError(err) });
    err.stepReported = true;
    throw err;
  }
}

function printSummary() {
  console.log('\n================ SUMMARY ================');
  for (const r of results) {
    const mark = r.status === 'PASS' ? '✔' : '✖';
    console.log(`${mark} Step ${r.no}: ${r.name} — ${r.status}${r.error ? ` (${r.error})` : ''}`);
  }
  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`-----------------------------------------\nPassed: ${passed}   Failed: ${failed}`);
  console.log('=========================================\n');
}

// ---------------------------------------------------------------------------
// Page helpers
// ---------------------------------------------------------------------------

// Close the promo popup that opens on page load (it covers "Apply Now")
async function closePromo(page) {
  const promoClose = page.locator('.promo-close');
  try {
    await promoClose.waitFor({ state: 'visible', timeout: 10000 });
  } catch {
    console.log('    (promo popup did not appear — skipping)');
    return;
  }
  await promoClose.click();
  await promoClose.waitFor({ state: 'hidden' });
}

// Radios in the Apply dialog are hidden under styled cards, so click the card (label)
async function chooseOption(page, group, value) {
  await page.click(`#nsaApplyModal label:has(input[name="${group}"][value="${value}"])`);
  await page.waitForFunction(
    ([g, v]) => document.querySelector(`#nsaApplyModal input[name="${g}"][value="${v}"]`)?.checked,
    [group, value]
  );
}

// Click the "Apply Now" button that belongs to one step of the dialog
async function clickApply(page, group) {
  await page.click(`#nsaApplyModal [data-group="${group}"]`);
}

async function isLoginVisible(page) {
  return page.locator('#loginModal #username_login').isVisible().catch(() => false);
}

// Select a dropdown value, waiting for the option to load first
async function selectWhenReady(page, selector, value) {
  await page.waitForSelector(`${selector}:not([disabled])`);
  await page.waitForSelector(`${selector} option[value="${value}"]`, { state: 'attached' });
  await page.selectOption(selector, value);
}

function requireFile(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`File not found: ${file}`);
  }
}

// ---------------------------------------------------------------------------
// Test flow: NSA 6.0 → Special Categories → Startup with Founder from North-East
// ---------------------------------------------------------------------------
(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(30000);

  // Print browser-side JavaScript errors too
  page.on('pageerror', (e) => console.error(`    [page JS error] ${shortError(e)}`));

  try {
    // ----- Landing page -----
    await step(page, 'Open NSA 6.0 page', async () => {
      await page.goto('https://uat.startupindia.gov.in/content/sih/en/nsa2026.html', {
        waitUntil: 'domcontentloaded',
      });
    });

    await step(page, 'Close promo popup', async () => {
      await closePromo(page);
    });

    await step(page, 'Open "Apply for NSA 6.0" dialog', async () => {
      await page.click('a.applynow');
    });

    await step(page, 'Select "20 Sectoral + 2 Special Categories"', async () => {
      await chooseOption(page, 'nsaType', 'main22');
    });

    await step(page, 'Click "Apply Now" (step 1)', async () => {
      await clickApply(page, 'nsaType');
      await page.waitForTimeout(1500); // login popup or next step appears
    });

    // ----- Login (only if the site asks for it) -----
    if (await isLoginVisible(page)) {
      await step(page, 'Enter login email and password', async () => {
        await page.fill('#loginModal #username_login', LOGIN_EMAIL);
        await page.fill('#loginModal #password_login', LOGIN_PASSWORD);
      });

      await step(page, 'Wait for manual login: tick reCAPTCHA + click "Log in" (max 3 min)', async () => {
        console.log('    >>> In the browser: tick "I\'m not a robot", then click "Log in"...');
        await page.waitForSelector('#loginModal #username_login', { state: 'hidden', timeout: 180000 });
        await page.waitForLoadState('domcontentloaded');
      });

      // After login the page reloads, so open the dialog again
      await step(page, 'Close promo popup (after login)', async () => {
        await closePromo(page);
      });

      await step(page, 'Open "Apply for NSA 6.0" dialog (after login)', async () => {
        await page.click('a.applynow');
      });

      await step(page, 'Select "20 Sectoral + 2 Special Categories" (after login)', async () => {
        await chooseOption(page, 'nsaType', 'main22');
      });

      await step(page, 'Click "Apply Now" (step 1, after login)', async () => {
        await clickApply(page, 'nsaType');
      });
    } else {
      console.log('    (already logged in — skipping login)');
    }

    // ----- Choose Special Categories → North-East -----
    await step(page, 'Select "Special Categories (Women-led + North-East)"', async () => {
      await chooseOption(page, 'nsaMain', 'special');
    });

    await step(page, 'Click "Apply Now" (step 2)', async () => {
      await clickApply(page, 'nsaMain');
    });

    await step(page, 'Select "Startup with Founder from North-East"', async () => {
      await chooseOption(page, 'nsaSpecial', 'north-east');
    });

    await step(page, 'Click "Apply Now" and open North-East form', async () => {
      await Promise.all([
        page.waitForURL('**/nsa-special-categories.html?category=north-east'),
        clickApply(page, 'nsaSpecial'),
      ]);
    });

    // ----- Founder & address -----
    await step(page, 'Enter founder name', async () => {
      await page.fill('#nsa-founderName', 'Akash');
    });

    await step(page, 'Select state', async () => {
      await selectWhenReady(page, '#nsa-state', '5f48ce592a9bb065cdf9fb35');
    });

    await step(page, 'Select district', async () => {
      await selectWhenReady(page, '#nsa-district', '6659a9cee6503e00865f5eda');
    });

    await step(page, 'Enter town / city', async () => {
      await page.fill('#nsa-townCity', 'Nanded');
    });

    await step(page, 'Enter pincode', async () => {
      await page.fill('#nsa-pincode', '431601');
    });

    await step(page, 'Enter address', async () => {
      await page.fill('#nsa-address', 'Asdfghjkleoeihd');
    });

    await step(page, 'Upload recognition certificate', async () => {
      requireFile(RECOGNITION_CERTIFICATE);
      await page.setInputFiles('#nsa-recognitionCertificate', RECOGNITION_CERTIFICATE);
    });

    // ----- Startup details -----
    await step(page, 'Enter startup name', async () => {
      await page.fill('#nsa-startupName', 'Tech');
    });

    await step(page, 'Upload startup documents', async () => {
      requireFile(STARTUP_DOCUMENTS);
      await page.setInputFiles('#nsa-startupDocuments', STARTUP_DOCUMENTS);
    });

    await step(page, 'Enter problem statement', async () => {
      await page.fill('#nsa-problemStatement', 'jhwej ehjjeejhhehejhekje');
    });

    await step(page, 'Enter product description', async () => {
      await page.fill('#nsa-productDescription', 'ejhe e dhjwe eejhekejhedidukjhejehekeje');
    });

    await step(page, 'Select industry', async () => {
      await selectWhenReady(page, '#nsa-industry', '5f48ce5f2a9bb065cdfa1735');
    });

    await step(page, 'Select sector', async () => {
      // Sector list loads after choosing the industry
      await selectWhenReady(page, '#nsa-sector', '5f48ce5f2a9bb065cdfa1835');
    });

    await step(page, 'Tick declaration checkbox', async () => {
      await page.check('#nsa-declaration');
    });

    // ----- Save draft + submit -----
    await step(page, 'Click "Save Draft"', async () => {
      await page.click('#nsa-save-draft');
      await page.waitForTimeout(2000);
      const msgs = await pageMessages(page);
      msgs.forEach((m) => console.log(`    Message: ${m}`));
    });

    await step(page, 'Wait for Submit button to be enabled', async () => {
      await page.waitForSelector('#nsa-submit:not([disabled])', { timeout: 15000 });
    });

    await step(page, 'Click Submit', async () => {
      await page.click('#nsa-submit');
    });

    await step(page, 'Check result after submit', async () => {
      // Collect messages for up to 10 s (popups/toasts can disappear quickly)
      const seen = new Set();
      let success = false;
      for (let i = 0; i < 10; i++) {
        (await pageMessages(page)).forEach((m) => seen.add(m));
        if (await page.locator('.nsa-success').isVisible().catch(() => false)) success = true;
        if (i === 2) {
          await page.screenshot({ path: path.join(__dirname, 'northeast-after-submit.png'), fullPage: true });
        }
        await page.waitForTimeout(1000);
      }
      const msgs = [...seen];
      console.log(`    Current URL: ${page.url()}`);
      console.log('    Screenshot: northeast-after-submit.png');

      if (msgs.length) {
        console.log('    Messages on the page:');
        msgs.forEach((m) => console.log(`      - ${m}`));
      } else {
        console.log('    No messages shown on the page.');
      }

      // If the site shows an error, mark this step as FAILED
      const bad = msgs.filter((m) =>
        /unavailable|not saved|no application|error|failed|invalid|required|please/i.test(m)
      );
      if (bad.length) {
        throw new Error(`Site rejected the application: ${bad.join(' | ')}`);
      }
      if (success) {
        console.log('    ✅ Success message shown by the site.');
      }
    });

    console.log('\n✅ All steps completed.');
  } catch (error) {
    // Errors inside step() are already printed; print anything else here.
    if (!error.stepReported) {
      console.error('Unexpected error:', error);
    }
    console.error('\n❌ Automation stopped because a step failed.');
  } finally {
    printSummary();
    await browser.close();
  }
})();
