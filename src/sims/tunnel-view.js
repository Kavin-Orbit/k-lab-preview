// SIM-08 Quantum tunnelling (Quantum World). Crank–Nicolson in a background Web Worker; natural units ħ = m = 1.
import { simPage } from '../ui/simpage.js';
import { plot } from '../ui/plot.js';
import { averagedT, barrierT } from '../engine/quantum.js';

const GRID = { xmin: -150, xmax: 150, dx: 0.05, dt: 0.005, x0: -60 };
export function mount(root, saved) {
  const P = { k0: 2, V0: 2, w: 1, sigma: 5, ...(saved || {}) };
  let worker = null, frames = [], xs = null, result = null, play = 0, status = 'idle', curve = null;
  const api = simPage(root, {
    id: 'tunnel', code: 'SIM-08 · PHY310 Quantum World', adv: true, title: 'Quantum tunnelling', params: P, graphs: 1, noReset: true,
    eq: String.raw`\begin{gathered}i\hbar\frac{\partial\Psi}{\partial t}=-\frac{\hbar^{2}}{2m}\frac{\partial^{2}\Psi}{\partial x^{2}}+V(x)\Psi\\ T=\left[1+\frac{V_0^{2}\sinh^{2}(\kappa w)}{4E(V_0-E)}\right]^{-1}\end{gathered}`,
    eqLegend: 'The time-dependent Schrödinger equation, solved for a wave packet hitting a rectangular barrier of height V₀ and width w. For a single energy E below V₀ the transmission probability is the formula on the right, with κ = √(2m(V₀ − E))/ħ. A packet contains a spread of energies, so the simulation is compared with the energy-averaged ⟨T⟩. Units: ħ = m = 1.',
    controls: [['k0', 'Wavenumber k₀', 0.8, 3, 0.05, v => `${v.toFixed(2)} · E = ${(v * v / 2).toFixed(2)}`], ['V0', 'Barrier height V₀', 0, 5, 0.05, v => v.toFixed(2)], ['w', 'Barrier width w', 0.2, 3, 0.05, v => v.toFixed(2)], ['sigma', 'Packet width σ', 3, 10, 0.5, v => v.toFixed(1)]],
    extraControls: `<button class="btn" id="bRun" style="margin-top:8px;width:100%">Run experiment</button>`,
    model: [['Model', 'One-dimensional time-dependent Schrödinger equation, natural units ħ = m = 1, rectangular barrier from x = 0 to x = w, Gaussian packet starting at x = −60.'],
      ['Method', 'Crank–Nicolson (unitary, second-order) on 6,001 grid points, Δx = 0.05, Δt = 0.005, solved with the Thomas algorithm in a background worker so the screen stays smooth. The barrier is cell-averaged so its width is exact.'],
      ['Comparison', 'The transmitted probability is compared with the energy-averaged analytic ⟨T⟩ over the packet’s momentum spread. The single-energy plane-wave value is shown for reference.'],
      ['Validation', '4 automated tests: norm conserved to 2 × 10⁻¹³, T vs ⟨T⟩ within 0.03% above and below the barrier, grid refinement 0.02%.']],
    course: 'PHY310 Quantum Mechanics (advanced exploration for a first-year student)', topic: 'Quantum tunnelling through a potential barrier',
    tutorContext: () => [['Settings (ħ = m = 1)', `k₀ = ${P.k0}, E = ${(P.k0 * P.k0 / 2).toFixed(3)}, V₀ = ${P.V0}, w = ${P.w}, σ = ${P.sigma}`], ['Simulated T', result ? result.T.toFixed(5) : 'not run yet'], ['Analytic ⟨T⟩', averagedT(P.k0, P.sigma, P.V0, P.w).toFixed(5)], ['Plane-wave T(E₀)', barrierT(P.k0 * P.k0 / 2, P.V0, P.w).toFixed(5)]],
    onParam: () => { result = null; frames = []; status = 'idle'; showRO(); drawCurve(); }, result: () => result && { T: result.T, avgT: result.avgT }
  });
  const run = () => {
    if (worker) worker.terminate(); frames = []; result = null; play = 0; status = 'running';
    try { worker = new Worker(new URL('../engine/tunnel-worker.js', import.meta.url), { type: 'module' }); }
    catch (e) { status = 'error: this browser cannot start a background worker'; showRO(); return; }
    worker.onmessage = ({ data }) => { if (data.type === 'frame') frames.push(data.prob); else if (data.type === 'done') { result = data; xs = data.xs; status = 'done'; showRO(); } else { status = 'error: ' + data.message; showRO(); } };
    worker.onerror = e => { status = 'error: ' + (e.message || 'worker failed'); showRO(); };
    worker.postMessage({ ...GRID, k0: P.k0, sigma: P.sigma, V0: P.V0, w: P.w });
    showRO();
  };
  api.el('#bRun').onclick = run;
  function showRO() {
    const E = P.k0 * P.k0 / 2, aT = averagedT(P.k0, P.sigma, P.V0, P.w), d = result ? Math.abs(result.T - aT) / Math.max(aT, 1e-12) : null;
    api.readouts([[E < P.V0 ? 'Energy (below V₀)' : 'Energy (above V₀)', `E = ${E.toFixed(3)}`], ['Simulated T', result ? result.T.toFixed(5) : status === 'running' ? 'running…' : '—'], ['Analytic ⟨T⟩', aT.toFixed(5)],
      ['Difference', d == null ? '—' : (d * 100).toFixed(3) + '%', d == null ? '' : d < 0.01 ? 'ok' : 'warn'], ['Plane-wave T(E₀)', barrierT(E, P.V0, P.w).toFixed(5)], ['Norm drift', result ? result.maxDrift.toExponential(1) : '—', result ? (result.maxDrift < 1e-6 ? 'ok' : 'warn') : ''],
      [result ? `Background run · ${result.steps.toLocaleString()} steps` : 'Run', result ? `${(result.ms / 1000).toFixed(1)} s` : status]]);
  }
  function drawCurve() {   // analytic T vs energy for the current barrier, with the packet energy marked
    const Es = [], Ts = [], aE = []; for (let i = 1; i <= 300; i++) { const E = i / 300 * Math.max(3 * P.V0, 4.5); Es.push(E); Ts.push(barrierT(E, P.V0, P.w)); }
    const E0 = P.k0 * P.k0 / 2; plot(api.g1, [{ x: Es, y: Ts, color: '#5AA9FF', name: 'T(E)' }, { x: [E0, E0], y: [0, 1], color: '#FFB454', name: 'packet energy' }], { title: 'Plane-wave transmission T(E) (amber: packet energy)', ylabel: 'T', xlabel: 'E (ħ = m = 1)', yr: [0, 1], yfmt: v => v.toFixed(2) });
  }
  const { ctx, fit } = api;
  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const xlo = -90, xhi = 60, X = x => (x - xlo) / (xhi - xlo) * w, yb = h - 28, sc = (h - 60) / (3.2 / Math.sqrt(2 * Math.PI * P.sigma * P.sigma));   // room for interference peaks up to ~3× the incoming packet
    const Vs = Math.min(1, P.V0 / 5) * (h - 70); ctx.fillStyle = 'rgba(255,180,84,.22)'; ctx.fillRect(X(0), yb - Vs, X(P.w) - X(0), Vs); ctx.strokeStyle = '#FFB454'; ctx.strokeRect(X(0), yb - Vs, X(P.w) - X(0), Vs);
    ctx.strokeStyle = '#2A3039'; ctx.beginPath(); ctx.moveTo(0, yb); ctx.lineTo(w, yb); ctx.stroke();
    let prob = null, tt = 0;
    if (frames.length) { const k = Math.min(frames.length - 1, Math.floor(play)); prob = frames[k]; tt = (k + 1) * 100 * GRID.dt; }
    else { const g = []; for (let i = 0; i <= 600; i++) { const x = xlo + i / 600 * (xhi - xlo); g.push([x, Math.exp(-((x - GRID.x0) ** 2) / (2 * P.sigma * P.sigma)) / Math.sqrt(2 * Math.PI * P.sigma * P.sigma)]); }
      ctx.strokeStyle = '#5AA9FF'; ctx.lineWidth = 2; ctx.beginPath(); g.forEach(([x, p], i) => i ? ctx.lineTo(X(x), yb - p * sc) : ctx.moveTo(X(x), yb - p * sc)); ctx.stroke(); }
    if (prob) { const STR = 2; ctx.fillStyle = 'rgba(90,169,255,.18)'; ctx.strokeStyle = '#5AA9FF'; ctx.lineWidth = 2; ctx.beginPath(); let started = false;
      for (let i = 0; i < prob.length; i++) { const x = GRID.xmin + i * STR * GRID.dx; if (x < xlo || x > xhi) continue; const y = Math.max(4, yb - prob[i] * sc); if (!started) { ctx.moveTo(X(x), y); started = true; } else ctx.lineTo(X(x), y); } ctx.stroke(); }
    ctx.font = '11px PlexMono, monospace'; ctx.fillStyle = '#FFB454'; ctx.fillText(`V₀ = ${P.V0.toFixed(2)}`, X(P.w) + 6, yb - Vs + 12);
    api.setHUD(status === 'running' && !frames.length ? 'Computing in the background…' : frames.length ? 'Probability density |Ψ|²' : 'Initial packet — press Run experiment', frames.length ? `t = ${tt.toFixed(1)}` : '');
  }
  showRO(); drawCurve();
  let raf = 0, last = 0; const tick = ts => { const d = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts; if (api.running && frames.length) { play += d * 30; if (status === 'done' && play > frames.length + 45) play = 0; play = Math.min(play, status === 'done' ? play : frames.length - 1); } draw(); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); if (worker) worker.terminate(); fit.stop(); };
}
