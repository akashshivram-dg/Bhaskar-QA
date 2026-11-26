// Adds Individual Investor support to report-tools/build-reports.js
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'report-tools', 'build-reports.js');
let s = fs.readFileSync(f, 'utf8');
const must = (a, b) => { if (!s.includes(a)) throw new Error('not found: ' + a.slice(0, 70)); s = s.split(a).join(b); };

must("const tcs = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));",
  "const order = (id) => (id.startsWith('TC_TBO') ? 0 : 1);\nconst tcs = [...byId.values()].sort((a, b) => order(a.id) - order(b.id) || a.id.localeCompare(b.id));");
must("const MODULE = 'Onboarding – Individual: Traditional Business Owner';",
  "const MODULE = 'Onboarding – Individual: Traditional Business Owner';\nconst MODULES = 'Traditional Business Owner onboarding + Individual Investor (added persona, same login)';\nconst modOf = (t) => t.module || MODULE;\nconst personaOf = (t) => t.persona || 'Individual – Traditional Business Owner';");
must("const journey = (a) =>\n", "const journey = (a) =>\n  /^Investor – After/.test(a) ? 'Add Individual Investor → Submit → Dashboard / Manage Personas / Edit'\n  : /^Investor/.test(a) ? 'Dashboard → Manage Personas → Add → Individual Investor (Select → Basic information → Details) → Submit'\n  : ");
must("const screen = (a) =>\n", "const screen = (a) =>\n  /^Investor – After/.test(a) ? 'Web (Desktop) – Dashboard /profile/dashboard; Manage Personas; Edit /profile/manage-personas/add?role=IndividualInvestor'\n  : /^Investor/.test(a) ? 'Web (Desktop) – Add to your profile  /profile/manage-personas/add (Individual Investor)'\n  : ");
must("let bugN = 0;\nfor (const t of tcs) if (t.status === 'Fail') t.defectId = 'BUG_TBO_' + String(++bugN).padStart(3, '0');",
  "const bugN = {};\nfor (const t of tcs) if (t.status === 'Fail') { const pre = t.id.startsWith('TC_INV') ? 'BUG_INV_' : 'BUG_TBO_'; bugN[pre] = (bugN[pre] || 0) + 1; t.defectId = pre + String(bugN[pre]).padStart(3, '0'); }");
must("      t.id, MODULE, t.area, journey(t.area), t.title, t.pre, t.data, steps(t.steps), t.expected, prioMap[t.priority] || t.priority,\n      t.type, 'Individual – Traditional Business Owner', screen(t.area),",
  "      t.id, modOf(t), t.area, journey(t.area), t.title, t.pre, t.data, steps(t.steps), t.expected, prioMap[t.priority] || t.priority,\n      t.type, personaOf(t), screen(t.area),");
must("  add('Module', MODULE);", "  add('Modules', MODULES);");
must("      t.defectId, t.id, MODULE, t.area,", "      t.defectId, t.id, modOf(t), t.area,");
must("  await wb.xlsx.writeFile(path.join(OUTDIR, process.env.BUG_FILE || 'TBO_Bug_Report.xlsx'));",
  "  const target = path.join(OUTDIR, process.env.BUG_FILE || 'TBO_Bug_Report.xlsx');\n  try { await wb.xlsx.writeFile(target); }\n  catch (e) { if (e.code !== 'EBUSY') throw e; const alt = target.replace(/\\.xlsx$/, '_v2.xlsx'); await wb.xlsx.writeFile(alt); console.log('Bug sheet is open in Excel – written to', path.basename(alt)); }");
must("text: 'BHASKAR SIT – Traditional Business Owner: Test Evidence'", "text: 'BHASKAR SIT – Traditional Business Owner + Individual Investor: Test Evidence'");
must("['Environment', ENV], ['Module', MODULE],", "['Environment', ENV], ['Modules', MODULES],");
fs.writeFileSync(f, s);
console.log('builder patched');
