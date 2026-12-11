// Fourier series of standard waves on one period [−π, π], and a radix-2 FFT for spectra.
// f(t) = Σ b_n sin(n t) (all three waves are odd functions, so every a_n = 0).
export const WAVES = {
  square: { f: t => (t > 0 ? 1 : t < 0 ? -1 : 0), jumps: [0], b: n => (n % 2 ? 4 / (n * Math.PI) : 0), label: 'Square' },
  triangle: { f: t => (Math.abs(t) <= Math.PI / 2 ? t : Math.sign(t) * Math.PI - t) * 2 / Math.PI, jumps: [-Math.PI / 2, Math.PI / 2], b: n => (n % 2 ? 8 / (Math.PI * Math.PI * n * n) * (((n - 1) / 2) % 2 ? -1 : 1) : 0), label: 'Triangle' },
  sawtooth: { f: t => t / Math.PI, jumps: [], b: n => 2 * (n % 2 ? 1 : -1) / (n * Math.PI), label: 'Sawtooth' }
};
import { gaussLegendre } from './electrostatics.js';
const [GLX, GLW] = gaussLegendre(48);
/** Numerical b_n = (1/π)∫ f(t) sin(nt) dt, splitting [−π, π] at the wave's corners/jumps and sub-panels so
 *  every piece is smooth (Gauss–Legendre is then accurate to rounding). Independent of the analytic formula. */
export function coefficient(wave, n) {
  const w = WAVES[wave], cuts = [-Math.PI, ...w.jumps, Math.PI].sort((a, b) => a - b); let s = 0;
  const panels = Math.max(4, 2 * n);
  for (let k = 0; k + 1 < cuts.length; k++) {
    const A = cuts[k], B = cuts[k + 1], h = (B - A) / panels;
    for (let p = 0; p < panels; p++) { const a = A + p * h, m = a + h / 2, r = h / 2;
      for (let i = 0; i < GLX.length; i++) { const t = m + r * GLX[i]; s += GLW[i] * r * w.f(t) * Math.sin(n * t); } }
  }
  return s / Math.PI;
}
/** Partial sum with harmonics 1…N at time t. */
export function partialSum(wave, N, t) { const w = WAVES[wave]; let s = 0; for (let n = 1; n <= N; n++) { const b = w.b(n); if (b) s += b * Math.sin(n * t); } return s; }
/** In-place iterative radix-2 FFT. re, im: Float64Array of length 2^k. */
export function fft(re, im) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
/** Gibbs overshoot of the square wave's N-harmonic partial sum: (max − 1) / jump, found by refining near the first peak t ≈ π/(N+1). */
export function gibbsOvershoot(N) {
  const Nodd = N % 2 ? N : N - 1; let lo = 0.2 * Math.PI / (Nodd + 1), hi = 2 * Math.PI / (Nodd + 1);
  const d = t => { let s = 0; for (let n = 1; n <= Nodd; n += 2) s += Math.cos(n * t); return s; };   // derivative ∝ Σ cos(nt), first zero = peak
  for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; (d(lo) * d(m) <= 0 ? hi = m : lo = m); }
  return (partialSum('square', Nodd, (lo + hi) / 2) - 1) / 2;
}
/** Wilbraham–Gibbs constant: overshoot fraction of the jump as N → ∞ = Si(π)/π − 1/2 ≈ 0.0894898722. */
export const GIBBS_LIMIT = 0.0894898722360836;
