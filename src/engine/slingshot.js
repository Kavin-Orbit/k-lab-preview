// Slingshot game engine (spec 4.8). Real Newtonian gravity on the shared, tested velocity Verlet integrator.
// Units: distance in AU, the Sun's GM = 1, so a circular orbit at 1 AU has speed 1 (= 29.78 km/s) and period 2π (= 1 year).
// Planets move on fixed circular orbits. The probe feels the Sun and every planet. Planet masses are scaled up and sizes
// enlarged so flybys are visible at screen scale (stated in the game); the gravity law itself is exact.
import { verletStep } from './integrators.js';

export const KMS = 29.7847;                  // km/s per speed unit (Earth's mean orbital speed)
export const DAYS = 365.25 / (2 * Math.PI);  // days per time unit
export const SUN_R = 0.06;                   // crash radius of the Sun (AU)

export function planetState(p, t) {
  const w = Math.sqrt(1 / (p.r ** 3)), a = p.phase + w * t, v = Math.sqrt(1 / p.r);
  return { x: p.r * Math.cos(a), y: p.r * Math.sin(a), vx: -v * Math.sin(a), vy: v * Math.cos(a) };
}

/** Launch state: from the home planet at time `wait`, burn dv in a direction angle (deg): 0 = along the planet's motion, +90 = away from the Sun. */
export function launchState(level, c) {
  const home = level.planets[level.home], s = planetState(home, c.wait);
  const vh = Math.hypot(s.vx, s.vy), ux = s.vx / vh, uy = s.vy / vh, rh = Math.hypot(s.x, s.y), ox = s.x / rh, oy = s.y / rh;
  const th = c.angle * Math.PI / 180, dx = Math.cos(th) * ux + Math.sin(th) * ox, dy = Math.cos(th) * uy + Math.sin(th) * oy;
  return { x: [s.x, s.y], v: [s.vx + c.dv * dx, s.vy + c.dv * dy], t: c.wait };
}

function placeAll(P, t, out) { for (let i = 0; i < P.length; i++) { const p = P[i], a = p.phase + p.w * t; out[i][0] = p.r * Math.cos(a); out[i][1] = p.r * Math.sin(a); } }

/**
 * Fly a mission. Goals (level.goal): { type: 'ring', r } reach a distance from the Sun;
 * { type: 'planet', target } enter a planet's capture zone (planet.zone); { type: 'tour', seq: [i...], then: goal } visit planets in order, then the final goal.
 * Returns { status: 'success' | 'crash' | 'lost' | 'timeout', t, path, hit, visited, flybys }.
 */
export function simulate(level, c, opt = {}) {
  const P = level.planets.map(p => ({ ...p, w: Math.sqrt(1 / (p.r ** 3)) })), home = level.home, L = launchState(level, c);
  const N = P.length, now = P.map(() => [0, 0]), next = P.map(() => [0, 0]), grav = [];
  for (let i = 0; i < N; i++) if (P[i].mu && i !== home) grav.push(i);
  // acceleration from the Sun and every planet, with planets placed at the end of the step (positions in `next`)
  const acc = x => { const r = Math.hypot(x[0], x[1]), k = -1 / (r * r * r); let ax = k * x[0], ay = k * x[1];
    for (const i of grav) { const dx = x[0] - next[i][0], dy = x[1] - next[i][1], d = Math.hypot(dx, dy), kk = -P[i].mu / (d * d * d); ax += kk * dx; ay += kk * dy; }
    return [ax, ay]; };
  const x = L.x.slice(), v = L.v.slice(); let t = L.t; placeAll(P, t, next); const a = acc(x); placeAll(P, t, now);
  const tEnd = c.wait + level.maxT, rec = opt.record !== false, path = rec ? [[x[0], x[1], t]] : null;
  const goal = level.goal, seq = goal.type === 'tour' ? goal.seq.slice() : [], fin = goal.type === 'tour' ? goal.then : goal;
  const visited = [], flybys = {}; let n = 0, leftHome = false;
  const h0 = level.h || 0.01;
  while (t < tEnd) {
    // step size: smaller near the Sun and near planets so close flybys are resolved
    let h = Math.min(h0, 0.02 * Math.pow(Math.hypot(x[0], x[1]), 1.5));
    for (const i of grav) { const d = Math.hypot(x[0] - now[i][0], x[1] - now[i][1]); h = Math.min(h, 0.03 * Math.pow(d, 1.5) / Math.sqrt(P[i].mu)); }
    h = Math.max(h, 2e-6);
    placeAll(P, t + h, next); verletStep(x, v, a, acc, h); t += h; n++;
    for (let i = 0; i < N; i++) { now[i][0] = next[i][0]; now[i][1] = next[i][1]; }
    const rs = Math.hypot(x[0], x[1]);
    if (rs < SUN_R) return done('crash', 'Sun');
    if (rs > (level.bound || 12)) return fin.type === 'ring' && rs >= fin.r && !seq.length ? done('success') : done('lost');
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(x[0] - now[i][0], x[1] - now[i][1]);
      if (i === home) { if (d > 3 * P[i].R) leftHome = true; if (!leftHome) continue; }
      if (d < P[i].R) return done('crash', P[i].name);
      if (P[i].mu && d < (flybys[i] ?? Infinity)) flybys[i] = d;
      if (seq.length && seq[0] === i && d < P[i].zone) { visited.push(i); seq.shift(); }
    }
    if (!seq.length) {
      if (fin.type === 'ring' && rs >= fin.r) return done('success');
      if (fin.type === 'inner' && rs <= fin.r) return done('success');
      if (fin.type === 'planet') { const q = now[fin.target]; if (Math.hypot(x[0] - q[0], x[1] - q[1]) < P[fin.target].zone) return done('success'); }
    }
    if (rec && n % 6 === 0) path.push([x[0], x[1], t]);
  }
  return done('timeout');
  function done(status, hit) { if (rec) path.push([x[0], x[1], t]); return { status, t, path, hit, visited, flybys, steps: n, x: x.slice(), v: v.slice() }; }
}

/** Slider grid for each control (the solver searches exactly these values, so every proven solution can be dialled in). */
export const STEP = { wait: 1 / DAYS, angle: 0.5, dv: 0.01 / KMS };
export function snap(c) { return { wait: Math.round(c.wait / STEP.wait) * STEP.wait, angle: Math.round(c.angle / STEP.angle) * STEP.angle, dv: Math.round(c.dv / STEP.dv) * STEP.dv }; }

/**
 * Automatic solver: coarse grid over waiting time and direction, bisection-like search on Δv, then local refinement on the slider grid.
 * Returns the lowest-Δv successful set-up found, or null.
 */
export function solve(level, o = {}) {
  const W = level.waitMax ?? 0, maxDv = level.budget, ok = c => simulate(level, c, { record: false }).status === 'success';
  const waits = []; const nw = o.nw ?? Math.max(1, Math.round(W / (o.dw ?? 0.15))); for (let i = 0; i <= nw; i++) waits.push(nw ? W * i / nw : 0);
  // directions: fine steps near along-motion (0°) and against-motion (180°), where efficient burns lie; coarse elsewhere
  const angles = []; for (let a = -40; a <= 40; a += o.fa ?? 2) angles.push(a); for (let a = 140; a <= 220; a += o.fa ?? 2) angles.push(a > 180 ? a - 360 : a);
  for (let a = -180; a < 180; a += o.da ?? 10) if (!angles.some(b => Math.abs(b - a) < 1e-9) && Math.abs(a) > 40 && Math.abs(a) < 140) angles.push(a);
  const dvs = []; for (let k = 1; k <= (o.ndv ?? 24); k++) dvs.push(maxDv * k / (o.ndv ?? 24));
  let best = null;
  outer: for (const dv of dvs) for (const wait of waits) for (const angle of angles) { const c = snap({ wait, angle, dv }); if (ok(c)) { best = c; break outer; } }
  if (!best) return null;
  // local refinement on the slider grid: try smaller Δv with small changes of wait and angle
  let improved = true, guard = 0;
  while (improved && guard++ < 400) {
    improved = false;
    for (const dw of [0, -1, 1, -3, 3, -8, 8]) for (const da of [0, -0.5, 0.5, -1, 1, -2, 2, -4, 4]) {
      const c = snap({ wait: Math.min(W, Math.max(0, best.wait + dw * STEP.wait)), angle: best.angle + da, dv: best.dv - STEP.dv });
      if (ok(c)) { best = c; improved = true; break; }
    }
  }
  return best;
}

/** Stars from Δv used: 3 within 10% of the solver's best, 2 within 35%, otherwise 1. */
export const stars = (dv, best) => (dv <= best * 1.10 + 1e-12 ? 3 : dv <= best * 1.35 + 1e-12 ? 2 : 1);
