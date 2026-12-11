// Play: games hub, Slingshot level select and the Slingshot level screen (spec 4.8).
import { $, esc, toast, fitCanvas } from './ui/util.js';
import * as store from './store.js';
import { LEVELS } from './data/slingshot-levels.js';
import { BEST } from './data/slingshot-best.js';
import { simulate, planetState, launchState, KMS, DAYS, STEP, snap, stars as starsFor } from './engine/slingshot.js';
import { LEVELS as PLEVELS, LINKS as PLINKS } from './data/photon-levels.js';
import { trace, shape, canPlace, BOARD, GRID, ROT, glassOf } from './engine/photon.js';

const prog = async () => Object.fromEntries((await store.all('progress').catch(() => [])).filter(p => String(p.id).startsWith('game:')).map(p => [p.id, p]));
const starStr = n => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

function hub(root, P) {
  const done = LEVELS.filter(L => P['game:slingshot:' + L.id]).length, st = LEVELS.reduce((s, L) => s + (P['game:slingshot:' + L.id]?.stars || 0), 0);
  root.innerHTML = `<div class="top"><div><div class="code">PLAY · PHYSICS GAMES</div><h1 class="h1">Games</h1></div></div>
    <p class="lead">Real physics, set as puzzles. Every level has been solved by a computer first, so every level can be done.</p>
    <div class="cards">
      <a class="card" href="#/play/slingshot"><div class="code">GAME 1 · GRAVITY</div><div class="thumb">${sThumb()}</div><div class="t">Slingshot</div><div class="m">Plan space missions with gravity assists · ${done}/${LEVELS.length} levels · ${st}/${3 * LEVELS.length} ★</div></a>
      <a class="card" href="#/play/photon"><div class="code">GAME 2 · OPTICS</div><div class="thumb">${pThumb()}</div><div class="t">Photon</div><div class="m">Guide light with mirrors, glass, prisms and lenses · ${PLEVELS.filter(L => P['game:photon:' + L.id]).length}/${PLEVELS.length} solved</div></a>
    </div>`;
}
const sThumb = () => `<svg viewBox="0 0 240 118" width="100%" height="100%"><circle cx="70" cy="59" r="9" fill="#FFB454"/><circle cx="70" cy="59" r="28" fill="none" stroke="#2A3240"/><circle cx="70" cy="59" r="78" fill="none" stroke="#2A3240"/><circle cx="148" cy="59" r="8" fill="#E8B27A"/><path d="M98 59 C110 20 150 25 156 52 S190 105 232 112" fill="none" stroke="#5AA9FF" stroke-width="1.6" stroke-dasharray="4 3"/><circle cx="98" cy="59" r="4" fill="#5AA9FF"/></svg>`;
const pThumb = () => `<svg viewBox="0 0 240 118" width="100%" height="100%"><path d="M20 90 L110 40 L200 90" fill="none" stroke="#FF5A5A" stroke-width="2"/><line x1="96" y1="40" x2="124" y2="40" stroke="#E8EAED" stroke-width="3"/><path d="M160 20 l26 0 l-13 24z" fill="none" stroke="#8B93A0"/></svg>`;

function levels(root, P) {
  root.innerHTML = `<div class="top"><div><div class="code"><a href="#/play" style="color:inherit">PLAY</a> · SLINGSHOT</div><h1 class="h1">Slingshot</h1></div></div>
    <p class="lead">Launch a probe from Earth. Choose when to launch, which way to point and how hard to burn. The planets keep moving, and their gravity bends your path. Use as little fuel (Δv) as you can.</p>
    <div class="cards">${LEVELS.map((L, i) => { const p = P['game:slingshot:' + L.id], open = i === 0 || p || P['game:slingshot:' + LEVELS[i - 1].id];
      return `<a class="card" ${open ? `href="#/play/slingshot/${L.id}"` : 'aria-disabled="true" style="opacity:.45;pointer-events:none"'}><div class="code">LEVEL ${L.id}${open ? '' : ' · LOCKED'}</div><div class="t">${esc(L.name)}</div><div class="m">${p ? `<span style="color:#FFB454;font-size:15px">${starStr(p.stars)}</span> · best ${(p.dv * KMS).toFixed(2)} km/s` : esc(L.brief)}</div></a>`; }).join('')}</div>
    <p class="small muted">Levels open one after another. Stars are for fuel: ★★★ within 10% of the best solution the computer found, ★★ within 35%.</p>`;
}

function level(root, L, P) {
  const best = BEST[L.id], prev = P['game:slingshot:' + L.id];
  const C = { wait: 0, angle: 0, dv: Math.round(L.budget * 0.6 / STEP.dv) * STEP.dv };
  let hintN = 0, fails = 0, plan = null, flight = null, raf = 0;
  const maxR = Math.max(...L.planets.map(p => p.r + (p.zone || 0)), L.goal.r || 0, L.goal.then?.r || 0) * 1.08;
  const ctrl = (k, label, min, max, step, fmt) => `<div class="ctrl"><div class="lab"><span>${label}</span><b id="lv_${k}"></b></div>
    <div class="row" style="gap:6px;align-items:center"><button class="btn g sm nudge" data-k="${k}" data-d="-1" aria-label="Decrease ${label}">−</button><input type="range" id="in_${k}" min="${min}" max="${max}" step="${step}" style="flex:1"><button class="btn g sm nudge" data-k="${k}" data-d="1" aria-label="Increase ${label}">+</button></div></div>`;
  root.innerHTML = `<div class="top"><div><div class="code"><a href="#/play" style="color:inherit">PLAY</a> · <a href="#/play/slingshot" style="color:inherit">SLINGSHOT</a> · LEVEL ${L.id}</div><h1 class="h1">${esc(L.name)}</h1></div></div>
    <div class="ws skyws">
      <div class="stage" id="ssStage" style="aspect-ratio:auto;height:min(72vh,620px)"><canvas id="cv" style="width:100%;height:100%"></canvas>
        <div class="hud"><span id="hudL"></span><span id="hudR"></span></div></div>
      <div class="side grid">
        <div class="panel"><div class="code" style="margin-bottom:4px">MISSION</div><div>${esc(L.brief)}</div><div class="small muted" style="margin-top:6px">Stars are for saving fuel: ★★★ if you use no more than 10% above the computer’s best.</div>${prev ? `<div class="small muted" style="margin-top:6px">Your best: <span style="color:#FFB454">${starStr(prev.stars)}</span> ${(prev.dv * KMS).toFixed(2)} km/s</div>` : ''}</div>
        <div class="panel">
          ${L.waitMax ? ctrl('wait', 'Wait before launch', 0, Math.round(L.waitMax * DAYS), 1) : ''}
          ${ctrl('angle', 'Direction', -180, 180, STEP.angle)}
          ${ctrl('dv', 'Burn Δv', 0, +(L.budget * KMS).toFixed(2), 0.01)}
          <div class="small muted" style="margin:4px 0 8px">Direction: 0° = along Earth’s motion · 90° = away from the Sun · 180° = backwards.</div>
          <div class="fuel"><div id="fuelBar"></div></div><div class="row small" style="justify-content:space-between;margin-top:4px"><span id="fuelTxt"></span><span class="muted">budget ${(L.budget * KMS).toFixed(2)} km/s</span></div>
          <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap"><button class="btn" id="bGo">Launch</button><button class="btn g" id="bHint">Hint</button><button class="btn g" id="bPath" aria-pressed="true">Predicted path: on</button></div>
          <div id="hint" class="small" style="margin-top:8px"></div>
        </div>
        <div class="panel" id="result" hidden></div>
      </div>
      <div class="graphs grid" style="grid-column:1/-1"><details class="fold"><summary>HOW THIS GAME WORKS</summary><div class="body small"><p>Real Newtonian gravity from the Sun and every planet, computed step by step with the same tested method as the Kepler orbits simulation (velocity Verlet, with smaller steps near planets). Planets move on circular orbits at their real distances from the Sun. To make flybys visible at this scale, planet masses are scaled up (Jupiter ×10) and planets are drawn much larger than real; the law of gravity itself is exact.</p><p>Units: distances in AU (Earth–Sun distance), Δv in km/s (Earth moves at 29.8 km/s), times in days. You start just outside Earth’s gravity, moving with Earth.</p></div></details></div>
    </div>`;
  const cv = $('#cv', root), ctx = cv.getContext('2d'); let W = 0, H = 0;
  fitCanvas(cv, () => { W = cv.width; H = cv.height; draw(); }); W = cv.width; H = cv.height;
  const fmt = { wait: v => Math.round(v) + ' days', angle: v => (+v).toFixed(1) + '°', dv: v => (+v).toFixed(2) + ' km/s' };
  const toUi = { wait: v => v * DAYS, angle: v => v, dv: v => v * KMS }, fromUi = { wait: v => v / DAYS, angle: v => v, dv: v => v / KMS };
  const sync = () => { for (const k of ['wait', 'angle', 'dv']) { const i = $('#in_' + k, root); if (!i) continue; i.value = toUi[k](C[k]); $('#lv_' + k, root).textContent = fmt[k](toUi[k](C[k])); }
    const f = Math.min(1, C.dv / L.budget); $('#fuelBar', root).style.width = (f * 100) + '%'; $('#fuelBar', root).style.background = f > 0.999 ? '#FF7A7A' : '#5AA9FF'; $('#fuelTxt', root).textContent = `fuel used ${(C.dv * KMS).toFixed(2)} km/s`; };
  const replan = () => { Object.assign(C, snap(C)); C.dv = Math.min(C.dv, L.budget); plan = simulate(L, C); sync(); if (!flight) draw(); };
  for (const k of ['wait', 'angle', 'dv']) { const i = $('#in_' + k, root); if (i) i.addEventListener('input', () => { C[k] = fromUi[k](+i.value); replan(); }); }
  root.querySelectorAll('.nudge').forEach(b => { let tm = 0; const go = () => { const k = b.dataset.k; C[k] += +b.dataset.d * STEP[k]; if (k === 'wait') C.wait = Math.max(0, Math.min(L.waitMax, C.wait)); if (k === 'angle') C.angle = ((C.angle + 540) % 360) - 180; C.dv = Math.max(0, C.dv); replan(); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); go(); tm = setTimeout(function rep() { go(); tm = setTimeout(rep, 60); }, 400); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearTimeout(tm))); });
  let showPath = true; $('#bPath', root).onclick = e => { showPath = !showPath; e.currentTarget.textContent = 'Predicted path: ' + (showPath ? 'on' : 'off'); e.currentTarget.setAttribute('aria-pressed', showPath); draw(); };
  $('#bHint', root).onclick = () => { hintN = Math.min(3, hintN + 1); const h = [];
    h.push(`Direction: about ${Math.round(best.angle / 10) * 10}° (${Math.abs(best.angle) < 45 ? 'roughly along Earth’s motion' : Math.abs(best.angle) > 135 ? 'roughly backwards' : 'sideways'}).`);
    if (hintN >= 2) h.push(L.waitMax ? `Launch window: wait about ${Math.round(best.wait * DAYS / 20) * 20} days.` : 'No waiting needed on this level.');
    if (hintN >= 3) h.push(`Burn: a little over ${(Math.floor(best.dv * KMS * 4) / 4).toFixed(2)} km/s, then fine-tune with − and + while watching the predicted path.`);
    $('#hint', root).innerHTML = h.map(x => '💡 ' + esc(x)).join('<br>'); };

  // ---- drawing ----
  const S = () => Math.min(W, H) / 2 / maxR, X = x => W / 2 + x * S(), Y = y => H / 2 - y * S();
  function draw(tNow, upto) {
    if (!cv.isConnected) return;
    const dpr = W / (cv.getBoundingClientRect().width || W), t = tNow ?? C.wait;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#07090C'; ctx.fillRect(0, 0, W, H);
    // goal rings
    const fin = L.goal.type === 'tour' ? L.goal.then : L.goal;
    if (fin.type === 'ring') { ctx.strokeStyle = 'rgba(255,180,84,.55)'; ctx.setLineDash([6 * dpr, 6 * dpr]); ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); ctx.arc(X(0), Y(0), fin.r * S(), 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    // orbits
    ctx.lineWidth = 1 * dpr; ctx.strokeStyle = '#1C222B'; for (const p of L.planets) { ctx.beginPath(); ctx.arc(X(0), Y(0), p.r * S(), 0, 7); ctx.stroke(); }
    // sun
    ctx.fillStyle = '#FFB454'; ctx.beginPath(); ctx.arc(X(0), Y(0), Math.max(5 * dpr, 0.06 * S()), 0, 7); ctx.fill();
    // predicted path
    const path = flight ? flight.path : plan && plan.path;
    if (path && (showPath || flight)) {
      ctx.strokeStyle = flight ? '#5AA9FF' : 'rgba(90,169,255,.75)'; ctx.lineWidth = 1.6 * dpr; if (!flight) ctx.setLineDash([5 * dpr, 4 * dpr]);
      ctx.beginPath(); const n = upto ?? path.length; for (let i = 0; i < n && i < path.length; i++) { const q = path[i]; i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1])); } ctx.stroke(); ctx.setLineDash([]);
    }
    // planets (with targets' capture zones)
    const tgt = new Set(); if (L.goal.type === 'planet') tgt.add(L.goal.target); if (L.goal.type === 'tour') { L.goal.seq.forEach(i => tgt.add(i)); if (L.goal.then.type === 'planet') tgt.add(L.goal.then.target); }
    L.planets.forEach((p, i) => { const s = planetState(p, t), r = Math.max(4 * dpr, p.R * S());
      if (tgt.has(i)) { ctx.strokeStyle = 'rgba(255,180,84,.6)'; ctx.setLineDash([3 * dpr, 3 * dpr]); ctx.beginPath(); ctx.arc(X(s.x), Y(s.y), p.zone * S(), 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(X(s.x), Y(s.y), r, 0, 7); ctx.fill();
      ctx.fillStyle = '#C4C9D2'; ctx.font = `${11 * dpr}px PlexSans, sans-serif`; ctx.textAlign = 'left'; ctx.fillText(p.name, X(s.x) + r + 4 * dpr, Y(s.y) - r - 2 * dpr); });
    // ghosts: where each moving planet will be when the predicted path passes closest to it
    if (!flight && showPath && plan && plan.path.length > 2) L.planets.forEach((p, i) => { if (i === L.home) return;
      let bd = Infinity, bt = 0; for (const q of plan.path) { const s = planetState(p, q[2]), d = Math.hypot(q[0] - s.x, q[1] - s.y); if (d < bd) { bd = d; bt = q[2]; } }
      if (bd > maxR * 0.6) return; const s = planetState(p, bt), r = Math.max(4 * dpr, p.R * S());
      ctx.strokeStyle = p.color; ctx.globalAlpha = 0.7; ctx.setLineDash([2 * dpr, 2 * dpr]); ctx.lineWidth = 1.2 * dpr; ctx.beginPath(); ctx.arc(X(s.x), Y(s.y), r + 2 * dpr, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      ctx.fillStyle = '#8B93A0'; ctx.font = `${10 * dpr}px PlexSans, sans-serif`; ctx.textAlign = 'left'; ctx.fillText(`${p.name} on day ${Math.round((bt - C.wait) * DAYS)}`, X(s.x) + r + 5 * dpr, Y(s.y) + 12 * dpr); });
    // launch arrow (planning)
    if (!flight && C.dv > 0) { const Ls = launchState(L, C), e = planetState(L.planets[L.home], C.wait), dvx = Ls.v[0] - e.vx, dvy = Ls.v[1] - e.vy, m = Math.hypot(dvx, dvy), len = 34 * dpr;
      const x0 = X(e.x), y0 = Y(e.y), x1 = x0 + dvx / m * len, y1 = y0 - dvy / m * len; ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      const ang = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 8 * dpr * Math.cos(ang - 0.4), y1 - 8 * dpr * Math.sin(ang - 0.4)); ctx.lineTo(x1 - 8 * dpr * Math.cos(ang + 0.4), y1 - 8 * dpr * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fillStyle = '#4ADE80'; ctx.fill(); }
    // probe in flight
    if (flight && upto) { const q = flight.path[Math.min(upto, flight.path.length) - 1]; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(X(q[0]), Y(q[1]), 3.5 * dpr, 0, 7); ctx.fill(); }
    $('#hudL', root).textContent = flight ? `Flight day ${Math.round((t - C.wait) * DAYS)}` : (L.waitMax ? `Launch on day ${Math.round(C.wait * DAYS)}` : 'Plan your launch');
    $('#hudR', root).textContent = flight ? '' : (plan ? outcomeShort(plan) : '');
  }
  const outcomeShort = r => (r.status === 'success' ? 'Predicted: success ✓' : r.status === 'crash' ? `Predicted: crash into ${r.hit}` : r.status === 'lost' ? 'Predicted: lost in space' : 'Predicted: not there in time');

  // ---- flight ----
  $('#bGo', root).onclick = () => {
    if (flight) return; if (C.dv <= 0) return toast('Set a burn first');
    const r = simulate(L, C); flight = r; const n = r.path.length, dur = Math.min(7000, 2500 + n * 2), t0 = performance.now();
    $('#bGo', root).disabled = true; $('#result', root).hidden = true;
    const reduce = localStorage.getItem('klab.rm') === '1';
    const step = now => { const f = reduce ? 1 : Math.min(1, (now - t0) / dur), k = Math.max(1, Math.round(f * n)); draw(r.path[k - 1][2], k); if (f < 1) raf = requestAnimationFrame(step); else finish(r); };
    raf = requestAnimationFrame(step);
  };
  async function finish(r) {
    const days = Math.round((r.t - C.wait) * DAYS), box = $('#result', root); box.hidden = false;
    if (r.status === 'success') {
      const s = starsFor(C.dv, best.dv), old = P['game:slingshot:' + L.id];
      const rec = { id: 'game:slingshot:' + L.id, stars: Math.max(s, old?.stars || 0), dv: Math.min(C.dv, old?.dv ?? Infinity), ts: Date.now() }; P[rec.id] = rec; store.put('progress', rec).catch(() => {});
      const next = LEVELS.find(x => x.id === L.id + 1);
      box.innerHTML = `<div class="code" style="color:#4ADE80">MISSION COMPLETE</div><div style="font-size:28px;color:#FFB454;letter-spacing:4px;margin:4px 0">${starStr(s)}</div>
        <div class="small">Fuel used ${(C.dv * KMS).toFixed(2)} km/s · flight ${days} days · the computer’s best: ${(best.dv * KMS).toFixed(2)} km/s</div>
        <div class="code" style="margin-top:12px">THE PHYSICS BEHIND THIS LEVEL</div><p style="margin:4px 0 0;line-height:1.5">${esc(L.learn)}</p>
        <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">${next ? `<a class="btn" href="#/play/slingshot/${next.id}">Next level</a>` : '<a class="btn" href="#/play/slingshot">All levels</a>'}<button class="btn g" id="bAgain">Try for more stars</button><a class="btn g" href="#/${L.link[0] === 'kepler' ? 'lab/kepler' : 'study/formulas'}">${esc(L.link[1])}</a></div>`;
    } else {
      fails++;
      const why = r.status === 'crash' ? (r.hit === 'Sun' ? 'You fell into the Sun. Burn less backwards, or more along Earth’s motion.' : `You crashed into ${r.hit}. Pass a little further from it.`) : r.status === 'lost' ? 'Your probe left the map without reaching the goal.' : 'The mission ran out of time before reaching the goal.';
      box.innerHTML = `<div class="code" style="color:#FF7A7A">MISSION FAILED</div><p style="margin:6px 0">${esc(why)}</p><p class="small muted" style="margin:0">Watch the dashed predicted path: change one control at a time until it reaches the goal.${fails >= 2 && hintN < 3 ? ' Stuck? Press Hint.' : ''}</p><div class="row" style="margin-top:10px"><button class="btn" id="bAgain">Try again</button></div>`;
    }
    $('#bAgain', root).onclick = () => { flight = null; $('#bGo', root).disabled = false; box.hidden = true; replan(); };
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  replan();
  return () => cancelAnimationFrame(raf);
}

export function mount(root, parts) {
  let stop = null;
  (async () => {
    const P = await prog();
    if (parts[0] === 'slingshot' && parts[1]) { const L = LEVELS.find(x => x.id === +parts[1]); if (L) { stop = level(root, L, P); return; } }
    if (parts[0] === 'slingshot') return levels(root, P);
    if (parts[0] === 'photon' && parts[1]) { const L = PLEVELS.find(x => x.id === +parts[1]); if (L) { stop = photonLevel(root, L, P); return; } }
    if (parts[0] === 'photon') return photonLevels(root, P);
    hub(root, P);
  })().catch(e => { root.innerHTML = `<p class="bad">Could not open: ${esc(e.message)}</p>`; });
  return () => stop && stop();
}

// ======================= Photon =======================
function photonLevels(root, P) {
  root.innerHTML = `<div class="top"><div><div class="code"><a href="#/play" style="color:inherit">PLAY</a> · PHOTON</div><h1 class="h1">Photon</h1></div></div>
    <p class="lead">Guide light to the targets. Place mirrors, glass blocks, prisms and lenses, then drag and turn them. The light follows the real laws of reflection and refraction.</p>
    <div class="cards">${PLEVELS.map((L, i) => { const p = P['game:photon:' + L.id], open = i === 0 || p || P['game:photon:' + PLEVELS[i - 1].id];
      return `<a class="card" ${open ? `href="#/play/photon/${L.id}"` : 'aria-disabled="true" style="opacity:.45;pointer-events:none"'}><div class="code">LEVEL ${L.id}${open ? '' : ' · LOCKED'}</div><div class="t">${esc(L.name)}</div><div class="m">${p ? '<span style="color:#4ADE80">✓ Solved</span>' : esc(L.brief)}</div></a>`; }).join('')}</div>`;
}
const PNAME = { mirror: 'Mirror', block: 'Glass block', prism: 'Prism', rprism: 'Right-angle prism', lens: 'Lens' };
function photonLevel(root, L, P) {
  const placed = []; let sel = -1, done = !!P['game:photon:' + L.id], solvedNow = false;
  const left = k => (L.inventory[k] || 0) - placed.filter(p => p.kind === k).length;
  root.innerHTML = `<div class="top"><div><div class="code"><a href="#/play" style="color:inherit">PLAY</a> · <a href="#/play/photon" style="color:inherit">PHOTON</a> · LEVEL ${L.id}</div><h1 class="h1">${esc(L.name)}</h1></div></div>
    <div class="ws skyws">
      <div class="stage" id="phStage" style="aspect-ratio:3/2;height:auto"><canvas id="cv" style="width:100%;height:100%;touch-action:none"></canvas><div class="hud"><span id="hudL"></span><span id="hudR"></span></div></div>
      <div class="side grid">
        <div class="panel"><div class="code" style="margin-bottom:4px">GOAL</div><div>${esc(L.brief)}</div>${done ? '<div class="small" style="color:#4ADE80;margin-top:6px">✓ Solved before</div>' : ''}</div>
        <div class="panel"><div class="code" style="margin-bottom:6px">YOUR PIECES</div><div class="row" id="inv" style="gap:6px;flex-wrap:wrap"></div>
          <div class="code" style="margin:12px 0 6px">SELECTED PIECE</div><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn g" id="rL" aria-label="Turn anticlockwise 15 degrees">⟲ 15°</button><button class="btn g" id="rR" aria-label="Turn clockwise 15 degrees">⟳ 15°</button><button class="btn g" id="rm">Remove</button></div>
          <div class="small muted" style="margin-top:8px" id="selInfo">Tap a piece button to place it, then drag it on the board. Tap a piece to select it.</div></div>
        <div class="panel" id="result" hidden></div>
      </div>
      <div class="graphs grid" style="grid-column:1/-1"><details class="fold"><summary>HOW THIS GAME WORKS</summary><div class="body small"><p>Each colour of light is traced as a ray. Mirrors obey the law of reflection. At glass surfaces the ray follows Snell’s law, n₁ sin θ₁ = n₂ sin θ₂, with total internal reflection beyond the critical angle. Glass refractive index depends on wavelength through Cauchy’s equation n = A + B/λ² (crown glass BK7 and dense flint glass SF10, real values), so prisms spread white light into colours. Lenses are ideal thin lenses. The small partial reflections at glass surfaces are not drawn.</p><p>Colours shown: red 650 nm, green 532 nm, blue 450 nm. Pieces snap to a half-unit grid and turn in 15° steps.</p></div></details></div>
    </div>`;
  const cv = $('#cv', root), ctx = cv.getContext('2d'); let W = 0, H = 0;
  fitCanvas(cv, () => { W = cv.width; H = cv.height; draw(); }); W = cv.width; H = cv.height;
  const S = () => W / BOARD.w, X = x => x * S(), Y = y => H - y * S(), inv = (px, py) => [px / S(), (H - py) / S()];
  const props = k => ({ ...(L.pieceProps?.[k] || {}) });
  const renderInv = () => { $('#inv', root).innerHTML = Object.keys(L.inventory).map(k => `<button class="btn ${left(k) ? '' : 'g'}" data-add="${k}" ${left(k) ? '' : 'disabled'}>${PNAME[k]} ×${left(k)}</button>`).join('');
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = () => add(b.dataset.add));
    $('#selInfo', root).textContent = sel >= 0 ? `${PNAME[placed[sel].kind]} at (${placed[sel].x}, ${placed[sel].y}), turned ${placed[sel].rot}°. Drag it, or use the buttons.` : 'Tap a piece button to place it, then drag it on the board. Tap a piece to select it.';
    ['rL', 'rR', 'rm'].forEach(id => $('#' + id, root).disabled = sel < 0); };
  function add(kind) {
    if (!left(kind)) return;
    // first free grid cell, searching outwards from the board centre
    const cand = []; for (let x = GRID; x < BOARD.w; x += GRID) for (let y = GRID; y < BOARD.h; y += GRID) cand.push([x, y]);
    cand.sort((a, b) => Math.hypot(a[0] - 6, a[1] - 4) - Math.hypot(b[0] - 6, b[1] - 4));
    for (const [x, y] of cand) { const p = { kind, x, y, rot: 0, ...props(kind) }; if (canPlace(L, placed, p)) { placed.push(p); sel = placed.length - 1; update(); return; } }
    toast('No free space for that piece');
  }
  const turn = d => { if (sel < 0) return; const p = placed[sel], q = { ...p, rot: ((p.rot + d) % 360 + 360) % 360 }; placed[sel] = q; update(); };
  $('#rL', root).onclick = () => turn(ROT); $('#rR', root).onclick = () => turn(-ROT);
  $('#rm', root).onclick = () => { if (sel >= 0) { placed.splice(sel, 1); sel = -1; update(); } };
  // dragging
  let drag = null;
  cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), d = W / r.width, [x, y] = inv((e.clientX - r.left) * d, (e.clientY - r.top) * d);
    let best = -1, bd = 0.75; placed.forEach((p, i) => { const dd = Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; best = i; } });
    sel = best; if (best >= 0) { drag = { i: best }; cv.setPointerCapture(e.pointerId); } update(); });
  cv.addEventListener('pointermove', e => { if (!drag) return; const r = cv.getBoundingClientRect(), d = W / r.width, [x, y] = inv((e.clientX - r.left) * d, (e.clientY - r.top) * d);
    const gx = Math.round(x / GRID) * GRID, gy = Math.round(y / GRID) * GRID, p = placed[drag.i];
    if ((gx !== p.x || gy !== p.y) && canPlace(L, placed, { ...p, x: gx, y: gy }, drag.i)) { placed[drag.i] = { ...p, x: gx, y: gy }; update(); } });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => { drag = null; }));
  window.addEventListener('keydown', key); function key(e) { if (sel < 0 || !cv.isConnected) return; if (e.key === 'r' || e.key === 'R') turn(e.shiftKey ? ROT : -ROT); if (e.key === 'Delete' || e.key === 'Backspace') { placed.splice(sel, 1); sel = -1; update(); } }

  let tr = null;
  function update() { tr = trace(L, placed); renderInv(); draw(); if (tr.solved && !solvedNow) win(); if (!tr.solved && solvedNow) { solvedNow = false; $('#result', root).hidden = true; } }
  function draw() {
    if (!cv.isConnected || !tr) return; const dpr = W / (cv.getBoundingClientRect().width || W), s = S();
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#07090C'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#141920'; ctx.lineWidth = 1; for (let x = 0; x <= BOARD.w; x += 1) { ctx.beginPath(); ctx.moveTo(X(x), 0); ctx.lineTo(X(x), H); ctx.stroke(); } for (let y = 0; y <= BOARD.h; y += 1) { ctx.beginPath(); ctx.moveTo(0, Y(y)); ctx.lineTo(W, Y(y)); ctx.stroke(); }
    const all = [...(L.fixed || []).map(p => ({ ...p, fixed: true })), ...placed.map((p, i) => ({ ...p, idx: i }))];
    for (const p of all) { const sh = shape(p);
      if (sh.poly) { ctx.beginPath(); sh.poly.forEach((v, i) => i ? ctx.lineTo(X(v[0]), Y(v[1])) : ctx.moveTo(X(v[0]), Y(v[1]))); ctx.closePath();
        ctx.fillStyle = p.kind === 'wall' ? '#2A303A' : glassOf(p) === 'flint' ? 'rgba(150,130,255,.22)' : 'rgba(120,190,255,.18)'; ctx.fill(); ctx.strokeStyle = p.kind === 'wall' ? '#3A424E' : '#9CCBFF'; ctx.lineWidth = 1.2 * dpr; ctx.stroke(); }
      else { const [a, b] = sh.seg;
        if (p.kind === 'mirror') { ctx.strokeStyle = '#E8EAED'; ctx.lineWidth = 4 * dpr; ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(b[0]), Y(b[1])); ctx.stroke(); }
        else { const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 * s;
          ctx.save(); ctx.translate(X(cx), Y(cy)); ctx.rotate(ang); ctx.beginPath(); ctx.ellipse(0, 0, half, 0.12 * s, 0, 0, 7); ctx.fillStyle = 'rgba(120,190,255,.25)'; ctx.fill(); ctx.strokeStyle = '#9CCBFF'; ctx.lineWidth = 1.2 * dpr; ctx.stroke(); ctx.restore(); } }
      if (p.idx === sel) { ctx.strokeStyle = '#FFB454'; ctx.setLineDash([4 * dpr, 3 * dpr]); ctx.lineWidth = 1.2 * dpr; ctx.beginPath(); ctx.arc(X(p.x), Y(p.y), 0.75 * s, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (p.fixed && p.kind !== 'wall') { ctx.fillStyle = '#8B93A0'; ctx.font = `${9 * dpr}px PlexMono, monospace`; ctx.textAlign = 'center'; ctx.fillText('fixed', X(p.x), Y(p.y) + 3 * dpr); } }
    // light
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 2.2 * dpr; ctx.lineCap = 'round';
    for (const r of tr.rays) { ctx.strokeStyle = r.color; ctx.globalAlpha = 0.9; ctx.beginPath(); r.pts.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    // source
    const so = L.source, a = so.dir * Math.PI / 180; ctx.save(); ctx.translate(X(so.x), Y(so.y)); ctx.rotate(-a); ctx.fillStyle = '#3A424E'; ctx.fillRect(-0.55 * s, -0.16 * s, 0.55 * s, 0.32 * s); ctx.fillStyle = '#FF5A5A'; ctx.fillRect(-0.08 * s, -0.06 * s, 0.08 * s, 0.12 * s); ctx.restore();
    // targets
    const COL = { white: '#FFFFFF', red: '#FF4D4D', green: '#4DFF7A', blue: '#5A8CFF' };
    L.targets.forEach((t, i) => { const st = tr.status[i], c = COL[t.color];
      if (st === 'lit') { ctx.fillStyle = c; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(X(t.x), Y(t.y), t.r * s * 2.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.strokeStyle = st === 'wrong' ? '#FF7A7A' : c; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(X(t.x), Y(t.y), Math.max(5 * dpr, t.r * s), 0, 7); ctx.stroke();
      ctx.fillStyle = st === 'lit' ? c : 'transparent'; ctx.beginPath(); ctx.arc(X(t.x), Y(t.y), Math.max(2.5 * dpr, t.r * s * 0.45), 0, 7); ctx.fill(); });
    const lit = tr.status.filter(x => x === 'lit').length, wrong = tr.status.includes('wrong'), part = tr.status.includes('part');
    $('#hudL', root).textContent = `Targets lit: ${lit}/${L.targets.length}`;
    $('#hudR', root).textContent = wrong ? 'Wrong colour on a target' : part ? 'Only part of the beam arrives' : '';
  }
  function win() {
    solvedNow = true; const rec = { id: 'game:photon:' + L.id, stars: 3, ts: Date.now(), pieces: placed.length }; P[rec.id] = rec; store.put('progress', rec).catch(() => {});
    const next = PLEVELS.find(x => x.id === L.id + 1), lk = PLINKS[L.link], box = $('#result', root); box.hidden = false;
    box.innerHTML = `<div class="code" style="color:#4ADE80">LEVEL SOLVED ✓</div>
      <div class="code" style="margin-top:10px">THE PHYSICS BEHIND THIS LEVEL</div><p style="margin:4px 0 0;line-height:1.5">${esc(L.learn)}</p>
      <div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">${next ? `<a class="btn" href="#/play/photon/${next.id}">Next level</a>` : '<a class="btn" href="#/play/photon">All levels</a>'}<a class="btn g" href="#/${lk[0]}">${esc(lk[1])}</a></div>`;
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  update();
  return () => window.removeEventListener('keydown', key);
}
