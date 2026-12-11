// Statistics helpers: Gaussian random numbers, χ² tail probability, uncertainty propagation, significant-figure rounding.
import { xoshiro128ss } from './rng.js';
import { evalGrad, evaluate } from './expr.js';
/** Standard normal generator (Box–Muller) on top of a seeded xoshiro128**. */
export function gaussian(seed) { const r = xoshiro128ss(seed); let spare = null;
  return () => { if (spare !== null) { const s = spare; spare = null; return s; } let u = 0; while (u === 0) u = r.float(); const v = r.float(), m = Math.sqrt(-2 * Math.log(u)); spare = m * Math.sin(2 * Math.PI * v); return m * Math.cos(2 * Math.PI * v); }; }
// regularised lower incomplete gamma P(a, x) (series / continued fraction, Numerical Recipes style)
function lnGamma(z) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let x = z, y = z, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (const k of c) s += k / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function gammaP(a, x) { if (x <= 0) return 0; if (x < a + 1) { let s = 1 / a, d = s, ap = a; for (let n = 0; n < 500; n++) { d *= x / ++ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-15) break; } return s * Math.exp(-x + a * Math.log(x) - lnGamma(a)); }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-15) break; }
  return 1 - Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h; }
/** Probability of a χ² at least this large with ν degrees of freedom. */
export const chi2Q = (chi2, nu) => 1 - gammaP(nu / 2, chi2 / 2);
/** First-order (linear) propagation for independent inputs: σ_f² = Σ (∂f/∂x_i · σ_i)². inputs: {name: {value, sigma}}. */
export function propagate(compiled, inputs) {
  const names = compiled.vars, vals = Object.fromEntries(names.map(n => [n, inputs[n].value])), { value, grad } = evalGrad(compiled, vals, names);
  const contrib = names.map((n, i) => ({ name: n, partial: grad[i], term: (grad[i] * inputs[n].sigma) ** 2 }));
  const sigma = Math.sqrt(contrib.reduce((a, c) => a + c.term, 0)); contrib.forEach(c => { c.share = sigma ? c.term / (sigma * sigma) : 0; });
  return { value, sigma, contrib };
}
/** Monte Carlo cross-check: sample each input from a normal distribution, return mean and standard deviation of f. */
export function propagateMC(compiled, inputs, N = 100000, seed = 20261211) {
  const g = gaussian(seed), names = compiled.vars, v = {}; let m = 0, s2 = 0;
  for (let k = 1; k <= N; k++) { for (const n of names) v[n] = inputs[n].value + inputs[n].sigma * g(); const f = evaluate(compiled, v), d = f - m; m += d / k; s2 += d * (f - m); }
  return { mean: m, sigma: Math.sqrt(s2 / (N - 1)) };
}
/** Round an uncertainty to 1 significant figure (2 if its first digit is 1) and the value to the same decimal place.
 *  Returns {value, sigma, text, decimals}. */
export function roundMeasurement(value, sigma) {
  if (!(sigma > 0) || !Number.isFinite(value)) return { value, sigma, text: String(value), decimals: null };
  let e = Math.floor(Math.log10(sigma)), lead = Math.floor(sigma / Math.pow(10, e) + 1e-9);
  if (lead >= 10) { e++; lead = 1; }
  const sf = lead === 1 ? 2 : 1, place = e - sf + 1, q = Math.pow(10, place);
  let s = Math.round(sigma / q) * q; if (lead !== 1 && Math.round(sigma / q) === 10) { /* e.g. 0.096 → 0.10 */ }
  const v = Math.round(value / q) * q, dec = Math.max(0, -place);
  return { value: v, sigma: s, decimals: dec, text: `${v.toFixed(dec)} ± ${s.toFixed(dec)}` };
}
