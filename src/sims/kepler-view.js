// SIM-01 Kepler orbits. Physics: velocity Verlet, fixed Δt = T/20,000 (spec 5, CR-01), decoupled from rendering.
import { verletStep } from '../engine/integrators.js';
import { CONST, accelFn, energy, angMom, elements } from '../engine/kepler.js';
import { $, tex, expandEq, fitCanvas, fmtE, toast, ICON } from '../ui/util.js';
import { plot } from '../ui/plot.js';
import * as store from '../store.js';
import { openTutor } from '../ui/tutor-sheet.js';
import { captureAll } from '../ui/capture.js';

const { AU, YEAR, MU_SUN } = CONST;
const DEFAULTS = { M: 1, r0: 0.76, v0: 40.71, phi: 0, speed: 1, areas: true };

export function mount(root, saved) {
  const P = { ...DEFAULTS, ...(saved || {}) };
  root.innerHTML = `
  <div class="top"><div><div class="code">SIM-01 · PHY111 Mechanics</div><h1 class="h1">Kepler orbits</h1></div><button class="btn g sm" id="bTutor">Ask tutor</button></div>
  <div class="ws">
    <div class="stage" id="stage"><canvas id="cv"></canvas>
      <div class="hud"><span id="hudL">Equal areas in equal times</span><span id="hudR">t = 0.000 yr</span></div>
      <div class="ctl"><button class="iconbtn" id="bSave" aria-label="Save experiment">${ICON.save}</button><button class="iconbtn" id="bCmp" aria-label="Compare what is on screen now with a saved experiment">${ICON.compare}</button><button class="iconbtn" id="bReset" aria-label="Reset">${ICON.reset}</button><button class="iconbtn" id="bPlay" aria-label="Play or pause">${ICON.pause}</button></div></div>
    <div class="side grid">
      <div class="readouts" id="ro"></div>
      <details class="fold desk-open" open><summary>PARAMETERS</summary><div class="body" id="ctrls"></div></details>
    </div>
    <div class="eqrow grid">
      <div class="eq" id="eq1">${tex(String.raw`\ddot{\mathbf r}=-\frac{\mu}{r^{3}}\,\mathbf r,\qquad v^{2}=\mu\!\left(\frac{2}{r}-\frac{1}{a}\right),\qquad T^{2}=\frac{4\pi^{2}}{\mu}\,a^{3}`)}</div>
    </div>
    <div class="graphs grid">
      <div class="graph"><canvas id="g1"></canvas></div>
      <div class="graph"><canvas id="g2"></canvas></div>
      <details class="fold"><summary>MODEL CARD</summary><div class="body"><dl class="mc">
        <dt>Model</dt><dd>Two-body Newtonian gravity; central body fixed at the origin (its mass ≫ the orbiting body's).</dd>
        <dt>Parameter</dt><dd>μ = GM, with GM☉ = 1.32712440018 × 10²⁰ m³ s⁻² (IAU) scaled by the central-mass slider.</dd>
        <dt>Method</dt><dd>Velocity Verlet (symplectic, 2nd order), fixed Δt = T/20,000. Display speed never changes Δt.</dd>
        <dt>Units</dt><dd>SI internally; shown in AU (1.495978707 × 10¹¹ m), km/s and Julian years.</dd>
        <dt>Live checks</dt><dd>Energy and angular momentum conservation; measured period vs Kepler's third law with this μ.</dd>
        <dt>Known behaviour</dt><dd>Verlet keeps energy and orbit shape bounded but accumulates a small phase (timing) drift, as expected for the method.</dd>
        <dt>Validation</dt><dd>8 automated tests in the validation report, all passing.</dd></dl></div></details>
    </div>
  </div>`;
  const cv = $('#cv', root), ctx = cv.getContext('2d'), fit = fitCanvas(cv);
  $('#eq1', root).onclick = () => expandEq(tex(String.raw`\ddot{\mathbf r}=-\frac{\mu}{r^{3}}\mathbf r \qquad v^{2}=\mu\left(\frac{2}{r}-\frac{1}{a}\right) \qquad T^{2}=\frac{4\pi^{2}}{\mu}a^{3}`),
    'r (bold): position vector from the central body · μ = GM: gravitational parameter of the central body · v: speed · a: semi-major axis · T: orbital period. Left: Newton’s law of gravitation. Middle: vis-viva (energy conservation). Right: Kepler’s third law.');

  // ---- controls ----
  const C = [['M', 'Central mass', 0.2, 3, 0.01, v => v.toFixed(2) + ' M☉'], ['r0', 'Start distance r₀', 0.3, 3, 0.01, v => v.toFixed(2) + ' AU'],
  ['v0', 'Launch speed v₀', 5, 90, 0.01, v => v.toFixed(2) + ' km/s'], ['phi', 'Launch angle from tangent', -60, 60, 1, v => v.toFixed(0) + '°'], ['speed', 'Display speed', 0.25, 4, 0.25, v => v + '×']];
  $('#ctrls', root).innerHTML = C.map(([k, l, a, b, s]) => `<div class="ctrl"><div class="lab"><span>${l}</span><b id="lv_${k}"></b></div><input type="range" id="in_${k}" min="${a}" max="${b}" step="${s}" value="${P[k]}"></div>`).join('') +
    `<label class="row small" style="min-height:44px"><input type="checkbox" id="in_areas" ${P.areas ? 'checked' : ''}> Show equal-area sectors</label>`;
  const showVals = () => C.forEach(([k, , , , , f]) => { $('#lv_' + k, root).textContent = f(+P[k]); });
  C.forEach(([k]) => $('#in_' + k, root).addEventListener('input', e => { P[k] = +e.target.value; showVals(); if (k !== 'speed') reset(); }));
  $('#in_areas', root).onchange = e => { P.areas = e.target.checked; };
  showVals();

  // ---- simulation state ----
  let S, running = true, raf = 0, last = 0;
  function reset() {
    const mu = MU_SUN * P.M, r0 = P.r0 * AU, v = P.v0 * 1000, ph = P.phi * Math.PI / 180;
    const x = new Float64Array([r0, 0]), vv = new Float64Array([v * Math.sin(ph), v * Math.cos(ph)]);
    const el = elements(x, vv, mu), E0 = energy(x, vv, mu), bound = E0 < 0;
    const T = bound ? 2 * Math.PI * Math.sqrt(el.a ** 3 / mu) : 2 * Math.PI * Math.sqrt(r0 ** 3 / mu);
    const acc = accelFn(mu);
    S = { mu, x, v: vv, a: Float64Array.from(acc(x)), acc, el, E0, L0: angMom(x, vv), bound, T, dt: T / 20000, t: 0,
      trail: [], marks: [0], maxdE: 0, maxdL: 0, cross: [], prevAng: 0, gT: [], gE: [], gR: [], acc_t: 0 };
    S.trail.push([x[0], x[1]]);
  }
  reset();

  function stepPhysics(simSeconds) {
    const maxSteps = 6000; let n = Math.min(maxSteps, Math.floor((S.acc_t + simSeconds) / S.dt));
    S.acc_t = S.acc_t + simSeconds - n * S.dt; if (n === maxSteps) S.acc_t = 0;
    const sector = S.T / 12;
    for (let i = 0; i < n; i++) {
      const pang = Math.atan2(S.x[1], S.x[0]);
      verletStep(S.x, S.v, S.a, S.acc, S.dt); S.t += S.dt;
      const ang = Math.atan2(S.x[1], S.x[0]);
      if (pang < 0 && ang >= 0 && S.x[0] > 0) S.cross.push(S.t);         // crossed the start direction (+x axis)
      if (i % 40 === 0) {
        S.trail.push([S.x[0], S.x[1]]); if (S.trail.length > 6000) { S.trail.shift(); S.marks = S.marks.map(m => m - 1).filter(m => m >= 0); }
        if (S.bound && S.t >= S.marks.length * sector && S.marks.length <= 12) S.marks.push(S.trail.length - 1);
        const dE = Math.abs((energy(S.x, S.v, S.mu) - S.E0) / S.E0), dL = Math.abs((angMom(S.x, S.v) - S.L0) / S.L0);
        S.maxdE = Math.max(S.maxdE, dE); S.maxdL = Math.max(S.maxdL, dL);
        S.gT.push(S.t / YEAR); S.gE.push((energy(S.x, S.v, S.mu) - S.E0) / Math.abs(S.E0)); S.gR.push(Math.hypot(S.x[0], S.x[1]) / AU);
        if (S.gT.length > 3000) { S.gT.shift(); S.gE.shift(); S.gR.shift(); }
      }
    }
  }

  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const extent = S.bound ? S.el.a * (1 + S.el.e) : P.r0 * AU * 3;
    const sc = 0.44 * Math.min(w, h) / extent, cx = w / 2 + (S.bound ? S.el.a * S.el.e * sc * 0.5 : 0), cy = h / 2;
    const X = p => cx + p[0] * sc, Y = p => cy - p[1] * sc;
    if (P.areas && S.bound) {
      for (let k = 1; k < S.marks.length; k++) {
        ctx.beginPath(); ctx.moveTo(cx, cy);
        for (let i = S.marks[k - 1]; i <= S.marks[k]; i++) ctx.lineTo(X(S.trail[i]), Y(S.trail[i]));
        ctx.closePath(); ctx.fillStyle = k % 2 ? 'rgba(90,169,255,.16)' : 'rgba(255,180,84,.16)'; ctx.fill();
      }
    }
    ctx.strokeStyle = '#5AA9FF'; ctx.lineWidth = 1.5; ctx.beginPath();
    S.trail.forEach((p, i) => i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))); ctx.stroke();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 18); g.addColorStop(0, 'rgba(255,180,84,.9)'); g.addColorStop(1, 'rgba(255,180,84,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, 7); ctx.fill(); ctx.fillStyle = '#FFB454'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
    const px = X(S.x), py = Y(S.x), vs = Math.hypot(S.v[0], S.v[1]), L = 48;
    ctx.strokeStyle = '#E8EAED'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + S.v[0] / vs * L, py - S.v[1] / vs * L); ctx.stroke();
    ctx.fillStyle = '#E8EAED'; ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill();
    ctx.font = '12px PlexMono, monospace'; ctx.fillText('v', px + S.v[0] / vs * (L + 8) - 3, py - S.v[1] / vs * (L + 8) + 4);
    $('#hudR', root).textContent = `t = ${(S.t / YEAR).toFixed(3)} yr`;
    $('#hudL', root).textContent = S.bound ? (P.areas ? 'Equal areas in equal times (T/12 sectors)' : 'Bound orbit') : 'Unbound: escape trajectory (E ≥ 0)';
  }

  function readouts() {
    const r = Math.hypot(S.x[0], S.x[1]), v = Math.hypot(S.v[0], S.v[1]), el = S.el;
    let kep = S.bound ? 'measuring…' : '—', kok = '';
    if (S.bound && S.cross.length >= 2) {
      const Tm = (S.cross[S.cross.length - 1] - S.cross[0]) / (S.cross.length - 1);
      const rel = Math.abs(Tm * Tm / el.a ** 3 - 4 * Math.PI ** 2 / S.mu) / (4 * Math.PI ** 2 / S.mu); kep = fmtE(rel, 1); kok = rel < 1e-5 ? 'ok' : 'warn';
    }
    const items = S.bound ? [['a', (el.a / AU).toFixed(4) + ' AU'], ['e', el.e.toFixed(4)], ['T', (S.T / YEAR).toFixed(4) + ' yr'],
    ['r_peri', (el.a * (1 - el.e) / AU).toFixed(4) + ' AU'], ['r_apo', (el.a * (1 + el.e) / AU).toFixed(4) + ' AU'], ['|v|', (v / 1000).toFixed(2) + ' km/s'],
    ['ΔE/E max', fmtE(S.maxdE, 1), S.maxdE < 1e-6 ? 'ok' : 'warn'], ['ΔL/L max', fmtE(S.maxdL, 1), S.maxdL < 1e-12 ? 'ok' : 'warn'], ['T²/a³ vs 4π²/μ', kep, kok]]
      : [['e', el.e.toFixed(4)], ['r', (r / AU).toFixed(3) + ' AU'], ['|v|', (v / 1000).toFixed(2) + ' km/s'], ['ΔE/E max', fmtE(S.maxdE, 1), S.maxdE < 1e-6 ? 'ok' : 'warn']];
    $('#ro', root).innerHTML = items.map(([k, v, c]) => `<div class="ro ${c || ''}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
  }
  function graphs() {
    plot($('#g1', root), [{ x: S.gT, y: S.gE, color: '#FFB454' }], { title: 'Relative energy error (E − E₀)/|E₀|', ylabel: '(E − E₀)/|E₀|', xlabel: 't (yr)', yfmt: v => v.toExponential(1) });
    plot($('#g2', root), [{ x: S.gT, y: S.gR, color: '#5AA9FF' }], { title: 'Distance r (AU)', ylabel: 'r (AU)', xlabel: 't (yr)', yfmt: v => v.toFixed(2) });
  }

  // fixed-step physics, variable-rate rendering
  let frame = 0;
  function loop(ts) {
    const dtReal = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts;
    if (running) stepPhysics(dtReal * (S.T / 6) * P.speed);       // ~6 s per orbit at 1×
    draw(); if (frame++ % 6 === 0) { readouts(); graphs(); }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  $('#bPlay', root).onclick = e => { running = !running; e.currentTarget.innerHTML = running ? ICON.pause : ICON.play; };
  $('#bReset', root).onclick = () => reset();
  $('#bSave', root).onclick = async () => {
    try { await store.put('experiments', { id: 'kep-' + Date.now(), sim: 'kepler', createdAt: Date.now(), params: { ...P },
      result: { a_AU: S.el.a / AU, e: S.el.e, T_yr: S.T / YEAR, maxdE: S.maxdE } }); toast('Experiment saved'); }
    catch (e) { toast('Could not save: ' + e.message); }
  };
  $('#bCmp', root).onclick = () => {
    try { sessionStorage.setItem('klab.live', JSON.stringify({ id: 'live', sim: 'kepler', createdAt: Date.now(), params: { ...P }, result: S.bound ? { a_AU: S.el.a / AU, e: S.el.e, T_yr: S.T / YEAR, maxdE: S.maxdE } : { maxdE: S.maxdE }, ...captureAll(root) })); location.hash = '#/notebook/compare/live'; }
    catch (e) { toast('Could not take a snapshot: ' + e.message); }
  };
  $('#bTutor', root).onclick = () => openTutor({ course: 'PHY111 Introductory Mechanics and Relativity', topic: 'Kepler orbits and gravitation', context: () => S.bound ? [['Central mass', P.M.toFixed(2) + ' solar masses'], ['Semi-major axis a', (S.el.a / AU).toFixed(4) + ' AU'], ['Eccentricity e', S.el.e.toFixed(4)], ['Period T', (S.T / YEAR).toFixed(4) + ' yr'], ['Perihelion', (S.el.a * (1 - S.el.e) / AU).toFixed(4) + ' AU'], ['Aphelion', (S.el.a * (1 + S.el.e) / AU).toFixed(4) + ' AU'], ['Current speed', (Math.hypot(S.v[0], S.v[1]) / 1000).toFixed(2) + ' km/s'], ['Integrator', 'velocity Verlet, dt = T/20000']] : [['Central mass', P.M.toFixed(2) + ' solar masses'], ['Orbit', 'unbound (escape), e = ' + S.el.e.toFixed(4)], ['Launch speed', P.v0 + ' km/s at ' + P.r0 + ' AU']] });
  readouts();
  return () => { cancelAnimationFrame(raf); fit.stop(); };
}
