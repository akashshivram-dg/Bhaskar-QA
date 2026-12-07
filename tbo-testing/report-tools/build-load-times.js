// Load-time report from results/step-timings.jsonl (written by tests/step-timer.js):
//   <out>/SCH_Load_Times.html  – open in a browser: per run, every step's load time as bars + table, run selector,
//                                comparison of all runs
//   <out>/SCH_Load_Times.xlsx  – all measurements + a per-step summary (live formulas)
//   node tbo-testing/report-tools/build-load-times.js [--suite SCH] [--out "<folder>"] [--day YYYY-MM-DD] [--since <ISO time>]
// Default folder: the project's "Scheme Management" folder. --day keeps the runs of one date (India time),
// --since the measurements from that time on (one run) – used for the date and run folders.
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const R = require('./report-data');

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const SUITE = String(arg('--suite') || 'SCH').toUpperCase();
const OUT = path.resolve(arg('--out') || path.join(R.ROOT, '..', 'Scheme Management'));
const SRC = process.env.STEP_TIMINGS_FILE || path.join(R.RES, 'step-timings.jsonl');
const GOOD = Number(process.env.STEP_GOOD_MS || 3000);
const SLOW = Number(process.env.STEP_SLOW_MS || 8000);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ist = (iso) => { const ms = Date.parse(iso); if (Number.isNaN(ms)) return String(iso); const s = new Date(ms + 330 * 60000).toISOString(); return `${s.slice(8, 10)}-${MONTHS[+s.slice(5, 7) - 1]}-${s.slice(0, 4)} ${s.slice(11, 19)}`; };

const DAY = arg('--day');
const SINCE = arg('--since') ? Date.parse(arg('--since')) : NaN;
const istDay = (iso) => new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(0, 10);
let rows = fs.existsSync(SRC) ? fs.readFileSync(SRC, 'utf8').split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((r) => r && String(r.suite).toUpperCase() === SUITE) : [];
if (DAY) { const keep = new Set(rows.filter((r) => istDay(r.at) === DAY).map((r) => r.run)); rows = rows.filter((r) => keep.has(r.run)); }
if (!Number.isNaN(SINCE)) rows = rows.filter((r) => Date.parse(r.at) >= SINCE);
if (!rows.length) { console.log(`No ${SUITE} step timings${DAY ? ' on ' + DAY : ''}${Number.isNaN(SINCE) ? '' : ' in this run'} (${path.relative(R.ROOT, SRC)}).`); process.exit(0); }
const runs = [...new Set(rows.map((r) => r.run))].sort((a, b) => Date.parse(a) - Date.parse(b) || String(a).localeCompare(String(b)));
fs.mkdirSync(OUT, { recursive: true });

// ------------------------------------------------------------------ HTML
function buildHtml() {
  const data = { suite: SUITE, good: GOOD, slow: SLOW, generated: ist(new Date().toISOString()),
    exact: runs.map((id, i) => (rows.some((r) => r.run === id && r.slowMoRemoved) ? -1 : i)).filter((i) => i >= 0),
    runs: runs.map((id) => { const list = rows.filter((r) => r.run === id); return { id, label: `${ist(list[0].at)} · ${list[0].journey || SUITE}${list.some((r) => r.slowMoRemoved) ? " · watch mode with slow motion – steps under 0.4 s show too short" : ""}`, steps: list.map((r) => ({ n: r.n, step: r.step, ms: r.ms, settled: r.settledMs, page: r.pageLoadMs, rating: r.rating, url: String(r.url || "").split(/[?#]/)[0], at: ist(r.at), tc: r.tc || '', error: r.error || '' })) }; }) };
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Scheme Management – load time per step</title>
<style>
:root{color-scheme:light;--page:#f9f9f7;--surface:#fcfcfb;--surface-2:#f1f0ec;--ink:#0b0b0b;--ink-2:#52514e;--muted:#898781;--grid:#e1e0d9;--axis:#c3c2b7;--bar:#2a78d6;--bar-wash:rgba(42,120,214,.12);--good:#0ca30c;--warning:#fab219;--critical:#d03b3b}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--page:#0d0d0d;--surface:#1a1a19;--surface-2:#232322;--ink:#f0efec;--ink-2:#c3c2b7;--muted:#898781;--grid:#2c2c2a;--axis:#383835;--bar:#3987e5;--bar-wash:rgba(57,135,229,.16)}}
*{box-sizing:border-box}body{margin:0;background:var(--page);color:var(--ink);font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
header,section{padding:14px 24px}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:0 0 8px}.sub{color:var(--ink-2);font-size:13px}.note{color:var(--muted);font-size:12px}
.card{background:var(--surface);border:1px solid var(--grid);border-radius:10px;padding:14px 16px}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:end}select{font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--axis);border-radius:6px;padding:5px 8px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}.tile .l{font-size:12px;color:var(--ink-2)}.tile .v{font-size:26px;font-weight:600}.tile .h{font-size:12px;color:var(--muted)}
.chart{display:grid;grid-template-columns:minmax(180px,260px) 1fr;gap:6px 12px;align-items:center;position:relative}
.lab{font-size:13px;text-align:right;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.track{position:relative;height:22px}.bar{position:absolute;left:0;top:3px;height:16px;background:var(--bar);border-radius:0 4px 4px 0}
.bar:hover,.bar:focus{outline:2px solid var(--ink);outline-offset:1px}.val{position:absolute;top:1px;font-size:12px;color:var(--ink);white-space:nowrap;font-variant-numeric:tabular-nums}
.limit{position:absolute;top:-4px;bottom:-4px;width:1px;background:var(--axis)}.limit span{position:absolute;top:-16px;left:4px;font-size:11px;color:var(--muted);white-space:nowrap}
table{border-collapse:collapse;width:100%;font-size:13px}th{text-align:left;color:var(--ink-2);font-weight:600;font-size:12px;border-bottom:1px solid var(--axis);padding:7px 8px}td{border-bottom:1px solid var(--grid);padding:6px 8px;vertical-align:top}
td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.rate{display:inline-flex;gap:6px;align-items:center;white-space:nowrap}.rate i{width:9px;height:9px;border-radius:50%;display:inline-block}
.Good i{background:var(--good)}.Slow i{background:var(--warning)}.Very.slow i,.Failed i{background:var(--critical)}.url{color:var(--muted);font-size:12px;word-break:break-all}
.tip{position:fixed;pointer-events:none;background:var(--surface);border:1px solid var(--grid);border-radius:8px;padding:7px 10px;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,.12);display:none;z-index:9}
</style></head><body>
<header><h1>Scheme Management – load time per step</h1><div class="sub" id="sub"></div>
<div class="note">Ready = from the click until the step can be used (what the user waits for). Settled = until the network is quiet for 0.5 s (max 10 s). Page load = the browser's load event, only for full page loads. Good ≤ <span id="g"></span> s · Slow ≤ <span id="s"></span> s · Very slow above.</div></header>
<section class="row"><label class="sub">Run <select id="run"></select></label></section>
<section><div class="tiles" id="tiles"></div></section>
<section><div class="card"><h2>Ready time per step</h2><div class="chart" id="chart"></div></div></section>
<section><div class="card"><h2>Steps of this run</h2><table><thead><tr><th>#</th><th>Step</th><th style="text-align:right">Ready</th><th style="text-align:right">Settled</th><th style="text-align:right">Page load</th><th>Rating</th><th>Test case</th><th>Page</th></tr></thead><tbody id="tb"></tbody></table></div></section>
<section><div class="card"><h2>All runs compared (Ready time)</h2><table><thead id="ch"></thead><tbody id="cb"></tbody></table></div></section>
<div class="tip" id="tip" role="tooltip"></div>
<script id="data" type="application/json">${json}</script>
<script>
(()=>{const D=JSON.parse(document.getElementById('data').textContent);const $=s=>document.querySelector(s);
const el=(t,p,...k)=>{const n=document.createElement(t);if(p)for(const[a,v]of Object.entries(p)){if(v==null)continue;if(a==='class')n.className=v;else if(a==='style')n.setAttribute('style',v);else n.setAttribute(a,v)}for(const c of k.flat())if(c!=null)n.append(c instanceof Node?c:document.createTextNode(String(c)));return n};
const s=ms=>ms==null?'–':(ms/1000).toFixed(2)+' s';
$('#g').textContent=(D.good/1000).toFixed(0);$('#s').textContent=(D.slow/1000).toFixed(0);
$('#sub').textContent=D.runs.length+' run(s) · generated '+D.generated+' IST';
const sel=$('#run');D.runs.forEach((r,i)=>sel.append(el('option',{value:i},r.label)));sel.value=D.exact.length?D.exact[D.exact.length-1]:D.runs.length-1;sel.onchange=()=>draw(D.runs[+sel.value]);
const tip=$('#tip');
function rate(r){return el('span',{class:'rate '+r},el('i',{'aria-hidden':'true'}),r)}
function draw(run){
 const st=run.steps;const total=st.reduce((a,x)=>a+(x.ms||0),0);const slowest=st.reduce((a,x)=>!a||x.ms>a.ms?x:a,null);const over=st.filter(x=>x.ms>D.good).length;
 $('#tiles').replaceChildren(...[['Steps',st.length,run.label],['Total waiting time',s(total),'sum of the Ready times'],['Slowest step',slowest?s(slowest.ms):'–',slowest?slowest.step:''],['Steps over '+(D.good/1000)+' s',over,over?st.filter(x=>x.ms>D.good).map(x=>x.step).join(', '):'none']].map(([l,v,h])=>el('div',{class:'card tile'},el('div',{class:'l'},l),el('div',{class:'v'},v),el('div',{class:'h'},h))));
 const max=Math.max(D.slow*1.1,...st.map(x=>(x.ms||0)*1.16));/* headroom so the value label after the longest bar fits */const pct=v=>(100*v/max).toFixed(2)+'%';
 const ch=$('#chart');ch.replaceChildren();
 st.forEach(x=>{const tr=el('div',{class:'track'});
  [[D.good,(D.good/1000)+' s'],[D.slow,(D.slow/1000)+' s']].forEach(([v,t],i)=>tr.append(el('div',{class:'limit',style:'left:'+pct(v)},x===st[0]?el('span',null,t+(i?' slow':' good')):null)));
  const b=el('div',{class:'bar',style:'width:'+pct(x.ms||0),tabindex:'0','aria-label':x.step+': '+s(x.ms)+', '+x.rating});
  const show=e=>{tip.replaceChildren(el('div',null,el('b',null,s(x.ms)),' ready · '+x.rating),el('div',{style:'color:var(--ink-2)'},x.n+'. '+x.step),el('div',{style:'color:var(--ink-2)'},'settled '+s(x.settled)+(x.page?' · page load '+s(x.page):'')));tip.style.display='block';tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=(e.clientY+14)+'px'};
  b.addEventListener('pointermove',show);b.addEventListener('pointerleave',()=>tip.style.display='none');
  b.addEventListener('focus',()=>{const r=b.getBoundingClientRect();show({clientX:r.right,clientY:r.top})});b.addEventListener('blur',()=>tip.style.display='none');
  tr.append(b,el('span',{class:'val',style:'left:calc('+pct(x.ms||0)+' + 6px)'},s(x.ms)+(x.rating!=='Good'?' · '+x.rating:'')));
  ch.append(el('div',{class:'lab',title:x.step},x.n+'. '+x.step),tr)});
 $('#tb').replaceChildren(...st.map(x=>el('tr',null,el('td',{class:'num'},x.n),el('td',null,x.step,x.error?el('div',{class:'url'},'Error: '+x.error):null),el('td',{class:'num'},s(x.ms)),el('td',{class:'num'},s(x.settled)),el('td',{class:'num'},s(x.page)),el('td',null,rate(x.rating)),el('td',null,x.tc),el('td',{class:'url'},x.url))));
}
// comparison of all runs (steps matched by name, in the order of the latest run)
const names=[];D.runs.slice().reverse().forEach(r=>r.steps.forEach(x=>{if(!names.includes(x.step))names.push(x.step)}));
const last=D.runs.slice(-6);
$('#ch').replaceChildren(el('tr',null,el('th',null,'Step'),...last.map(r=>el('th',{style:'text-align:right'},r.label.split(' · ')[0])),el('th',{style:'text-align:right'},'Average'),el('th',{style:'text-align:right'},'Fastest'),el('th',{style:'text-align:right'},'Slowest')));
$('#cb').replaceChildren(...names.map(nm=>{const all=D.runs.flatMap(r=>r.steps.filter(x=>x.step===nm&&x.ms!=null).map(x=>x.ms));const avg=all.length?all.reduce((a,b)=>a+b,0)/all.length:null;
 return el('tr',null,el('td',null,nm),...last.map(r=>{const x=r.steps.find(y=>y.step===nm);return el('td',{class:'num'},x?s(x.ms):'–')}),el('td',{class:'num'},s(avg)),el('td',{class:'num'},all.length?s(Math.min(...all)):'–'),el('td',{class:'num'},all.length?s(Math.max(...all)):'–'))}));
draw(D.runs[+sel.value]);})();
</script></body></html>`;
  const f = path.join(OUT, `${SUITE}_Load_Times.html`);
  fs.writeFileSync(f, html);
  return f;
}

// ------------------------------------------------------------------ Excel
async function buildXlsx() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'QA – Playwright'; wb.calcProperties.fullCalcOnLoad = true;
  const font = (o = {}) => ({ name: 'Arial', size: 10, ...o });
  const thin = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  const head = (ws, labels) => { const r = ws.getRow(1); labels.forEach((h, i) => { const c = r.getCell(i + 1); c.value = h; c.font = font({ bold: true, color: { argb: 'FFFFFFFF' } }); c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F3864' } }; c.border = thin; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; }); r.height = 30; };
  const all = wb.addWorksheet('Load times', { views: [{ state: 'frozen', ySplit: 1 }] });
  all.columns = [{ width: 21 }, { width: 5 }, { width: 38 }, { width: 11 }, { width: 11 }, { width: 11 }, { width: 11 }, { width: 14 }, { width: 60 }, { width: 30 }];
  head(all, ['Run (IST)', '#', 'Step', 'Ready (s)', 'Settled (s)', 'Page load (s)', 'Rating', 'Test case', 'Page URL', 'Error']);
  for (const id of runs) for (const r of rows.filter((x) => x.run === id)) {
    const row = all.addRow([ist(rows.find((x) => x.run === id).at), r.n, r.step, r.ms / 1000, r.settledMs == null ? null : r.settledMs / 1000, r.pageLoadMs == null ? null : r.pageLoadMs / 1000, r.rating, r.tc || '', r.url, r.error || '']);
    row.eachCell({ includeEmpty: true }, (c) => { c.font = font(); c.border = thin; });
    [4, 5, 6].forEach((i) => { row.getCell(i).numFmt = '0.00'; });
    const color = { Good: 'FF006100', Slow: 'FF9C5700', 'Very slow': 'FF9C0006', Failed: 'FF9C0006' }[r.rating];
    if (color) row.getCell(7).font = font({ bold: true, color: { argb: color } });
  }
  all.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 10 } };
  const n = all.rowCount;
  // per step: live formulas over the "Load times" sheet
  const sum = wb.addWorksheet('Per step summary', { views: [{ state: 'frozen', ySplit: 1 }] });
  sum.columns = [{ width: 40 }, { width: 8 }, { width: 12 }, { width: 12 }, { width: 12 }, { width: 12 }];
  head(sum, ['Step', 'Runs', 'Average (s)', 'Fastest (s)', 'Slowest (s)', 'Over limit']);
  const names = [];
  for (const id of [...runs].reverse()) for (const r of rows.filter((x) => x.run === id)) if (!names.includes(r.step)) names.push(r.step);
  const rng = (col) => `'Load times'!$${col}$2:$${col}$${n}`;
  names.forEach((nm, i) => {
    const r = i + 2; const v = rows.filter((x) => x.step === nm).map((x) => x.ms / 1000);
    const row = sum.addRow([nm,
      { formula: `COUNTIFS(${rng('C')},$A${r})`, result: v.length },
      { formula: `IFERROR(AVERAGEIFS(${rng('D')},${rng('C')},$A${r}),0)`, result: v.reduce((a, b) => a + b, 0) / v.length },
      { formula: `_xlfn.MINIFS(${rng('D')},${rng('C')},$A${r})`, result: Math.min(...v) },
      { formula: `_xlfn.MAXIFS(${rng('D')},${rng('C')},$A${r})`, result: Math.max(...v) },
      { formula: `COUNTIFS(${rng('C')},$A${r},${rng('D')},">"&${GOOD / 1000})`, result: v.filter((x) => x > GOOD / 1000).length }]);
    row.eachCell({ includeEmpty: true }, (c) => { c.font = font(); c.border = thin; });
    [3, 4, 5].forEach((k) => { row.getCell(k).numFmt = '0.00'; });
  });
  const note = sum.addRow([]); sum.addRow([`Over limit = Ready time above ${GOOD / 1000} s (good limit). Values in seconds; source: the "Load times" sheet (results/step-timings.jsonl).`]).getCell(1).font = font({ italic: true, color: { argb: 'FF595959' } });
  void note;
  const f = path.join(OUT, `${SUITE}_Load_Times.xlsx`);
  try { await wb.xlsx.writeFile(f); return f; }
  catch (e) { if (e.code !== 'EBUSY') throw e; const alt = f.replace(/\.xlsx$/, '_v2.xlsx'); await wb.xlsx.writeFile(alt); console.log(`${path.basename(f)} is open in Excel – written to ${path.basename(alt)}`); return alt; }
}

(async () => {
  console.log('Load-time report:', buildHtml());
  console.log('Load-time sheet: ', await buildXlsx());
  console.log(`${runs.length} run(s), ${rows.length} step measurement(s)`);
})().catch((e) => { console.error(e); process.exit(1); });
