// Electrostatics. Field lines are a qualitative picture; flux is computed independently by numerical surface integration.
export const EPS0 = 8.8541878128e-12;               // F/m (CODATA 2018)

// ---- 2D model: infinite line charges (λ, C/m) perpendicular to the plane. E = λ/(2π ε0 r) r̂. 2D Gauss's law is exact.
export function field2D(charges, x, y) {
  let ex = 0, ey = 0;
  for (const c of charges) { const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy, k = c.q / (2 * Math.PI * EPS0 * r2); ex += k * dx; ey += k * dy; }
  return [ex, ey];
}
/** Flux (per unit length) through a circle, trapezoid rule (spectrally accurate for smooth periodic integrands). */
export function flux2DCircle(charges, cx, cy, R, n = 4096) {
  let s = 0;
  for (let i = 0; i < n; i++) { const t = 2 * Math.PI * i / n, nx = Math.cos(t), ny = Math.sin(t); const [ex, ey] = field2D(charges, cx + R * nx, cy + R * ny); s += ex * nx + ey * ny; }
  return s * 2 * Math.PI * R / n;
}
/** Flux through a closed polygon (counter-clockwise vertices), Gauss–Legendre on each edge. */
export function flux2DPolygon(charges, verts, perEdge = 400) {
  const [gx, gw] = gaussLegendre(16); let s = 0;
  for (let k = 0; k < verts.length; k++) {
    const [x0, y0] = verts[k], [x1, y1] = verts[(k + 1) % verts.length], L = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / L, ny = -(x1 - x0) / L;
    for (let p = 0; p < perEdge; p++) for (let q = 0; q < gx.length; q++) {
      const u = (p + 0.5 + 0.5 * gx[q]) / perEdge, [ex, ey] = field2D(charges, x0 + u * (x1 - x0), y0 + u * (y1 - y0));
      s += (ex * nx + ey * ny) * gw[q] * 0.5 * L / perEdge;
    }
  }
  return s;
}
/** Field-line tracing (RK4 along unit field direction) — for display only. */
export function traceLine2D(charges, x, y, step, maxSteps, stopNear) {
  const pts = [[x, y]], dir = (px, py) => { const [ex, ey] = field2D(charges, px, py), m = Math.hypot(ex, ey) || 1; return [ex / m, ey / m]; };
  for (let i = 0; i < maxSteps; i++) {
    const k1 = dir(x, y), k2 = dir(x + step / 2 * k1[0], y + step / 2 * k1[1]), k3 = dir(x + step / 2 * k2[0], y + step / 2 * k2[1]), k4 = dir(x + step * k3[0], y + step * k3[1]);
    x += step / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); y += step / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); pts.push([x, y]);
    if (stopNear && stopNear(x, y)) break;
  }
  return pts;
}

// ---- 3D model: point charges (q, C). E = q/(4π ε0 r²) r̂.
export function field3D(charges, x, y, z) {
  let ex = 0, ey = 0, ez = 0;
  for (const c of charges) { const dx = x - c.x, dy = y - c.y, dz = z - c.z, r2 = dx * dx + dy * dy + dz * dz, k = c.q / (4 * Math.PI * EPS0 * r2 * Math.sqrt(r2)); ex += k * dx; ey += k * dy; ez += k * dz; }
  return [ex, ey, ez];
}
/** Flux through a sphere: Gauss–Legendre in cos θ (panels), trapezoid in φ. */
export function flux3DSphere(charges, c, R, nTheta = 64, nPhi = 256) {
  const [gx, gw] = gaussLegendre(16), panels = nTheta / 8 | 0 || 1; let s = 0;
  for (let p = 0; p < panels; p++) for (let q = 0; q < gx.length; q++) {
    const mu = -1 + 2 * (p + 0.5 + 0.5 * gx[q]) / panels, w = gw[q] / panels, st = Math.sqrt(1 - mu * mu);
    for (let j = 0; j < nPhi; j++) {
      const ph = 2 * Math.PI * j / nPhi, nx = st * Math.cos(ph), ny = st * Math.sin(ph), nz = mu;
      const [ex, ey, ez] = field3D(charges, c[0] + R * nx, c[1] + R * ny, c[2] + R * nz);
      s += (ex * nx + ey * ny + ez * nz) * w * (2 * Math.PI / nPhi) * R * R;
    }
  }
  return s;
}
/** Flux through an axis-aligned box [x0,x1]×[y0,y1]×[z0,z1]: tensor Gauss–Legendre on panels of each face. */
export function flux3DBox(charges, lo, hi, panels = 24) {
  const [gx, gw] = gaussLegendre(8); let s = 0;
  for (let ax = 0; ax < 3; ax++) for (const side of [0, 1]) {
    const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, sign = side ? 1 : -1, fixed = side ? hi[ax] : lo[ax];
    const L1 = hi[a1] - lo[a1], L2 = hi[a2] - lo[a2];
    for (let i = 0; i < panels; i++) for (let j = 0; j < panels; j++) for (let a = 0; a < gx.length; a++) for (let b = 0; b < gx.length; b++) {
      const pt = [0, 0, 0]; pt[ax] = fixed; pt[a1] = lo[a1] + L1 * (i + 0.5 + 0.5 * gx[a]) / panels; pt[a2] = lo[a2] + L2 * (j + 0.5 + 0.5 * gx[b]) / panels;
      const E = field3D(charges, pt[0], pt[1], pt[2]);
      s += sign * E[ax] * gw[a] * gw[b] * 0.25 * (L1 / panels) * (L2 / panels);
    }
  }
  return s;
}

/** Gauss–Legendre nodes and weights on [−1, 1] (Newton iteration on Legendre polynomials). */
const GL = {};
export function gaussLegendre(n) {
  if (GL[n]) return GL[n];
  const x = new Float64Array(n), w = new Float64Array(n);
  for (let i = 0; i < Math.ceil(n / 2); i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (n + 0.5)), pp = 0;
    for (let it = 0; it < 100; it++) {
      let p1 = 1, p2 = 0; for (let j = 1; j <= n; j++) { const p3 = p2; p2 = p1; p1 = ((2 * j - 1) * z * p2 - (j - 1) * p3) / j; }
      pp = n * (z * p1 - p2) / (z * z - 1); const dz = p1 / pp; z -= dz; if (Math.abs(dz) < 1e-15) break;
    }
    x[i] = -z; x[n - 1 - i] = z; w[i] = w[n - 1 - i] = 2 / ((1 - z * z) * pp * pp);
  }
  return (GL[n] = [x, w]);
}
