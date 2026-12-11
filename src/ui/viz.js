// Mathematical views shared by Mathematics Studio and problem pages. Each view(canvas, spec) returns a stop() function.
import { compileFn } from '../engine/expr.js';
import { fitCanvas } from './util.js';

const C = { bg: '#0A0B0D', grid: '#1D2229', axis: '#3A4250', blue: '#5AA9FF', amber: '#FFB454', green: '#4ADE80', tx: '#E8EAED', mu: '#8B93A0' };
function frame(canvas, draw) { const F = fitCanvas(canvas, () => requestAnimationFrame(() => draw(ctx(), F.get()))); const ctx = () => { const { dpr } = F.get(), c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); return c; }; return { F, redraw: () => draw(ctx(), F.get()) }; }
function axes(c, w, h, X, Y, xr, yr) {
  c.clearRect(0, 0, w, h); c.font = '11px PlexMono, monospace'; c.lineWidth = 1;
  const step = v => { const p = Math.pow(10, Math.floor(Math.log10(v / 5))); return [1, 2, 5, 10].map(m => m * p).find(s => v / s <= 8); };
  const sx = step(xr[1] - xr[0]), sy = step(yr[1] - yr[0]);
  c.strokeStyle = C.grid; c.fillStyle = C.mu;
  for (let v = Math.ceil(xr[0] / sx) * sx; v <= xr[1] + 1e-9; v += sx) { c.beginPath(); c.moveTo(X(v), 0); c.lineTo(X(v), h); c.stroke(); if (Math.abs(v) > 1e-9) c.fillText(+v.toPrecision(3), X(v) + 3, Math.min(h - 4, Math.max(12, Y(0) + 13))); }
  for (let v = Math.ceil(yr[0] / sy) * sy; v <= yr[1] + 1e-9; v += sy) { c.beginPath(); c.moveTo(0, Y(v)); c.lineTo(w, Y(v)); c.stroke(); if (Math.abs(v) > 1e-9) c.fillText(+v.toPrecision(3), Math.min(w - 30, Math.max(3, X(0) + 4)), Y(v) - 3); }
  c.strokeStyle = C.axis; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(0), 0); c.lineTo(X(0), h); c.moveTo(0, Y(0)); c.lineTo(w, Y(0)); c.stroke();
}
const mapper = (w, h, xr, yr, pad = 6) => ({ X: x => pad + (x - xr[0]) / (xr[1] - xr[0]) * (w - 2 * pad), Y: y => h - pad - (y - yr[0]) / (yr[1] - yr[0]) * (h - 2 * pad), ix: px => xr[0] + (px - pad) / (w - 2 * pad) * (xr[1] - xr[0]), iy: py => yr[0] + (h - pad - py) / (h - 2 * pad) * (yr[1] - yr[0]) });
function arrow(c, x0, y0, x1, y1, col, wd = 1.3, head = 5) { const a = Math.atan2(y1 - y0, x1 - x0); c.strokeStyle = c.fillStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - head * Math.cos(a - 0.45), y1 - head * Math.sin(a - 0.45)); c.lineTo(x1 - head * Math.cos(a + 0.45), y1 - head * Math.sin(a + 0.45)); c.fill(); }
function curve(c, X, Y, f, x0, x1, col, wd = 2, n = 600, yr) { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); let on = false; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = f(x); if (!Number.isFinite(y) || (yr && (y < yr[0] - 10 * (yr[1] - yr[0]) || y > yr[1] + 10 * (yr[1] - yr[0])))) { on = false; continue; } on ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)); on = true; } c.stroke(); }
function label(c, text, x = 8, y = 16, col = C.tx) { c.font = '11px PlexMono, monospace'; const w = c.measureText(text).width; c.fillStyle = 'rgba(10,11,13,.82)'; c.fillRect(x - 4, y - 12, w + 8, 17); c.fillStyle = col; c.fillText(text, x, y); }
const heat = t => { t = Math.max(0, Math.min(1, t)); const a = [[20, 40, 90], [40, 110, 200], [90, 170, 255], [255, 190, 110], [255, 140, 60]], s = t * (a.length - 1), i = Math.min(a.length - 2, Math.floor(s)), u = s - i; return a[i].map((v, k) => Math.round(v + (a[i + 1][k] - v) * u)); };

/** 3D surface z = f(x,y), shaded quads, drag to rotate. */
export function surface(canvas, spec) {
  const f = compileFn(spec.f, ['x', 'y']), [a, b] = spec.range || [-2, 2], N = spec.n || 36; let yaw = -0.7, pitch = 0.55;
  const Z = []; let zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i <= N; i++) { Z.push([]); for (let j = 0; j <= N; j++) { const x = a + (b - a) * i / N, y = a + (b - a) * j / N, z = f(x, y); Z[i].push(z); if (Number.isFinite(z)) { zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); } } }
  if (zmax === zmin) zmax = zmin + 1; const zs = (b - a) / (zmax - zmin) * 0.8;
  const { F, redraw } = frame(canvas, (c, { w, h }) => {
    c.clearRect(0, 0, w, h); const S = Math.min(w, h) / ((b - a) * 1.9), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), mid = (a + b) / 2, zm = (zmax + zmin) / 2;
    const P = (x, y, z) => { const X = x - mid, Y = y - mid, Zz = (z - zm) * zs, x1 = X * cy - Y * sy, y1 = X * sy + Y * cy; return [w / 2 + x1 * S, h / 2 - (Zz * cp - y1 * sp) * S, y1 * cp + Zz * sp]; };
    const quads = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const zz = [Z[i][j], Z[i + 1][j], Z[i + 1][j + 1], Z[i][j + 1]]; if (!zz.every(Number.isFinite)) continue;
      const xs = [a + (b - a) * i / N, a + (b - a) * (i + 1) / N], ys = [a + (b - a) * j / N, a + (b - a) * (j + 1) / N], pts = [P(xs[0], ys[0], zz[0]), P(xs[1], ys[0], zz[1]), P(xs[1], ys[1], zz[2]), P(xs[0], ys[1], zz[3])];
      const ux = xs[1] - xs[0], uz = ((zz[1] + zz[2]) - (zz[0] + zz[3])) / 2 * zs, vy = ys[1] - ys[0], vz = ((zz[2] + zz[3]) - (zz[0] + zz[1])) / 2 * zs, nx = -uz * vy, ny = -ux * vz, nz = ux * vy, nl = Math.hypot(nx, ny, nz) || 1;
      const lit = 0.45 + 0.55 * Math.abs((nx * -0.4 + ny * -0.5 + nz * 0.77) / nl);
      quads.push({ pts, d: pts.reduce((s, p) => s + p[2], 0), t: ((zz[0] + zz[2]) / 2 - zmin) / (zmax - zmin), lit }); }
    quads.sort((p, q) => q.d - p.d);
    for (const q of quads) { const [r, g, bb] = heat(0.15 + 0.85 * q.t).map(v => Math.round(v * q.lit)); c.fillStyle = `rgb(${r},${g},${bb})`; c.strokeStyle = 'rgba(10,11,13,.35)'; c.beginPath(); q.pts.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); }
    const O = P(a, a, zmin); [[P(b, a, zmin), 'x'], [P(a, b, zmin), 'y'], [P(a, a, zmax), 'z']].forEach(([p, l]) => { arrow(c, O[0], O[1], p[0], p[1], C.tx, 1.2); c.fillText(l, p[0] + 5, p[1]); });
    label(c, `z = ${spec.f}  ·  drag to rotate`); label(c, `z from ${zmin.toPrecision(3)} to ${zmax.toPrecision(3)}`, 8, h - 8, C.mu);
  });
  let drag = null; canvas.style.touchAction = 'none';
  canvas.onpointerdown = e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => { if (!drag) return; yaw += (e.clientX - drag[0]) * 0.01; pitch = Math.max(-0.2, Math.min(1.45, pitch + (e.clientY - drag[1]) * 0.01)); drag = [e.clientX, e.clientY]; redraw(); };
  canvas.onpointerup = () => { drag = null; };
  return () => F.stop();
}
/** Contour (heat) map of f(x,y), with gradient arrow and optional direction at a point. */
export function contour(canvas, spec) {
  const f = compileFn(spec.f, ['x', 'y']), [a, b] = spec.range || [-3, 3];
  const { F } = frame(canvas, (c, { w, h }) => {
    const side = Math.min(w, h), ox = (w - side) / 2, m = mapper(side, side, [a, b], [a, b]), n = 120, vals = []; let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = f(a + (b - a) * (i + 0.5) / n, b - (b - a) * (j + 0.5) / n); vals.push(v); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
    c.clearRect(0, 0, w, h); const cell = side / n, levels = 14;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const t = (vals[i * n + j] - lo) / (hi - lo || 1), band = Math.floor(t * levels) / levels, [r, g, bb] = heat(band); c.fillStyle = `rgba(${r},${g},${bb},.85)`; c.fillRect(ox + i * cell, j * cell, cell + 0.6, cell + 0.6); }
    c.save(); c.translate(ox, 0); c.strokeStyle = 'rgba(232,234,237,.35)'; c.beginPath(); c.moveTo(m.X(0), 0); c.lineTo(m.X(0), side); c.moveTo(0, m.Y(0)); c.lineTo(side, m.Y(0)); c.stroke();
    if (spec.point) { const [px, py] = spec.point, e = 1e-5, gx = (f(px + e, py) - f(px - e, py)) / (2 * e), gy = (f(px, py + e) - f(px, py - e)) / (2 * e), L = Math.hypot(gx, gy) || 1, len = (b - a) * 0.18;
      arrow(c, m.X(px), m.Y(py), m.X(px + gx / L * len), m.Y(py + gy / L * len), C.tx, 2.2, 8); c.fillStyle = C.tx; c.fillText('∇f', m.X(px + gx / L * len) + 6, m.Y(py + gy / L * len));
      if (spec.dir) { arrow(c, m.X(px), m.Y(py), m.X(px + spec.dir[0] * len), m.Y(py + spec.dir[1] * len), C.green, 2.2, 8); c.fillStyle = C.green; c.fillText('û', m.X(px + spec.dir[0] * len) + 6, m.Y(py + spec.dir[1] * len)); }
      c.fillStyle = '#0A0B0D'; c.beginPath(); c.arc(m.X(px), m.Y(py), 5, 0, 7); c.fill(); c.strokeStyle = C.tx; c.stroke(); }
    c.restore(); label(c, `level sets of ${spec.f}  (dark = low, orange = high)`);
  });
  return () => F.stop();
}
/** 2D vector field (P, Q) with optional circle (for Green’s theorem). */
export function field(canvas, spec) {
  const P = compileFn(spec.P, ['x', 'y']), Q = compileFn(spec.Q, ['x', 'y']), [a, b] = spec.range || [-3, 3];
  const { F } = frame(canvas, (c, { w, h }) => {
    const yr = [a * h / w, b * h / w], m = mapper(w, h, [a, b], yr); axes(c, w, h, m.X, m.Y, [a, b], yr);
    const n = 17, dx = (b - a) / n; let mx = 0; const pts = [];
    for (let x = a + dx / 2; x < b; x += dx) for (let y = yr[0] + dx / 2; y < yr[1]; y += dx) { const u = P(x, y), v = Q(x, y), L = Math.hypot(u, v); if (Number.isFinite(L)) { pts.push([x, y, u, v, L]); mx = Math.max(mx, L); } }
    for (const [x, y, u, v, L] of pts) { if (!L) continue; const s = dx * 0.42 / L, t = Math.sqrt(L / mx); arrow(c, m.X(x - u * s), m.Y(y - v * s), m.X(x + u * s), m.Y(y + v * s), `rgba(90,169,255,${0.35 + 0.65 * t})`, 1.3, 5); }
    if (spec.circle) { c.strokeStyle = C.amber; c.lineWidth = 2; c.beginPath(); c.ellipse(m.X(0), m.Y(0), m.X(spec.circle) - m.X(0), m.Y(0) - m.Y(spec.circle), 0, 0, 2 * Math.PI); c.stroke(); }
    label(c, spec.label || `F = (${spec.P}, ${spec.Q})`);
  });
  return () => F.stop();
}
/** Slope field for y' = F(x, y), with an exact solution curve; tap to start a new solution (RK4). */
export function slope(canvas, spec) {
  const Fy = compileFn(spec.F, ['x', 'y']), sol = spec.sol ? compileFn(spec.sol, ['x']) : null, [x0, x1, y0, y1] = spec.range; let extra = [];
  const rk = (x, y, hstep, n) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { const k1 = Fy(x, y), k2 = Fy(x + hstep / 2, y + hstep / 2 * k1), k3 = Fy(x + hstep / 2, y + hstep / 2 * k2), k4 = Fy(x + hstep, y + hstep * k3); y += hstep / 6 * (k1 + 2 * k2 + 2 * k3 + k4); x += hstep; if (!Number.isFinite(y)) break; p.push([x, y]); } return p; };
  const { F, redraw } = frame(canvas, (c, { w, h }) => {
    const m = mapper(w, h, [x0, x1], [y0, y1]); axes(c, w, h, m.X, m.Y, [x0, x1], [y0, y1]);
    const nx = 22, ny = 16, sx = (x1 - x0) / nx, sy = (y1 - y0) / ny; c.strokeStyle = 'rgba(139,147,160,.75)'; c.lineWidth = 1.1;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + (i + 0.5) * sx, y = y0 + (j + 0.5) * sy, s = Fy(x, y); if (!Number.isFinite(s)) continue; const px = (m.X(x + 1) - m.X(x)), py = (m.Y(y + s) - m.Y(y)), L = Math.hypot(px, py) || 1, len = Math.min(w / nx, h / ny) * 0.36; c.beginPath(); c.moveTo(m.X(x) - px / L * len, m.Y(y) - py / L * len); c.lineTo(m.X(x) + px / L * len, m.Y(y) + py / L * len); c.stroke(); }
    if (sol) curve(c, m.X, m.Y, x => sol(x), x0, x1, C.amber, 2.4, 600, [y0, y1]);
    for (const p of extra) { c.strokeStyle = C.blue; c.lineWidth = 1.8; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(m.X(x), m.Y(y)) : c.moveTo(m.X(x), m.Y(y))); c.stroke(); }
    label(c, `y′ = ${spec.F}`); label(c, sol ? 'amber: the solution  ·  tap to draw another' : 'tap to draw a solution', 8, 34, C.mu);
  });
  canvas.onclick = e => { const r = canvas.getBoundingClientRect(), { w, h } = F.get(), m = mapper(w, h, [x0, x1], [y0, y1]), x = m.ix(e.clientX - r.left), y = m.iy(e.clientY - r.top), hstep = (x1 - x0) / 400;
    extra.push([...rk(x, y, -hstep, 400).reverse(), ...rk(x, y, hstep, 400).slice(1)]); if (extra.length > 6) extra.shift(); redraw(); };
  return () => F.stop();
}
/** Graph of y = f(x) on [a, b], automatic y range. */
export function graph(canvas, spec) {
  const fs = (Array.isArray(spec.f) ? spec.f : [spec.f]).map(s => compileFn(s, ['x'])), [a, b] = spec.range, cols = [C.blue, C.amber, C.green, '#F87171'];
  const { F } = frame(canvas, (c, { w, h }) => {
    let lo = Infinity, hi = -Infinity; fs.forEach(f => { for (let i = 0; i <= 400; i++) { const v = f(a + (b - a) * i / 400); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } } });
    if (spec.y) [lo, hi] = spec.y; if (!(hi > lo)) { lo -= 1; hi += 1; } const pad = (hi - lo) * 0.1, yr = [Math.min(lo - pad, spec.zero === false ? lo - pad : Math.min(0, lo - pad)), Math.max(hi + pad, 0)], m = mapper(w, h, [a, b], yr);
    axes(c, w, h, m.X, m.Y, [a, b], yr); fs.forEach((f, i) => curve(c, m.X, m.Y, f, a, b, cols[i % 4], 2.2, 800, yr));
    (Array.isArray(spec.f) ? spec.f : [spec.f]).forEach((s, i) => label(c, `y = ${s}`, 8, 16 + 18 * i, cols[i % 4]));
  });
  return () => F.stop();
}
/** Parametric curve (x(t), y(t)). */
export function parametric(canvas, spec) {
  const fx = compileFn(spec.x, ['t']), fy = compileFn(spec.y, ['t']), [t0, t1] = spec.t, n = 1500, pts = [];
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; pts.push([fx(t), fy(t)]); }
  const ok = pts.filter(p => p.every(Number.isFinite)); let xr = [Math.min(...ok.map(p => p[0])), Math.max(...ok.map(p => p[0]))], yr = [Math.min(...ok.map(p => p[1])), Math.max(...ok.map(p => p[1]))];
  const { F } = frame(canvas, (c, { w, h }) => {
    const cx = (xr[0] + xr[1]) / 2, cy = (yr[0] + yr[1]) / 2, span = Math.max(xr[1] - xr[0], (yr[1] - yr[0]) * w / h, 1e-6) * 1.15, X = [cx - span / 2, cx + span / 2], Y = [cy - span * h / w / 2, cy + span * h / w / 2], m = mapper(w, h, X, Y);
    axes(c, w, h, m.X, m.Y, X, Y); c.strokeStyle = C.blue; c.lineWidth = 2.2; c.beginPath(); let on = false; pts.forEach(([x, y]) => { if (!Number.isFinite(x) || !Number.isFinite(y)) { on = false; return; } on ? c.lineTo(m.X(x), m.Y(y)) : c.moveTo(m.X(x), m.Y(y)); on = true; }); c.stroke();
    const [sx, sy] = pts[0]; c.fillStyle = C.green; c.beginPath(); c.arc(m.X(sx), m.Y(sy), 5, 0, 7); c.fill(); label(c, `x = ${spec.x},  y = ${spec.y}`); label(c, `t from ${+t0.toPrecision(3)} to ${+t1.toPrecision(3)}  (green dot: start)`, 8, 34, C.mu);
  });
  return () => F.stop();
}
/** Phase portrait of x' = A x (2×2), with eigen-directions. */
export function phase(canvas, spec) {
  const A = spec.A, [a, b] = spec.range || [-2, 2];
  const { F } = frame(canvas, (c, { w, h }) => {
    const yr = [a * h / w, b * h / w], m = mapper(w, h, [a, b], yr); axes(c, w, h, m.X, m.Y, [a, b], yr);
    const f = (x, y) => [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
    for (let k = 0; k < 16; k++) { const ang = 2 * Math.PI * k / 16; let x = 0.95 * b * Math.cos(ang), y = 0.95 * yr[1] * Math.sin(ang); const hstep = 0.01; c.strokeStyle = 'rgba(90,169,255,.8)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(m.X(x), m.Y(y));
      for (let i = 0; i < 800; i++) { const [u, v] = f(x, y), [u2, v2] = f(x + hstep / 2 * u, y + hstep / 2 * v); x += hstep * u2; y += hstep * v2; c.lineTo(m.X(x), m.Y(y)); if (Math.abs(x) > 3 * b) break; } c.stroke(); }
    const tr = A[0][0] + A[1][1], det = A[0][0] * A[1][1] - A[0][1] * A[1][0], disc = tr * tr - 4 * det;
    if (disc >= 0) [(tr + Math.sqrt(disc)) / 2, (tr - Math.sqrt(disc)) / 2].forEach(l => { const v = Math.abs(A[0][1]) > 1e-12 ? [A[0][1], l - A[0][0]] : [l - A[1][1], A[1][0]], L = Math.hypot(...v) || 1; c.strokeStyle = C.amber; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(m.X(-v[0] / L * 9), m.Y(-v[1] / L * 9)); c.lineTo(m.X(v[0] / L * 9), m.Y(v[1] / L * 9)); c.stroke(); c.setLineDash([]); });
    label(c, 'Trajectories of x′ = Ax  ·  amber: eigenvector directions');
  });
  return () => F.stop();
}
/** Matrix transformation: grid, unit square and basis vectors morph from I to M; real eigenvectors shown. */
export function matrix(canvas, spec, opts = {}) {
  let M = spec.M, t = 0, raf = 0, last = 0;
  const { F, redraw } = frame(canvas, (c, { w, h }) => {
    const ext = Math.max(2.5, ...[[1, 0], [0, 1], [1, 1], [1, -1]].map(([x, y]) => Math.hypot(M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y) * 1.25)) * Math.max(1, w / h), yr = [-ext * h / w, ext * h / w], m = mapper(w, h, [-ext, ext], yr), e = t * t * (3 - 2 * t);
    const T = [[1 + (M[0][0] - 1) * e, M[0][1] * e], [M[1][0] * e, 1 + (M[1][1] - 1) * e]], ap = (x, y) => [T[0][0] * x + T[0][1] * y, T[1][0] * x + T[1][1] * y];
    c.clearRect(0, 0, w, h); c.strokeStyle = C.grid; c.lineWidth = 1; for (let k = -Math.ceil(ext); k <= Math.ceil(ext); k++) { c.beginPath(); c.moveTo(m.X(k), 0); c.lineTo(m.X(k), h); c.moveTo(0, m.Y(k)); c.lineTo(w, m.Y(k)); c.stroke(); }
    c.strokeStyle = 'rgba(90,169,255,.28)'; const G = Math.ceil(ext) + 2; for (let k = -G; k <= G; k++) { c.beginPath(); let p = ap(k, -G); c.moveTo(m.X(p[0]), m.Y(p[1])); p = ap(k, G); c.lineTo(m.X(p[0]), m.Y(p[1])); p = ap(-G, k); c.moveTo(m.X(p[0]), m.Y(p[1])); p = ap(G, k); c.lineTo(m.X(p[0]), m.Y(p[1])); c.stroke(); }
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => ap(x, y)); c.fillStyle = 'rgba(255,180,84,.22)'; c.strokeStyle = C.amber; c.lineWidth = 1.6; c.beginPath(); sq.forEach(([x, y], i) => i ? c.lineTo(m.X(x), m.Y(y)) : c.moveTo(m.X(x), m.Y(y))); c.closePath(); c.fill(); c.stroke();
    const i1 = ap(1, 0), j1 = ap(0, 1); arrow(c, m.X(0), m.Y(0), m.X(i1[0]), m.Y(i1[1]), C.green, 2.4, 9); arrow(c, m.X(0), m.Y(0), m.X(j1[0]), m.Y(j1[1]), '#F87171', 2.4, 9);
    if (e > 0.999) { const tr = M[0][0] + M[1][1], det = M[0][0] * M[1][1] - M[0][1] * M[1][0], disc = tr * tr - 4 * det;
      if (disc >= -1e-12) [(tr + Math.sqrt(Math.max(0, disc))) / 2, (tr - Math.sqrt(Math.max(0, disc))) / 2].forEach(l => { const v = Math.abs(M[0][1]) > 1e-12 ? [M[0][1], l - M[0][0]] : Math.abs(M[1][0]) > 1e-12 ? [l - M[1][1], M[1][0]] : null; const vs = v ? [v] : [[1, 0], [0, 1]]; vs.forEach(u => { const L = Math.hypot(...u); c.strokeStyle = 'rgba(232,234,237,.6)'; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(m.X(-u[0] / L * 2 * ext), m.Y(-u[1] / L * 2 * ext)); c.lineTo(m.X(u[0] / L * 2 * ext), m.Y(u[1] / L * 2 * ext)); c.stroke(); c.setLineDash([]); }); }); }
    const det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
    label(c, 'green: where (1,0) goes   red: where (0,1) goes', 8, 16); label(c, `amber: unit square, area × ${+det.toPrecision(4)}${e > 0.999 ? '   dashed: eigenvector lines' : ''}`, 8, 34);
  });
  const play = () => { cancelAnimationFrame(raf); t = 0; last = 0; const step = ts => { const d = (ts - (last || ts)) / 1000; last = ts; t = Math.min(1, t + d / 1.6); redraw(); if (t < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  play();
  return Object.assign(() => { cancelAnimationFrame(raf); F.stop(); }, { set: m2 => { M = m2; play(); }, replay: play });
}
export const VIEWS = { surface, contour, field, slope, graph, parametric, phase, matrix };
export function show(canvas, spec) { return VIEWS[spec.type](canvas, spec); }
