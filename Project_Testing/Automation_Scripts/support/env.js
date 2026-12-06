// Environment for the whole framework – read from Project_Testing/.env (git-ignored). Never print TEST_PASSWORD.
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
require('dotenv').config({ path: path.join(ROOT, '.env'), quiet: true });

const env = {
  ROOT,
  BASE: (process.env.BASE_URL || 'https://sit.bhaskardev.in').replace(/\/+$/, ''),
  OTP: process.env.TEST_OTP || '', // authorised SIT test OTP – only in .env
  PASSWORD: process.env.TEST_PASSWORD || '',
  SAFE_MOBILES: (process.env.SAFE_TEST_MOBILES || '').split(',').map((s) => s.trim()).filter((s) => /^\d{10}$/.test(s)),
  HEADLESS: process.env.HEADLESS === '1',
  SLOW_MO: Number(process.env.SLOW_MO || 0),
  // the folder of the current run (set by run.js); a plain "npx playwright test" gets its own run folder too
  RUN_DIR: process.env.RUN_DIR || '',
  TEST_DATA: path.join(ROOT, 'Test_Data'),
  AUTH_DIR: path.join(ROOT, 'Test_Data', '.auth'),
};
fs.mkdirSync(env.AUTH_DIR, { recursive: true });
module.exports = env;
