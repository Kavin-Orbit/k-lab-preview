// Projectile with optional quadratic air drag. State y = [x, z, vx, vz] (z up). RK4, fixed step.
import { rk4Step } from './integrators.js';
export function derivs({ g = 9.81, m = 1, rho = 1.225, Cd = 0, A = 0 }) {
  const k = 0.5 * rho * Cd * A / m;
  return (t, y) => { const v = Math.hypot(y[2], y[3]); return [y[2], y[3], -k * v * y[2], -g - k * v * y[3]]; };
}
/** Fly until the projectile returns to z = 0 (descending); landing point by cubic Hermite interpolation. Returns range, time, path. */
export function fly(p, v0, angleDeg, dt = 1e-3, keepPath = false) {
  const f = derivs(p), a = angleDeg * Math.PI / 180; let y = Float64Array.from([0, 0, v0 * Math.cos(a), v0 * Math.sin(a)]), t = 0;
  const path = keepPath ? [[0, 0]] : null; let maxH = 0;
  for (let i = 0; i < 1e8; i++) {
    const yn = rk4Step(f, t, y, dt); maxH = Math.max(maxH, yn[1]);
    if (keepPath && i % 10 === 0) path.push([yn[0], yn[1]]);
    if (yn[1] < 0 && i > 0) {
      // cubic Hermite in z(τ) on [0, dt] using z and dz/dt = vz; solve z = 0 by bisection, then x at that τ (Hermite in x with vx)
      const h = (p0, m0, p1, m1, s) => { const s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * dt * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * dt * m1; };
      let lo = 0, hi = 1; for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; (h(y[1], y[3], yn[1], yn[3], mid) > 0 ? lo = mid : hi = mid); }
      const s = (lo + hi) / 2, x = h(y[0], y[2], yn[0], yn[2], s);
      if (keepPath) path.push([x, 0]);
      return { range: x, time: t + s * dt, maxHeight: maxH, path };
    }
    y = yn; t += dt;
  }
}
/** Terminal speed for quadratic drag: v_t = sqrt(2 m g / (ρ Cd A)). */
export const terminalSpeed = ({ g = 9.81, m = 1, rho = 1.225, Cd, A }) => Math.sqrt(2 * m * g / (rho * Cd * A));
/** Drop from rest for duration T; returns speed at the end. */
export function dropSpeed(p, T, dt = 1e-3) { const f = derivs(p); let y = Float64Array.from([0, 0, 0, 0]), t = 0; const n = Math.round(T / dt); for (let i = 0; i < n; i++) { y = rk4Step(f, t, y, dt); t += dt; } return Math.hypot(y[2], y[3]); }
