// SIM-05 Theory vs Reality: ideal projectile against quadratic air drag (RK4, Δt 1 ms, Hermite landing).
import * as PJ from '../engine/projectile.js';
import { simPage } from '../ui/simpage.js';
import { plot } from '../ui/plot.js';

const BALLS = {   // mass kg, diameter m, drag coefficient (typical published values for a smooth sphere regime)
  cricket: { label: 'Cricket ball', m: 0.160, D: 0.072, Cd: 0.45 },
  football: { label: 'Football', m: 0.430, D: 0.22, Cd: 0.25 },
  tennis: { label: 'Tennis ball', m: 0.058, D: 0.067, Cd: 0.55 },
  pingpong: { label: 'Table-tennis ball', m: 0.0027, D: 0.040, Cd: 0.50 }
};
export function mount(root, saved) {
  const P = { v0: 30, angle: 45, m: 0.16, D: 0.072, Cd: 0.45, ball: 'cricket', ...(saved || {}) };
  const pars = () => ({ g: 9.81, m: P.m, rho: 1.225, Cd: P.Cd, A: Math.PI * P.D * P.D / 4 });
  let A = null, B = null, sweep = null, t = 0;
  const api = simPage(root, {
    id: 'projectile', code: 'SIM-05 · PHY111 Mechanics', title: 'Theory vs Reality: air drag', params: P, graphs: 2,
    eq: String.raw`\begin{gathered}m\dot{\mathbf v}=m\mathbf g-\tfrac12\rho C_d A\,|\mathbf v|\,\mathbf v\\ v_t=\sqrt{\frac{2mg}{\rho C_d A}}\end{gathered}`,
    eqLegend: 'Newton’s second law with quadratic air drag: ρ is air density (1.225 kg/m³), C_d the drag coefficient, A the cross-section area. Drag always points against the velocity. Falling from rest, the ball approaches the terminal speed v_t where drag balances weight. With C_d = 0 this reduces to the textbook parabola.',
    controls: [['v0', 'Launch speed', 5, 60, 0.5, v => v.toFixed(1) + ' m/s'], ['angle', 'Launch angle', 5, 85, 0.5, v => v.toFixed(1) + '°'],
      ['m', 'Mass', 0.002, 0.6, 0.001, v => (v * 1000).toFixed(0) + ' g'], ['D', 'Diameter', 0.02, 0.25, 0.001, v => (v * 100).toFixed(1) + ' cm'], ['Cd', 'Drag coefficient C_d', 0, 1.2, 0.01, v => v.toFixed(2)]],
    extraControls: `<div class="row" style="margin-top:6px;flex-wrap:wrap;gap:6px">${Object.entries(BALLS).map(([k, b]) => `<button class="btn g sm" data-b="${k}">${b.label}</button>`).join('')}</div>`,
    model: [['Model', 'Point mass, uniform gravity g = 9.81 m/s², quadratic drag with constant C_d, still air at sea level (ρ = 1.225 kg/m³). Spin (Magnus force) and wind are not modelled.'],
      ['Method', 'RK4 with fixed step 1 ms; landing point found by cubic Hermite interpolation inside the last step.'],
      ['Ball values', 'Presets use typical published mass, size and C_d. Real C_d changes with speed and surface (seam, fuzz), so treat results as estimates.'],
      ['Validation', '4 automated tests: drag-free range vs v₀²sin2θ/g (5 × 10⁻¹⁴), step-halving reference, exact terminal speed, convergence order 4.0.']],
    course: 'PHY111 Introductory Mechanics', topic: 'Projectile motion with air resistance',
    tutorContext: () => [['Ball', `mass ${(P.m * 1000).toFixed(0)} g, diameter ${(P.D * 100).toFixed(1)} cm, C_d ${P.Cd}`], ['Launch', `${P.v0} m/s at ${P.angle}°`], ['Range without drag', A ? A.range.toFixed(2) + ' m' : '—'], ['Range with drag', B ? B.range.toFixed(2) + ' m' : '—'], ['Best angle with drag', sweep ? sweep.best.toFixed(1) + '°' : '—']],
    onParam: () => recompute(), onReset: () => { t = 0; }, result: () => B && { rangeIdeal: A.range, rangeDrag: B.range }
  });
  root.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const x = BALLS[b.dataset.b]; P.ball = b.dataset.b; ['m', 'D', 'Cd'].forEach(k => api.setParam(k, x[k])); recompute(); });
  let timer = 0;
  function recompute() {
    A = PJ.fly({ ...pars(), Cd: 0 }, P.v0, P.angle, 1e-3, true); B = PJ.fly(pars(), P.v0, P.angle, 1e-3, true); t = 0;
    clearTimeout(timer); timer = setTimeout(doSweep, 120); readouts();
  }
  function doSweep() {
    const angs = [], rI = [], rD = []; let best = 0, br = 0;
    for (let a = 5; a <= 85.01; a += 1) { angs.push(a); rI.push(PJ.fly({ ...pars(), Cd: 0 }, P.v0, a, 2e-3).range); const r = PJ.fly(pars(), P.v0, a, 2e-3).range; rD.push(r); if (r > br) { br = r; best = a; } }
    // refine best angle by golden-section search
    let lo = Math.max(5, best - 1), hi = Math.min(85, best + 1); const f = a => PJ.fly(pars(), P.v0, a, 2e-3).range;
    for (let k = 0; k < 30; k++) { const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618; f(m1) > f(m2) ? hi = m2 : lo = m1; }
    sweep = { angs, rI, rD, best: (lo + hi) / 2 };
    plot(api.g2, [{ x: angs, y: rI, color: '#8B93A0', name: 'no drag' }, { x: angs, y: rD, color: '#FFB454', name: 'drag' }], { title: 'Range vs launch angle (grey: no drag, amber: drag)', ylabel: 'range (m)', xlabel: 'angle (°)', yfmt: v => v.toFixed(0) + ' m' });
    readouts();
  }
  function readouts() {
    if (!A || !B) return; const vt = P.Cd > 0 ? PJ.terminalSpeed(pars()) : Infinity;
    api.readouts([['Range · no drag', A.range.toFixed(2) + ' m'], ['Range · with drag', B.range.toFixed(2) + ' m', 'ok'], ['Drag shortens it by', ((1 - B.range / A.range) * 100).toFixed(1) + '%'],
      ['Max height (drag)', B.maxHeight.toFixed(2) + ' m'], ['Flight time (drag)', B.time.toFixed(2) + ' s'], ['Terminal speed v_t', Number.isFinite(vt) ? vt.toFixed(1) + ' m/s' : '∞ (no drag)'], ['Best angle (drag)', sweep ? sweep.best.toFixed(1) + '°' : '…']]);
    plot(api.g1, [{ x: A.path.map(p => p[0]), y: A.path.map(p => p[1]), color: '#8B93A0', name: 'no drag' }, { x: B.path.map(p => p[0]), y: B.path.map(p => p[1]), color: '#FFB454', name: 'drag' }], { title: 'Height vs distance', ylabel: 'y (m)', xlabel: 'x (m)', yfmt: v => v.toFixed(1) + ' m' });
  }
  const { ctx, fit } = api;
  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); if (!A) return;
    const maxX = Math.max(A.range, 1), maxY = Math.max(A.maxHeight, B.maxHeight, 1), sc = Math.min((w - 40) / maxX, (h - 120) / maxY), X = x => 20 + x * sc, Y = y => h - 70 - y * sc;
    ctx.strokeStyle = '#2A3039'; ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); ctx.stroke();
    const path = (pts, col, dash) => { ctx.strokeStyle = col; ctx.lineWidth = 1.8; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.stroke(); ctx.setLineDash([]); };
    path(A.path, '#8B93A0', [6, 5]); path(B.path, '#FFB454');
    const ball = (res, col) => { const k = Math.min(res.path.length - 1, Math.floor(t / res.time * (res.path.length - 1))), [x, y] = res.path[k]; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(X(x), Y(y), 6, 0, 7); ctx.fill(); };
    ball(A, '#E8EAED'); ball(B, '#FFB454');
    ctx.font = '11px PlexMono, monospace'; ctx.fillStyle = '#8B93A0'; ctx.textAlign = 'right'; ctx.fillText(`${A.range.toFixed(1)} m`, X(A.range), Y(0) + 16); ctx.fillStyle = '#FFB454'; ctx.fillText(`${B.range.toFixed(1)} m`, X(B.range), Y(0) + 16); ctx.textAlign = 'left';
    api.setHUD('Grey: no air · Amber: with drag', `t = ${Math.min(t, A.time).toFixed(2)} s`);
  }
  recompute();
  let raf = 0, last = 0; const tick = ts => { const d = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts; if (api.running && A) { t += d; if (t > A.time + 1.2) t = 0; } draw(); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); clearTimeout(timer); fit.stop(); };
}
