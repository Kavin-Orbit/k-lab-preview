// Two-body Kepler problem (central body fixed, test particle orbiting). SI units.
import { verletStep } from './integrators.js';

export const CONST = {
  MU_SUN: 1.32712440018e20,      // GM☉, m^3 s^-2 (IAU)
  AU: 1.495978707e11,            // m (IAU 2012)
  YEAR: 365.25 * 86400           // Julian year, s
};

/** Initial state at perihelion for semi-major axis a (m), eccentricity e, parameter mu. */
export function perihelionState(a, e, mu) {
  const rp = a * (1 - e);
  const vp = Math.sqrt(mu * (1 + e) / (a * (1 - e)));
  return { x: new Float64Array([rp, 0]), v: new Float64Array([0, vp]) };
}
export const period = (a, mu) => 2 * Math.PI * Math.sqrt(a ** 3 / mu);
export const accelFn = mu => x => { const r = Math.hypot(x[0], x[1]), k = -mu / (r * r * r); return [k * x[0], k * x[1]]; };
export const energy = (x, v, mu) => 0.5 * (v[0] ** 2 + v[1] ** 2) - mu / Math.hypot(x[0], x[1]);
export const angMom = (x, v) => x[0] * v[1] - x[1] * v[0];
/** Osculating semi-major axis and eccentricity from a state vector. */
export function elements(x, v, mu) {
  const r = Math.hypot(x[0], x[1]), v2 = v[0] ** 2 + v[1] ** 2, rv = x[0] * v[0] + x[1] * v[1];
  const a = 1 / (2 / r - v2 / mu);
  const ex = ((v2 - mu / r) * x[0] - rv * v[0]) / mu, ey = ((v2 - mu / r) * x[1] - rv * v[1]) / mu;
  return { a, e: Math.hypot(ex, ey) };
}

/** Integrate with velocity Verlet; returns diagnostics. stepsPerOrbit sets dt = T/stepsPerOrbit. */
export function runKepler({ a, e, mu, stepsPerOrbit, orbits, sampleEvery = 10 }) {
  const T = period(a, mu), dt = T / stepsPerOrbit;
  const { x, v } = perihelionState(a, e, mu);
  const acc = accelFn(mu), aNow = Float64Array.from(acc(x));
  const E0 = energy(x, v, mu), L0 = angMom(x, v);
  let maxdE = 0, maxdL = 0, maxda = 0, maxde = 0;
  const crossings = []; let prevY = x[1], t = 0;
  const N = stepsPerOrbit * orbits;
  for (let i = 1; i <= N; i++) {
    const py = x[1], px = x[0];
    verletStep(x, v, aNow, acc, dt); t += dt;
    // perihelion-direction crossing: y goes from negative to non-negative with x > 0 (linear interpolation)
    if (py < 0 && x[1] >= 0 && x[0] > 0) crossings.push(t - dt * x[1] / (x[1] - py));
    if (i % sampleEvery === 0) {
      maxdE = Math.max(maxdE, Math.abs((energy(x, v, mu) - E0) / E0));
      maxdL = Math.max(maxdL, Math.abs((angMom(x, v) - L0) / L0));
      const el = elements(x, v, mu);
      maxda = Math.max(maxda, Math.abs(el.a - a) / a); maxde = Math.max(maxde, Math.abs(el.e - e) / e);
    }
  }
  const Tmeas = crossings.length > 1 ? (crossings[crossings.length - 1] - crossings[0]) / (crossings.length - 1) : NaN;
  return { T, dt, Tmeas, maxdE, maxdL, maxda, maxde, orbitsCounted: crossings.length - 1 };
}
