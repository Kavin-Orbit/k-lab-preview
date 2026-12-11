// EXP-02 Uncertainty calculator: standard propagation formula with exact derivatives, Monte Carlo cross-check, significant figures.
import { parse, evaluate } from '../engine/expr.js';
import { propagate, propagateMC, roundMeasurement, gaussian } from '../engine/stats.js';
import { $, esc, tex, toast, fitCanvas } from '../ui/util.js';
import { openTutor } from '../ui/tutor-sheet.js';
import * as store from '../store.js';

const PRESETS = [
  { label: 'g from a pendulum', f: '4*pi^2*L/T^2', unit: 'm/s²', v: { L: ['0.850', '0.005', 'm'], T: ['1.850', '0.010', 's'] } },
  { label: 'Spring period', f: '2*pi*sqrt(m/k)', unit: 's', v: { m: ['0.250', '0.002', 'kg'], k: ['12.0', '0.3', 'N/m'] } },
  { label: 'Resistance R = V/I', f: 'V/I', unit: 'Ω', v: { V: ['4.52', '0.05', 'V'], I: ['0.215', '0.003', 'A'] } },
  { label: 'Kinetic energy', f: '0.5*m*v^2', unit: 'J', v: { m: ['1.20', '0.01', 'kg'], v: ['3.40', '0.05', 'm/s'] } },
  { label: 'Density of a cylinder', f: 'M/(pi*(d/2)^2*h)', unit: 'kg/m³', v: { M: ['0.1523', '0.0005', 'kg'], d: ['0.0254', '0.0001', 'm'], h: ['0.0381', '0.0002', 'm'] } }];
const num = s => Number(String(s).trim().replace(/−/g, '-').replace(',', '.'));

export function mount(root, saved) {
  const S = saved && saved.f ? JSON.parse(JSON.stringify(saved)) : { f: PRESETS[0].f, unit: PRESETS[0].unit, v: JSON.parse(JSON.stringify(PRESETS[0].v)) };
  let res = null, mc = null;
  root.innerHTML = `<div class="top"><div><div class="code">EXP-02 · PHY121 / PHY122 LABS</div><h1 class="h1">Uncertainty calculator</h1></div><button class="btn g sm" id="bTutor">Ask tutor</button></div>
  <div class="tool two"><div class="grid">
    <div class="panel"><div class="code" style="margin-bottom:8px">EXAMPLES</div><div class="row" style="gap:6px;flex-wrap:wrap">${PRESETS.map((p, i) => `<button class="btn g sm" data-p="${i}">${p.label}</button>`).join('')}</div>
      <div class="code" style="margin:14px 0 8px">FORMULA (use any letters as quantities; pi, sqrt, sin, cos, tan, exp, ln, log are built in)</div>
      <div class="row" style="gap:8px"><input class="field" id="f" style="flex:3" aria-label="Formula"><input class="field" id="unit" style="flex:1" placeholder="unit" aria-label="Result unit"></div>
      <div id="preview" style="margin-top:8px"></div><div id="ferr" class="note" style="display:none;margin-top:8px"></div></div>
    <div class="panel"><div class="code" style="margin-bottom:6px">MEASURED QUANTITIES</div><table class="dtab" id="tab"></table>
      <div class="small muted">Inputs are treated as independent. Enter each uncertainty as one standard deviation.</div><button class="btn g sm" id="bSave" style="margin-top:10px">Save</button></div>
  </div><div class="grid"><div class="panel" id="out"></div><div class="plotbox"><canvas id="cv" class="small" style="height:190px"></canvas></div><div class="panel" id="mcout"></div></div></div>`;
  const fIn = $('#f', root), uIn = $('#unit', root), tab = $('#tab', root), out = $('#out', root), mco = $('#mcout', root), cv = $('#cv', root), F = fitCanvas(cv, () => drawHist());
  fIn.value = S.f; uIn.value = S.unit || '';
  fIn.oninput = () => { S.f = fIn.value; build(); }; uIn.oninput = () => { S.unit = uIn.value; calc(); };
  root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = PRESETS[+b.dataset.p]; S.f = p.f; S.unit = p.unit; S.v = JSON.parse(JSON.stringify(p.v)); fIn.value = S.f; uIn.value = S.unit; build(); });
  let comp = null;
  function build() {
    const e = $('#ferr', root); try { comp = parse(S.f); e.style.display = 'none'; } catch (err) { comp = null; e.style.display = ''; e.textContent = err.message; $('#preview', root).innerHTML = ''; tab.innerHTML = ''; out.innerHTML = ''; return; }
    $('#preview', root).innerHTML = tex(toTex(S.f));
    comp.vars.forEach(v => { if (!S.v[v]) S.v[v] = ['', '', '']; });
    tab.innerHTML = '<thead><tr><th>Quantity</th><th>Value</th><th>± σ</th><th>Unit</th></tr></thead><tbody>' + comp.vars.map(v => `<tr><td style="font:500 15px var(--mono);color:var(--tx);width:auto;text-align:left">${esc(v)}</td>${S.v[v].map((x, j) => `<td><input class="field" ${j < 2 ? 'inputmode="decimal"' : ''} data-v="${esc(v)}" data-c="${j}" value="${esc(x)}"></td>`).join('')}</tr>`).join('') + '</tbody>';
    tab.querySelectorAll('input').forEach(i => i.oninput = () => { S.v[i.dataset.v][+i.dataset.c] = i.value; calc(); });
    calc();
  }
  function calc() {
    mc = null; mco.innerHTML = `<button class="btn g sm" id="bMC">Cross-check with Monte Carlo (100,000 samples)</button>`; $('#bMC', root).onclick = runMC; drawHist();
    if (!comp) return; const inp = {}; for (const v of comp.vars) { const a = num(S.v[v][0]), s = num(S.v[v][1]); if (!Number.isFinite(a) || !Number.isFinite(s) || s < 0) { out.innerHTML = `<div class="note">Enter a value and an uncertainty for ${esc(v)}.</div>`; res = null; return; } inp[v] = { value: a, sigma: s }; }
    try { res = propagate(comp, inp); res.inp = inp; } catch (e) { out.innerHTML = `<div class="note">${esc(e.message)}</div>`; res = null; return; }
    if (!Number.isFinite(res.value) || !Number.isFinite(res.sigma)) { out.innerHTML = '<div class="note">The formula cannot be evaluated at these values (e.g. division by zero or square root of a negative number).</div>'; res = null; return; }
    const r = roundMeasurement(res.value, res.sigma), u = S.unit ? ' ' + esc(S.unit) : '', rel = Math.abs(res.sigma / res.value) * 100;
    out.innerHTML = `<div class="code">RESULT</div><div class="res" style="font-size:22px;margin:4px 0"><b>${r.text}</b>${u}</div>
      <div class="small muted">Unrounded: ${res.value.toPrecision(8)} ± ${res.sigma.toPrecision(4)} · relative uncertainty ${rel.toFixed(2)}%</div>
      <div class="note" style="margin-top:10px">Significant figures: round the uncertainty to 1 significant figure (2 if it starts with a 1), then round the value to the same decimal place. Here σ = ${res.sigma.toPrecision(3)} → ${r.sigma.toFixed(r.decimals ?? 0)}, so the value is quoted to ${r.decimals} decimal place${r.decimals === 1 ? '' : 's'}.</div>
      ${tex(String.raw`\sigma_f=\sqrt{\sum_i\left(\frac{\partial f}{\partial x_i}\,\sigma_i\right)^{2}}`)}
      <div class="code" style="margin:6px 0">WHERE THE UNCERTAINTY COMES FROM</div>
      ${res.contrib.map(c => `<div class="row" style="gap:10px;margin:6px 0"><div style="width:52px;font:500 14px var(--mono)">${esc(c.name)}</div><div style="flex:1;background:var(--s2);border-radius:4px"><div class="bar" style="width:${(c.share * 100).toFixed(1)}%"></div></div><div style="width:64px;text-align:right;font:13px var(--mono)">${(c.share * 100).toFixed(1)}%</div></div><div class="small muted" style="margin:-2px 0 6px 62px">∂f/∂${esc(c.name)} = ${c.partial.toPrecision(4)}</div>`).join('')}
      <div class="small muted">To improve the result, measure the quantity with the largest share more precisely.</div>`;
  }
  function runMC() { if (!res) return; mc = propagateMC(comp, res.inp, 100000); const g = gaussian(7), vals = new Float64Array(20000), v = {}; for (let k = 0; k < vals.length; k++) { for (const n of comp.vars) v[n] = res.inp[n].value + res.inp[n].sigma * g(); vals[k] = evaluate(comp, v); } mc.hist = vals;
    const d = Math.abs(mc.sigma - res.sigma) / mc.sigma * 100;
    mco.innerHTML = `<div class="code">MONTE CARLO CROSS-CHECK</div><div class="res">σ (Monte Carlo) = ${mc.sigma.toPrecision(4)} · σ (formula) = ${res.sigma.toPrecision(4)}</div><div class="small ${d < 2 ? '' : 'muted'}" style="color:${d < 2 ? 'var(--green)' : 'var(--amber)'}">Difference ${d.toFixed(2)}% — ${d < 2 ? 'the standard formula is reliable here.' : 'large uncertainties make the result non-linear; quote the Monte Carlo value.'}</div>`; drawHist(); }
  function drawHist() {
    const { w, h, dpr } = F.get(), c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.font = '11px PlexMono, monospace'; c.fillStyle = '#C4C9D2';
    if (!mc || !mc.hist) { c.fillText('Run the Monte Carlo cross-check to see the spread of results', 8, 16); return; }
    const v = Array.from(mc.hist).filter(Number.isFinite), lo = mc.mean - 4 * mc.sigma, hi = mc.mean + 4 * mc.sigma, nb = 60, bins = new Array(nb).fill(0); v.forEach(x => { const k = Math.floor((x - lo) / (hi - lo) * nb); if (k >= 0 && k < nb) bins[k]++; });
    const mx = Math.max(...bins), bw = (w - 20) / nb; c.fillStyle = 'rgba(90,169,255,.55)'; bins.forEach((b, k) => c.fillRect(10 + k * bw, h - 22 - b / mx * (h - 50), bw - 1, b / mx * (h - 50)));
    c.strokeStyle = '#FFB454'; c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k <= 200; k++) { const x = lo + (hi - lo) * k / 200, z = (x - res.value) / res.sigma, y = Math.exp(-z * z / 2); const X = 10 + (x - lo) / (hi - lo) * (w - 20), Y = h - 22 - y * (h - 50) * (v.length / nb * (hi - lo) / (res.sigma * Math.sqrt(2 * Math.PI))) / mx; k ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke();
    c.fillStyle = '#C4C9D2'; c.fillText('Monte Carlo (blue) vs formula (amber)', 8, 16); c.fillStyle = '#8B93A0'; c.textAlign = 'center'; [-2, 0, 2].forEach(k => c.fillText((mc.mean + k * mc.sigma).toPrecision(4), 10 + (k + 4) / 8 * (w - 20), h - 6)); c.textAlign = 'left';
  }
  $('#bSave', root).onclick = async () => { try { await store.put('experiments', { id: 'uncert-' + Date.now(), sim: 'uncert', createdAt: Date.now(), params: JSON.parse(JSON.stringify(S)), result: res ? { value: res.value, sigma: res.sigma } : null }); toast('Saved to Lab → Saved experiments'); } catch (e) { toast('Could not save: ' + e.message); } };
  $('#bTutor', root).onclick = () => openTutor({ course: 'PHY121 Laboratory Physics', topic: 'propagating measurement uncertainties', context: () => [['Formula', S.f + (S.unit ? ` (result in ${S.unit})` : '')], ['Inputs', comp ? comp.vars.map(v => `${v} = ${S.v[v][0]} ± ${S.v[v][1]} ${S.v[v][2] || ''}`).join('; ') : '—'], ['Result', res ? `${res.value.toPrecision(6)} ± ${res.sigma.toPrecision(3)}` : '—']] });
  build();
  return () => F.stop();
}
function toTex(f) { return f.replace(/\*\*/g, '^').replace(/\bpi\b/g, '\\pi ').replace(/sqrt\(([^()]*)\)/g, '\\sqrt{$1}').replace(/\*/g, '\\,').replace(/\^(\w+|\([^()]*\))/g, (m, e) => `^{${e.replace(/^\(|\)$/g, '')}}`); }
