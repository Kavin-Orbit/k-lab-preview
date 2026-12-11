// K-Lab numerics: shared, tested time-stepping methods. All arithmetic in IEEE-754 double precision.

/** Velocity Verlet (symplectic, order 2) for x'' = a(x). State arrays are mutated in place. */
export function verletStep(x, v, a, accel, dt) {
  const n = x.length;
  for (let i = 0; i < n; i++) { v[i] += 0.5 * dt * a[i]; x[i] += dt * v[i]; }
  const an = accel(x);
  for (let i = 0; i < n; i++) { a[i] = an[i]; v[i] += 0.5 * dt * a[i]; }
}

/** Classical Runge–Kutta (order 4) for y' = f(t, y). Returns the new state array. */
export function rk4Step(f, t, y, dt) {
  const n = y.length, tmp = new Float64Array(n);
  const k1 = f(t, y);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * dt * k1[i];
  const k2 = f(t + 0.5 * dt, tmp);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * dt * k2[i];
  const k3 = f(t + 0.5 * dt, tmp);
  for (let i = 0; i < n; i++) tmp[i] = y[i] + dt * k3[i];
  const k4 = f(t + dt, tmp);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return out;
}

/** Observed convergence order from errors at step sizes h, h/2: p = log2(e(h)/e(h/2)). */
export const observedOrder = (eH, eH2) => Math.log2(eH / eH2);
export const relErr = (x, ref) => Math.abs(x - ref) / Math.abs(ref);
