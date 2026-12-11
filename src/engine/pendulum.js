// Double pendulum, point masses on massless rods. State y = [θ1, ω1, θ2, ω2]. Lagrangian equations of motion.
import { rk4Step } from './integrators.js';

export function derivs(p) {
  const { m1, m2, l1, l2, g } = p;
  return (t, y) => {
    const [t1, w1, t2, w2] = y, d = t1 - t2, s = Math.sin(d), c = Math.cos(d);
    const den = 2 * m1 + m2 - m2 * Math.cos(2 * t1 - 2 * t2);
    const a1 = (-g * (2 * m1 + m2) * Math.sin(t1) - m2 * g * Math.sin(t1 - 2 * t2)
      - 2 * s * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * c)) / (l1 * den);
    const a2 = (2 * s * (w1 * w1 * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(t1) + w2 * w2 * l2 * m2 * c)) / (l2 * den);
    return [w1, a1, w2, a2];
  };
}
export function energy(y, p) {
  const { m1, m2, l1, l2, g } = p, [t1, w1, t2, w2] = y;
  const T = 0.5 * (m1 + m2) * l1 * l1 * w1 * w1 + 0.5 * m2 * l2 * l2 * w2 * w2 + m2 * l1 * l2 * w1 * w2 * Math.cos(t1 - t2);
  const V = -(m1 + m2) * g * l1 * Math.cos(t1) - m2 * g * l2 * Math.cos(t2);
  return T + V;
}
export function run(y0, p, dt, duration, onStep) {
  const f = derivs(p); let y = Float64Array.from(y0), t = 0;
  const n = Math.round(duration / dt);
  for (let i = 0; i < n; i++) { y = rk4Step(f, t, y, dt); t += dt; if (onStep) onStep(t, y); }
  return y;
}
/** Position of the lower bob (x right, y up, pivot at origin). */
export const bob2 = (y, p) => [p.l1 * Math.sin(y[0]) + p.l2 * Math.sin(y[2]), -p.l1 * Math.cos(y[0]) - p.l2 * Math.cos(y[2])];
