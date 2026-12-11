// SIM-07 Particle in a box (Quantum World). Exact eigenstates and their time evolution; electron mass, SI units.
import * as Q from '../engine/quantum.js';
import { simPage } from '../ui/simpage.js';
import { plot } from '../ui/plot.js';

export function mount(root, saved) {
  const P = { L: 1.0, n: 1, mix: 0, show: 'prob', ...(saved || {}) };   // L in nm; mix = weight of state n+1 (0 = pure state)
  let t = 0;
  const Lm = () => P.L * 1e-9, coeffs = () => { const w = P.mix; return w > 0 ? [{ n: P.n, c: Math.sqrt(1 - w) }, { n: P.n + 1, c: Math.sqrt(w) }] : [{ n: P.n, c: 1 }]; };
  const api = simPage(root, {
    id: 'box', code: 'SIM-07 · PHY310 Quantum World', adv: true, title: 'Particle in a box', params: P, graphs: 1,
    eq: String.raw`\begin{gathered}E_n=\frac{n^{2}h^{2}}{8mL^{2}},\qquad \psi_n(x)=\sqrt{\tfrac{2}{L}}\sin\frac{n\pi x}{L}\\ \Psi(x,t)=\sum_n c_n\psi_n(x)\,e^{-iE_nt/\hbar}\end{gathered}`,
    eqLegend: 'An electron (mass m) trapped between two infinitely high walls a distance L apart. Only standing waves that fit the box are allowed, so the energy comes in levels E_n that grow as n². A single level is a stationary state: |Ψ|² never changes. A mix of two levels makes the probability slosh back and forth with period h/(E₂ − E₁).',
    controls: [['L', 'Box width L', 0.2, 3, 0.01, v => v.toFixed(2) + ' nm'], ['n', 'Level n', 1, 6, 1, v => String(v)], ['mix', 'Mix in level n+1', 0, 0.9, 0.01, v => v === 0 ? 'none (pure state)' : (v * 100).toFixed(0) + '%']],
    extraControls: `<div class="row" style="margin-top:6px;gap:6px"><button class="btn g sm" data-v="prob">Show |Ψ|²</button><button class="btn g sm" data-v="re">Show Re Ψ and Im Ψ</button></div>`,
    model: [['Model', 'One-dimensional infinite square well, a single electron (m = 9.109 × 10⁻³¹ kg), non-relativistic Schrödinger equation.'],
      ['Method', 'Exact: eigenfunctions and energies from the formulas, time evolution by phase factors e^(−iE_n t/ħ). No numerical integration error.'],
      ['Time', 'Real times are femtoseconds or shorter; the animation is slowed so one sloshing period lasts about 4 seconds.'],
      ['Validation', '3 automated tests: E₁ for L = 1 nm (0.376 eV), level ratios 4, 9, 16, normalisation of mixed states to 10⁻¹⁴.']],
    course: 'PHY310 Quantum Mechanics (advanced exploration for a first-year student)', topic: 'Particle in a box, stationary states and superposition',
    tutorContext: () => [['Box width', P.L + ' nm (electron)'], ['State', P.mix > 0 ? `${(100 - P.mix * 100).toFixed(0)}% level ${P.n} + ${(P.mix * 100).toFixed(0)}% level ${P.n + 1}` : `pure level ${P.n}`], ['Energies', [1, 2, 3].map(k => `E${k} = ${(Q.boxEnergy(k, Lm()) / Q.EV).toFixed(4)} eV`).join(', ')]],
    onParam: () => { t = 0; }, onReset: () => { t = 0; }
  });
  root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { P.show = b.dataset.v; });
  const { ctx, fit } = api, N = 400;
  function frame() {
    const L = Lm(), cs = coeffs(), E1 = Q.boxEnergy(P.n, L), E2 = Q.boxEnergy(P.n + 1, L), Tslosh = Q.H_PLANCK / (E2 - E1);
    const tReal = t / 4 * Tslosh, { re, im } = Q.boxSuperposition(cs, L, N, tReal), dx = L / N, nm = Q.norm(re, im, dx);
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const x0 = 30, x1 = w - 30, yb = h - 34, top = 24, X = j => x0 + j / N * (x1 - x0);
    // energy levels at the side (scaled to the 6th level)
    ctx.strokeStyle = '#E8EAED'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, top); ctx.lineTo(x0, yb); ctx.moveTo(x1, top); ctx.lineTo(x1, yb); ctx.stroke();
    ctx.strokeStyle = '#2A3039'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x1, yb); ctx.stroke();
    let mx = 0; for (let j = 0; j <= N; j++) mx = Math.max(mx, P.show === 'prob' ? re[j] ** 2 + im[j] ** 2 : Math.max(Math.abs(re[j]), Math.abs(im[j])));
    const csum = cs.reduce((a, c) => a + Math.abs(c.c), 0), peak = P.show === 'prob' ? csum * csum * 2 / L : csum * Math.sqrt(2 / L), sy = (yb - top - 10) / (P.show === 'prob' ? peak : 2 * peak), base = P.show === 'prob' ? yb : (yb + top) / 2;
    const line = (arr, col, wdt) => { ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.beginPath(); for (let j = 0; j <= N; j++) { const y = base - arr(j) * sy; j ? ctx.lineTo(X(j), y) : ctx.moveTo(X(j), y); } ctx.stroke(); };
    if (P.show === 'prob') { ctx.fillStyle = 'rgba(90,169,255,.18)'; ctx.beginPath(); ctx.moveTo(X(0), yb); for (let j = 0; j <= N; j++) ctx.lineTo(X(j), yb - (re[j] ** 2 + im[j] ** 2) * sy); ctx.lineTo(X(N), yb); ctx.fill(); line(j => re[j] ** 2 + im[j] ** 2, '#5AA9FF', 2); }
    else { ctx.strokeStyle = '#2A3039'; ctx.beginPath(); ctx.moveTo(x0, base); ctx.lineTo(x1, base); ctx.stroke(); line(j => re[j], '#5AA9FF', 2); line(j => im[j], '#FFB454', 1.6); }
    // expectation value of x
    let ex = 0; for (let j = 0; j <= N; j++) ex += (re[j] ** 2 + im[j] ** 2) * (j * dx) * dx; ex /= nm;
    ctx.strokeStyle = '#4ADE80'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(X(ex / dx), top); ctx.lineTo(X(ex / dx), yb); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = '11px PlexMono, monospace'; ctx.fillStyle = '#8B93A0'; ctx.fillText('0', x0 - 4, yb + 16); ctx.fillText(`${P.L.toFixed(2)} nm`, x1 - 40, yb + 16); ctx.fillStyle = '#4ADE80'; ctx.fillText('⟨x⟩', X(ex / dx) + 5, top + 12);
    api.setHUD(P.show === 'prob' ? 'Probability density |Ψ|²' : 'Blue: Re Ψ · Amber: Im Ψ', P.mix > 0 ? `t = ${(tReal * 1e15).toFixed(3)} fs` : 'stationary state');
    return { E1, E2, Tslosh, nm, ex };
  }
  let lastRO = 0;
  function ro(s) {
    const L = Lm(), lv = [1, 2, 3, 4, 5, 6].map(k => Q.boxEnergy(k, L) / Q.EV);
    api.readouts([['E' + P.n, (s.E1 / Q.EV).toFixed(4) + ' eV'], ['E' + (P.n + 1), (s.E2 / Q.EV).toFixed(4) + ' eV'], ['E' + (P.n + 1) + ' / E' + P.n, (s.E2 / s.E1).toFixed(4)],
      ['Slosh period h/ΔE', P.mix > 0 ? (s.Tslosh * 1e15).toFixed(3) + ' fs' : '—'], ['∫|Ψ|²dx', s.nm.toFixed(6), Math.abs(s.nm - 1) < 1e-6 ? 'ok' : 'warn'], ['⟨x⟩ / L', (s.ex / L).toFixed(3)]]);
    plot(api.g1, lv.map((E, i) => ({ x: [0, 1], y: [E, E], color: i + 1 === P.n || (P.mix > 0 && i === P.n) ? '#FFB454' : '#5AA9FF', w: 2, name: 'E' + (i + 1) })), { title: 'Energy levels E₁…E₆ in eV (amber: in use)', ylabel: 'E (eV)', xlabel: '', yfmt: v => v.toFixed(1) });
  }
  let raf = 0, last = 0; const tick = ts => { const d = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts; if (api.running) t += d; const s = frame(); if (ts - lastRO > 250) { ro(s); lastRO = ts; } raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); fit.stop(); };
}
