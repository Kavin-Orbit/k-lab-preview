// Double slit, Fraunhofer (far-field) diffraction. Two slits of width a, centre separation d, wavelength λ.
/** Relative intensity at angle θ: I/I0 = cos²(π d sinθ/λ) · sinc²(π a sinθ/λ). */
export function intensity(theta, { lambda, d, a }) {
  const s = Math.sin(theta), beta = Math.PI * a * s / lambda, alpha = Math.PI * d * s / lambda;
  const sinc = beta === 0 ? 1 : Math.sin(beta) / beta; return Math.cos(alpha) ** 2 * sinc * sinc;
}
/** Screen position y for angle θ at distance L (flat screen): y = L tan θ. */
export const screenY = (theta, L) => L * Math.tan(theta);
/** Locate intensity maxima on the screen by scanning and parabolic refinement. Returns angles (θ ≥ 0). */
export function findMaxima(p, thetaMax, n = 200000) {
  const out = [], h = thetaMax / n; let a = intensity(0, p), b = intensity(h, p);
  out.push(0);
  for (let i = 2; i <= n; i++) { const c = intensity(i * h, p); if (b > a && b >= c && b > 1e-6) { const den = a - 2 * b + c; out.push((i - 1) * h + (den ? 0.5 * h * (a - c) / den : 0)); } a = b; b = c; }
  return out;
}
