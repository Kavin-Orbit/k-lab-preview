// 1D quantum mechanics in natural units (ħ = 1, m = 1) unless stated. Grid wavefunctions stored as separate re/im arrays.
export const HBAR = 1.054571817e-34, ME = 9.1093837015e-31, EV = 1.602176634e-19, H_PLANCK = 6.62607015e-34;

// ---------- particle in a box (width L, walls at 0 and L)
/** E_n = n² h² / (8 m L²)  (SI). */
export const boxEnergy = (n, L, m = ME) => n * n * H_PLANCK * H_PLANCK / (8 * m * L * L);
/** Eigenfunction ψ_n(x) = sqrt(2/L) sin(nπx/L). */
export const boxPsi = (n, x, L) => Math.sqrt(2 / L) * Math.sin(n * Math.PI * x / L);
/** Superposition Σ c_n ψ_n e^{−iE_n t/ħ}: returns {re, im} arrays on N+1 grid points. coeffs: [{n, c}] (real c, normalised). */
export function boxSuperposition(coeffs, L, N, t, m = ME) {
  const re = new Float64Array(N + 1), im = new Float64Array(N + 1);
  for (const { n, c } of coeffs) { const ph = -boxEnergy(n, L, m) * t / HBAR, cr = c * Math.cos(ph), ci = c * Math.sin(ph);
    for (let j = 0; j <= N; j++) { const s = boxPsi(n, j * L / N, L); re[j] += cr * s; im[j] += ci * s; } }
  return { re, im };
}
/** ∫|ψ|² dx by the trapezoid rule. */
export function norm(re, im, dx) { let s = 0; const n = re.length; for (let j = 0; j < n; j++) { const w = (j === 0 || j === n - 1) ? 0.5 : 1; s += w * (re[j] * re[j] + im[j] * im[j]); } return s * dx; }

// ---------- tunnelling: rectangular barrier V0 on [b0, b0 + w]
/** Analytic transmission for a plane wave of energy E (ħ = m = 1). */
export function barrierT(E, V0, w) {
  if (E <= 0) return 0;
  if (Math.abs(E - V0) < 1e-12) return 1 / (1 + V0 * w * w / 2);   // E = V0 limit: T = 1/(1 + m V0 w²/(2ħ²))
  if (E < V0) { const k = Math.sqrt(2 * (V0 - E)), s = Math.sinh(k * w); return 1 / (1 + V0 * V0 * s * s / (4 * E * (V0 - E))); }
  const k = Math.sqrt(2 * (E - V0)), s = Math.sin(k * w); return 1 / (1 + V0 * V0 * s * s / (4 * E * (E - V0)));
}
/** Energy-averaged transmission for a Gaussian packet with central wavenumber k0 and position width σ:
 *  ⟨T⟩ = ∫ |φ(k)|² T(k²/2) dk, |φ(k)|² ∝ exp(−2σ²(k − k0)²). */
export function averagedT(k0, sigma, V0, w, n = 4001) {
  const sk = 1 / (2 * sigma), lo = Math.max(1e-9, k0 - 8 * sk), hi = k0 + 8 * sk, h = (hi - lo) / (n - 1);
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { const k = lo + i * h, wt = (i === 0 || i === n - 1 ? 1 : i % 2 ? 4 : 2) * Math.exp(-2 * sigma * sigma * (k - k0) ** 2); num += wt * barrierT(k * k / 2, V0, w); den += wt; }
  return num / den;
}
/** Crank–Nicolson solver for i ∂ψ/∂t = [−½ ∂²/∂x² + V] ψ on a uniform grid with ψ = 0 at both ends. */
export class CrankNicolson {
  constructor(x, V, dt) {
    const n = x.length, dx = x[1] - x[0]; this.n = n; this.dx = dx; this.dt = dt; this.V = V;
    this.br = 0; this.bi = -dt / (4 * dx * dx);                                   // off-diagonal (pure imaginary)
    this.ai = new Float64Array(n); for (let j = 0; j < n; j++) this.ai[j] = dt / 2 * (1 / (dx * dx) + V[j]);   // diagonal = 1 + i·ai
    this.cpr = new Float64Array(n); this.cpi = new Float64Array(n); this.dr = new Float64Array(n); this.di = new Float64Array(n);
    // precompute Thomas forward-sweep coefficients c'_j (matrix is fixed)
    const bi = this.bi; let pr = 0, pi = 0;
    for (let j = 0; j < n; j++) { // denom = (1 + i ai) − b·c'_{j−1}, with b = i·bi
      const dr = 1 - (-bi * pi), di = this.ai[j] - (bi * pr);                 // b·c' = (i bi)(pr + i pi) = −bi·pi + i·bi·pr
      const m = dr * dr + di * di; pr = (0 * dr + bi * di) / m; pi = (bi * dr - 0 * di) / m;  // c' = b / denom = i·bi / (dr + i di)
      this.cpr[j] = pr; this.cpi[j] = pi;
    }
  }
  step(re, im) {
    const n = this.n, bi = this.bi, ai = this.ai, dr = this.dr, di = this.di, cpr = this.cpr, cpi = this.cpi;
    // rhs = (1 − i dt/2 H) ψ = ψ − i·ai·ψ − i·bi·(ψ_{j−1} + ψ_{j+1})   (since b = i·bi and the RHS uses its conjugate sign)
    let prr = 0, pri = 0;
    for (let j = 0; j < n; j++) {
      const nr = j + 1 < n ? re[j + 1] : 0, ni = j + 1 < n ? im[j + 1] : 0, lr = j ? re[j - 1] : 0, li = j ? im[j - 1] : 0;
      const sr = lr + nr, si = li + ni;
      let rr = re[j] + ai[j] * im[j] + bi * si, ri = im[j] - ai[j] * re[j] - bi * sr;
      // forward sweep: d'_j = (rhs_j − b·d'_{j−1}) / (diag_j − b·c'_{j−1})
      const br = -bi * pri, bim = bi * prr;                                    // b·d'_{j−1}
      rr -= br; ri -= bim;
      const cr = j ? cpr[j - 1] : 0, ci = j ? cpi[j - 1] : 0, denr = 1 - (-bi * ci), deni = ai[j] - bi * cr, m = denr * denr + deni * deni;
      prr = (rr * denr + ri * deni) / m; pri = (ri * denr - rr * deni) / m; dr[j] = prr; di[j] = pri;
    }
    re[n - 1] = dr[n - 1]; im[n - 1] = di[n - 1];
    for (let j = n - 2; j >= 0; j--) { const xr = re[j + 1], xi = im[j + 1]; re[j] = dr[j] - (cpr[j] * xr - cpi[j] * xi); im[j] = di[j] - (cpr[j] * xi + cpi[j] * xr); }
  }
}
/** Gaussian packet ψ = (2πσ²)^(−1/4) exp(−(x−x0)²/(4σ²)) e^{i k0 x}. */
export function gaussianPacket(x, x0, sigma, k0) {
  const n = x.length, re = new Float64Array(n), im = new Float64Array(n), A = Math.pow(2 * Math.PI * sigma * sigma, -0.25);
  for (let j = 0; j < n; j++) { const g = A * Math.exp(-((x[j] - x0) ** 2) / (4 * sigma * sigma)); re[j] = g * Math.cos(k0 * x[j]); im[j] = g * Math.sin(k0 * x[j]); }
  return { re, im };
}
/** Run a tunnelling experiment; returns transmitted probability, norm drift and timing. */
export function tunnel({ k0 = 2, sigma = 5, V0 = 2, w = 1, xmin = -150, xmax = 150, dx = 0.05, dt = 0.005, x0 = -60, tEnd = null, onFrame = null, frameEvery = 200 }) {
  const n = Math.round((xmax - xmin) / dx) + 1, x = new Float64Array(n), V = new Float64Array(n);
  for (let j = 0; j < n; j++) {   // cell-averaged potential: each cell gets V0 × (fraction of the cell inside [0, w]), so the barrier width is exactly w
    x[j] = xmin + j * dx; const ov = Math.max(0, Math.min(x[j] + dx / 2, w) - Math.max(x[j] - dx / 2, 0)); V[j] = V0 * ov / dx; }
  const { re, im } = gaussianPacket(x, x0, sigma, k0), cn = new CrankNicolson(x, V, dt);
  const N0 = norm(re, im, dx), T = tEnd ?? (Math.abs(x0) + 45) / k0, steps = Math.round(T / dt); let maxDrift = 0;
  for (let s = 1; s <= steps; s++) { cn.step(re, im); if (s % 50 === 0) maxDrift = Math.max(maxDrift, Math.abs(norm(re, im, dx) - N0) / N0); if (onFrame && s % frameEvery === 0) onFrame(s * dt, re, im, x); }
  let trans = 0; for (let j = 0; j < n; j++) if (x[j] > w) trans += (re[j] ** 2 + im[j] ** 2) * dx;
  return { T: trans / N0, maxDrift, steps, n, x, re, im, V };
}
