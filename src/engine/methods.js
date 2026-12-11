// Numerical integration comparison on the harmonic oscillator x'' = −ω²x (ω = 1, x0 = 1, v0 = 0): exact x = cos t.
import { verletStep, rk4Step } from './integrators.js';
export const METHODS = ['euler', 'verlet', 'rk4'];
/** Integrate to time T with step h. Returns {x, v, maxErr, energy: [t, relative energy error] samples}. */
export function oscillate(method, h, T, keep = 0) {
  const n = Math.round(T / h); let x = 1, v = 0, t = 0, maxErr = 0; const E0 = 0.5, path = keep ? [] : null, every = keep ? Math.max(1, Math.floor(n / keep)) : 0;
  const X = new Float64Array([1]), V = new Float64Array([0]), A = new Float64Array([-1]), f = (_, y) => [y[1], -y[0]]; let Y = Float64Array.from([1, 0]);
  for (let i = 1; i <= n; i++) {
    if (method === 'euler') { const xn = x + h * v; v = v - h * x; x = xn; }
    else if (method === 'verlet') { verletStep(X, V, A, q => [-q[0]], h); x = X[0]; v = V[0]; }
    else { Y = rk4Step(f, t, Y, h); x = Y[0]; v = Y[1]; }
    t = i * h; const e = Math.hypot(x - Math.cos(t), v + Math.sin(t)); if (e > maxErr) maxErr = e;
    if (keep && i % every === 0) path.push([t, x, (0.5 * (x * x + v * v) - E0) / E0]);
  }
  return { x, v, maxErr, energyErr: (0.5 * (x * x + v * v) - E0) / E0, path };
}
