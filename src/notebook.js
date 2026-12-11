// Lab Notebook: notes with maths and a calculator, saved experiments, Compare, Export (PNG, CSV) and Insights. Everything stays on this device.
import { $, esc, toast } from './ui/util.js';
import { plot } from './ui/plot.js';
import { openTutor } from './ui/tutor-sheet.js';
import { rich } from './study.js';
import * as store from './store.js';
import { toCSV, slug, calc, fmt, PHYS, compareRows, pairGraphs, insights } from './engine/notebook-core.js';

const A_COL = '#5AA9FF', B_COL = '#FFB454';
const when = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const val = v => (typeof v === 'number' ? fmt(v, 5) : typeof v === 'boolean' ? (v ? 'on' : 'off') : v == null ? '—' : esc(String(v)));
const HIDE = new Set(['speed', 'areas', 'twin', 'dth', 'show', 'scen', 'ball', 'rows', 'v']);
const keyParams = e => Object.entries(e.params || {}).filter(([k, v]) => !HIDE.has(k) && typeof v !== 'object').slice(0, 6).map(([k, v]) => k + '=' + (typeof v === 'number' ? fmt(v, 4) : v)).join(' · ');
let NAMES = {};

function tabs(on) {
  return `<div class="top"><div><div class="code">LAB NOTEBOOK · STORED ON THIS DEVICE</div><h1 class="h1">Notebook</h1></div></div>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:14px">${[['', 'Notes'], ['experiments', 'Experiments'], ['compare', 'Compare'], ['insights', 'Insights']].map(([k, l]) => `<a class="btn ${on === k ? '' : 'g '}sm" href="#/notebook${k ? '/' + k : ''}">${l}</a>`).join('')}</div>`;
}

function download(name, blob) {
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

/** Draw a stored graph on a canvas. colour: force one colour for all its series (used when overlaying). */
const SHADES = { [A_COL]: ['#5AA9FF', '#A8D2FF', '#2D6CB5', '#7FD1FF'], [B_COL]: ['#FFB454', '#FFDCA3', '#C27A1C', '#FF8F6B'] };
function drawGraph(cv, graphs, o = {}) {
  const series = graphs.flatMap(({ g, color, tag }) => (g ? g.series.map((s, i) => ({ ...s, color: color ? SHADES[color][i % 4] : s.color, name: (tag ? tag + ' · ' : '') + (s.name || (g.series.length > 1 ? 'series ' + (i + 1) : '')) })) : []));
  const g0 = graphs.find(x => x.g).g;
  plot(cv, series, { title: g0.title, xlabel: g0.xlabel, yfmt: v => (v !== 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5) ? v.toExponential(1) : String(+v.toPrecision(3))), ...o });
  return series;
}
function sizeCanvas(cv, h = 220) { const P = cv.parentElement, cs = getComputedStyle(P), w = Math.max(200, (P.clientWidth || 600) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), d = Math.min(2, window.devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }

function exportPNG(g, name) {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 900;
  const x = c.getContext('2d'); x.fillStyle = '#0B0D10'; x.fillRect(0, 0, c.width, c.height);
  const t = document.createElement('canvas'); t.width = c.width; t.height = c.height;
  drawGraph(t, [{ g }], { dpr: 2.4 }); x.drawImage(t, 0, 0);
  x.fillStyle = '#5E6673'; x.font = '22px monospace'; x.textAlign = 'right'; x.fillText('K-Lab · ' + name, c.width - 20, c.height - 50);
  c.toBlob(b => download(slug(name) + '-' + slug(g.title) + '.png', b), 'image/png');
}

// ---------------- Notes ----------------
async function notesHome(root) {
  const notes = (await store.all('notes').catch(() => [])).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  root.innerHTML = tabs('') + `<div class="row" style="justify-content:space-between;margin-bottom:10px"><p class="small muted" style="margin:0">Write with maths: $v=u+at$ inline, $$E=mc^2$$ on its own line. A calculator sits beside each note.</p><button class="btn sm" id="bNew">New note</button></div>
    <div class="grid">${notes.length ? notes.map(n => `<a class="panel" href="#/notebook/note/${n.id}" style="text-decoration:none;color:inherit"><div class="code">${when(n.updated || n.created)}${(n.exps || []).length ? ' · ' + n.exps.length + ' experiment' + (n.exps.length > 1 ? 's' : '') : ''}</div><div style="font:500 17px var(--sans);margin:4px 0">${esc(n.title || 'Untitled note')}</div><div class="small muted">${esc((n.body || '').replace(/\$+/g, '').slice(0, 140))}</div></a>`).join('') : '<p class="muted">No notes yet. Start one, or open a saved experiment and choose “Add to a note”.</p>'}</div>`;
  $('#bNew', root).onclick = async () => { const id = 'note-' + Date.now(); await store.put('notes', { id, title: '', body: '', created: Date.now(), updated: Date.now(), exps: [] }); location.hash = '#/notebook/note/' + id; };
}

async function noteEditor(root, id) {
  const n = await store.get('notes', id).catch(() => null);
  if (!n) { root.innerHTML = tabs('') + '<p class="muted">This note was not found. It may have been deleted.</p>'; return; }
  const exps = (await store.all('experiments').catch(() => [])).sort((a, b) => b.createdAt - a.createdAt);
  const vars = {}; let hist = [];
  root.innerHTML = tabs('') + `<div class="nb">
    <div class="grid">
      <input id="nTitle" class="nbin" placeholder="Title" value="${esc(n.title)}" aria-label="Note title">
      <div class="mkb" role="toolbar" aria-label="Maths keys"><button type="button" class="mk" data-ins="&#92;frac{‸}{}" title="Fraction" aria-label="Insert Fraction">a/b</button><button type="button" class="mk" data-ins="^{‸}" title="Power" aria-label="Insert Power">x²</button><button type="button" class="mk" data-ins="_{‸}" title="Subscript" aria-label="Insert Subscript">x₀</button><button type="button" class="mk" data-ins="&#92;sqrt{‸}" title="Square root" aria-label="Insert Square root">√</button><button type="button" class="mk" data-ins="&#92;times ‸" title="Times" aria-label="Insert Times">×</button><button type="button" class="mk" data-ins="&#92;pm ‸" title="Plus or minus" aria-label="Insert Plus or minus">±</button><button type="button" class="mk" data-ins="&#92;approx ‸" title="Approximately" aria-label="Insert Approximately">≈</button><button type="button" class="mk" data-ins="&#92;le ‸" title="Less than or equal" aria-label="Insert Less than or equal">≤</button><button type="button" class="mk" data-ins="&#92;ge ‸" title="Greater than or equal" aria-label="Insert Greater than or equal">≥</button><button type="button" class="mk" data-ins="&#92;to ‸" title="Tends to" aria-label="Insert Tends to">→</button><button type="button" class="mk" data-ins="^&#92;circ‸" title="Degrees" aria-label="Insert Degrees">°</button><button type="button" class="mk" data-ins="&#92;mathbf{‸}" title="Vector" aria-label="Insert Vector">v⃗</button><button type="button" class="mk" data-ins="&#92;partial ‸" title="Partial" aria-label="Insert Partial">∂</button><button type="button" class="mk" data-ins="&#92;int_{‸}^{} " title="Integral" aria-label="Insert Integral">∫</button><button type="button" class="mk" data-ins="&#92;sum_{‸}^{} " title="Sum" aria-label="Insert Sum">Σ</button><button type="button" class="mk" data-ins="&#92;alpha‸" title="alpha" aria-label="Insert alpha">α</button><button type="button" class="mk" data-ins="&#92;beta‸" title="beta" aria-label="Insert beta">β</button><button type="button" class="mk" data-ins="&#92;gamma‸" title="gamma" aria-label="Insert gamma">γ</button><button type="button" class="mk" data-ins="&#92;theta‸" title="theta" aria-label="Insert theta">θ</button><button type="button" class="mk" data-ins="&#92;lambda‸" title="lambda" aria-label="Insert lambda">λ</button><button type="button" class="mk" data-ins="&#92;mu‸" title="mu" aria-label="Insert mu">μ</button><button type="button" class="mk" data-ins="&#92;pi‸" title="pi" aria-label="Insert pi">π</button><button type="button" class="mk" data-ins="&#92;sigma‸" title="sigma" aria-label="Insert sigma">σ</button><button type="button" class="mk" data-ins="&#92;omega‸" title="omega" aria-label="Insert omega">ω</button><button type="button" class="mk" data-ins="&#92;Delta ‸" title="Delta" aria-label="Insert Delta">Δ</button><button type="button" class="mk" data-ins="&#92;Omega‸" title="Omega" aria-label="Insert Omega">Ω</button><button type="button" class="mk mkw" data-out="1" title="Continue with normal text" aria-label="Step out of the maths and continue with normal text">Text →</button><button type="button" class="mk mkw" data-wrap="1" title="Show as its own line" aria-label="Put the selection on its own maths line">Maths line</button></div><textarea id="nBody" class="nbin" rows="12" placeholder="Observations, working and conclusions. Maths: $F=ma$ or $$\\frac{d^2x}{dt^2}=-\\omega^2x$$" aria-label="Note text">${esc(n.body)}</textarea>
      <div class="panel"><div class="code" style="margin-bottom:6px">PREVIEW</div><div id="nPrev" class="nbprev"></div></div>
      <div class="panel"><div class="code" style="margin-bottom:6px">LINKED EXPERIMENTS</div><div id="nExps"></div>
        <div class="row" style="margin-top:8px;gap:6px"><select id="nAdd" class="nbin" style="flex:1"><option value="">Link a saved experiment…</option>${exps.map(e => `<option value="${e.id}">${esc(NAMES[e.sim] || e.sim)} · ${when(e.createdAt)}</option>`).join('')}</select></div></div>
      <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn g sm" id="bTutor">Ask tutor about this note</button><button class="btn g sm" id="bTxt">Download as text</button><button class="btn g sm" id="bDel">Delete note</button><span class="small muted" id="nSaved"></span></div>
    </div>
    <div class="panel nbcalc"><div class="code">CALCULATOR</div>
      <input id="cIn" class="nbin mono" placeholder="e.g. T = 2*pi*sqrt(0.8/g)" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Calculation">
      <div class="row" style="gap:6px;margin:6px 0"><button class="btn sm" id="cGo">=</button><button class="btn g sm" id="cIns">Insert last into note</button></div>
      <div id="cOut" class="small"></div>
      <details class="fold" style="margin-top:8px"><summary>CONSTANTS AND FUNCTIONS</summary><div class="body small">${Object.entries(PHYS).map(([k, [v, u, d]]) => `<div><b class="mono">${k}</b> = ${fmt(v, 10)} ${esc(u)} <span class="muted">${d}</span></div>`).join('')}<div style="margin-top:6px"><b class="mono">pi</b>, <b class="mono">e</b> · sin cos tan asin acos atan sinh cosh exp ln log sqrt abs · angles in radians · <b class="mono">ans</b> is the last result · <b class="mono">x = …</b> stores a value</div></div></details>
    </div></div>`;
  const prev = () => { $('#nPrev', root).innerHTML = rich($('#nBody', root).value || '').replace(/\n/g, '<br>') || '<span class="muted">Nothing written yet.</span>'; };
  const showExps = () => {
    $('#nExps', root).innerHTML = (n.exps || []).map(eid => { const e = exps.find(x => x.id === eid); return e ? `<div class="row nbexp">${e.thumb ? `<img src="${e.thumb}" alt="">` : ''}<div style="flex:1"><div class="small">${esc(NAMES[e.sim] || e.sim)} · ${when(e.createdAt)}</div><div class="code">${esc(keyParams(e))}</div></div><a class="btn g sm" href="#/notebook/exp/${e.id}">View</a><button class="btn g sm" data-un="${e.id}">Unlink</button></div>` : ''; }).join('') || '<span class="small muted">None linked.</span>';
    root.querySelectorAll('[data-un]').forEach(b => b.onclick = () => { n.exps = n.exps.filter(x => x !== b.dataset.un); save(); showExps(); });
  };
  let t = 0; const save = () => { const ti = $('#nTitle', root), bo = $('#nBody', root); if (ti) n.title = ti.value; if (bo) n.body = bo.value; clearTimeout(t); t = setTimeout(async () => { n.updated = Date.now(); try { await store.put('notes', n); const sv = $('#nSaved', root); if (sv) sv.textContent = 'Saved ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); } catch (e) { toast('Could not save: ' + e.message); } }, 500); };
  // B2 maths keys: insert at the cursor; outside maths they add the $…$ markers automatically
  const ta = $('#nBody', root);
  root.querySelectorAll('.mk').forEach(k => k.onclick = () => {
    const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, sel = v.slice(a, b);
    if (k.dataset.out) { let j = v.indexOf('$', a); if (j < 0) { ta.focus(); return; } while (v[j] === '$') j++; const add = v[j] === ' ' ? 0 : 1; if (add) ta.value = v.slice(0, j) + ' ' + v.slice(j); ta.focus(); ta.setSelectionRange(j + 1, j + 1); prev(); save(); return; }
    let ins, caret;
    if (k.dataset.wrap) { ins = '\n$$' + (sel || '') + '$$\n'; caret = a + 3 + (sel ? sel.length : 0); }
    else { const inside = (v.slice(0, a).replace(/\\\$/g, '').split('$').length - 1) % 2 === 1, t = k.dataset.ins, i = t.indexOf('‸');
      const body = t.replace('‸', sel), join = !inside && a > 0 && v[a - 1] === '$' && v[a - 2] !== '$' && v[a - 2] !== '\\';
      if (join) { ta.value = v.slice(0, a - 1) + body + '$' + v.slice(b); const c = a - 1 + i + sel.length; ta.focus(); ta.setSelectionRange(c, c); prev(); save(); return; }
      ins = inside ? body : '$' + body + '$'; caret = a + (inside ? 0 : 1) + i + sel.length; }
    ta.value = v.slice(0, a) + ins + v.slice(b); ta.focus(); ta.setSelectionRange(caret, caret); prev(); save();
  });
  $('#nTitle', root).oninput = save; $('#nBody', root).oninput = () => { prev(); save(); };
  $('#nAdd', root).onchange = e => { const v = e.target.value; if (v && !(n.exps || []).includes(v)) { n.exps = [...(n.exps || []), v]; save(); showExps(); } e.target.value = ''; };
  $('#bDel', root).onclick = async () => { if (!confirmInline($('#bDel', root))) return; await store.del('notes', n.id); toast('Note deleted'); location.hash = '#/notebook'; };
  $('#bTxt', root).onclick = () => download(slug(n.title || 'note') + '.txt', new Blob([(n.title || 'Untitled note') + '\n\n' + ($('#nBody', root).value || '') + '\n'], { type: 'text/plain' }));
  $('#bTutor', root).onclick = () => openTutor({ course: 'Lab Notebook', topic: n.title || 'my notes', context: () => `My lab notebook entry “${n.title || 'Untitled'}”:\n${$('#nBody', root).value}\n` + (n.exps || []).map(eid => { const e = exps.find(x => x.id === eid); return e ? `\nLinked experiment: ${NAMES[e.sim] || e.sim}. Parameters: ${JSON.stringify(e.params)}. Results: ${JSON.stringify(e.result)}` : ''; }).join('') });
  const run = () => {
    const line = $('#cIn', root).value.trim(); if (!line) return;
    try { const r = calc(line, vars); hist.unshift({ line, v: r.value, text: r.text, note: r.note }); $('#cIn', root).value = ''; }
    catch (e) { hist.unshift({ line, err: e.message }); }
    hist = hist.slice(0, 12);
    $('#cOut', root).innerHTML = hist.map(h => `<div class="calcrow"><span class="mono">${esc(h.line)}</span>${h.err ? `<div class="bad">${esc(h.err)}</div>` : `<div class="mono" style="font-size:16px">= ${esc(fmt(h.v, 8))}</div>${h.note ? `<div class="small muted">${esc(h.note)}</div>` : ''}`}</div>`).join('');
  };
  $('#cGo', root).onclick = run; $('#cIn', root).onkeydown = e => { if (e.key === 'Enter') run(); };
  $('#cIns', root).onclick = () => { const h = hist.find(x => !x.err); if (!h) return toast('Calculate something first'); const b = $('#nBody', root); b.value += (b.value && !b.value.endsWith('\n') ? '\n' : '') + h.text + '\n'; prev(); save(); };
  prev(); showExps();
  return () => { if (t) { clearTimeout(t); n.updated = Date.now(); store.put('notes', n).catch(() => {}); } };
}
function confirmInline(btn) { if (btn.dataset.sure) return true; btn.dataset.sure = '1'; btn.textContent = 'Tap again to delete'; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.sure; btn.textContent = btn.id === 'bDel' && btn.closest('.nb') ? 'Delete note' : 'Delete'; } }, 3000); return false; }

// ---------------- Experiments ----------------
async function expList(root) {
  const exps = (await store.all('experiments').catch(() => [])).sort((a, b) => b.createdAt - a.createdAt);
  root.innerHTML = tabs('experiments') + `<p class="small muted">Saved from the Save button on any simulation. Tick two to compare them.</p>
    <div class="row" style="gap:6px;margin-bottom:10px"><button class="btn sm" id="bCmp" disabled>Compare selected</button><span class="small muted" id="nSel">0 selected</span></div>
    <div class="grid">${exps.length ? exps.map(e => `<div class="panel row nbexp"><label style="min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center"><input type="checkbox" data-pick="${e.id}" aria-label="Select for compare"></label>${e.thumb ? `<img src="${e.thumb}" alt="">` : ''}<div style="flex:1;min-width:0"><div class="small">${esc(NAMES[e.sim] || e.sim)} · ${when(e.createdAt)}</div><div class="code" style="overflow-wrap:anywhere">${esc(keyParams(e))}</div><div class="small muted">${(e.graphs || []).length} graph${(e.graphs || []).length === 1 ? '' : 's'} stored</div></div><a class="btn g sm" href="#/notebook/exp/${e.id}">Details</a></div>`).join('') : '<p class="muted">No saved experiments yet. Open any simulation in the Lab and press the save button.</p>'}</div>`;
  const pick = [];
  root.querySelectorAll('[data-pick]').forEach(c => c.onchange = () => {
    const id = c.dataset.pick; if (c.checked) pick.push(id); else pick.splice(pick.indexOf(id), 1);
    while (pick.length > 2) { const old = pick.shift(); const o = root.querySelector(`[data-pick="${old}"]`); if (o) o.checked = false; }
    $('#nSel', root).textContent = pick.length + ' selected'; $('#bCmp', root).disabled = pick.length !== 2;
  });
  $('#bCmp', root).onclick = () => { location.hash = `#/notebook/compare/${pick[0]}/${pick[1]}`; };
}

async function expDetail(root, id) {
  const e = await store.get('experiments', id).catch(() => null);
  if (!e) { root.innerHTML = tabs('experiments') + '<p class="muted">This experiment was not found.</p>'; return; }
  const name = NAMES[e.sim] || e.sim, notes = (await store.all('notes').catch(() => [])).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const rows = part => compareRows(e, e, part).map(r => `<tr><td class="mono">${esc(r.key)}</td><td>${val(r.a)}</td></tr>`).join('');
  root.innerHTML = tabs('experiments') + `<div class="code">${esc(name.toUpperCase())} · ${when(e.createdAt)}</div><h2 style="font:500 22px var(--sans);margin:4px 0 12px">Saved experiment</h2>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:12px"><a class="btn sm" href="#/lab/${e.sim}/${e.id}">Open in Lab with these settings</a><a class="btn g sm" href="#/notebook/compare/${e.id}">Compare with…</a><button class="btn g sm" id="bCsvAll">CSV of all graphs</button><select id="toNote" class="nbin" style="max-width:240px"><option value="">Add to a note…</option><option value="new">New note</option>${notes.map(n => `<option value="${n.id}">${esc(n.title || 'Untitled note')}</option>`).join('')}</select><button class="btn g sm" id="bDelE">Delete</button></div>
    <div class="nbtwo">${e.thumb ? `<img class="nbthumb" src="${e.thumb}" alt="Simulation at the moment it was saved">` : ''}
      <div class="grid"><div class="panel"><div class="code">PARAMETERS</div><table class="nbt">${rows('params') || '<tr><td class="muted">None</td></tr>'}</table></div>
      <div class="panel"><div class="code">RESULTS</div><table class="nbt">${rows('result') || '<tr><td class="muted">This simulation saves no summary results; see the graphs.</td></tr>'}</table></div></div></div>
    <div class="h2">GRAPHS</div><div class="grid" id="gs">${(e.graphs || []).map((g, i) => `<div class="panel"><div class="graph" style="height:auto"><canvas data-g="${i}"></canvas></div><div class="row" style="gap:6px;margin-top:6px"><button class="btn g sm" data-png="${i}">Download PNG</button><button class="btn g sm" data-csv="${i}">Download CSV</button></div></div>`).join('') || '<p class="small muted">No graph data was stored with this experiment. Experiments saved before Milestone 4 have parameters and results only.</p>'}</div>`;
  const draw = () => root.querySelectorAll('[data-g]').forEach(c => { sizeCanvas(c); drawGraph(c, [{ g: e.graphs[+c.dataset.g] }]); });
  draw(); const ro = new ResizeObserver(() => draw()); ro.observe($('#gs', root));
  const meta = [['K-Lab experiment', name], ['saved', new Date(e.createdAt).toISOString()], ['parameters', JSON.stringify(e.params)]];
  root.querySelectorAll('[data-png]').forEach(b => b.onclick = () => exportPNG(e.graphs[+b.dataset.png], name));
  root.querySelectorAll('[data-csv]').forEach(b => b.onclick = () => { const g = e.graphs[+b.dataset.csv]; download(slug(name) + '-' + slug(g.title) + '.csv', new Blob([toCSV(g, meta)], { type: 'text/csv' })); });
  $('#bCsvAll', root).onclick = () => { if (!(e.graphs || []).length) return toast('No graph data stored'); download(slug(name) + '-all-graphs.csv', new Blob([e.graphs.map(g => toCSV(g, [...meta, ['graph', g.title]])).join('\n')], { type: 'text/csv' })); };
  $('#toNote', root).onchange = async ev => {
    const v = ev.target.value; if (!v) return;
    const n = v === 'new' ? { id: 'note-' + Date.now(), title: name + ' — ' + when(e.createdAt), body: '', created: Date.now(), exps: [] } : await store.get('notes', v);
    n.exps = [...new Set([...(n.exps || []), e.id])]; n.updated = Date.now(); await store.put('notes', n); location.hash = '#/notebook/note/' + n.id;
  };
  $('#bDelE', root).onclick = async ev => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; return; } await store.del('experiments', e.id); toast('Experiment deleted'); location.hash = '#/notebook/experiments'; };
  return () => ro.disconnect();
}

// ---------------- Compare ----------------
async function getExp(id) { if (id === 'live') { try { return JSON.parse(sessionStorage.getItem('klab.live')); } catch (e) { return null; } } return store.get('experiments', id).catch(() => null); }

async function compare(root, a, b) {
  const exps = (await store.all('experiments').catch(() => [])).sort((x, y) => y.createdAt - x.createdAt);
  const A = a ? await getExp(a) : null, B = b ? await getExp(b) : null;
  const label = (e, id) => (id === 'live' ? 'Live now' : when(e.createdAt));
  if (!A || !B) {
    const pickFor = A ? exps.filter(e => e.id !== a) : exps, sameSim = A ? pickFor.filter(e => e.sim === A.sim) : [], others = A ? pickFor.filter(e => e.sim !== A.sim) : pickFor;
    const item = e => `<a class="panel row nbexp" href="#/notebook/compare/${A ? a + '/' + e.id : e.id}" style="text-decoration:none;color:inherit">${e.thumb ? `<img src="${e.thumb}" alt="">` : ''}<div style="flex:1;min-width:0"><div class="small">${esc(NAMES[e.sim] || e.sim)} · ${when(e.createdAt)}</div><div class="code" style="overflow-wrap:anywhere">${esc(keyParams(e))}</div></div></a>`;
    root.innerHTML = tabs('compare') + (A ? `<p class="small">First: <b>${esc(NAMES[A.sim] || A.sim)}</b> · ${label(A, a)}. Choose the second experiment.</p>` : `<p class="small muted">Choose the first experiment. To compare what is on a simulation right now, press the compare button on that simulation.</p>`) +
      (sameSim.length ? `<div class="h2">SAME SIMULATION</div><div class="grid">${sameSim.map(item).join('')}</div>` : '') + (others.length ? `<div class="h2">${A ? 'OTHER SIMULATIONS' : 'SAVED EXPERIMENTS'}</div><div class="grid">${others.map(item).join('')}</div>` : '') + (!pickFor.length ? '<p class="muted">Nothing saved yet to compare with. Save an experiment from any simulation first.</p>' : '');
    return;
  }
  const head = `<tr><th></th><th style="color:${A_COL}">A</th><th style="color:${B_COL}">B</th><th>B − A</th></tr>`;
  const rows = part => compareRows(A, B, part).map(r => `<tr class="${r.same ? 'muted' : ''}"><td class="mono">${esc(r.key)}</td><td>${val(r.a)}</td><td>${val(r.b)}</td><td>${r.diff == null ? (r.same ? '' : 'differs') : r.diff === 0 ? '0' : fmt(r.diff, 4) + (r.rel != null ? ` <span class="muted">(${r.rel > 0 ? '+' : ''}${fmt(r.rel * 100, 3)}%)</span>` : '')}</td></tr>`).join('');
  const pairs = pairGraphs(A, B);
  root.innerHTML = tabs('compare') + `<div class="grid nbcmphead">
      <div class="panel" style="border-left:3px solid ${A_COL}"><div class="code">A · ${esc((NAMES[A.sim] || A.sim).toUpperCase())}</div><div class="small">${label(A, a)}</div></div>
      <div class="panel" style="border-left:3px solid ${B_COL}"><div class="code">B · ${esc((NAMES[B.sim] || B.sim).toUpperCase())}</div><div class="small">${label(B, b)}</div></div></div>
    ${A.sim !== B.sim ? '<p class="small" style="color:var(--amber)">These come from different simulations, so only matching names line up.</p>' : ''}
    <div class="panel" style="overflow-x:auto"><div class="code">PARAMETERS</div><table class="nbt">${head}${rows('params')}</table><div class="code" style="margin-top:10px">RESULTS</div><table class="nbt">${head}${rows('result') || '<tr><td colspan="4" class="muted">No summary results stored.</td></tr>'}</table></div>
    <div class="row" style="justify-content:space-between;margin-top:14px"><div class="h2" style="margin:0">GRAPHS</div><span class="small muted" id="mode"></span></div><div id="gs"></div>
    <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap"><a class="btn g sm" href="#/notebook/compare/${b}/${a}">Swap A and B</a><a class="btn g sm" href="#/notebook/compare">New comparison</a><button class="btn g sm" id="bTutor">Ask tutor to explain the difference</button></div>`;
  const wide = window.matchMedia('(min-width: 900px)');
  const draw = () => {
    const side = wide.matches; $('#mode', root).textContent = side ? 'Side by side · same axes' : 'Overlaid · A blue, B amber';
    $('#gs', root).innerHTML = pairs.length ? pairs.map((p, i) => side
      ? `<div class="nbside"><div class="panel">${p.a ? `<canvas data-a="${i}"></canvas>` : '<p class="small muted">A has no such graph.</p>'}</div><div class="panel">${p.b ? `<canvas data-b="${i}"></canvas>` : '<p class="small muted">B has no such graph.</p>'}</div></div>`
      : `<div class="panel" style="margin-bottom:10px"><canvas data-o="${i}"></canvas></div>`).join('') : '<p class="small muted">No graph data stored for these experiments.</p>';
    // Side by side: both graphs share the same axes, so a difference in height or reach is a real difference.
    const span = p => { const S = [p.a, p.b].filter(Boolean).flatMap(g => g.series), xs = S.flatMap(s => s.x), ys = S.flatMap(s => s.y); let lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo || Math.abs(hi) || 1) * 0.08; return { xr: [Math.min(...xs), Math.max(...xs)], yr: [lo - pad, hi + pad] }; };
    root.querySelectorAll('[data-a]').forEach(c => { sizeCanvas(c); const p = pairs[+c.dataset.a]; drawGraph(c, [{ g: p.a }], span(p)); });
    root.querySelectorAll('[data-b]').forEach(c => { sizeCanvas(c); const p = pairs[+c.dataset.b]; drawGraph(c, [{ g: p.b }], span(p)); });
    root.querySelectorAll('[data-o]').forEach(c => { sizeCanvas(c, 240); const p = pairs[+c.dataset.o]; const S = drawGraph(c, [{ g: p.a, color: A_COL, tag: 'A' }, { g: p.b, color: B_COL, tag: 'B' }]);
      c.insertAdjacentHTML('afterend', `<div class="nbleg">${S.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`); });
  };
  draw(); wide.addEventListener('change', draw); const ro = new ResizeObserver(() => { if (!wide.matches) draw(); }); ro.observe($('#gs', root));
  $('#bTutor', root).onclick = () => openTutor({ course: 'Lab Notebook', topic: 'comparing two experiments', context: () => `I ran ${NAMES[A.sim] || A.sim} twice.\nA: parameters ${JSON.stringify(A.params)}, results ${JSON.stringify(A.result)}.\nB: parameters ${JSON.stringify(B.params)}, results ${JSON.stringify(B.result)}.\nHelp me understand why the results differ.` });
  return () => { wide.removeEventListener('change', draw); ro.disconnect(); };
}

// ---------------- Insights ----------------
async function insightsView(root) {
  root.innerHTML = tabs('insights') + '<p class="muted">Working it out…</p>';
  const problems = {};
  for (const c of ['phy111', 'phy112', 'mat281', 'mat256', 'mat248']) { try { const r = await fetch(`src/data/${c}.json`); if (r.ok) for (const p of await r.json()) problems[p.id] = { course: p.course, topic: p.topic, title: p.title }; } catch (e) { } }
  const [progress, experiments, notes] = await Promise.all(['progress', 'experiments', 'notes'].map(s => store.all(s).catch(() => [])));
  const I = insights({ progress, problems, experiments, notes, simNames: NAMES }), T = I.totals;
  const stat = (k, v) => `<div class="ro"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  root.innerHTML = tabs('insights') + `<p class="small muted">Worked out on this device from your own activity. Nothing is sent anywhere.</p>
    <div class="readouts" style="margin-bottom:14px">${stat('Problems attempted', T.attempted)}${stat('Solved', T.solved)}${stat('Wrong answers', T.wrong)}${stat('Hints used', T.hints)}${stat('Simulations explored', T.simsExplored)}${stat('Saved experiments', T.experiments)}${stat('Notes', T.notes)}${stat('Solutions revealed', T.revealed)}</div>
    <div class="h2">WHAT TO REVISE NEXT</div><div class="grid">${I.revise.length ? I.revise.map(r => `<div class="panel"><div class="code">${esc(r.course)}</div><div style="font:500 17px var(--sans);margin:2px 0">${esc(r.topic)}</div><div class="small muted">${esc(r.why)}</div><div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${r.retry.map(id => `<a class="btn g sm" href="#/study/p/${id}">Try ${esc(id)} again</a>`).join('')}<a class="btn g sm" href="#/study/formulas">Formula Explorer</a></div></div>`).join('') : '<p class="small muted">Nothing flagged yet. Suggestions appear once you have attempted some problems: topics with wrong answers, hints or revealed solutions come first.</p>'}</div>
    <div class="h2">TOPICS</div>${I.topics.length ? `<div class="panel" style="overflow-x:auto"><table class="nbt"><tr><th>Topic</th><th>Tried</th><th>Solved</th><th>Wrong</th><th>Hints</th></tr>${I.topics.map(t => `<tr><td><span class="code">${esc(t.course)}</span> ${esc(t.topic)}</td><td>${t.attempted}</td><td>${t.solved}</td><td>${t.wrong}</td><td>${t.hints}</td></tr>`).join('')}</table></div>` : '<p class="small muted">No problems attempted yet.</p>'}
    <div class="h2">SIMULATIONS EXPLORED</div>${I.explored.length ? `<div class="panel"><table class="nbt"><tr><th>Simulation</th><th>Visits</th><th>Saved</th><th>Last opened</th></tr>${I.explored.map(s => `<tr><td>${esc(s.name)}</td><td>${s.visits}</td><td>${I.perSim[s.id] || 0}</td><td class="small">${s.last ? when(s.last) : '—'}</td></tr>`).join('')}</table></div>` : '<p class="small muted">None yet. Visits are counted from this milestone onwards.</p>'}`;
}

export function mount(root, parts, names) {
  NAMES = { ...(names || {}), sky: 'Tonight’s sky', 'game-slingshot': 'Slingshot (game)', 'game-photon': 'Photon (game)' };
  let cleanup = null;
  const [a, b, c] = parts;
  const go = a === 'note' ? noteEditor(root, b) : a === 'experiments' ? expList(root) : a === 'exp' ? expDetail(root, b) : a === 'compare' ? compare(root, b, c) : a === 'insights' ? insightsView(root) : notesHome(root);
  go.then(f => { cleanup = f; }).catch(e => { root.innerHTML = tabs('') + `<p class="bad">${esc(e.message)}</p>`; });
  return () => { if (cleanup) cleanup(); };
}
