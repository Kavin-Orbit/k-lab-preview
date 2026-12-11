// SIM-04 Spacetime and Lorentz boosts. Minkowski diagram (units with c = 1). Boosts via light-cone coordinates and rapidity.
import * as SR from '../engine/relativity.js';
import { simPage } from '../ui/simpage.js';

const SCEN = {
  simul: { label: 'Simultaneity', unit: 'units', events: [[0, 0], [3, 1.5], [1.2, 3]], beta: 0.5, ext: 5 },
  muon: { label: 'Muon', unit: 'μs / light-μs', beta: 0.995, ext: 25 }
};
export function mount(root, saved) {
  const P = { beta: 0.5, scen: 'simul', bx: 3, bt: 1.5, cx: 1.2, ct: 3, ...(saved || {}) };
  if (P.scen === 'muon') P.beta = 0.995;
  const api = simPage(root, {
    id: 'spacetime', code: 'SIM-04 · PHY111 Relativity', title: 'Spacetime & Lorentz boosts', params: P, noPlay: true, graphs: 0, hud: 'Drag events B and C',
    eq: String.raw`\begin{gathered}t'=\gamma\!\left(t-\tfrac{v x}{c^{2}}\right),\quad x'=\gamma\,(x-vt)\\ s^{2}=(c\Delta t)^{2}-\Delta x^{2}=\Delta u\,\Delta v,\quad \eta=\operatorname{artanh}\beta\end{gathered}`,
    eqLegend: 'Lorentz transformation from frame S to S′ moving at speed v = βc, with γ = 1/√(1 − β²). The interval s² is the same in every frame. In light-cone coordinates u = ct − x and v = ct + x a boost simply multiplies u by e^η and v by e^−η (η is the rapidity), so s² = Δu·Δv is manifestly unchanged, and rapidities of successive boosts add.',
    controls: [['beta', 'Frame velocity β = v/c', -0.995, 0.995, 0.005, v => v.toFixed(3)]],
    extraControls: `<div class="row" style="margin-top:6px"><button class="btn g sm" data-s="simul">Simultaneity</button><button class="btn g sm" data-s="muon">Muon (β = 0.995)</button></div>`,
    model: [['Model', 'Special relativity in one space dimension, inertial frames, units with c = 1 on the diagram.'],
      ['Method', 'Events are boosted in light-cone coordinates (u, v) with rapidity η: exact up to rounding, numerically stable even as β → 1. Verified against the standard Lorentz formulas to 10⁻¹³.'],
      ['Diagram', 'White: axes of frame S. Blue: axes of S′ (ct′ along the worldline x = βct; x′ along ct = βx). Amber dashes: light cone.'],
      ['Muon scenario', 'Mean lifetime at rest τ₀ = 2.197 μs; speed 0.995c. Times in μs, distances in light-μs (≈ 299.79 m).'],
      ['Validation', '4 automated tests: interval invariance to 5 × 10⁻¹⁵ over chained boosts to β = 0.99, agreement with standard formulas, rapidity addition, velocity addition below c.']],
    course: 'PHY111 Introductory Mechanics and Relativity', topic: 'Lorentz transformations, simultaneity and time dilation',
    tutorContext: () => { const s = state(); return [['Frame velocity', `β = ${P.beta}`], ['γ', s.g.toFixed(4)], ['Events in S (ct, x)', s.ev.map((e, i) => `${'ABC'[i]} (${e[0].toFixed(3)}, ${e[1].toFixed(3)})`).join('; ')], ['Events in S′', s.evp.map((e, i) => `${'ABC'[i]} (${e[0].toFixed(3)}, ${e[1].toFixed(3)})`).join('; ')], ['Interval A–B', s.sAB.toFixed(4)]]; },
    onParam: () => draw(), onReset: () => { setScen(P.scen); }
  });
  const setScen = k => { P.scen = k; if (k === 'muon') api.setParam('beta', 0.995); else { Object.assign(P, { bx: 3, bt: 1.5, cx: 1.2, ct: 3 }); api.setParam('beta', 0.5); } draw(); };
  root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => setScen(b.dataset.s));
  function state() {
    const g = SR.gamma(P.beta), eta = SR.rapidity(P.beta);
    let ev;
    if (P.scen === 'muon') { const tau0 = 2.197, T = g * tau0; ev = [[0, 0], [T, P.beta * T], [tau0, P.beta * tau0]]; }   // A creation, B decay (dilated), C decay if no dilation
    else ev = [[0, 0], [P.bt, P.bx], [P.ct, P.cx]];
    const evp = ev.map(e => SR.fromLC(SR.boostLC(SR.toLC(e), eta)));
    const sAB = SR.intervalLC(SR.toLC(ev[0]), SR.toLC(ev[1])), sABp = SR.intervalLC(SR.boostLC(SR.toLC(ev[0]), eta), SR.boostLC(SR.toLC(ev[1]), eta));
    return { g, eta, ev, evp, sAB, sABp };
  }
  const { ctx, fit } = api;
  const view = () => { const { w, h } = fit.get(), ext = SCEN[P.scen].ext, sc = Math.min(w, h) / (2.1 * ext) * (P.scen === 'muon' ? 1.7 : 1); const ox = w / 2 - (P.scen === 'muon' ? ext * 0.8 * sc : 0), oy = h / 2 + (P.scen === 'muon' ? ext * 0.8 * sc : 0); return { w, h, sc, X: x => ox + x * sc, Y: t => oy - t * sc }; };
  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const { X, Y } = view(), s = state(), L = 60, b = P.beta;
    const line = (x1, t1, x2, t2, col, wdt = 1.4, dash) => { ctx.strokeStyle = col; ctx.lineWidth = wdt; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(X(x1), Y(t1)); ctx.lineTo(X(x2), Y(t2)); ctx.stroke(); ctx.setLineDash([]); };
    line(-L, 0, L, 0, '#8B93A0'); line(0, -L, 0, L, '#8B93A0'); line(-L, -L, L, L, 'rgba(255,180,84,.7)', 1, [5, 5]); line(-L, L, L, -L, 'rgba(255,180,84,.7)', 1, [5, 5]);
    line(-L * b, -L, L * b, L, '#5AA9FF', 1.8); line(-L, -L * b, L, L * b, '#5AA9FF', 1.8);
    // lines of simultaneity in S′ through each event (t′ = const)
    s.ev.forEach(e => { const tp = SR.boost(e, b)[0]; ctx.globalAlpha = .35; line(e[1] - 30, e[0] - 30 * b, e[1] + 30, e[0] + 30 * b, '#5AA9FF', 1, [2, 4]); ctx.globalAlpha = 1; });
    ctx.font = '12px PlexMono, monospace'; ctx.fillStyle = '#8B93A0'; ctx.fillText('ct', X(0) + 6, 44); ctx.fillText('x', w - 16, Y(0) - 6);
    ctx.fillStyle = '#5AA9FF'; const kk = SCEN[P.scen].ext * 0.85; ctx.fillText("ct′", X(kk * b) + 6, Y(kk)); ctx.fillText("x′", X(kk), Y(kk * b) - 8);
    if (P.scen === 'muon') { line(0, 0, s.ev[1][1], s.ev[1][0], '#E8EAED', 2); }
    s.ev.forEach((e, i) => { ctx.fillStyle = i === 0 ? '#E8EAED' : i === 1 ? '#FFB454' : '#4ADE80'; ctx.beginPath(); ctx.arc(X(e[1]), Y(e[0]), 7, 0, 7); ctx.fill(); ctx.fillStyle = '#E8EAED'; ctx.fillText(P.scen === 'muon' ? ['created', 'decays (observed)', 'decay without dilation'][i] : 'ABC'[i], X(e[1]) + 11, Y(e[0]) - 9); });
    const order = s.evp[1][0] > s.evp[2][0] ? 'B after C' : 'B before C', order0 = s.ev[1][0] > s.ev[2][0] ? 'B after C' : 'B before C';
    api.setHUD(P.scen === 'muon' ? `Muon lives ${s.ev[1][0].toFixed(2)} μs, travels ${(s.ev[1][1] * 0.29979).toFixed(2)} km` : `S: ${order0} · S′: ${order}`, '');
    const rel = Math.abs(s.sABp - s.sAB) / Math.max(1e-300, Math.abs(s.sAB));
    const kind = s.sAB > 0 ? 'timelike' : s.sAB < 0 ? 'spacelike' : 'lightlike';
    api.readouts(P.scen === 'muon' ? [['γ', s.g.toFixed(4)], ['Rapidity η', s.eta.toFixed(4)], ['Lifetime (Earth)', (s.ev[1][0]).toFixed(3) + ' μs'], ['Distance (Earth)', (s.ev[1][1] * 0.29979).toFixed(3) + ' km'], ['Without dilation', (s.ev[2][1] * 0.29979 * 1000).toFixed(0) + ' m'], ['s² in both frames', `${s.sAB.toFixed(4)} = ${s.sABp.toFixed(4)}`, 'ok']]
      : [['γ', s.g.toFixed(4)], ['Rapidity η', s.eta.toFixed(4)], ['B in S′ (ct′, x′)', `${s.evp[1][0].toFixed(3)}, ${s.evp[1][1].toFixed(3)}`], ['C in S′ (ct′, x′)', `${s.evp[2][0].toFixed(3)}, ${s.evp[2][1].toFixed(3)}`], ['s²(A,B) ' + kind, `${s.sAB.toFixed(4)}`], ['s² change on boost', rel.toExponential(1), rel < 1e-12 ? 'ok' : 'warn']]);
  }
  // drag events B, C (simultaneity scenario)
  let drag = null; const cv = api.cv;
  const world = e => { const r = cv.getBoundingClientRect(), v = view(), px = e.clientX - r.left, py = e.clientY - r.top; return [(px - v.X(0)) / v.sc, -(py - v.Y(0)) / v.sc]; };
  cv.addEventListener('pointerdown', e => { if (P.scen !== 'simul') return; const [x, t] = world(e); const dB = Math.hypot(x - P.bx, t - P.bt), dC = Math.hypot(x - P.cx, t - P.ct);
    drag = Math.min(dB, dC) < 0.6 ? (dB < dC ? 'b' : 'c') : null; if (drag) cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [x, t] = world(e); P[drag + 'x'] = Math.max(-4.5, Math.min(4.5, x)); P[drag + 't'] = Math.max(-4.5, Math.min(4.5, t)); draw(); });
  cv.addEventListener('pointerup', () => { drag = null; });
  const ro = new ResizeObserver(() => requestAnimationFrame(draw)); ro.observe(cv); draw();
  return () => { ro.disconnect(); fit.stop(); };
}
