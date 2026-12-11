// Weighted least-squares fits: straight line (closed form), power law and exponential (Levenberg–Marquardt on the
// original data, started from the log-linear fit). Uncertainties: σ_y per point (absolute), covariance = (JᵀWJ)⁻¹.
import { chi2Q } from './stats.js';
export const MODELS = {
  linear: { label: 'Straight line', eq: 'y = a + b·x', params: ['a', 'b'], f: (x, [a, b]) => a + b * x, J: (x, p) => [1, x] },
  power: { label: 'Power law', eq: 'y = A·xⁿ', params: ['A', 'n'], f: (x, [A, n]) => A * Math.pow(x, n), J: (x, [A, n]) => [Math.pow(x, n), A * Math.pow(x, n) * Math.log(x)] },
  exponential: { label: 'Exponential', eq: 'y = A·e^(k·x)', params: ['A', 'k'], f: (x, [A, k]) => A * Math.exp(k * x), J: (x, [A, k]) => [Math.exp(k * x), A * x * Math.exp(k * x)] }
};
function lineFit(x, y, s) {
  let S = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0;
  for (let i = 0; i < x.length; i++) { const w = 1 / (s[i] * s[i]); S += w; Sx += w * x[i]; Sy += w * y[i]; Sxx += w * x[i] * x[i]; Sxy += w * x[i] * y[i]; }
  const D = S * Sxx - Sx * Sx, a = (Sxx * Sy - Sx * Sxy) / D, b = (S * Sxy - Sx * Sy) / D;
  return { p: [a, b], cov: [[Sxx / D, -Sx / D], [-Sx / D, S / D]] };
}
const inv2 = m => { const d = m[0][0] * m[1][1] - m[0][1] * m[1][0]; return [[m[1][1] / d, -m[0][1] / d], [-m[1][0] / d, m[0][0] / d]]; };
/** Fit model to points with absolute uncertainties s (all > 0). Returns parameters, standard errors, covariance, χ², ν, p-value, residuals. */
export function fit(model, x, y, s) {
  const M = MODELS[model], n = x.length; if (n < 3) throw new Error('Need at least 3 points');
  if (s.some(v => !(v > 0))) throw new Error('Every point needs an uncertainty greater than zero');
  let p, cov, iters = 0;
  if (model === 'linear') ({ p, cov } = lineFit(x, y, s));
  else {
    if (y.some(v => v <= 0) || (model === 'power' && x.some(v => v <= 0))) throw new Error(model === 'power' ? 'Power law needs positive x and y' : 'Exponential needs positive y');
    const lx = model === 'power' ? x.map(Math.log) : x, ly = y.map(Math.log), ls = s.map((v, i) => v / y[i]);
    const st = lineFit(lx, ly, ls); p = [Math.exp(st.p[0]), st.p[1]];
    const chi = q => x.reduce((a, xi, i) => a + ((y[i] - M.f(xi, q)) / s[i]) ** 2, 0);
    let lam = 1e-3, c = chi(p);
    for (iters = 0; iters < 200; iters++) {
      const A = [[0, 0], [0, 0]], g = [0, 0];
      for (let i = 0; i < n; i++) { const J = M.J(x[i], p), w = 1 / (s[i] * s[i]), r = y[i] - M.f(x[i], p); for (let a = 0; a < 2; a++) { g[a] += w * J[a] * r; for (let b = 0; b < 2; b++) A[a][b] += w * J[a] * J[b]; } }
      const B = [[A[0][0] * (1 + lam), A[0][1]], [A[1][0], A[1][1] * (1 + lam)]], Bi = inv2(B), dp = [Bi[0][0] * g[0] + Bi[0][1] * g[1], Bi[1][0] * g[0] + Bi[1][1] * g[1]], q = [p[0] + dp[0], p[1] + dp[1]], cq = chi(q);
      if (cq < c) { const done = Math.abs(c - cq) <= 1e-14 * Math.max(1, c) && Math.abs(dp[0]) <= 1e-13 * Math.abs(p[0]) && Math.abs(dp[1]) <= 1e-13 * Math.abs(p[1]); p = q; c = cq; lam = Math.max(lam / 10, 1e-12); if (done) break; }
      else { lam *= 10; if (lam > 1e12) break; }
    }
    const A = [[0, 0], [0, 0]]; for (let i = 0; i < n; i++) { const J = M.J(x[i], p), w = 1 / (s[i] * s[i]); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) A[a][b] += w * J[a] * J[b]; }
    cov = inv2(A);
  }
  const res = x.map((xi, i) => y[i] - M.f(xi, p)), chi2 = res.reduce((a, r, i) => a + (r / s[i]) ** 2, 0), nu = n - 2;
  return { model, p, err: [Math.sqrt(cov[0][0]), Math.sqrt(cov[1][1])], cov, chi2, nu, redChi2: chi2 / nu, pValue: chi2Q(chi2, nu), residuals: res, iters };
}
/** χ² of data against a fixed theory curve (no fitted parameters): ν = n. */
export function chi2Theory(fn, x, y, s) { const chi2 = x.reduce((a, xi, i) => a + ((y[i] - fn(xi)) / s[i]) ** 2, 0); return { chi2, nu: x.length, pValue: chi2Q(chi2, x.length) }; }
