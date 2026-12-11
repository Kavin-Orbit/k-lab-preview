// K-Lab v2.0 M3 automated validation (frozen spec, section 5). Run: node tests/validation-m3.mjs
import fs from 'fs';
import { observedOrder, relErr } from '../src/engine/integrators.js';
import { oscillate } from '../src/engine/methods.js';
import { estimatePi, piSigma, randomWalk } from '../src/engine/montecarlo.js';
import { SEEDS, xoshiro128ss } from '../src/engine/rng.js';
import * as FR from '../src/engine/fourier.js';
import { fit, MODELS } from '../src/engine/fitting.js';
import { parse, evalGrad } from '../src/engine/expr.js';
import { propagate, propagateMC, roundMeasurement, gaussian } from '../src/engine/stats.js';
import { checkAnswer } from '../src/engine/answers.js';
import { compileFn } from '../src/engine/expr.js';
const results = [], t0 = Date.now(), fmt = x => x.toExponential(2);
const check = (module, name, value, threshold, pass, detail = '') => { results.push({ module, name, value, threshold, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  [${module}] ${name}: ${value}  (threshold ${threshold})${detail ? '  — ' + detail : ''}`); };

// ---------- Numerical integration comparison (oscillator, T = 10, h = 0.01, 0.005, 0.0025)
for (const [m, p] of [['euler', 1], ['verlet', 2], ['rk4', 4]]) {
  const h = m === 'rk4' ? 0.02 : 0.01, e = [h, h / 2, h / 4].map(s => oscillate(m, s, 10).maxErr), p1 = observedOrder(e[0], e[1]), p2 = observedOrder(e[1], e[2]);
  check('Integration', `${m === 'rk4' ? 'RK4' : m[0].toUpperCase() + m.slice(1)}: observed order (max error over 0–10 s, h = ${h}, ${h / 2}, ${h / 4})`, `${p1.toFixed(3)}, ${p2.toFixed(3)}`, `${p} ± 0.15`, Math.abs(p1 - p) < 0.15 && Math.abs(p2 - p) < 0.15);
}
{ const e = oscillate('euler', 0.01, 100).energyErr, v = Math.abs(oscillate('verlet', 0.01, 100, 2000).path.reduce((a, r) => Math.max(a, Math.abs(r[2])), 0)), vEnd = Math.abs(oscillate('verlet', 0.01, 1000).energyErr);
  check('Integration', 'Euler energy grows (h = 0.01, 100 s); theory (1 + h²)^n − 1', `${e.toFixed(4)} vs ${(Math.pow(1 + 1e-4, 10000) - 1).toFixed(4)}`, 'agree to 10⁻⁹', Math.abs(e - (Math.pow(1 + 1e-4, 10000) - 1)) < 1e-9);
  check('Integration', 'Verlet energy error stays bounded (h = 0.01): max over 100 s, and at 1000 s', `${fmt(v)}, ${fmt(vEnd)}`, '< 3e-5 both (≈ h²/4)', v < 3e-5 && vEnd < 3e-5); }

// ---------- Monte Carlo π (200 fixed seeds)
{ const cover = N => { let k = 0; const est = SEEDS.map(s => estimatePi(s, N).pi); est.forEach(e => { if (Math.abs(e - Math.PI) <= 1.96 * piSigma(N)) k++; }); return { frac: k / SEEDS.length, est }; };
  const c4 = cover(1e4); check('Monte Carlo', '(1) N = 10⁴: fraction of 200 runs within ±1.96σ/√N of π', `${(c4.frac * 100).toFixed(1)}%`, '92% – 98%', c4.frac >= 0.92 && c4.frac <= 0.98);
  const c6 = cover(1e6); check('Monte Carlo', '(1) N = 10⁶: fraction of 200 runs within ±1.96σ/√N of π', `${(c6.frac * 100).toFixed(1)}%`, '92% – 98%', c6.frac >= 0.92 && c6.frac <= 0.98);
  const Ns = [1e3, 1e4, 1e5, 1e6], spread = Ns.map(N => { const e = N === 1e4 ? c4.est : N === 1e6 ? c6.est : SEEDS.map(s => estimatePi(s, N).pi); const m = e.reduce((a, b) => a + b, 0) / e.length; return Math.sqrt(e.reduce((a, b) => a + (b - m) ** 2, 0) / (e.length - 1)); });
  const lx = Ns.map(Math.log10), ly = spread.map(Math.log10), mx = lx.reduce((a, b) => a + b) / 4, my = ly.reduce((a, b) => a + b) / 4, slope = lx.reduce((a, x, i) => a + (x - mx) * (ly[i] - my), 0) / lx.reduce((a, x) => a + (x - mx) ** 2, 0);
  check('Monte Carlo', '(2) Slope of log(spread) vs log(N), N = 10³ … 10⁶', slope.toFixed(4), '−0.5 ± 0.05', Math.abs(slope + 0.5) <= 0.05);
  const a = estimatePi(SEEDS[17], 1e5), b = estimatePi(SEEDS[17], 1e5), r1 = xoshiro128ss(SEEDS[3]), r2 = xoshiro128ss(SEEDS[3]); let same = a.inside === b.inside && a.pi === b.pi; for (let i = 0; i < 1e5; i++) if (r1() !== r2()) same = false;
  check('Monte Carlo', '(3) Same seed gives bit-identical results (π estimate and 10⁵ raw numbers)', same ? 'identical' : 'differ', 'exact', same);
  const ref = xoshiro128ss(1); const first = [ref(), ref(), ref()].join(',');
  let sum = 0n; for (let i = 0; i < 1e6; i++) sum += BigInt(ref());
  check('Monte Carlo', 'xoshiro128** matches the authors’ C reference: seed 1, first 3 outputs and sum of the next 10⁶', `${first} · ${sum}`, '2442144158,3238099751,3819917871 · 2148924533518189', first === '2442144158,3238099751,3819917871' && sum === 2148924533518189n); }
{ const W = 20000, S = 400, w = randomWalk(SEEDS[0], W, S), worst = [50, 100, 200, 400].reduce((a, n) => Math.max(a, Math.abs(w.msd[n] - n) / n), 0);
  check('Monte Carlo', 'Random walk: mean squared displacement ⟨r²⟩ vs n steps (20,000 walkers, n = 50–400)', `${(worst * 100).toFixed(2)}%`, '< 3% (expected sampling error ≈ 1%)', worst < 0.03); }

// ---------- Fourier
for (const wv of ['square', 'triangle', 'sawtooth']) {
  let worst = 0; for (let n = 1; n <= 25; n++) { const c = FR.coefficient(wv, n), a = FR.WAVES[wv].b(n); worst = Math.max(worst, Math.abs(c - a)); }
  check('Fourier', `${FR.WAVES[wv].label}: numerically integrated b₁…b₂₅ vs analytic series`, fmt(worst), '< 1e-8', worst < 1e-8);
}
{ const g = FR.gibbsOvershoot(201), g2 = FR.gibbsOvershoot(1001);
  check('Fourier', 'Gibbs overshoot of square wave, 201 and 1001 harmonics (fraction of the jump)', `${(g * 100).toFixed(3)}%, ${(g2 * 100).toFixed(3)}%`, `about 9% (limit ${(FR.GIBBS_LIMIT * 100).toFixed(3)}%, within 0.05 points)`, Math.abs(g - FR.GIBBS_LIMIT) < 5e-4 && Math.abs(g2 - FR.GIBBS_LIMIT) < 5e-4);
  const n = 1024, re = new Float64Array(n), im = new Float64Array(n); for (let k = 0; k < n; k++) re[k] = Math.sin(2 * Math.PI * 5 * k / n) + 0.3 * Math.cos(2 * Math.PI * 17 * k / n) + 0.1 * Math.sin(2 * Math.PI * 3.3 * k / n);
  const dr = new Float64Array(n), di = new Float64Array(n); for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) { const a = -2 * Math.PI * k * j / n; dr[k] += re[j] * Math.cos(a); di[k] += re[j] * Math.sin(a); }
  FR.fft(re, im); let w = 0; for (let k = 0; k < n; k++) w = Math.max(w, Math.hypot(re[k] - dr[k], im[k] - di[k])); w /= n;
  check('Fourier', 'FFT (1024 points) vs direct DFT, largest difference relative to N', fmt(w), '< 1e-12', w < 1e-12); }

// ---------- Curve fitting vs SciPy (reference statistics library)
{ const F = JSON.parse(fs.readFileSync(new URL('./fixtures/fits_scipy.json', import.meta.url)));
  for (const m of ['linear', 'power', 'exponential']) { let w = 0; for (const c of F.filter(c => c.model === m)) { const r = fit(m, c.x, c.y, c.s);
      [0, 1].forEach(i => { w = Math.max(w, Math.abs(r.p[i] - c.p[i]) / Math.abs(c.p[i]), Math.abs(r.err[i] - c.err[i]) / c.err[i]); }); w = Math.max(w, Math.abs(r.chi2 - c.chi2) / c.chi2, Math.abs(r.pValue - c.p_value) / Math.max(c.p_value, 1e-3)); }
    check('Fitting', `${MODELS[m].label}: parameters, uncertainties, χ² and p-value vs SciPy curve_fit (3 data sets)`, fmt(w), '< 1e-6', w < 1e-6); } }
// ---------- Recovery of known parameters (200 seeded synthetic data sets per model)
{ const truth = { linear: [0.35, 2.1], power: [2.006, 0.5], exponential: [5, -0.42] }, X = { linear: [0.5, 1, 1.5, 2, 3, 4, 5, 6], power: [0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.25], exponential: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  for (const m of Object.keys(truth)) { let k = [0, 0]; SEEDS.forEach(seed => { const g = gaussian(seed), x = X[m], yt = x.map(v => MODELS[m].f(v, truth[m])), s = yt.map(v => 0.03 * Math.abs(v) + 0.02), y = yt.map((v, i) => v + s[i] * g()), r = fit(m, x, y, s); [0, 1].forEach(i => { if (Math.abs(r.p[i] - truth[m][i]) <= 1.96 * r.err[i]) k[i]++; }); });
    const f = k.map(v => v / SEEDS.length); check('Fitting', `${MODELS[m].label}: true parameters inside ±1.96σ of the fit (200 synthetic data sets)`, f.map(v => (v * 100).toFixed(1) + '%').join(', '), '92% – 98% each', f.every(v => v >= 0.92 && v <= 0.98)); } }
// ---------- Uncertainty propagation
{ const D = JSON.parse(fs.readFileSync(new URL('./fixtures/derivs_sympy.json', import.meta.url))); let w = 0;
  for (const c of D) { const cp = parse(c.formula), r = evalGrad(cp, c.values, Object.keys(c.values)); w = Math.max(w, Math.abs(r.value - c.value) / Math.abs(c.value)); Object.keys(c.values).forEach((n, i) => { w = Math.max(w, Math.abs(r.grad[i] - c.grad[n]) / Math.max(1e-12, Math.abs(c.grad[n]))); }); }
  check('Uncertainty', 'Formula values and exact partial derivatives vs SymPy (5 formulas)', fmt(w), '< 1e-12', w < 1e-12);
  const cases = [['4*pi^2*L/T^2', { L: { value: 0.850, sigma: 0.005 }, T: { value: 1.850, sigma: 0.010 } }], ['2*pi*sqrt(m/k)', { m: { value: 0.250, sigma: 0.002 }, k: { value: 12.0, sigma: 0.3 } }], ['V/I', { V: { value: 4.52, sigma: 0.05 }, I: { value: 0.215, sigma: 0.003 } }], ['0.5*m*v^2', { m: { value: 1.20, sigma: 0.01 }, v: { value: 3.40, sigma: 0.05 } }]];
  let worst = 0; const txt = []; for (const [f, inp] of cases) { const cp = parse(f), a = propagate(cp, inp), mc = propagateMC(cp, inp, 200000); const d = Math.abs(a.sigma - mc.sigma) / mc.sigma; worst = Math.max(worst, d); txt.push((d * 100).toFixed(2) + '%'); }
  check('Uncertainty', 'Standard propagation formula vs Monte Carlo (2 × 10⁵ samples), 4 lab formulas', txt.join(', '), '< 2% each', worst < 0.02);
  const R = [[9.8123, 0.0347, '9.81 ± 0.03'], [9.8123, 0.0147, '9.812 ± 0.015'], [1234.5, 26, '1230 ± 30'], [0.004567, 0.000123, '0.00457 ± 0.00012'], [2.0, 0.096, '2.00 ± 0.10']];
  const bad = R.filter(([v, s, t]) => roundMeasurement(v, s).text !== t);
  check('Uncertainty', 'Significant-figure rounding (1 s.f., or 2 when the first digit is 1): 5 worked cases', bad.length ? bad.map(r => roundMeasurement(r[0], r[1]).text).join('; ') : 'all correct', 'exact', !bad.length); }

// ---------- Problem banks (answers verified by SymPy when generated; here: the app's own checker accepts them, and structure is complete)
for (const c of ['mat281', 'mat256', 'mat248', 'phy111', 'phy112']) {
  const L = JSON.parse(fs.readFileSync(new URL(`../src/data/${c}.json`, import.meta.url))), issues = [];
  for (const p of L) {
    if (!p.verified) issues.push(p.id + ' not verified by SymPy');
    const r = checkAnswer(p.answer, p.reference); if (!r.ok) issues.push(p.id + ' stated answer rejected by app');
    else if (r.vals.some((v, i) => Math.abs(v - p.reference[i]) > (p.tol || 1e-9) * Math.abs(p.reference[i]) + 1e-300)) issues.push(p.id + ' app value differs from SymPy');
    const wrong = p.reference.map(v => v === 0 ? 0.02 : v * 1.02).join(','); if (checkAnswer(wrong, p.reference).ok) issues.push(p.id + ' accepts a wrong answer');
    if (p.hints.length !== 3 || !p.solution.length || !p.q || !p.title) issues.push(p.id + ' incomplete');
    if (p.viz) { try { const v = p.viz, pts = [[0.3, 0.7], [1.1, -0.4]]; if (v.f && v.type !== 'graph') pts.forEach(q => compileFn(v.f, ['x', 'y'])(...q)); if (v.type === 'graph') compileFn(v.f, ['x'])(0.5); if (v.F) compileFn(v.F, ['x', 'y'])(0.5, 0.5); if (v.sol) compileFn(v.sol, ['x'])(0.5); if (v.P) { compileFn(v.P, ['x', 'y']); compileFn(v.Q, ['x', 'y']); } } catch (e) { issues.push(p.id + ' picture formula: ' + e.message); } }
  }
  const ids = new Set(L.map(p => p.id));
  const want = c.startsWith('phy') ? 40 : 30; if (c.startsWith('phy') && L.some(p => p.unit === undefined)) issues.push('missing unit');
  check('Problems', `${c.toUpperCase()}: ${L.length} problems — SymPy-verified answers${c.startsWith('phy') ? ' and units' : ''} accepted by the app, wrong answers rejected, 3 hints + solution each, pictures valid`, issues.length ? issues.slice(0, 4).join('; ') : 'all correct', `${want} problems, no issues`, !issues.length && L.length === want && ids.size === want);
}
{ const t = [['2*sqrt(5)', [4.47213595]], ['4.472', [4.47213595]], ['4.5', [4.47213595]], ['e^2-e', [4.67077427]], ['1/2, -1/2, 1', [0.5, -0.5, 1]], ['pi', [3.14159265]], ['0', [0]], ['0.004', [0]], ['2.31e-8', [2.307e-8]], ['3e-8', [2.307e-8]], ['2e-7', [2e-7]], ['1e-7', [2e-7]]];
  const got = t.map(([a, r]) => checkAnswer(a, r).ok), want = [true, true, false, true, true, true, true, false, true, false, true, false];
  check('Problems', 'Answer checker: exact forms, rounded decimals (0.5% tolerance), lists, zero and very small answers (12 cases)', got.every((g, i) => g === want[i]) ? 'all correct' : JSON.stringify(got), 'exact', got.every((g, i) => g === want[i])); }

const pass = results.filter(r => r.pass).length;
console.log(`\n${pass}/${results.length} M3 checks passed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.mkdirSync('reports', { recursive: true }); fs.writeFileSync('reports/validation-m3.json', JSON.stringify({ date: new Date().toISOString(), results }, null, 1));
