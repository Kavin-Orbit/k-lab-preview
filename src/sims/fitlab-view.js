// EXP-01 Data and curve fitting (Experimental Physics): measurement table, weighted least-squares fits, residuals, theory vs data.
import { fit, MODELS, chi2Theory } from '../engine/fitting.js';
import { parse, evaluate } from '../engine/expr.js';
import { roundMeasurement } from '../engine/stats.js';
import { $, esc, tex, toast, fitCanvas } from '../ui/util.js';
import { openTutor } from '../ui/tutor-sheet.js';
import * as store from '../store.js';

const SAMPLES = {
  pendulum: { label: 'Sample: pendulum period vs length', xn: 'L', xu: 'm', yn: 'T', yu: 's', model: 'power', theory: '2*pi*sqrt(x/9.81)',
    rows: [[0.20, 0.905, 0.010], [0.35, 1.176, 0.010], [0.50, 1.422, 0.012], [0.65, 1.610, 0.012], [0.80, 1.815, 0.015], [0.95, 1.952, 0.015], [1.10, 2.088, 0.018]] },
  ohm: { label: 'Sample: voltage vs current (resistor)', xn: 'I', xu: 'A', yn: 'V', yu: 'V', model: 'linear', theory: '22*x',
    rows: [[0.05, 1.13, 0.05], [0.10, 2.15, 0.05], [0.15, 3.36, 0.06], [0.20, 4.37, 0.06], [0.25, 5.53, 0.07], [0.30, 6.51, 0.07]] },
  cooling: { label: 'Sample: capacitor discharge', xn: 't', xu: 's', yn: 'V', yu: 'V', model: 'exponential', theory: '',
    rows: [[0, 9.07, 0.10], [5, 6.03, 0.08], [10, 4.17, 0.06], [15, 2.74, 0.05], [20, 1.91, 0.04], [25, 1.31, 0.04], [30, 0.84, 0.03]] }
};
const num = s => { const t = String(s).trim().replace(/−/g, '-').replace(',', '.'); return t === '' ? NaN : Number(t); };

export function mount(root, saved) {
  const D = saved && saved.rows ? JSON.parse(JSON.stringify(saved)) : { xn: 'x', xu: '', yn: 'y', yu: '', model: 'linear', theory: '', rows: [['', '', ''], ['', '', ''], ['', '', ''], ['', '', '']] };
  let last = null;
  root.innerHTML = `<div class="top"><div><div class="code">EXP-01 · PHY121 / PHY122 LABS</div><h1 class="h1">Data & curve fitting</h1></div><button class="btn g sm" id="bTutor">Ask tutor</button></div>
  <div class="tool two">
    <div class="grid">
      <div class="panel"><div class="row" style="gap:8px;flex-wrap:wrap"><select class="field" id="sample" style="flex:1 1 220px"><option value="">Load sample data…</option>${Object.entries(SAMPLES).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join('')}</select>
        <button class="btn g sm" id="bPaste">Paste from spreadsheet</button><button class="btn g sm" id="bSave">Save</button><button class="btn g sm" id="bClear">Clear</button></div>
        <div class="row" style="gap:8px;margin-top:10px">${[['xn', 'x name'], ['xu', 'x unit'], ['yn', 'y name'], ['yu', 'y unit']].map(([k, l]) => `<label style="flex:1;min-width:0"><span class="code" style="font-size:10px">${l.toUpperCase()}</span><input class="field" id="${k}" placeholder="${l}"></label>`).join('')}</div>
        <table class="dtab" id="tab"></table><button class="btn g sm" id="bAdd" style="width:100%">+ Add row</button>
        <div class="small muted" style="margin-top:8px">σ is the uncertainty of each y value (one standard deviation). Fits weight each point by 1/σ².</div></div>
      <div class="panel"><textarea class="field" id="pasteBox" rows="4" placeholder="Paste columns x, y, σ (from Excel or Google Sheets, or typed with spaces or commas), then press Use pasted data" style="display:none;font-size:14px;margin-bottom:12px"></textarea><button class="btn sm" id="bUsePaste" style="display:none;margin-top:8px">Use pasted data</button>
        <div class="code" style="margin:0 0 8px">FIT</div><div class="row" style="gap:6px;flex-wrap:wrap" id="models">${Object.entries(MODELS).map(([k, m]) => `<button class="btn g sm" data-m="${k}">${m.label}</button>`).join('')}</div>
        <div class="code" style="margin:14px 0 8px">THEORY TO COMPARE (OPTIONAL) — formula in x</div><input class="field" id="theory" placeholder="e.g. 2*pi*sqrt(x/9.81)"></div>
    </div>
    <div class="grid">
      <div class="plotbox"><canvas id="cv"></canvas></div><div class="plotbox"><canvas id="cr" class="small"></canvas></div>
      <div class="panel" id="out"></div>
    </div>
  </div>`;
  const tab = $('#tab', root), out = $('#out', root);
  ['xn', 'xu', 'yn', 'yu', 'theory'].forEach(k => { const e = $('#' + k, root); e.value = D[k] || ''; e.oninput = () => { D[k] = e.value; renderHead(); run(); }; });
  function renderHead() { const h = tab.querySelector('thead'); if (h) h.innerHTML = `<tr><th></th><th>${esc(D.xn || 'x')}${D.xu ? ' (' + esc(D.xu) + ')' : ''}</th><th>${esc(D.yn || 'y')}${D.yu ? ' (' + esc(D.yu) + ')' : ''}</th><th>σ ${esc(D.yn || 'y')}</th><th></th></tr>`; }
  function renderTable() {
    tab.innerHTML = '<thead></thead><tbody>' + D.rows.map((r, i) => `<tr><td>${i + 1}</td>${r.map((v, j) => `<td><input class="field" inputmode="decimal" data-r="${i}" data-c="${j}" value="${esc(v)}" aria-label="row ${i + 1} column ${j + 1}"></td>`).join('')}<td><button class="x" data-del="${i}" aria-label="Delete row ${i + 1}">×</button></td></tr>`).join('') + '</tbody>';
    renderHead();
    tab.querySelectorAll('input').forEach(e => { e.oninput = () => { D.rows[+e.dataset.r][+e.dataset.c] = e.value; e.classList.toggle('bad', e.value.trim() !== '' && !Number.isFinite(num(e.value))); run(); };
      e.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); const r = +e.dataset.r, c = +e.dataset.c; let nx = tab.querySelector(`[data-r="${c === 2 ? r + 1 : r}"][data-c="${c === 2 ? 0 : c + 1}"]`); if (!nx) { D.rows.push(['', '', '']); renderTable(); nx = tab.querySelector(`[data-r="${r + 1}"][data-c="0"]`); } nx && nx.focus(); } }; });
    tab.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { D.rows.splice(+b.dataset.del, 1); if (!D.rows.length) D.rows.push(['', '', '']); renderTable(); run(); });
  }
  $('#bAdd', root).onclick = () => { D.rows.push(['', '', '']); renderTable(); tab.querySelector(`[data-r="${D.rows.length - 1}"][data-c="0"]`).focus(); };
  $('#bClear', root).onclick = () => { D.rows = [['', '', ''], ['', '', ''], ['', '', '']]; renderTable(); run(); };
  $('#sample', root).onchange = e => { const s = SAMPLES[e.target.value]; if (!s) return; Object.assign(D, JSON.parse(JSON.stringify(s))); D.rows = s.rows.map(r => r.map(String)); ['xn', 'xu', 'yn', 'yu', 'theory'].forEach(k => $('#' + k, root).value = D[k] || ''); renderTable(); run(); e.target.value = ''; };
  $('#bPaste', root).onclick = () => { const b = $('#pasteBox', root), u = $('#bUsePaste', root), on = b.style.display === 'none'; b.style.display = u.style.display = on ? '' : 'none'; if (on) b.focus(); };
  $('#bUsePaste', root).onclick = () => {
    const lines = $('#pasteBox', root).value.split(/\r?\n/).map(l => l.trim()).filter(Boolean), rows = [];
    for (const l of lines) { const c = l.split(/\t|;|,(?=\s*[-−\d.])|\s+/).filter(x => x !== ''); if (c.length >= 2 && c.slice(0, 2).every(v => Number.isFinite(num(v)))) rows.push([c[0], c[1], c[2] ?? '']); }
    if (!rows.length) return toast('No numeric rows found. Use columns x, y, σ.'); D.rows = rows; renderTable(); run(); toast(`${rows.length} rows added`); $('#bPaste', root).click();
  };
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { D.model = b.dataset.m; run(); });
  $('#bSave', root).onclick = async () => { try { await store.put('experiments', { id: 'fitlab-' + Date.now(), sim: 'fitlab', createdAt: Date.now(), params: JSON.parse(JSON.stringify(D)), result: last && last.fit ? { p: last.fit.p, err: last.fit.err, chi2: last.fit.chi2 } : null }); toast('Data saved to Lab → Saved experiments'); } catch (e) { toast('Could not save: ' + e.message); } };
  $('#bTutor', root).onclick = () => openTutor({ course: 'PHY121 Laboratory Physics', topic: 'fitting my measurements and interpreting the uncertainties', context: () => {
    const pts = data(); const c = [['Measured', `${D.yn || 'y'} (${D.yu}) against ${D.xn || 'x'} (${D.xu})`], ['Data (x, y, σ)', pts.x.map((x, i) => `(${x}, ${pts.y[i]}, ${pts.s[i]})`).join(' ')]];
    if (last && last.fit) { const f = last.fit, M = MODELS[f.model]; c.push(['Fit', `${M.eq}: ${M.params.map((p, i) => `${p} = ${f.p[i].toPrecision(5)} ± ${f.err[i].toPrecision(2)}`).join(', ')}`], ['χ²', `${f.chi2.toFixed(2)} for ${f.nu} degrees of freedom (p = ${f.pValue.toFixed(3)})`]); }
    if (D.theory) c.push(['Theory compared', D.theory]); return c; } });
  const data = () => { const x = [], y = [], s = []; D.rows.forEach(r => { const a = num(r[0]), b = num(r[1]), c = num(r[2]); if (Number.isFinite(a) && Number.isFinite(b)) { x.push(a); y.push(b); s.push(c); } }); return { x, y, s }; };
  const cv = $('#cv', root), cr = $('#cr', root), f1 = fitCanvas(cv, () => draw()), f2 = fitCanvas(cr, () => draw());
  function run() {
    root.querySelectorAll('[data-m]').forEach(b => b.className = 'btn sm ' + (b.dataset.m === D.model ? '' : 'g'));
    const d = data(); last = { d, fit: null, err: null, th: null };
    if (d.x.length >= 3) { try { last.fit = fit(D.model, d.x, d.y, d.s); } catch (e) { last.err = e.message; } } else last.err = 'Enter at least 3 rows with x, y and σ.';
    if (D.theory && d.x.length && d.s.every(v => v > 0)) { try { const c = parse(D.theory); if (c.vars.some(v => v !== 'x')) throw new Error('Use x as the only variable'); last.th = { fn: x => evaluate(c, { x }) }; last.th.res = chi2Theory(last.th.fn, d.x, d.y, d.s); } catch (e) { last.thErr = e.message; } }
    report(); draw();
  }
  function verdict(f) { if (f.pValue < 0.01) return ['warn', 'χ² is too large for this model: the points scatter more than their σ allow. Either the model is wrong, or the uncertainties are underestimated. Look at the residual plot for a pattern.'];
    if (f.pValue > 0.99) return ['warn', 'χ² is unusually small: the points agree better than their σ suggest. The uncertainties are probably overestimated.'];
    return ['ok', 'The model is consistent with the data within the stated uncertainties.']; }
  function report() {
    if (!last.fit) { out.innerHTML = `<div class="note">${esc(last.err || '')}</div>`; return; }
    const f = last.fit, M = MODELS[f.model], [cls, txt] = verdict(f);
    out.innerHTML = `<div class="code">${M.label.toUpperCase()} · ${esc(M.eq)}</div>${tex(M.eq.replace('·', '\\cdot ').replace('ⁿ', '^{n}').replace('e^(k·x)', 'e^{kx}'))}
      ${M.params.map((p, i) => { const r = roundMeasurement(f.p[i], f.err[i]); return `<div class="res">${p} = <b>${r.text}</b> <span class="muted small">(${f.p[i].toPrecision(6)} ± ${f.err[i].toPrecision(3)})</span></div>`; }).join('')}
      <div class="readouts" style="margin-top:10px"><div class="ro"><div class="k">χ²</div><div class="v">${f.chi2.toFixed(2)}</div></div><div class="ro"><div class="k">Degrees of freedom ν</div><div class="v">${f.nu}</div></div><div class="ro"><div class="k">χ²/ν</div><div class="v">${f.redChi2.toFixed(2)}</div></div><div class="ro ${cls}"><div class="k">p-value</div><div class="v">${f.pValue.toFixed(3)}</div></div></div>
      <div class="note" style="margin-top:10px">${txt}</div>
      ${f.model === 'power' && D.theory.includes('sqrt') ? `<div class="small muted" style="margin-top:8px">For a pendulum, theory predicts n = 0.5 and A = 2π/√g. From this fit: g = ${(4 * Math.PI ** 2 / f.p[0] ** 2).toFixed(3)} m/s² (if n is close to 0.5).</div>` : ''}
      ${last.th ? `<div class="code" style="margin-top:14px">THEORY VS DATA · ${esc(D.theory)}</div><div class="res">χ² = ${last.th.res.chi2.toFixed(2)} for ν = ${last.th.res.nu} · p = ${last.th.res.pValue.toFixed(3)}</div><div class="small muted">${last.th.res.pValue < 0.01 ? 'The data disagree with this theory beyond the uncertainties.' : 'The data agree with this theory within the uncertainties.'}</div>` : last.thErr ? `<div class="note" style="margin-top:10px">Theory: ${esc(last.thErr)}</div>` : ''}`;
  }
  function draw() {
    for (const [c, F] of [[cv, f1], [cr, f2]]) { const { w, h, dpr } = F.get(); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); }
    if (!last || !last.d.x.length) return; const d = last.d;
    let x0 = Math.min(...d.x), x1 = Math.max(...d.x), y0 = Math.min(...d.y.map((v, i) => v - (d.s[i] || 0))), y1 = Math.max(...d.y.map((v, i) => v + (d.s[i] || 0)));
    const px = (x1 - x0) * 0.06 || 1, py = (y1 - y0) * 0.1 || 1; x0 -= px; x1 += px; y0 -= py; y1 += py;
    const { w, h, dpr } = f1.get(), ctx = cv.getContext('2d'), L = 54, R = 12, T = 26, B = 30, X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => h - B - (v - y0) / (y1 - y0) * (h - T - B);
    ctx.font = '11px PlexMono, monospace'; ctx.fillStyle = '#8B93A0'; ctx.strokeStyle = '#1D2229';
    for (let i = 0; i <= 4; i++) { const yv = y0 + (y1 - y0) * i / 4, xv = x0 + (x1 - x0) * i / 4; ctx.beginPath(); ctx.moveTo(L, Y(yv)); ctx.lineTo(w - R, Y(yv)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(yv.toPrecision(3), L - 6, Y(yv) + 4); ctx.textAlign = 'center'; ctx.fillText(xv.toPrecision(3), X(xv), h - 12); }
    ctx.textAlign = 'left'; ctx.fillStyle = '#C4C9D2'; ctx.fillText(`${D.yn || 'y'}${D.yu ? ' (' + D.yu + ')' : ''} against ${D.xn || 'x'}${D.xu ? ' (' + D.xu + ')' : ''}`, 6, 14);
    const curve = (fn, col, dash) => { ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.setLineDash(dash || []); ctx.beginPath(); let st = false; for (let i = 0; i <= 300; i++) { const xv = x0 + (x1 - x0) * i / 300, yv = fn(xv); if (!Number.isFinite(yv)) { st = false; continue; } const yy = Math.max(-1e4, Math.min(1e4, Y(yv))); st ? ctx.lineTo(X(xv), yy) : ctx.moveTo(X(xv), yy); st = true; } ctx.stroke(); ctx.setLineDash([]); };
    ctx.save(); ctx.beginPath(); ctx.rect(L, T, w - L - R, h - T - B); ctx.clip();
    if (last.th) curve(last.th.fn, '#FFB454', [6, 5]);
    if (last.fit) curve(v => MODELS[last.fit.model].f(v, last.fit.p), '#5AA9FF');
    ctx.restore();
    d.x.forEach((xv, i) => { const s = d.s[i] > 0 ? d.s[i] : 0; ctx.strokeStyle = '#E8EAED'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(X(xv), Y(d.y[i] - s)); ctx.lineTo(X(xv), Y(d.y[i] + s)); ctx.moveTo(X(xv) - 4, Y(d.y[i] - s)); ctx.lineTo(X(xv) + 4, Y(d.y[i] - s)); ctx.moveTo(X(xv) - 4, Y(d.y[i] + s)); ctx.lineTo(X(xv) + 4, Y(d.y[i] + s)); ctx.stroke(); ctx.fillStyle = '#E8EAED'; ctx.beginPath(); ctx.arc(X(xv), Y(d.y[i]), 3.5, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#5AA9FF'; ctx.textAlign = 'right'; ctx.fillText(last.fit ? 'blue: fit' : '', w - R, 14); if (last.th) { ctx.fillStyle = '#FFB454'; ctx.fillText('amber: theory', w - R - 80, 14); }
    if (!last.fit) return; const g = f2.get(), c2 = cr.getContext('2d'), r = last.fit.residuals.map((v, i) => v / d.s[i]), m = Math.max(3, ...r.map(Math.abs)) * 1.1, YY = v => g.h / 2 + 8 - v / m * (g.h / 2 - 20);
    c2.font = '11px PlexMono, monospace'; c2.fillStyle = '#C4C9D2'; c2.fillText('Normalised residuals (y − fit)/σ: about two-thirds should lie within ±1', 6, 14);
    c2.strokeStyle = '#2A3039'; [-1, 0, 1].forEach(v => { c2.setLineDash(v ? [3, 4] : []); c2.beginPath(); c2.moveTo(L, YY(v)); c2.lineTo(g.w - R, YY(v)); c2.stroke(); }); c2.setLineDash([]);
    c2.fillStyle = '#8B93A0'; c2.textAlign = 'right'; c2.fillText('+1', L - 6, YY(1) + 4); c2.fillText('−1', L - 6, YY(-1) + 4);
    d.x.forEach((xv, i) => { c2.fillStyle = Math.abs(r[i]) > 2 ? '#FFB454' : '#5AA9FF'; c2.fillRect(X(xv) - 3.5, Math.min(YY(0), YY(r[i])), 7, Math.abs(YY(r[i]) - YY(0))); });
  }
  renderTable(); run();
  return () => { f1.stop(); f2.stop(); };
}
