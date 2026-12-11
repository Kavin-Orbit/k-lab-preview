// Introductory Monte Carlo: estimating π, and a 2D lattice random walk (diffusion).
import { xoshiro128ss } from './rng.js';
/** Throw N points into the unit square; 4 × (fraction inside the quarter circle) estimates π. Returns {pi, inside}. */
export function estimatePi(seed, N, rng = xoshiro128ss(seed)) {
  let inside = 0;
  for (let i = 0; i < N; i++) { const x = rng.float(), y = rng.float(); if (x * x + y * y < 1) inside++; }
  return { pi: 4 * inside / N, inside, rng };
}
/** Standard deviation of a single π estimate with N points: σ = 4√(p(1 − p)/N), p = π/4. */
export const piSigma = N => 4 * Math.sqrt((Math.PI / 4) * (1 - Math.PI / 4) / N);
/** W walkers take S unit steps on a square lattice. Returns positions and mean squared displacement after each step
 *  (theory: ⟨r²⟩ = n for n steps, i.e. diffusion with ⟨r²⟩ = 4Dt, D = 1/4 per step). */
export function randomWalk(seed, W, S) {
  const rng = xoshiro128ss(seed), x = new Int32Array(W), y = new Int32Array(W), msd = new Float64Array(S + 1);
  for (let s = 1; s <= S; s++) {
    let sum = 0;
    for (let w = 0; w < W; w++) { const r = rng() >>> 30; if (r === 0) x[w]++; else if (r === 1) x[w]--; else if (r === 2) y[w]++; else y[w]--; sum += x[w] * x[w] + y[w] * y[w]; }
    msd[s] = sum / W;
  }
  return { x, y, msd };
}
