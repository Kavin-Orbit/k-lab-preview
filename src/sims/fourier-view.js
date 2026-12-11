// SIM-11 Fourier series: build square, triangle and sawtooth waves from harmonics; spectrum; Gibbs overshoot.
import * as FR from '../engine/fourier.js';
import { simPage } from '../ui/simpage.js';
import { plot } from '../ui/plot.js';

export function mount(root, saved) {
  const P = { wave: 'square', N: 9, build: false, ...(saved || {}) };
  let anim = 0;
  const api = simPage(root, {
    id: 'fourier', code: 'SIM-11 · Computational Physics', title: 'Fourier series', params: P, graphs: 1, noReset: true,
    eq: String.raw`\begin{gathered}f(t)=\sum_{n=1}^{N} b_n\sin nt,\qquad b_n=\frac{1}{\pi}\int_{-\pi}^{\pi} f(t)\sin nt\,dt\\ \text{square: } b_n=\frac{4}{n\pi}\;(n\text{ odd})\end{gathered}`,
    eqLegend: 'Any reasonable periodic signal is a sum of sine (and cosine) waves. Each coefficient b_n measures how much of harmonic n the signal contains. Near a jump, adding more harmonics squeezes the ripple closer to the jump but never removes its tallest peak: it stays at about 9% of the jump (the Gibbs phenomenon).',
    controls: [['N', 'Highest harmonic N', 1, 201, 1, v => String(v)]],
    checks: [['build', 'Animate: add harmonics one at a time']],
    extraControls: `<div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">${Object.entries(FR.WAVES).map(([k, w]) => `<button class="btn g sm" data-w="${k}">${w.label}</button>`).join('')}</div>`,
    model: [['Waves', 'Period 2π, amplitude 1: square (jump at 0), triangle, sawtooth (jump at ±π). All are odd functions, so only sine terms appear.'],
      ['Coefficients', 'Shown from the textbook formulas; the app also computes them independently by numerical integration and checks they agree (to 10⁻¹⁵).'],
      ['Spectrum', 'Bar heights |b_n| computed by a fast Fourier transform (FFT) of 1,024 samples of the wave.'],
      ['Validation', '5 automated tests: coefficients of all three waves vs analytic within 10⁻⁸ (actual ~10⁻¹⁵), Gibbs overshoot 8.949% (limit 8.949%), FFT vs direct transform to 10⁻¹⁴.']],
    course: 'Computational Physics', topic: 'Fourier series, spectra and the Gibbs phenomenon',
    tutorContext: () => [['Wave', FR.WAVES[P.wave].label], ['Harmonics used', `1 to ${P.N}`], ['First coefficients', [1, 2, 3, 4, 5].map(n => `b${n} = ${FR.WAVES[P.wave].b(n).toFixed(4)}`).join(', ')]],
    onParam: k => { if (k === 'build') anim = 1; draw(); spectrum(); }
  });
  root.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { P.wave = b.dataset.w; draw(); spectrum(); });
  const { ctx, fit } = api;
  const nUsed = () => (P.build ? Math.max(1, Math.min(P.N, Math.floor(anim))) : P.N);
  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const W = FR.WAVES[P.wave], N = nUsed(), X = t => 16 + (t + 2 * Math.PI) / (4 * Math.PI) * (w - 32), A = (h - 70) / 2.6, Y = y => h / 2 - y * A;
    ctx.strokeStyle = '#2A3039'; ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); ctx.stroke();
    ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(255,180,84,.45)'; [1, -1].forEach(v => { ctx.beginPath(); ctx.moveTo(0, Y(v)); ctx.lineTo(w, Y(v)); ctx.stroke(); }); ctx.setLineDash([]);
    const M = Math.max(800, Math.round(w * 1.5)), period = t => { let u = ((t + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return u; };
    ctx.strokeStyle = '#8B93A0'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i <= M; i++) { const t = -2 * Math.PI + 4 * Math.PI * i / M, y = W.f(period(t)); i ? ctx.lineTo(X(t), Y(y)) : ctx.moveTo(X(t), Y(y)); } ctx.stroke();
    const coef = []; for (let n = 1; n <= N; n++) coef.push(W.b(n));
    let mx = -Infinity; ctx.strokeStyle = '#5AA9FF'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= M; i++) { const t = -2 * Math.PI + 4 * Math.PI * i / M; let s = 0; for (let n = 1; n <= N; n++) if (coef[n - 1]) s += coef[n - 1] * Math.sin(n * t); if (s > mx) mx = s; i ? ctx.lineTo(X(t), Y(s)) : ctx.moveTo(X(t), Y(s)); }
    ctx.stroke();
    let rms = 0; const K = 4000; for (let i = 0; i < K; i++) { const t = -Math.PI + 2 * Math.PI * (i + 0.5) / K; let s = 0; for (let n = 1; n <= N; n++) if (coef[n - 1]) s += coef[n - 1] * Math.sin(n * t); rms += (s - W.f(t)) ** 2; } rms = Math.sqrt(rms / K);
    const over = P.wave === 'square' && N >= 3 ? FR.gibbsOvershoot(N) : null;
    api.setHUD('Grey: target wave · Blue: sum of harmonics · Amber dashes: ±1', `N = ${N}`);
    api.readouts([['Harmonics used', String(N)], ['Non-zero terms', String(coef.filter(c => c).length)], ['RMS error', rms.toExponential(2)], ['Peak value', mx.toFixed(4)],
      ['Overshoot / jump', over != null ? (over * 100).toFixed(2) + '%' : P.wave === 'square' ? '—' : 'n/a (see square)', over != null ? 'ok' : ''], ['Gibbs limit', (FR.GIBBS_LIMIT * 100).toFixed(3) + '%']]);
  }
  function spectrum() {
    const W = FR.WAVES[P.wave], n = 1024, re = new Float64Array(n), im = new Float64Array(n);
    for (let k = 0; k < n; k++) { const t = -Math.PI + 2 * Math.PI * k / n; re[k] = W.f(t); }
    FR.fft(re, im); const K = Math.min(40, Math.max(15, P.N)), xs = [], ys = [], used = [], uy = [];
    for (let k = 1; k <= K; k++) { const mag = 2 * Math.hypot(re[k], im[k]) / n; (k <= nUsed() ? (used.push(k), uy.push(mag)) : (xs.push(k), ys.push(mag))); }
    plot(api.g1, [{ x: xs, y: ys, color: '#3A4250', stems: true, w: 3, name: 'all harmonics' }, { x: used, y: uy, color: '#5AA9FF', stems: true, w: 3, name: 'in the sum' }], { title: 'Spectrum |b_n| from FFT (blue: harmonics in the sum)', ylabel: '|b_n|', xlabel: 'harmonic n', yr: [0, 1.35], yfmt: v => v.toFixed(2) });
  }
  draw(); spectrum();
  let raf = 0, last = 0, lastN = 0; const tick = ts => { const d = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts;
    if (P.build && api.running) { anim += d * 4; if (anim > P.N + 6) anim = 1; const n = nUsed(); if (n !== lastN) { lastN = n; draw(); spectrum(); } }
    raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  const ro = new ResizeObserver(() => requestAnimationFrame(() => { draw(); spectrum(); })); ro.observe(api.cv);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); fit.stop(); };
}
