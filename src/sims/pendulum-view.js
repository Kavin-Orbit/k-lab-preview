// SIM-02 Double pendulum. Physics: RK4, fixed Δt = 1 ms (spec 5), decoupled from rendering. Twin run shows chaos.
import { rk4Step } from '../engine/integrators.js';
import { derivs, energy, bob2 } from '../engine/pendulum.js';
import { $, tex, expandEq, fitCanvas, fmtE, toast, ICON } from '../ui/util.js';
import { plot } from '../ui/plot.js';
import * as store from '../store.js';
import { openTutor } from '../ui/tutor-sheet.js';
import { captureAll } from '../ui/capture.js';

const DT = 0.001;
const DEFAULTS = { th1: 120, th2: -10, m1: 1, m2: 1, l1: 1, l2: 1, g: 9.81, twin: true, dth: 0.001, speed: 1 };
const LAG = String.raw`\mathcal{L}=\tfrac12(m_1+m_2)l_1^2\dot\theta_1^2+\tfrac12 m_2l_2^2\dot\theta_2^2+m_2l_1l_2\dot\theta_1\dot\theta_2\cos(\theta_1-\theta_2)+(m_1+m_2)gl_1\cos\theta_1+m_2gl_2\cos\theta_2`;

export function mount(root, saved) {
  const P = { ...DEFAULTS, ...(saved || {}) };
  root.innerHTML = `
  <div class="top"><div><div class="code">SIM-02 · Deterministic chaos</div><h1 class="h1">Double pendulum</h1></div><button class="btn g sm" id="bTutor">Ask tutor</button></div>
  <div class="ws">
    <div class="stage" id="stage"><canvas id="cv"></canvas>
      <div class="hud"><span id="hudL"></span><span id="hudR">t = 0.00 s</span></div>
      <div class="ctl"><button class="iconbtn" id="bSave" aria-label="Save experiment">${ICON.save}</button><button class="iconbtn" id="bCmp" aria-label="Compare what is on screen now with a saved experiment">${ICON.compare}</button><button class="iconbtn" id="bReset" aria-label="Reset">${ICON.reset}</button><button class="iconbtn" id="bPlay" aria-label="Play or pause">${ICON.pause}</button></div></div>
    <div class="side grid">
      <div class="readouts" id="ro"></div>
      <details class="fold desk-open" open><summary>PARAMETERS</summary><div class="body" id="ctrls"></div></details>
    </div>
    <div class="eqrow grid"><div class="eq" id="eq1">${tex(String.raw`\begin{aligned}\mathcal{L}&=\tfrac12(m_1{+}m_2)l_1^2\dot\theta_1^2+\tfrac12 m_2l_2^2\dot\theta_2^2+m_2l_1l_2\dot\theta_1\dot\theta_2\cos(\theta_1{-}\theta_2)\\&\quad+(m_1{+}m_2)gl_1\cos\theta_1+m_2gl_2\cos\theta_2\end{aligned}`)}</div></div>
    <div class="graphs grid">
      <div class="graph"><canvas id="g1"></canvas></div>
      <div class="graph"><canvas id="g2"></canvas></div>
      <details class="fold"><summary>MODEL CARD</summary><div class="body"><dl class="mc">
        <dt>Model</dt><dd>Two point masses on massless rigid rods, frictionless pivot, uniform gravity. Equations of motion from the Lagrangian above.</dd>
        <dt>Method</dt><dd>Classical Runge–Kutta (RK4, 4th order), fixed Δt = 1 ms, double precision. Display speed never changes Δt.</dd>
        <dt>Initial conditions</dt><dd>Released from rest at the chosen angles (measured from the downward vertical).</dd>
        <dt>Live checks</dt><dd>Total energy conservation. Reference run (120°, −10°, 1 kg, 1 m, 20 s): relative drift 1.9 × 10⁻⁷.</dd>
        <dt>Long runs</dt><dd>RK4 does not conserve energy exactly: the drift grows slowly with time (about 4.5 × 10⁻⁷ after two minutes). The energy readout turns amber if drift passes 10⁻⁶; reset to start a fresh run.</dd>
        <dt>Twin run</dt><dd>A second pendulum starts Δθ₁ away. Their separation grows roughly exponentially: deterministic chaos.</dd>
        <dt>Validation</dt><dd>5 automated tests incl. small-angle normal modes ω² = (2 ∓ √2) g/l and 4th-order convergence, all passing.</dd></dl></div></details>
    </div>
  </div>`;
  const cv = $('#cv', root), ctx = cv.getContext('2d'), fit = fitCanvas(cv);
  $('#eq1', root).onclick = () => expandEq(tex(LAG), 'L = T − V (kinetic minus potential energy) · θ₁, θ₂: angles from the vertical · θ̇: angular velocities · m: masses · l: rod lengths · g: gravitational acceleration. The Euler–Lagrange equations of this L give the motion.');

  const C = [['th1', 'θ₁ (start)', -180, 180, 1, v => v + '°'], ['th2', 'θ₂ (start)', -180, 180, 1, v => v + '°'], ['m1', 'm₁', 0.2, 5, 0.1, v => v.toFixed(1) + ' kg'], ['m2', 'm₂', 0.2, 5, 0.1, v => v.toFixed(1) + ' kg'],
  ['l1', 'l₁', 0.3, 2, 0.05, v => v.toFixed(2) + ' m'], ['l2', 'l₂', 0.3, 2, 0.05, v => v.toFixed(2) + ' m'], ['g', 'g', 1, 25, 0.01, v => v.toFixed(2) + ' m/s²'], ['speed', 'Display speed', 0.25, 2, 0.25, v => v + '×']];
  $('#ctrls', root).innerHTML = C.map(([k, l, a, b, s]) => `<div class="ctrl"><div class="lab"><span>${l}</span><b id="lv_${k}"></b></div><input type="range" id="in_${k}" min="${a}" max="${b}" step="${s}" value="${P[k]}"></div>`).join('') +
    `<label class="row small" style="min-height:44px"><input type="checkbox" id="in_twin" ${P.twin ? 'checked' : ''}> Twin run, offset Δθ₁ = 10⁻³ rad</label>`;
  const showVals = () => C.forEach(([k, , , , , f]) => { $('#lv_' + k, root).textContent = f(+P[k]); });
  C.forEach(([k]) => $('#in_' + k, root).addEventListener('input', e => { P[k] = +e.target.value; showVals(); if (k !== 'speed') reset(); }));
  $('#in_twin', root).onchange = e => { P.twin = e.target.checked; reset(); };
  showVals();

  let S, running = true, raf = 0, last = 0;
  function reset() {
    const par = { m1: P.m1, m2: P.m2, l1: P.l1, l2: P.l2, g: P.g }, d2r = Math.PI / 180;
    const y = Float64Array.from([P.th1 * d2r, 0, P.th2 * d2r, 0]);
    S = { par, f: derivs(par), y, yb: Float64Array.from([P.th1 * d2r + P.dth, 0, P.th2 * d2r, 0]), E0: energy(y, par), t: 0, acc: 0,
      trA: [], trB: [], maxdE: 0, tdiv: null, ph: { x: [], y: [] }, gT: [], gE: [], sep: 0 };
  }
  reset();
  function stepPhysics(simSeconds) {
    let n = Math.min(400, Math.floor((S.acc + simSeconds) / DT)); S.acc = S.acc + simSeconds - n * DT; if (n === 400) S.acc = 0;
    for (let i = 0; i < n; i++) {
      S.y = rk4Step(S.f, S.t, S.y, DT); if (P.twin) S.yb = rk4Step(S.f, S.t, S.yb, DT); S.t += DT;
      if (Math.round(S.t / DT) % 10 === 0) {
        const pa = bob2(S.y, S.par); S.trA.push(pa); if (S.trA.length > 900) S.trA.shift();
        if (P.twin) { const pb = bob2(S.yb, S.par); S.trB.push(pb); if (S.trB.length > 900) S.trB.shift(); S.sep = Math.hypot(pa[0] - pb[0], pa[1] - pb[1]); if (S.tdiv === null && S.sep > 0.5 * (S.par.l1 + S.par.l2) / 2) S.tdiv = S.t; }
        const dE = (energy(S.y, S.par) - S.E0) / Math.abs(S.E0); S.maxdE = Math.max(S.maxdE, Math.abs(dE));
        const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
        S.ph.x.push(wrap(S.y[0])); S.ph.y.push(S.y[1]); if (S.ph.x.length > 4000) { S.ph.x.shift(); S.ph.y.shift(); }
        S.gT.push(S.t); S.gE.push(dE); if (S.gT.length > 4000) { S.gT.shift(); S.gE.shift(); }
      }
    }
  }
  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const L = S.par.l1 + S.par.l2, sc = 0.44 * Math.min(w, h) / L, ox = w / 2, oy = h / 2;
    const T = p => [ox + p[0] * sc, oy - p[1] * sc];
    const trail = (tr, col) => { ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath(); tr.forEach((p, i) => { const [x, y] = T(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); };
    if (P.twin) trail(S.trB, 'rgba(255,180,84,.75)'); trail(S.trA, 'rgba(90,169,255,.85)');
    const arm = (y, col) => {
      const p1 = [S.par.l1 * Math.sin(y[0]), -S.par.l1 * Math.cos(y[0])], p2 = bob2(y, S.par);
      const a = T([0, 0]), b = T(p1), c = T(p2);
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.stroke();
      ctx.fillStyle = col; [b, c].forEach((q, i) => { ctx.beginPath(); ctx.arc(q[0], q[1], 4 + 3 * Math.sqrt(i ? S.par.m2 : S.par.m1), 0, 7); ctx.fill(); });
    };
    if (P.twin) arm(S.yb, '#FFB454'); arm(S.y, '#E8EAED');
    ctx.fillStyle = '#8B93A0'; ctx.beginPath(); ctx.arc(ox, oy, 3.5, 0, 7); ctx.fill();
    $('#hudR', root).textContent = `t = ${S.t.toFixed(2)} s`;
    $('#hudL', root).textContent = P.twin ? (S.tdiv ? `Twins diverged at t = ${S.tdiv.toFixed(2)} s` : 'Twin runs: Δθ₁ = 10⁻³ rad') : 'Single run';
  }
  function readouts() {
    const items = [['ΔE/E max', fmtE(S.maxdE, 1), S.maxdE < 1e-6 ? 'ok' : 'warn'], ['θ₁', (Math.atan2(Math.sin(S.y[0]), Math.cos(S.y[0])) * 180 / Math.PI).toFixed(1) + '°'], ['θ₂', (Math.atan2(Math.sin(S.y[2]), Math.cos(S.y[2])) * 180 / Math.PI).toFixed(1) + '°']];
    if (P.twin) items.push(['Twin separation', S.sep.toFixed(3) + ' m'], ['Diverged at', S.tdiv ? S.tdiv.toFixed(2) + ' s' : '—', S.tdiv ? 'warn' : '']);
    $('#ro', root).innerHTML = items.map(([k, v, c]) => `<div class="ro ${c || ''}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
  }
  function graphs() {
    plot($('#g1', root), [{ x: S.ph.x, y: S.ph.y, color: '#5AA9FF', dots: true, w: 0.6 }], { title: 'Phase space: θ₁ (rad) vs ω₁ (rad/s)', xr: [-Math.PI, Math.PI], ylabel: 'ω₁ (rad/s)', xlabel: 'θ₁ (rad)', yfmt: v => v.toFixed(1) });
    plot($('#g2', root), [{ x: S.gT, y: S.gE, color: '#FFB454' }], { title: 'Relative energy error (E − E₀)/|E₀|', ylabel: '(E − E₀)/|E₀|', xlabel: 't (s)', yfmt: v => v.toExponential(1) });
  }
  let frame = 0;
  function loop(ts) {
    const dtReal = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts;
    if (running) stepPhysics(dtReal * P.speed);
    draw(); if (frame++ % 6 === 0) { readouts(); graphs(); }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  $('#bPlay', root).onclick = e => { running = !running; e.currentTarget.innerHTML = running ? ICON.pause : ICON.play; };
  $('#bReset', root).onclick = () => reset();
  $('#bSave', root).onclick = async () => {
    try { await store.put('experiments', { id: 'dp-' + Date.now(), sim: 'pendulum', createdAt: Date.now(), params: { ...P }, result: { t: S.t, maxdE: S.maxdE, tdiv: S.tdiv } }); toast('Experiment saved'); }
    catch (e) { toast('Could not save: ' + e.message); }
  };
  $('#bCmp', root).onclick = () => {
    try { sessionStorage.setItem('klab.live', JSON.stringify({ id: 'live', sim: 'pendulum', createdAt: Date.now(), params: { ...P }, result: { t: S.t, maxdE: S.maxdE, tdiv: S.tdiv }, ...captureAll(root) })); location.hash = '#/notebook/compare/live'; }
    catch (e) { toast('Could not take a snapshot: ' + e.message); }
  };
  $('#bTutor', root).onclick = () => openTutor({ course: 'PHY111 Introductory Mechanics and Relativity', topic: 'the double pendulum and deterministic chaos', context: () => [['Start angles', `θ1 = ${P.th1}°, θ2 = ${P.th2}° (from the downward vertical, released from rest)`], ['Masses', `m1 = ${P.m1} kg, m2 = ${P.m2} kg`], ['Rod lengths', `l1 = ${P.l1} m, l2 = ${P.l2} m`], ['g', P.g + ' m/s²'], ['Integrator', 'RK4, dt = 1 ms'], ['Twin run', P.twin ? `second pendulum offset by 0.001 rad; trajectories diverged at t = ${S.tdiv ? S.tdiv.toFixed(2) + ' s' : '(not yet)'}` : 'off']] });
  readouts();
  return () => { cancelAnimationFrame(raf); fit.stop(); };
}
