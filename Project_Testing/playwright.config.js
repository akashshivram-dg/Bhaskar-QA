// Playwright configuration for the BHASKAR SIT framework.
// The browser window is VISIBLE by default (HEADLESS=0 in .env, or "npm run test:headless" to hide it).
// Every run writes into its own date-wise folder Execution_Reports/<YYYY-MM-DD>/<execution ID>/ (RUN_DIR, set by run.js).
const path = require('path');
const { defineConfig } = require('@playwright/test');
const env = require('./Automation_Scripts/support/env');
const runs = require('./report-tools/run-folder');

// "--list" only lists tests: no run folder is made for it
const listing = process.argv.includes('--list');
const RUN_DIR = env.RUN_DIR || (listing ? require('os').tmpdir() : runs.create().dir); process.env.RUN_DIR = RUN_DIR;

module.exports = defineConfig({
  testDir: './Automation_Scripts/tests',
  timeout: 8 * 60 * 1000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1, // one browser at a time: SIT rate-limits log-in OTPs and locks accounts after repeated log-ins
  retries: 0,
  outputDir: path.join(RUN_DIR, 'test-results'),
  reporter: [
    ['list'],
    ['html', { outputFolder: path.join(RUN_DIR, 'Playwright_HTML_Report'), open: 'never' }],
    ['./report-tools/run-reporter.js'],
  ],
  use: {
    baseURL: env.BASE,
    headless: env.HEADLESS,
    viewport: { width: 1366, height: 900 },
    launchOptions: { slowMo: env.SLOW_MO },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    actionTimeout: 30000,
    navigationTimeout: 60000,
  },
});
