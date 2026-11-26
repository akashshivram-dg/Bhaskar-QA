const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');

// Put the pitch deck PDF in the same folder as this script.
const PITCH_DECK = path.join(__dirname, 'NSA-6.0-Guidelines_Student.pdf');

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

    const shot = path.join(__dirname, `error-step${no}.png`);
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
// Test flow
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
      const promoClose = page.locator('.promo-close');
      try {
        await promoClose.waitFor({ state: 'visible', timeout: 10000 });
      } catch {
        console.log('    (promo popup did not appear — skipping)');
        return;
      }
      await promoClose.click();
      await promoClose.waitFor({ state: 'hidden' });
    });

    await step(page, 'Open "Apply for NSA 6.0" dialog', async () => {
      await page.click('a.applynow');
    });

    await step(page, 'Select "Student Innovator Award"', async () => {
      // The real radio is hidden under a styled card (<label>), so click the card.
      await page.click('#nsaApplyModal label:has(input[name="nsaType"][value="student"])');
      await page.waitForFunction(
        () => document.querySelector('#nsaApplyModal input[name="nsaType"][value="student"]')?.checked
      );
    });

    await step(page, 'Click "Apply Now" and open student form', async () => {
      await Promise.all([
        page.waitForURL('**/nsa-special-categories.html?category=student-led'),
        page.click('#nsaApplyModal [data-group="nsaType"]'),
      ]);
    });

    // ----- Email + OTP -----
    await step(page, 'Enter student email', async () => {
      await page.fill('#nsa-studentEmail', 'akash@gmail.com');
    });

    await step(page, 'Click "Send OTP"', async () => {
      await page.click('#nsa-otp-btn');
    });

    await step(page, 'Wait for OTP to be entered manually (max 3 min)', async () => {
      console.log('    >>> Enter the OTP from your email in the browser window...');
      await page.waitForFunction(
        () => {
          const el = document.querySelector('#nsa-emailOtp');
          return el && !el.disabled && el.value.trim().length === 6;
        },
        null,
        { timeout: 180000 }
      );
    });

    // ----- Student details -----
    await step(page, 'Select sub-category', async () => {
      await page.selectOption('#nsa-subCategory', 'YOUNG_INNOVATORS');
    });

    await step(page, 'Enter date of birth', async () => {
      await page.fill('#nsa-dateOfBirth', '2012-11-07');
    });

    await step(page, 'Enter team name', async () => {
      await page.fill('#nsa-teamName', 'akash');
    });

    await step(page, 'Enter institution name', async () => {
      await page.fill('#nsa-institutionName', 'sggs');
    });

    // ----- Address -----
    await step(page, 'Select state', async () => {
      await page.selectOption('#nsa-state', '5f48ce592a9bb065cdf9fb25');
    });

    await step(page, 'Select district', async () => {
      // District list loads after choosing the state
      await page.waitForSelector('#nsa-district:not([disabled])');
      await page.waitForSelector('#nsa-district option[value="5f48ce5a2a9bb065cdf9fdbe"]', {
        state: 'attached',
      });
      await page.selectOption('#nsa-district', '5f48ce5a2a9bb065cdf9fdbe');
    });

    await step(page, 'Enter town / city', async () => {
      await page.fill('#nsa-townCity', 'nanded');
    });

    await step(page, 'Enter pincode', async () => {
      await page.fill('#nsa-pincode', '431601');
    });

    await step(page, 'Enter mobile number', async () => {
      await page.fill('#nsa-mobileNumber', '9888888888');
    });

    // ----- Team member -----
    await step(page, 'Click "Add Team Member Details"', async () => {
      await page.click('button.nsa-repeater__btn');
    });

    await step(page, 'Enter team member name', async () => {
      await page.fill('#nsa-teamMembers-1-memberName', 'akash');
    });

    await step(page, 'Enter team member email', async () => {
      await page.fill('#nsa-teamMembers-1-memberEmail', 'akash@gmail.com');
    });

    await step(page, 'Enter team member mobile', async () => {
      await page.fill('#nsa-teamMembers-1-memberMobile', '9888888888');
    });

    await step(page, 'Enter team member institution', async () => {
      await page.fill('#nsa-teamMembers-1-memberInstitution', 'sggs');
    });

    // ----- Idea, theme, documents -----
    await step(page, 'Enter innovative idea', async () => {
      await page.fill('#nsa-innovativeIdea', 'sggs');
    });

    await step(page, 'Select Saptadhara theme', async () => {
      await page.selectOption('#nsa-saptadharaTheme', 'GATI_SHAKTI_CONNECTIVITY');
    });

    await step(page, 'Upload pitch deck', async () => {
      if (!fs.existsSync(PITCH_DECK)) {
        throw new Error(`Pitch deck not found: ${PITCH_DECK}`);
      }
      await page.setInputFiles('#nsa-pitchDeck', PITCH_DECK);
    });

    await step(page, 'Tick declaration checkbox', async () => {
      await page.check('#nsa-declaration');
    });

    // ----- Submit -----
    await step(page, 'Wait for Submit button to be enabled', async () => {
      await page.waitForSelector('#nsa-submit:not([disabled])', { timeout: 15000 });
    });

    await step(page, 'Click Submit', async () => {
      await page.click('#nsa-submit');
    });

    await step(page, 'Check result after submit', async () => {
      // Collect messages for up to 10 s (popups/toasts can disappear quickly)
      const seen = new Set();
      for (let i = 0; i < 10; i++) {
        (await pageMessages(page)).forEach((m) => seen.add(m));
        if (i === 2) {
          await page.screenshot({ path: path.join(__dirname, 'after-submit.png'), fullPage: true });
        }
        await page.waitForTimeout(1000);
      }
      const msgs = [...seen];
      console.log(`    Current URL: ${page.url()}`);
      console.log('    Screenshot: after-submit.png');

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
