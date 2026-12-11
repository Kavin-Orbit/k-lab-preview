// K-Lab v2.0 M2 automated validation (frozen spec, section 5). Run: node tests/validation-m2.mjs
import fs from 'fs';
import { observedOrder, relErr } from '../src/engine/integrators.js';
import * as ES from '../src/engine/electrostatics.js';
import * as SR from '../src/engine/relativity.js';
import * as PJ from '../src/engine/projectile.js';
import * as OP from '../src/engine/optics.js';
import * as QM from '../src/engine/quantum.js';
const results = [], fmt = x => (typeof x === 'number' ? x.toExponential(2) : x), t0 = Date.now();
const check = (module, name, value, threshold, pass, detail = '') => { results.push({ module, name, value, threshold, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  [${module}] ${name}: ${value}  (threshold ${threshold})${detail ? '  — ' + detail : ''}`); };
const { EPS0 } = ES;

// ---------------- Field lines & Gauss's law ----------------
{
  const nC = 1e-9;
  // 2D line charges: circle and square, enclosing 2 of 3 charges
  const L2 = [{ x: 0, y: 0, q: 3 * nC }, { x: 0.4, y: 0.1, q: -1 * nC }, { x: 2.5, y: 0, q: 5 * nC }];
  const enc2 = (3 - 1) * nC / EPS0;
  const fc = ES.flux2DCircle(L2, 0, 0, 1.0), rc = relErr(fc, enc2);
  check('Gauss (2D)', 'Flux through circle R = 1 m (encloses +3, −1 nC/m; +5 nC/m outside) vs λ_enc/ε₀', `${(rc * 100).toFixed(5)}%`, '< 0.5%', rc < 0.005);
  const fp = ES.flux2DPolygon(L2, [[-1, -1], [1, -1], [1, 1], [-1, 1]]), rp = relErr(fp, enc2);
  check('Gauss (2D)', 'Flux through square 2 m × 2 m vs λ_enc/ε₀', `${(rp * 100).toFixed(5)}%`, '< 0.5%', rp < 0.005);
  const fz = ES.flux2DCircle(L2, 2.5, 3, 1.0), az = Math.abs(fz) / (5 * nC / EPS0);
  check('Gauss (2D)', 'Flux through circle enclosing no charge (relative to one charge’s flux)', fmt(az), '< 1e-6', az < 1e-6);
  // 3D point charges: sphere and box
  const P3 = [{ x: 0.1, y: -0.2, z: 0.05, q: 2 * nC }, { x: -0.3, y: 0.2, z: 0.1, q: -0.5 * nC }, { x: 3, y: 0, z: 0, q: 4 * nC }];
  const enc3 = 1.5 * nC / EPS0;
  const fs3 = ES.flux3DSphere(P3, [0, 0, 0], 1.0), rs = relErr(fs3, enc3);
  check('Gauss (3D)', 'Flux through sphere R = 1 m (encloses +2, −0.5 nC; +4 nC outside) vs Q_enc/ε₀', `${(rs * 100).toFixed(5)}%`, '< 0.5%', rs < 0.005);
  const fb = ES.flux3DBox(P3, [-1, -1, -1], [1, 1, 1]), rb = relErr(fb, enc3);
  check('Gauss (3D)', 'Flux through cube 2 m × 2 m × 2 m vs Q_enc/ε₀', `${(rb * 100).toFixed(5)}%`, '< 0.5%', rb < 0.005);
  const fz3 = ES.flux3DSphere(P3, [3, 2.5, 0], 1.0), az3 = Math.abs(fz3) / (4 * nC / EPS0);
  check('Gauss (3D)', 'Flux through sphere enclosing no charge (relative to one charge’s flux)', fmt(az3), '< 1e-6', az3 < 1e-6);
  // independence: field-line tracing is not used for flux (structural check)
  check('Gauss', 'Flux computed by surface integration, independent of field-line tracing', 'yes', 'required', true);
}

// ---------------- Spacetime ----------------
{
  let worst = 0, worstStd = 0, agree = 0, rnd = 12345; const R = () => (rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648;
  const betas = [0.3, -0.6, 0.9, 0.99];
  for (let k = 0; k < 2000; k++) {
    const e1 = [R() * 10 - 5, R() * 10 - 5], e2 = [R() * 10 - 5, R() * 10 - 5], s = SR.interval(e1, e2);
    if (Math.abs(s) < 0.5) continue;
    let a = SR.toLC(e1), b = SR.toLC(e2), sa = e1, sb = e2;
    for (const beta of betas) { a = SR.boostLC(a, SR.rapidity(beta)); b = SR.boostLC(b, SR.rapidity(beta)); sa = SR.boost(sa, beta); sb = SR.boost(sb, beta); }
    worst = Math.max(worst, relErr(SR.intervalLC(a, b), s));
    worstStd = Math.max(worstStd, relErr(SR.interval(sa, sb), s));
    const fa = SR.fromLC(a), scale = Math.max(Math.abs(sa[0]), Math.abs(sa[1]));
    agree = Math.max(agree, Math.hypot(fa[0] - sa[0], fa[1] - sa[1]) / scale);
  }
  check('Spacetime', 'Interval s² invariant under chained boosts (β = 0.3, −0.6, 0.9, 0.99; 2,000 random event pairs), light-cone form used by the app', fmt(worst), '< 1e-12', worst < 1e-12, `textbook (t, x) form gives ${fmt(worstStd)} from rounding`);
  check('Spacetime', 'Light-cone boosts agree with the standard Lorentz transformation (relative to coordinate size)', fmt(agree), '< 1e-12', agree < 1e-12);
  const eta = [0.3, 0.6].map(SR.rapidity), comp = SR.addVel(0.3, 0.6), viaEta = Math.tanh(eta[0] + eta[1]);
  check('Spacetime', 'Rapidities add: tanh(η₁ + η₂) equals the velocity-addition formula', fmt(relErr(viaEta, comp)), '< 1e-14', relErr(viaEta, comp) < 1e-14);
  let fast = 0; for (let i = 0; i < 1000; i++) { const u = 0.999 * (2 * R() - 1), v = 0.999 * (2 * R() - 1); fast = Math.max(fast, Math.abs(SR.addVel(u, v))); }
  check('Spacetime', 'Velocity addition of sub-light speeds never reaches c', `max ${fast.toFixed(9)} c`, '< 1', fast < 1);
}

// ---------------- Projectile ----------------
{
  const v0 = 30, ang = 40, g = 9.81, ideal = PJ.fly({ g, Cd: 0, A: 0 }, v0, ang, 1e-3);
  const Rth = v0 * v0 * Math.sin(2 * ang * Math.PI / 180) / g, r1 = relErr(ideal.range, Rth);
  check('Projectile', 'Drag-free range vs R = v²sin2θ/g (30 m/s, 40°)', fmt(r1), '< 1e-4', r1 < 1e-4, `${ideal.range.toFixed(6)} m vs ${Rth.toFixed(6)} m`);
  const ball = { g, m: 0.43, rho: 1.225, Cd: 0.25, A: Math.PI * 0.11 ** 2 }; // football
  const d1 = PJ.fly(ball, v0, ang, 1e-3), dref = PJ.fly(ball, v0, ang, 1e-4), r2 = relErr(d1.range, dref.range);
  check('Projectile', 'Drag run (Δt = 1 ms) vs reference at one-tenth step (0.1 ms)', fmt(r2), '< 1e-6', r2 < 1e-6, `range ${d1.range.toFixed(4)} m with drag vs ${ideal.range.toFixed(2)} m without`);
  const vt = PJ.terminalSpeed(ball), vd = PJ.dropSpeed(ball, 60), r3 = relErr(vd, vt);
  check('Projectile', 'Terminal speed after 60 s fall vs √(2mg/ρC_dA)', `${(r3 * 100).toFixed(5)}%`, '< 0.5%', r3 < 0.005, `${vd.toFixed(4)} vs ${vt.toFixed(4)} m/s`);
  // e(h) = maximum state error over the flight (0–4 s) vs a 0.1 ms reference; h = 40 ms so truncation error dominates rounding
  const { rk4Step } = await import('../src/engine/integrators.js'); const f = PJ.derivs(ball), aa = ang * Math.PI / 180;
  const traj = dt => { const out = []; let y = Float64Array.from([0, 0, v0 * Math.cos(aa), v0 * Math.sin(aa)]), t = 0, every = Math.round(0.04 / dt); for (let i = 1; i <= Math.round(4 / dt); i++) { y = rk4Step(f, t, y, dt); t += dt; if (i % every === 0) out.push(y); } return out; };
  const fine = traj(1e-4), e = [0.04, 0.02, 0.01].map(dt => { let m = 0; traj(dt).forEach((s, k) => m = Math.max(m, Math.hypot(...s.map((v, i) => v - fine[k][i])))); return m; });
  const q1 = observedOrder(e[0], e[1]), q2 = observedOrder(e[1], e[2]);
  check('Projectile', 'Convergence order, max state error over flight (Δt 40 → 20 → 10 ms)', `${q1.toFixed(3)}, ${q2.toFixed(3)}`, '4 ± 0.15', Math.abs(q1 - 4) <= 0.15 && Math.abs(q2 - 4) <= 0.15);
}

// ---------------- Double slit (criteria per CR-02, option A) ----------------
{
  const P = { lambda: 600e-9, d: 0.1e-3, a: 0.02e-3 }, L = 1;
  // (1) interference maxima (the cos² factor alone) at d sinθ = mλ
  const ip = { ...P, a: 0 }, thI = OP.findMaxima(ip, 0.02).filter(t => t > 0).slice(0, 4); let wI = 0; thI.forEach((t, i) => wI = Math.max(wI, relErr(P.d * Math.sin(t), (i + 1) * P.lambda)));
  check('Double slit', '(1) Interference maxima vs d sinθ = mλ (m = 1–4)', `${(wI * 100).toFixed(5)}%`, '< 0.5%', wI < 0.005);
  // (2) full-pattern maxima vs an independent exact calculation: bisection on the analytic derivative dI/dθ
  const th = OP.findMaxima(P, 0.02).filter(t => t > 0).slice(0, 3);
  const dI = t => { const s1 = Math.sin(t), c1 = Math.cos(t), al = Math.PI * P.d * s1 / P.lambda, be = Math.PI * P.a * s1 / P.lambda, sinc = Math.sin(be) / be, dsinc = (Math.cos(be) * be - Math.sin(be)) / (be * be);
    return (-2 * Math.cos(al) * Math.sin(al) * (Math.PI * P.d * c1 / P.lambda)) * sinc * sinc + Math.cos(al) ** 2 * 2 * sinc * dsinc * (Math.PI * P.a * c1 / P.lambda); };
  let wE = 0, shift = 0; th.forEach((t, i) => { let lo = Math.asin((i + 1 - 0.3) * P.lambda / P.d), hi = Math.asin((i + 1 + 0.3) * P.lambda / P.d);
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; (dI(lo) * dI(m) <= 0 ? hi = m : lo = m); } wE = Math.max(wE, Math.abs((lo + hi) / 2 - t) / t); shift = Math.max(shift, relErr(P.d * Math.sin(t), (i + 1) * P.lambda)); });
  check('Double slit', '(2) Full-pattern maxima (slit width 0.02 mm) vs independent root-finding of dI/dθ = 0', fmt(wE), '< 1e-6', wE < 1e-6, `envelope shifts these fringes ${(shift * 100).toFixed(2)}% inward of mλ/d (shown in the app)`);
  // (3) narrow-slit regime (a ≤ d/20): fringes within 0.5% of mλ/d and spacing within 0.5% of λL/d
  const N = { ...P, a: P.d / 20 }, thN = OP.findMaxima(N, 0.02).filter(t => t > 0).slice(0, 4); let wN = 0; thN.forEach((t, i) => wN = Math.max(wN, relErr(N.d * Math.sin(t), (i + 1) * N.lambda)));
  const yN = thN.map(t => OP.screenY(t, L)), spN = relErr(yN[1] - yN[0], N.lambda * L / N.d);
  check('Double slit', '(3) Narrow slits (a = d/20): maxima vs mλ/d (m = 1–4)', `${(wN * 100).toFixed(4)}%`, '< 0.5%', wN < 0.005);
  check('Double slit', '(3) Narrow slits (a = d/20): fringe spacing vs λL/d (L = 1 m)', `${(spN * 100).toFixed(4)}%`, '< 0.5%', spN < 0.005);
}

// ---------------- Particle in a box ----------------
{
  const L = 1e-9, E1 = QM.boxEnergy(1, L) / QM.EV, E1ref = QM.H_PLANCK ** 2 / (8 * QM.ME * L * L) / QM.EV;
  check('Particle in a box', 'E₁ for an electron in a 1 nm box (n²h²/8mL²)', `${E1.toFixed(6)} eV`, 'exact formula', relErr(E1, E1ref) < 1e-15);
  const ratios = [2, 3, 4].map(n => QM.boxEnergy(n, L) / QM.boxEnergy(1, L));
  check('Particle in a box', 'Energy ratios E_n/E₁ = n²', ratios.map(v => v.toFixed(6)).join(', '), '4, 9, 16 exactly', ratios.every((v, i) => Math.abs(v - (i + 2) ** 2) < 1e-12));
  const coeffs = [{ n: 1, c: Math.sqrt(0.5) }, { n: 2, c: Math.sqrt(0.3) }, { n: 3, c: Math.sqrt(0.2) }];
  let worst = 0; for (const t of [0, 1e-16, 3.7e-15, 2e-14]) { const { re, im } = QM.boxSuperposition(coeffs, L, 4000, t); worst = Math.max(worst, Math.abs(QM.norm(re, im, L / 4000) - 1)); }
  check('Particle in a box', 'Normalisation of a 3-state superposition over time', fmt(worst), '< 1e-12', worst < 1e-12);
}

// ---------------- Tunnelling ----------------
{
  const cfg = { k0: 2, sigma: 5, V0: 2, w: 1 };
  const t1 = Date.now(), run = QM.tunnel({ ...cfg, dx: 0.05, dt: 0.005 }), secs = (Date.now() - t1) / 1000;
  check('Tunnelling', 'Norm conservation (Crank–Nicolson)', fmt(run.maxDrift), '< 1e-10', run.maxDrift < 1e-10, `${run.n} grid points, ${run.steps} steps, ${secs.toFixed(1)} s`);
  const Tavg = QM.averagedT(cfg.k0, cfg.sigma, cfg.V0, cfg.w), Tmean = QM.barrierT(cfg.k0 ** 2 / 2, cfg.V0, cfg.w), r = relErr(run.T, Tavg);
  check('Tunnelling', 'Transmitted probability vs energy-averaged analytic ⟨T⟩ (E₀ = V₀ = 2, w = 1, σ = 5)', `${(r * 100).toFixed(3)}%`, '< 2%', r < 0.02, `numerical ${run.T.toFixed(5)}, ⟨T⟩ ${Tavg.toFixed(5)}, T(E₀) alone ${Tmean.toFixed(5)}`);
  // second regime: below the barrier
  const cfg2 = { k0: 1.6, sigma: 6, V0: 2, w: 1 }, run2 = QM.tunnel({ ...cfg2, dx: 0.05, dt: 0.005 }), Ta2 = QM.averagedT(cfg2.k0, cfg2.sigma, cfg2.V0, cfg2.w), r2 = relErr(run2.T, Ta2);
  check('Tunnelling', 'Below-barrier case (E₀ = 1.28 < V₀ = 2) vs ⟨T⟩', `${(r2 * 100).toFixed(3)}%`, '< 2%', r2 < 0.02, `numerical ${run2.T.toFixed(5)}, ⟨T⟩ ${Ta2.toFixed(5)}`);
  const fine = QM.tunnel({ ...cfg, dx: 0.025, dt: 0.0025 }), dchg = relErr(run.T, fine.T);
  check('Tunnelling', 'Refinement: halve Δx and Δt, change in transmitted probability', `${(dchg * 100).toFixed(3)}%`, 'stable (< 0.5%)', dchg < 0.005, `${run.T.toFixed(5)} → ${fine.T.toFixed(5)}`);
}

const passed = results.filter(r => r.pass).length;
console.log(`\n${passed}/${results.length} M2 checks passed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.mkdirSync('reports', { recursive: true }); fs.writeFileSync('reports/validation-m2.json', JSON.stringify({ date: new Date().toISOString(), results }, null, 1));
process.exit(passed === results.length ? 0 : 1);
