// Restores results/screenshots from the images embedded in TBO_Test_Evidence.docx (the recorded run).
// Document order: section 2 = one image per bug, section 3 = one image per test case (sorted by TC ID).
// Demo-run images that do not belong to the recorded run are moved to results/screenshots/not-in-report/.
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');

const ROOT = path.join(__dirname, '..');
const SHOTS = path.join(ROOT, 'results', 'screenshots');
const DEMO = path.join(SHOTS, 'not-in-report');

(async () => {
  const rows = fs.readFileSync(path.join(ROOT, 'results', 'results.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const tcs = [...new Map(rows.map((r) => [r.id, r])).values()].sort((a, b) => a.id.localeCompare(b.id));
  const bugs = tcs.filter((t) => t.status === 'Fail');

  const zip = await JSZip.loadAsync(fs.readFileSync(path.join(ROOT, 'deliverables', 'TBO_Test_Evidence.docx')));
  const doc = await zip.file('word/document.xml').async('string');
  const rels = await zip.file('word/_rels/document.xml.rels').async('string');
  const relMap = Object.fromEntries([...rels.matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const embeds = [...doc.matchAll(/r:embed="([^"]+)"/g)].map((m) => relMap[m[1]]);
  const expected = bugs.length + tcs.length;
  if (embeds.length !== expected) throw new Error(`Found ${embeds.length} images, expected ${expected}`);

  const tcImages = embeds.slice(bugs.length);
  fs.mkdirSync(DEMO, { recursive: true });
  const keep = new Set(tcs.map((t) => path.basename(t.screenshot)));
  let moved = 0;
  for (const f of fs.readdirSync(SHOTS)) {
    if (f.endsWith('.png') && !keep.has(f)) { fs.renameSync(path.join(SHOTS, f), path.join(DEMO, f)); moved++; }
  }
  for (let i = 0; i < tcs.length; i++) {
    const buf = await zip.file('word/' + tcImages[i]).async('nodebuffer');
    fs.writeFileSync(path.join(SHOTS, path.basename(tcs[i].screenshot)), buf);
  }
  console.log(`Restored ${tcs.length} screenshots; moved ${moved} images not used by the report to not-in-report/`);
})().catch((e) => { console.error(e); process.exit(1); });
