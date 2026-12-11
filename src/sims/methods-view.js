// SIM-09 Numerical integration compared: Euler, velocity Verlet and RK4 on the same oscillator (Computational Physics).
import { oscillate } from '../engine/methods.js';
import { simPage } from '../ui/simpage.js';
import { plot } from '../ui/plot.js';

const COL = { euler: '#F87171', verlet: '#5AA9FF', rk4: '#4ADE80' }, NAME = { euler: 'Euler', verlet: 'Verlet', rk4: 'RK4' };
export function mount(root, saved) {
  const P = { lh: -1, T: 30, ...(saved || {}) };     // h = 10^lh
  const h = () => Math.pow(10, P.lh);
  let runs = null, sweep = null, t = 0; const oscPath = {};
  const api = simPage(root, {
    id: 'methods', code: 'SIM-09 · Computational Physics', title: 'Numerical methods compared', params: P, graphs: 2,
    eq: String.raw`\begin{gathered}\ddot x=-\omega^{2}x,\quad x(t)=\cos\omega t\\ \text{Euler: } e\propto h^{1}\qquad \text{Verlet: } e\propto h^{2}\qquad \text{RK4: } e\propto h^{4}\end{gathered}`,
    eqLegend: 'All three methods solve the same spring (ω = 1, starting at x = 1 at rest), whose exact answer is a cosine. Halving the time step h divides the error by 2 for Euler, 4 for Verlet and 16 for RK4: that power is the method’s order. Euler also pumps energy in, so its orbit spirals outwards; Verlet keeps the energy error bounded for ever.',
    controls: [['lh', 'Time step h', -2.5, -0.3, 0.05, v => Math.pow(10, v).toPrecision(2) + ' s'], ['T', 'Run length', 10, 100, 5, v => v + ' s']],
    model: [['Model', 'Harmonic oscillator x″ = −x (ω = 1), x(0) = 1, v(0) = 0. Exact solution x = cos t, so every error shown is a true error.'],
      ['Methods', 'Euler (order 1), velocity Verlet (order 2, symplectic), classical Runge–Kutta RK4 (order 4). Same h for all three.'],
      ['Phase plot', 'Position against velocity. The exact motion is the unit circle; Euler spirals outwards, Verlet and RK4 stay on it at sensible step sizes.'],
      ['Validation', '5 automated tests: observed orders 1.0, 2.0, 4.0 (±0.15), Euler energy growth equals the exact formula (1 + h²)ⁿ − 1, Verlet energy error bounded over 1,000 s.']],
    course: 'Computational Physics', topic: 'Accuracy and stability of numerical integration methods (Euler, Verlet, RK4)',
    tutorContext: () => [['Step size', `h = ${h().toPrecision(3)} s, run ${P.T} s`], ['Max error', runs ? ['euler', 'verlet', 'rk4'].map(m => `${NAME[m]} ${runs[m].maxErr.toExponential(2)}`).join(', ') : '—'], ['Final energy error', runs ? ['euler', 'verlet', 'rk4'].map(m => `${NAME[m]} ${runs[m].energyErr.toExponential(2)}`).join(', ') : '—']],
    onParam: () => recompute(), onReset: () => { t = 0; }
  });
  let timer = 0;
  function recompute() {
    runs = {}; for (const m of ['euler', 'verlet', 'rk4']) runs[m] = oscillate(m, h(), P.T, 1500); t = 0; buildPaths();
    plot(api.g1, ['euler', 'verlet', 'rk4'].map(m => ({ x: runs[m].path.map(r => r[0]), y: runs[m].path.map(r => Math.log10(Math.abs(r[2]) + 1e-17)), color: COL[m], name: m })),
      { title: 'Energy error over time, log₁₀ |ΔE/E| (red Euler · blue Verlet · green RK4)', ylabel: 'log₁₀ |ΔE/E|', xlabel: 't (s)', yfmt: v => '10^' + v.toFixed(0) });
    clearTimeout(timer); timer = setTimeout(doSweep, 60); ro();
  }
  function doSweep() {
    const hs = []; for (let k = 0; k <= 22; k++) hs.push(Math.pow(10, -2.5 + k * 0.1));
    sweep = {}; for (const m of ['euler', 'verlet', 'rk4']) sweep[m] = hs.map(s => Math.log10(oscillate(m, s, 10).maxErr + 1e-17));
    const lx = hs.map(Math.log10);
    plot(api.g2, [...['euler', 'verlet', 'rk4'].map(m => ({ x: lx, y: sweep[m], color: COL[m], name: m })), { x: [P.lh, P.lh], y: [-16, 1], color: '#FFB454', w: 1, name: 'your h' }],
      { title: 'Max error vs step size (log–log; slope = order). Amber: your h', ylabel: 'log₁₀ max error', xlabel: 'log₁₀ h', yfmt: v => '10^' + v.toFixed(0) });
    ro();
  }
  function ro() {
    if (!runs) return; const ord = m => { if (!sweep) return '…'; const i = 5, j = 15; return ((sweep[m][j] - sweep[m][i]) / 1.0).toFixed(2); };
    api.readouts(['euler', 'verlet', 'rk4'].flatMap(m => [[`${NAME[m]} · max error`, runs[m].maxErr.toExponential(2), m === 'euler' ? 'warn' : 'ok'], [`${NAME[m]} · slope (order)`, ord(m)]]));
  }
  const { ctx, fit } = api;
  function draw() {
    const { w, h: H, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, H); if (!runs) return;
    const R = Math.min(w, H) * 0.3, cx = w / 2, cy = H / 2;
    ctx.strokeStyle = '#2A3039'; ctx.beginPath(); ctx.moveTo(cx - 1.6 * R, cy); ctx.lineTo(cx + 1.6 * R, cy); ctx.moveTo(cx, cy - 1.6 * R); ctx.lineTo(cx, cy + 1.6 * R); ctx.stroke();
    ctx.setLineDash([5, 5]); ctx.strokeStyle = '#8B93A0'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    const frac = Math.min(1, t / 8);
    for (const m of ['euler', 'verlet', 'rk4']) {
      const pth = oscPath[m]; if (!pth) continue; const k = Math.max(1, Math.floor(frac * (pth.length - 1)));
      ctx.strokeStyle = COL[m]; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i <= k; i++) { const [x, v] = pth[i], X = cx + x * R, Y = cy - v * R; if (Math.abs(X) > 1e5 || Math.abs(Y) > 1e5) break; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
      const [x, v] = pth[k]; ctx.fillStyle = COL[m]; ctx.beginPath(); ctx.arc(cx + x * R, cy - v * R, 5, 0, 7); ctx.fill();
    }
    ctx.font = '11px PlexMono, monospace'; ctx.fillStyle = '#8B93A0'; ctx.fillText('x', cx + 1.6 * R - 10, cy - 6); ctx.fillText('v', cx + 6, cy - 1.6 * R + 10);
    api.setHUD('Phase space: dashed circle = exact motion', `t = ${(frac * P.T).toFixed(1)} s`);
  }
  const buildPaths = () => { const n = Math.round(P.T / h()), every = Math.max(1, Math.floor(n / 3000)); for (const m of ['euler', 'verlet', 'rk4']) oscPath[m] = pathXV(m, h(), n, every); };
  function pathXV(m, hh, n, every) { const out = [[1, 0]]; let x = 1, v = 0, Y = [1, 0];
    for (let i = 1; i <= n; i++) {
      if (m === 'euler') { const xn = x + hh * v; v -= hh * x; x = xn; }
      else if (m === 'verlet') { const a = -x; v += 0.5 * hh * a; x += hh * v; v += 0.5 * hh * (-x); }
      else { const f = ([p, q]) => [q, -p], k1 = f(Y), k2 = f([Y[0] + hh / 2 * k1[0], Y[1] + hh / 2 * k1[1]]), k3 = f([Y[0] + hh / 2 * k2[0], Y[1] + hh / 2 * k2[1]]), k4 = f([Y[0] + hh * k3[0], Y[1] + hh * k3[1]]);
        Y = [Y[0] + hh / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), Y[1] + hh / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; x = Y[0]; v = Y[1]; }
      if (i % every === 0) out.push([x, v]); }
    return out; }
  recompute();
  let raf = 0, last = 0; const tick = ts => { const d = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts; if (api.running) { t += d; if (t > 10) t = 0; } draw(); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); clearTimeout(timer); fit.stop(); };
}
