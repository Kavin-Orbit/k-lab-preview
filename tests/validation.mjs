// K-Lab v2.0 automated scientific validation (frozen spec, section 5). Run: node tests/validation.mjs
import fs from 'fs';
import { observedOrder, relErr } from '../src/engine/integrators.js';
import * as K from '../src/engine/kepler.js';
import * as DP from '../src/engine/pendulum.js';
import * as TS from '../src/engine/timescales.js';

const results = [];
const check = (module, name, value, threshold, pass, detail = '') => {
  results.push({ module, name, value, threshold, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  [${module}] ${name}: ${value}  (threshold ${threshold})${detail ? '  — ' + detail : ''}`);
};
const fmt = x => (typeof x === 'number' ? x.toExponential(2) : x);
const t0 = Date.now();

// ---------------- Kepler ----------------
{
  const { MU_SUN: mu, AU } = K.CONST, a = 1.31 * AU, e = 0.42;
  const ref = K.runKepler({ a, e, mu, stepsPerOrbit: 20000, orbits: 100 }); // CR-01
  check('Kepler', 'Energy error, max relative over 100 orbits (Δt = T/20,000)', fmt(ref.maxdE), '< 1e-6', ref.maxdE < 1e-6);
  check('Kepler', 'Angular momentum, max relative', fmt(ref.maxdL), '< 1e-12', ref.maxdL < 1e-12);
  check('Kepler', 'Osculating a, max relative deviation', fmt(ref.maxda), '< 1e-6', ref.maxda < 1e-6);
  check('Kepler', 'Osculating e, max relative deviation', fmt(ref.maxde), '< 1e-6', ref.maxde < 1e-6);
  const dT = relErr(ref.Tmeas, ref.T);
  check('Kepler', `Measured period vs 2π√(a³/μ) (${ref.orbitsCounted} orbits averaged)`, fmt(dT), '< 1e-5', dT < 1e-5, `T = ${(ref.T / K.CONST.YEAR).toFixed(6)} yr`);
  const kr = relErr(ref.Tmeas ** 2 / a ** 3, 4 * Math.PI ** 2 / mu);
  check('Kepler', 'T²/a³ vs 4π²/μ (Sun)', fmt(kr), '< 1e-5', kr < 1e-5);
  // a different central body: Jupiter-mass, orbit a = 2e9 m, e = 0.3
  const muJ = 1.26686534e17, aJ = 2e9;
  const rj = K.runKepler({ a: aJ, e: 0.3, mu: muJ, stepsPerOrbit: 20000, orbits: 20 });
  const krJ = relErr(rj.Tmeas ** 2 / aJ ** 3, 4 * Math.PI ** 2 / muJ);
  check('Kepler', 'T²/a³ vs 4π²/μ (Jupiter-mass central body)', fmt(krJ), '< 1e-5', krJ < 1e-5);
  // convergence order of the energy error (Verlet is order 2)
  // e(h) = maximum relative energy error over the run; h = reference step T/20,000 (CR-01)
  const errs = [20000, 40000, 80000].map(n => K.runKepler({ a, e, mu, stepsPerOrbit: n, orbits: 10 }).maxdE);
  const p1 = observedOrder(errs[0], errs[1]), p2 = observedOrder(errs[1], errs[2]);
  check('Kepler', 'Convergence order, max energy error (h = T/20,000 → h/2 → h/4)', `${p1.toFixed(3)}, ${p2.toFixed(3)}`, '2 ± 0.15', Math.abs(p1 - 2) <= 0.15 && Math.abs(p2 - 2) <= 0.15);
}

// ---------------- Double pendulum ----------------
{
  const P = { m1: 1, m2: 1, l1: 1, l2: 1, g: 9.81 };
  const y0 = [120 * Math.PI / 180, 0, -10 * Math.PI / 180, 0];
  const E0 = DP.energy(y0, P); let maxd = 0;
  DP.run(y0, P, 0.001, 20, (t, y) => { maxd = Math.max(maxd, Math.abs((DP.energy(y, P) - E0) / E0)); });
  check('Double pendulum', 'Relative energy drift (RK4, Δt = 1 ms, 20 s, θ₁=120°, θ₂=−10°, at rest)', fmt(maxd), '< 1e-6', maxd < 1e-6);

  // small-angle normal modes: ω² = (2 ∓ √2) g / l, shapes θ2/θ1 = ±√2
  for (const [label, ratio, w2] of [['slow', Math.SQRT2, (2 - Math.SQRT2) * P.g], ['fast', -Math.SQRT2, (2 + Math.SQRT2) * P.g]]) {
    const A = 1e-3, y = [A, 0, ratio * A, 0], cross = []; let prev = A;
    DP.run(y, P, 0.0005, 30, (t, s) => { if (prev > 0 && s[0] <= 0) cross.push(t); prev = s[0]; });
    const Tm = (cross[cross.length - 1] - cross[0]) / (cross.length - 1), wm = 2 * Math.PI / Tm, wt = Math.sqrt(w2);
    const er = relErr(wm, wt);
    check('Double pendulum', `Small-angle ${label} normal-mode frequency vs √((2${label === 'slow' ? '−' : '+'}√2)g/l)`, `${(er * 100).toFixed(4)}%`, '< 0.5%', er < 0.005, `ω = ${wm.toFixed(5)} vs ${wt.toFixed(5)} rad/s`);
  }

  // convergence: e(h) = maximum state error over [0, 2 s] against a fine reference (Δt = 1/128 ms); h = reference step 1 ms
  const { rk4Step: step } = await import('../src/engine/integrators.js');
  const fd = DP.derivs(P);
  const traj = dt => { const out = []; let y = Float64Array.from(y0), t = 0, every = Math.round(0.001 / dt);
    for (let i = 1; i <= Math.round(2 / dt); i++) { y = step(fd, t, y, dt); t += dt; if (i % every === 0) out.push(y); } return out; };
  const fine = traj(0.0000078125);
  const e = [0.001, 0.0005, 0.00025].map(dt => { let m = 0; traj(dt).forEach((s, k) => { m = Math.max(m, Math.hypot(...s.map((v, i) => v - fine[k][i]))); }); return m; });
  const q1 = observedOrder(e[0], e[1]), q2 = observedOrder(e[1], e[2]);
  check('Double pendulum', 'Convergence order, max state error over 0–2 s (Δt 1 → 0.5 → 0.25 ms)', `${q1.toFixed(3)}, ${q2.toFixed(3)}`, '4 ± 0.15', Math.abs(q1 - 4) <= 0.15 && Math.abs(q2 - 4) <= 0.15);

  // chaos demonstration (informational): two starts 1e-3 rad apart
  const yb = [y0[0] + 1e-3, 0, y0[2], 0]; let ya = Float64Array.from(y0), ybb = Float64Array.from(yb), tdiv = null;
  const f = DP.derivs(P);
  const { rk4Step } = await import('../src/engine/integrators.js');
  for (let i = 1; i <= 20000 && tdiv === null; i++) {
    ya = rk4Step(f, 0, ya, 0.001); ybb = rk4Step(f, 0, ybb, 0.001);
    const pa = DP.bob2(ya, P), pb = DP.bob2(ybb, P);
    if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) > 0.5) tdiv = i * 0.001;
  }
  check('Double pendulum', 'Divergence time of twin runs, Δθ₀ = 1e-3 rad (informational)', `${tdiv?.toFixed(2)} s`, 'reported', true);
}

// ---------------- Time scales ----------------
{
  const cases = [['2016-12-31T23:59:59Z', 36 + 32.184], ['2017-01-01T00:00:00Z', 37 + 32.184], ['2026-12-11T06:00:00Z', 69.184]];
  for (const [d, want] of cases) { const got = TS.ttMinusUtc(new Date(d)); check('Time scales', `TT − UTC at ${d}`, `${got.toFixed(3)} s`, `${want.toFixed(3)} s exactly`, Math.abs(got - want) < 1e-3); }
  const d = new Date('2026-12-11T06:00:00Z'), dut = 0.0111;
  const dj = (TS.jdUT1(d, dut) - TS.julianDateUTC(d)) * 86400;
  check('Time scales', 'UT1 − UTC applied (input 0.0111 s)', `${dj.toFixed(4)} s`, '0.0111 s', Math.abs(dj - dut) < 1e-4);
  // GMST at J2000.0 epoch (2000-01-01 12:00 TT ≈ 11:58:55.816 UTC): IAU value 18.697374558 h (280.46061837°), UT1−UTC ≈ +0.355 s then
  // GMST at 2000-01-01 12:00:00 UT1 (dut1 = 0 with UTC 12:00): IAU reference 18.697374558 h
  const j2k = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));
  const g = TS.gmst(j2k, 0) * 12 / Math.PI, ref = 18.697374558, dsec = Math.abs(g - ref) * 3600;
  check('Time scales', 'GMST at 2000-01-01 12:00 UT1 vs IAU reference 18.697374558 h', `${dsec.toFixed(4)} s of time`, '< 0.01 s', dsec < 0.01);
}

const passed = results.filter(r => r.pass).length;
console.log(`\n${passed}/${results.length} checks passed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/validation.json', JSON.stringify({ date: new Date().toISOString(), node: process.version, results }, null, 1));
process.exit(passed === results.length ? 0 : 1);
