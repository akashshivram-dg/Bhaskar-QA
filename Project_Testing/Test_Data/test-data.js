// Central dummy test data. Only example.com e-mails, generated PAN / names, Pin 110001 (New Delhi), https://example.com.
// No real person's data. Mobile numbers come only from SAFE_TEST_MOBILES in .env.
const path = require('path');
const env = require('../Automation_Scripts/support/env');
const FIXTURES = path.join(__dirname, 'fixtures');
const stamp = () => Date.now().toString().slice(-7);
const L = () => String.fromCharCode(65 + Math.floor(Math.random() * 26));
const dummyEmail = (tag = 'user') => `qa.pt.${tag}.${Date.now()}@example.com`;
const individualPan = () => L() + L() + L() + 'P' + L() + String(Math.floor(Math.random() * 9000) + 1000) + L();
const headline = () => `QA dummy profile ${stamp()} - SIT test`;
let mobileIdx = 0;
const nextSafeMobile = () => env.SAFE_MOBILES[mobileIdx++] || null;

function textFor(label, ctx = {}) {
  const l = label.toLowerCase();
  if (/\bpan\b/.test(l)) return ctx.pan || individualPan();
  if (/pin ?code|zip/.test(l)) return '110001';
  if (/headline/.test(l)) return ctx.headline || headline();
  if (/introduction|about|description|brief|summary|bio/.test(l)) return 'Dummy profile created by QA automation for SIT testing. Please ignore.';
  if (/website|blog|linkedin|https|url|link/.test(l)) return 'https://example.com';
  if (/address/.test(l)) return 'Plot 12, Okhla Industrial Area Phase 3, New Delhi';
  if (/date/.test(l)) return '2021-04-15';
  if (/number of|employees|count|how many|amount|size|capacity|year|experience/.test(l)) return '5';
  if (/designation|role|title/.test(l)) return 'Director';
  if (/college|university|institute|school/.test(l)) return 'QA Test Institute of Technology';
  if (/organi[sz]ation|company|startup name|business name|entity/.test(l)) return 'QA Dummy Ventures';
  if (/name/.test(l)) return 'Asha Verma';
  if (/city/.test(l)) return 'New Delhi';
  return 'QA dummy value';
}
const PREF = [[/state/i, 'Delhi'], [/district/i, 'New Delhi'], [/year/i, '2021'], [/country/i, 'India'], [/gender/i, 'Female']];
function selectPreference(label, options) { const p = PREF.find(([re]) => re.test(label)); return p && options.includes(p[1]) ? p[1] : options[0]; }

module.exports = { FIXTURES, dummyEmail, individualPan, headline, textFor, selectPreference, nextSafeMobile, stamp };
