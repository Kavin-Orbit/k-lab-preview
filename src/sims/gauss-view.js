// SIM-03 Field lines and Gauss's law. Field lines: qualitative (RK4 tracing). Flux: independent surface integration.
import * as ES from '../engine/electrostatics.js';
import { simPage } from '../ui/simpage.js';
import { fmtE } from '../ui/util.js';

const nC = 1e-9, EXT = 3;   // view half-width in metres
export function mount(root, saved) {
  const P = { q1: 3, q2: -1, q3: 5, R: 1, square: false, x1: 0, y1: 0, x2: 0.4, y2: 0.1, x3: 2.2, y3: -0.8, cx: 0, cy: 0, ...(saved || {}) };
  const charges = () => [{ x: P.x1, y: P.y1, q: P.q1 * nC }, { x: P.x2, y: P.y2, q: P.q2 * nC }, { x: P.x3, y: P.y3, q: P.q3 * nC }].filter(c => c.q !== 0);
  let lines = [], res = null, dirty = true;
  const api = simPage(root, {
    id: 'gauss', code: 'SIM-03 · PHY112 Electromagnetic Theory', title: 'Field lines & Gauss’s law', params: P, noPlay: true, graphs: 0,
    hud: 'Drag the charges or the dashed surface',
    eq: String.raw`\begin{gathered}\oint_{S}\mathbf E\cdot d\mathbf A=\frac{Q_{\text{enc}}}{\varepsilon_0}\\ \oint_{C}\mathbf E\cdot\hat{\mathbf n}\,dl=\frac{\lambda_{\text{enc}}}{\varepsilon_0}\end{gathered}`,
    eqLegend: 'Left: Gauss’s law in 3D — the electric flux through any closed surface equals the enclosed charge divided by ε₀. Right: the same law in a 2D plane for infinite line charges (charge per length λ), where the “surface” is a closed curve.',
    controls: [['q1', 'λ₁ (charge A)', -6, 6, 0.5, v => v + ' nC/m'], ['q2', 'λ₂ (charge B)', -6, 6, 0.5, v => v + ' nC/m'], ['q3', 'λ₃ (charge C)', -6, 6, 0.5, v => v + ' nC/m'], ['R', 'Surface size', 0.3, 2.5, 0.05, v => v.toFixed(2) + ' m']],
    checks: [['square', 'Square surface instead of circle']],
    model: [['Model', 'Electrostatics, superposition of charges. In the plane: infinite line charges perpendicular to the screen, E = λ/(2πε₀r), for which 2D Gauss’s law is exact.'],
      ['Field lines', 'A qualitative picture only, traced with RK4 along the field direction. They are not used to compute flux.'],
      ['Flux', 'Computed independently by numerical integration over the surface: trapezoid rule on the circle (4,096 points), Gauss–Legendre on square edges.'],
      ['3D check', 'The same charges treated as point charges (nC) in 3D; flux through a sphere of the same radius by Gauss–Legendre × trapezoid quadrature.'],
      ['Validation', '7 automated tests: 2D circle and square, 3D sphere and cube, zero-enclosed-charge surfaces; agreement better than 10⁻⁷.']],
    course: 'PHY112 Electromagnetic Theory', topic: 'Gauss’s law and electric field lines',
    tutorContext: () => [['Charges (line charges, nC/m)', charges().map((c, i) => `${'ABC'[i]}: ${c.q / nC} at (${c.x.toFixed(2)}, ${c.y.toFixed(2)}) m`).join('; ')], ['Gaussian surface', `${P.square ? 'square, half-width' : 'circle, radius'} ${P.R} m centred at (${P.cx.toFixed(2)}, ${P.cy.toFixed(2)}) m`], ['Computed flux', res ? `${res.flux.toExponential(4)} V (per metre of length)` : '—'], ['Enclosed charge / ε₀', res ? `${res.ideal.toExponential(4)} V` : '—']],
    onParam: () => { dirty = true; }, onReset: () => { Object.assign(P, { q1: 3, q2: -1, q3: 5, R: 1, square: false, x1: 0, y1: 0, x2: 0.4, y2: 0.1, x3: 2.2, y3: -0.8, cx: 0, cy: 0 }); ['q1', 'q2', 'q3', 'R', 'square'].forEach(k => api.setParam(k, P[k])); dirty = true; },
    onResize: () => { dirty = true; }, result: () => res
  });
  const inside = c => P.square ? Math.abs(c.x - P.cx) < P.R && Math.abs(c.y - P.cy) < P.R : Math.hypot(c.x - P.cx, c.y - P.cy) < P.R;
  function compute() {
    const ch = charges();
    // field lines from positive charges; from negative ones too when the net charge is negative
    lines = []; const net = ch.reduce((s, c) => s + c.q, 0), near = (x, y) => ch.some(c => Math.hypot(x - c.x, y - c.y) < 0.06) || Math.abs(x) > EXT * 1.6 || Math.abs(y) > EXT * 1.6;
    for (const c of ch) {
      const from = c.q > 0 || (net < 0 && c.q < 0); if (!from) continue;
      const nL = Math.max(6, Math.round(Math.abs(c.q / nC) * 4)), sgn = c.q > 0 ? 1 : -1;
      for (let k = 0; k < nL; k++) { const a = 2 * Math.PI * (k + 0.5) / nL; lines.push(ES.traceLine2D(ch, c.x + 0.07 * Math.cos(a), c.y + 0.07 * Math.sin(a), 0.03 * sgn, 450, near)); }
    }
    const flux = P.square ? ES.flux2DPolygon(ch, [[P.cx - P.R, P.cy - P.R], [P.cx + P.R, P.cy - P.R], [P.cx + P.R, P.cy + P.R], [P.cx - P.R, P.cy + P.R]], 120) : ES.flux2DCircle(ch, P.cx, P.cy, P.R, 4096);
    const enc = ch.filter(inside), ideal = enc.reduce((s, c) => s + c.q, 0) / ES.EPS0;
    const pts = ch.map(c => ({ ...c, z: 0 })), f3 = ES.flux3DSphere(pts, [P.cx, P.cy, 0], P.R, 48, 192), ideal3 = ch.filter(c => Math.hypot(c.x - P.cx, c.y - P.cy) < P.R).reduce((s, c) => s + c.q, 0) / ES.EPS0;
    res = { flux, ideal, f3, ideal3, nEnc: enc.length };
  }
  const { ctx, fit } = api;
  const fv = v => { const a = Math.abs(v); return a === 0 ? '0 V' : (a >= 0.01 && a < 1e5 ? v.toPrecision(4) : v.toExponential(2)) + ' V'; };
  const view = () => { const { w, h } = fit.get(), sc = Math.min(w, h) / (2 * EXT); return { w, h, sc, X: x => w / 2 + x * sc, Y: y => h / 2 - y * sc }; };
  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); const { sc, X, Y } = view();
    ctx.strokeStyle = 'rgba(90,169,255,.75)'; ctx.lineWidth = 1.1;
    for (const L of lines) { ctx.beginPath(); L.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.stroke(); }
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#E8EAED'; ctx.lineWidth = 1.6; ctx.beginPath();
    if (P.square) ctx.rect(X(P.cx - P.R), Y(P.cy + P.R), 2 * P.R * sc, 2 * P.R * sc); else { ctx.arc(X(P.cx), Y(P.cy), P.R * sc, 0, 2 * Math.PI); ctx.closePath(); }
    ctx.stroke(); ctx.setLineDash([]);
    charges().forEach((c, i) => { const pos = c.q > 0; ctx.fillStyle = pos ? '#FFB454' : '#5AA9FF'; ctx.beginPath(); ctx.arc(X(c.x), Y(c.y), 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#0A0B0D'; ctx.font = '600 13px Plex, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pos ? '+' : '−', X(c.x), Y(c.y) + 4.5);
      ctx.fillStyle = '#E8EAED'; ctx.font = '11px PlexMono, monospace'; ctx.fillText('ABC'[i], X(c.x) + 16, Y(c.y) - 12); });
  }
  function showRes() {
    if (!res) return; const rel = res.ideal === 0 ? Math.abs(res.flux) / (Math.abs(P.q1) * nC / ES.EPS0 || 1) : Math.abs(res.flux - res.ideal) / Math.abs(res.ideal);
    const rel3 = res.ideal3 === 0 ? Math.abs(res.f3) / (Math.abs(P.q1) * nC / ES.EPS0 || 1) : Math.abs(res.f3 - res.ideal3) / Math.abs(res.ideal3);
    api.readouts([['Flux Φ (2D)', fv(res.flux)], ['λ_enc / ε₀', fv(res.ideal)], [res.ideal === 0 ? '|Φ| (should be ≈ 0)' : 'Difference', fmtE(rel, 1), rel < 0.005 ? 'ok' : 'warn'],
      ['Charges inside', String(res.nEnc)], ['3D sphere: Φ vs Q/ε₀', fmtE(rel3, 1), rel3 < 0.005 ? 'ok' : 'warn']]);
  }
  // dragging charges or the surface
  let drag = null; const cv = api.cv;
  const world = e => { const r = cv.getBoundingClientRect(), { sc, w, h } = view(); return [(e.clientX - r.left - w / 2) / sc, -(e.clientY - r.top - h / 2) / sc]; };
  cv.addEventListener('pointerdown', e => { const [x, y] = world(e); let best = null, bd = 0.3;
    [1, 2, 3].forEach(i => { const d = Math.hypot(x - P['x' + i], y - P['y' + i]); if (d < bd && P['q' + i] !== 0) { bd = d; best = i; } });
    drag = best ? { k: best } : (inside({ x, y }) ? { k: 's', ox: x - P.cx, oy: y - P.cy } : null); if (drag) cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = world(e), cl = v => Math.max(-EXT, Math.min(EXT, v));
    if (drag.k === 's') { P.cx = cl(x - drag.ox); P.cy = cl(y - drag.oy); } else { P['x' + drag.k] = cl(x); P['y' + drag.k] = cl(y); } dirty = true; });
  cv.addEventListener('pointerup', () => { drag = null; });
  let raf = 0; const tick = () => { if (dirty) { compute(); showRes(); dirty = false; } draw(); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); fit.stop(); };
}
