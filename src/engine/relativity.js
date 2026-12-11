// Special relativity in 1+1 dimensions. Units: c = 1 by default (pass c for SI).
export const gamma = beta => 1 / Math.sqrt(1 - beta * beta);
/** Lorentz boost of event (t, x) into a frame moving at velocity β (in units of c). */
export function boost([t, x], beta, c = 1) { const g = gamma(beta), v = beta * c; return [g * (t - v * x / (c * c)), g * (x - v * t)]; }
/** Invariant interval s² = (cΔt)² − Δx² between two events. */
export const interval = ([t1, x1], [t2, x2], c = 1) => (c * (t2 - t1)) ** 2 - (x2 - x1) ** 2;
/** Relativistic velocity addition (units of c). */
export const addVel = (u, v) => (u + v) / (1 + u * v);

// ---- Numerically stable form used by the simulation: light-cone coordinates u = ct − x, v = ct + x.
// A boost with rapidity η = atanh β multiplies u by e^{η} and v by e^{−η}; rapidities of successive boosts add.
// The interval is s² = Δu·Δv — a product, so no catastrophic cancellation even at β → 1.
export const rapidity = beta => Math.atanh(beta);
export const toLC = ([t, x], c = 1) => [c * t - x, c * t + x];
export const fromLC = ([u, v], c = 1) => [(u + v) / (2 * c), (v - u) / 2];
export const boostLC = ([u, v], eta) => [Math.exp(eta) * u, Math.exp(-eta) * v];
export const intervalLC = ([u1, v1], [u2, v2]) => (u2 - u1) * (v2 - v1);
