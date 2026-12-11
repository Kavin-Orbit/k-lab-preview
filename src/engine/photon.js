// Photon game engine (spec 4.8): 2D ray optics. Exact law of reflection; Snell's law in vector form with total internal
// reflection; dispersion from Cauchy's equation n(λ) = A + B/λ²; ideal thin lenses. Partial (Fresnel) reflection is not drawn.
// Board units: 12 × 8. Pieces snap to a 0.5 grid and turn in 15° steps, so every solution can be placed by hand.

export const BOARD = { w: 12, h: 8 }, GRID = 0.5, ROT = 15;
export const GLASS = {
  crown: { name: 'crown glass (BK7)', A: 1.5046, B: 0.00420 },   // λ in µm; fitted to Schott n_d = 1.5168, Abbe number 64.17
  flint: { name: 'dense flint glass (SF10)', A: 1.6896, B: 0.01336 }   // fitted to Schott n_d = 1.7283, Abbe number 28.53
};
export const WAVES = [{ key: 'red', nm: 650, color: '#FF4D4D' }, { key: 'green', nm: 532, color: '#4DFF7A' }, { key: 'blue', nm: 450, color: '#5A8CFF' }];
export const nOf = (glass, nm) => GLASS[glass].A + GLASS[glass].B / ((nm / 1000) ** 2);

const rad = d => d * Math.PI / 180;
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/** Piece shapes in board coordinates. Kinds: mirror (segment), lens (segment, focal length f), block (rectangle), prism (equilateral triangle), rprism (45-45-90 triangle), wall (absorbing rectangle). */
export function shape(p) {
  const a = rad(p.rot || 0), at = (x, y) => { const [u, v] = rot(x, y, a); return [p.x + u, p.y + v]; };
  switch (p.kind) {
    case 'mirror': { const h = (p.len || 1) / 2; return { seg: [at(-h, 0), at(h, 0)] }; }
    case 'lens': { const h = (p.len || 1.2) / 2; return { seg: [at(-h, 0), at(h, 0)] }; }
    case 'block': { const w = (p.w || 2) / 2, h = (p.h || 1.2) / 2; return { poly: [at(-w, -h), at(w, -h), at(w, h), at(-w, h)] }; }
    case 'prism': { const s = p.size || 1.2, R = s / Math.sqrt(3); return { poly: [0, 1, 2].map(k => at(R * Math.cos(rad(90 + 120 * k)), R * Math.sin(rad(90 + 120 * k)))) }; }
    case 'rprism': { const s = p.size || 1.2; return { poly: [at(-s / 2, -s / 2), at(s / 2, -s / 2), at(-s / 2, s / 2)] }; }
    case 'wall': { const w = p.w / 2, h = p.h / 2; return { poly: [at(-w, -h), at(w, -h), at(w, h), at(-w, h)], absorb: true }; }
  }
}
export const glassOf = p => p.glass || (p.kind === 'prism' ? 'flint' : 'crown');

function segHit(px, py, dx, dy, a, b) {
  const ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-14) return null;
  const qx = a[0] - px, qy = a[1] - py, t = (qx * ey - qy * ex) / den, u = (qx * dy - qy * dx) / den;
  return t > 1e-9 && u >= 0 && u <= 1 ? { t, u } : null;
}
/** Refract unit direction d at a surface with unit normal nrm (pointing into the incident side), from index n1 to n2. Returns null for total internal reflection. */
export function refract(d, nrm, n1, n2) {
  const c1 = -(d[0] * nrm[0] + d[1] * nrm[1]), r = n1 / n2, k = 1 - r * r * (1 - c1 * c1);
  if (k < 0) return null;
  const c2 = Math.sqrt(k); return [r * d[0] + (r * c1 - c2) * nrm[0], r * d[1] + (r * c1 - c2) * nrm[1]];
}
export const reflect = (d, nrm) => { const k = 2 * (d[0] * nrm[0] + d[1] * nrm[1]); return [d[0] - k * nrm[0], d[1] - k * nrm[1]]; };

/**
 * Trace every ray of the level. Source: { x, y, dir (deg), color: 'white' | 'red' | ..., beam: [offsets] }.
 * Returns { rays: [{ nm, color, pts: [[x,y]...], end }], hits: { targetIndex: Set of 'red|green|blue:offsetIndex' }, solved, targets: [...status] }.
 */
export function trace(level, placed) {
  const pieces = [...(level.fixed || []), ...placed];
  const surf = [];   // { a, b, kind, piece, edgeOf }
  pieces.forEach((p, pi) => { const s = shape(p);
    if (s.seg) surf.push({ a: s.seg[0], b: s.seg[1], kind: p.kind, p });
    else s.poly.forEach((v, i) => surf.push({ a: v, b: s.poly[(i + 1) % s.poly.length], kind: s.absorb ? 'wall' : 'glass', p, poly: s.poly, pi })); });
  const S = level.source, waves = S.color === 'white' ? WAVES : WAVES.filter(w => w.key === S.color), offs = S.beam || [0];
  const d0 = [Math.cos(rad(S.dir)), Math.sin(rad(S.dir))], perp = [-d0[1], d0[0]];
  const T = level.targets.map(() => new Set()), rays = [];
  for (const w of waves) offs.forEach((o, oi) => {
    let p = [S.x + perp[0] * o, S.y + perp[1] * o], d = d0.slice(), inside = null, pts = [p.slice()], end = 'edge';
    for (let bounce = 0; bounce < 80; bounce++) {
      let best = null;
      for (const s of surf) { const h = segHit(p[0], p[1], d[0], d[1], s.a, s.b); if (h && (!best || h.t < best.t)) best = { ...h, s }; }
      // targets (circles) and board edges
      let tgt = null; level.targets.forEach((tg, ti) => { const fx = p[0] - tg.x, fy = p[1] - tg.y, b = fx * d[0] + fy * d[1], c = fx * fx + fy * fy - tg.r * tg.r, disc = b * b - c;
        if (disc >= 0) { const t = -b - Math.sqrt(disc); if (t > 1e-9 && (!tgt || t < tgt.t)) tgt = { t, ti }; } });
      const tEdge = Math.min(d[0] > 0 ? (BOARD.w - p[0]) / d[0] : d[0] < 0 ? -p[0] / d[0] : Infinity, d[1] > 0 ? (BOARD.h - p[1]) / d[1] : d[1] < 0 ? -p[1] / d[1] : Infinity);
      if (tgt && (!best || tgt.t < best.t) && tgt.t < tEdge && !inside) { p = [p[0] + d[0] * tgt.t, p[1] + d[1] * tgt.t]; pts.push(p); T[tgt.ti].add(w.key + ':' + oi); end = 'target'; break; }
      if (!best || best.t > tEdge) { p = [p[0] + d[0] * tEdge, p[1] + d[1] * tEdge]; pts.push(p); end = 'edge'; break; }
      p = [p[0] + d[0] * best.t, p[1] + d[1] * best.t]; pts.push(p);
      const s = best.s, ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], L = Math.hypot(ex, ey); let nrm = [-ey / L, ex / L];
      if (nrm[0] * d[0] + nrm[1] * d[1] > 0) nrm = [-nrm[0], -nrm[1]];   // normal faces the incoming ray
      if (s.kind === 'wall') { end = 'wall'; break; }
      if (s.kind === 'mirror') { d = reflect(d, nrm); continue; }
      if (s.kind === 'lens') {   // ideal thin lens: tan(out) = tan(in) − y/f, in the lens frame
        const ax = -nrm[0], ay = -nrm[1], tx = ex / L, ty = ey / L, cx = (s.a[0] + s.b[0]) / 2, cy = (s.a[1] + s.b[1]) / 2;
        const y = (p[0] - cx) * tx + (p[1] - cy) * ty, da = d[0] * ax + d[1] * ay, dt = d[0] * tx + d[1] * ty, sl = dt / da - y / s.p.f;
        const m = Math.hypot(1, sl); d = [(ax + sl * tx) / m, (ay + sl * ty) / m]; continue;
      }
      // glass edge: entering or leaving
      const n = nOf(glassOf(s.p), w.nm), entering = inside !== s.p, n1 = entering ? 1 : n, n2 = entering ? n : 1;
      const r = refract(d, nrm, n1, n2);
      if (!r) { d = reflect(d, nrm); continue; }   // total internal reflection
      d = r; inside = entering ? s.p : null;
    }
    rays.push({ nm: w.nm, color: w.color, key: w.key, off: oi, pts, end });
  });
  const need = level.targets.map(tg => { const keys = tg.color === 'white' ? WAVES.map(w => w.key) : [tg.color]; const set = new Set(); keys.forEach(k => offs.forEach((o, oi) => set.add(k + ':' + oi))); return set; });
  const status = level.targets.map((tg, i) => { const got = T[i], want = need[i]; const missing = [...want].filter(k => !got.has(k)).length, extra = [...got].filter(k => !want.has(k)).length; return missing === 0 && extra === 0 ? 'lit' : extra ? 'wrong' : got.size ? 'part' : 'dark'; });
  return { rays, status, solved: status.every(s => s === 'lit') };
}

/** Placement rules: inside the board, not on another piece, source or target. */
export function canPlace(level, placed, p, ignore = -1) {
  if (p.x < 0.5 || p.x > BOARD.w - 0.5 || p.y < 0.5 || p.y > BOARD.h - 0.5) return false;
  const others = [...(level.fixed || []).map(q => ({ ...q, r0: q.kind === 'wall' ? Math.hypot(q.w, q.h) / 2 : 0.7 })), ...placed.filter((_, i) => i !== ignore).map(q => ({ ...q, r0: 0.7 }))];
  for (const q of others) if (Math.hypot(q.x - p.x, q.y - p.y) < q.r0 + 0.45 - (q.kind === 'wall' ? 0.2 : 0)) return false;
  if (Math.hypot(level.source.x - p.x, level.source.y - p.y) < 0.8) return false;
  for (const t of level.targets) if (Math.hypot(t.x - p.x, t.y - p.y) < 0.8) return false;
  return true;
}

const ROTS = { mirror: 12, lens: 12, block: 12, prism: 8, rprism: 24 };   // distinct 15° orientations of each shape
/**
 * Automatic solver: depth-first search over pieces from the inventory, placed on grid cells near the current light paths,
 * in every distinct orientation. Returns the solution with the fewest pieces, or null.
 */
export function solve(level, o = {}) {
  const inv = []; for (const [k, n] of Object.entries(level.inventory)) for (let i = 0; i < n; i++) inv.push(k);
  const maxN = Math.min(inv.length, o.max ?? 3), sp = o.spread ?? 1; let nodes = 0;
  const near = (rays, placed) => { const cells = new Map();
    for (const r of rays) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0.25; s < L; s += 0.25) { const x = a[0] + (b[0] - a[0]) * s / L, y = a[1] + (b[1] - a[1]) * s / L, gx = Math.round(x / GRID) * GRID, gy = Math.round(y / GRID) * GRID;
        for (let i = -sp; i <= sp; i++) for (let j = -sp; j <= sp; j++) { const cx = gx + i * GRID, cy = gy + j * GRID; cells.set(cx + ',' + cy, [cx, cy]); } } }
    return [...cells.values()]; };
  const kinds = [...new Set(inv)];
  for (let depth = 1; depth <= maxN; depth++) {
    const rec = (placed, left) => {
      const tr = trace(level, placed); nodes++;
      if (tr.solved) return placed.length === depth ? placed : null;
      if (placed.length === depth) return null;
      for (const kind of kinds) { if (!left[kind]) continue;
        for (const [x, y] of near(tr.rays, placed)) for (let k = 0; k < ROTS[kind]; k++) {
          const p = { kind, x, y, rot: k * ROT, ...(level.pieceProps?.[kind] || {}) }; if (!canPlace(level, placed, p)) continue;
          const r = rec([...placed, p], { ...left, [kind]: left[kind] - 1 }); if (r) return r;
        } }
      return null;
    };
    const res = rec([], { ...level.inventory }); if (res) return { pieces: res, nodes };
  }
  return null;
}
export const stars = (used, min) => (used <= min ? 3 : used === min + 1 ? 2 : 1);
