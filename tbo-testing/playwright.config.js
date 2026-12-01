// @ts-check
const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  // run-reporter.js saves each run's test cases, bug sheet and bug document (with screenshots) to execution-reports/
  reporter: [['list'], ['./report-tools/run-reporter.js']],
  use: { headless: !process.env.HEADED, viewport: { width: 1366, height: 900 }, actionTimeout: 15_000, launchOptions: { slowMo: Number(process.env.SLOWMO || 0) } },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 900 } } }],
});
