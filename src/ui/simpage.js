// Shared simulation page: header, stage canvas, readouts, controls, equation (tap to expand), graphs, model card, tutor.
import { $, tex, expandEq, fitCanvas, toast, ICON } from './util.js';
import { openTutor } from './tutor-sheet.js';
import * as store from '../store.js';
import { captureAll } from './capture.js';

/**
 * cfg: { id, code, title, adv, eq, eqLegend, model: [[term, text]], controls: [[key, label, min, max, step, fmt]],
 *        checks: [[key, label]], params, graphs: 0|1|2, hud, course, topic, tutorContext(), onParam(key), onReset(), noPlay }
 */
export function simPage(root, cfg) {
  const P = cfg.params;
  root.innerHTML = `
  <div class="top"><div><div class="code">${cfg.code}${cfg.adv ? ' <span class="badge adv">ADVANCED EXPLORATION</span>' : ''}</div><h1 class="h1">${cfg.title}</h1></div><button class="btn g sm" id="bTutor">Ask tutor</button></div>
  <div class="ws">
    <div class="stage"><canvas id="cv"></canvas>
      <div class="hud"><span id="hudL">${cfg.hud || ''}</span><span id="hudR"></span></div>
      <div class="ctl"><button class="iconbtn" id="bSave" aria-label="Save experiment">${ICON.save}</button><button class="iconbtn" id="bCmp" aria-label="Compare what is on screen now with a saved experiment">${ICON.compare}</button>${cfg.noReset ? '' : `<button class="iconbtn" id="bReset" aria-label="Reset">${ICON.reset}</button>`}${cfg.noPlay ? '' : `<button class="iconbtn" id="bPlay" aria-label="Play or pause">${ICON.pause}</button>`}</div></div>
    <div class="side grid"><div class="readouts" id="ro"></div>
      <details class="fold desk-open" open><summary>PARAMETERS</summary><div class="body" id="ctrls"></div></details></div>
    <div class="eqrow grid"><div class="eq" id="eq1">${tex(cfg.eq)}</div></div>
    <div class="graphs grid">${cfg.graphs >= 1 ? '<div class="graph"><canvas id="g1"></canvas></div>' : ''}${cfg.graphs >= 2 ? '<div class="graph"><canvas id="g2"></canvas></div>' : ''}
      <details class="fold"><summary>MODEL CARD</summary><div class="body"><dl class="mc">${cfg.model.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div></details></div>
  </div>`;
  $('#eq1', root).onclick = () => expandEq(tex(cfg.eqBig || cfg.eq), cfg.eqLegend);
  $('#ctrls', root).innerHTML = (cfg.controls || []).map(([k, l, a, b, s]) => `<div class="ctrl"><div class="lab"><span>${l}</span><b id="lv_${k}"></b></div><input type="range" id="in_${k}" min="${a}" max="${b}" step="${s}" value="${P[k]}"></div>`).join('') +
    (cfg.checks || []).map(([k, l]) => `<label class="row small" style="min-height:44px"><input type="checkbox" id="in_${k}" ${P[k] ? 'checked' : ''}> ${l}</label>`).join('') + (cfg.extraControls || '');
  const show = () => (cfg.controls || []).forEach(([k, , , , , f]) => { $('#lv_' + k, root).textContent = f(+P[k]); });
  (cfg.controls || []).forEach(([k]) => $('#in_' + k, root).addEventListener('input', e => { P[k] = +e.target.value; show(); cfg.onParam && cfg.onParam(k); }));
  (cfg.checks || []).forEach(([k]) => $('#in_' + k, root).addEventListener('change', e => { P[k] = e.target.checked; cfg.onParam && cfg.onParam(k); }));
  show();
  const cv = $('#cv', root), fit = fitCanvas(cv, () => cfg.onResize && cfg.onResize());
  const api = { cv, ctx: cv.getContext('2d'), fit, running: true, setHUD: (l, r) => { if (l != null) $('#hudL', root).textContent = l; if (r != null) $('#hudR', root).textContent = r; },
    readouts: items => { $('#ro', root).innerHTML = items.map(([k, v, c]) => `<div class="ro ${c || ''}"><div class="k">${k}</div><div class="v">${v}</div></div>`).join(''); },
    g1: $('#g1', root), g2: $('#g2', root), el: s => $(s, root),
    setParam: (k, v) => { P[k] = v; const i = $('#in_' + k, root); if (i) { if (i.type === 'checkbox') i.checked = !!v; else i.value = v; } show(); } };
  if (!cfg.noPlay) $('#bPlay', root).onclick = e => { api.running = !api.running; e.currentTarget.innerHTML = api.running ? ICON.pause : ICON.play; };
  if (!cfg.noReset) $('#bReset', root).onclick = () => cfg.onReset && cfg.onReset();
  $('#bSave', root).onclick = async () => {
    try { await store.put('experiments', { id: cfg.id + '-' + Date.now(), sim: cfg.id, createdAt: Date.now(), params: { ...P }, result: cfg.result ? cfg.result() : null }); toast('Experiment saved'); }
    catch (e) { toast('Could not save: ' + e.message); }
  };
  $('#bCmp', root).onclick = () => {
    try { sessionStorage.setItem('klab.live', JSON.stringify({ id: 'live', sim: cfg.id, createdAt: Date.now(), params: JSON.parse(JSON.stringify(P)), result: cfg.result ? cfg.result() : null, ...captureAll(root) })); location.hash = '#/notebook/compare/live'; }
    catch (e) { toast('Could not take a snapshot: ' + e.message); }
  };
  $('#bTutor', root).onclick = () => openTutor({ course: cfg.course, topic: cfg.topic, context: cfg.tutorContext });
  return api;
}

/** Animation loop helper: calls step(dtReal) and draw(); returns a stop function. */
export function loop(fn) { let raf = 0, last = 0, frame = 0; const t = ts => { const d = Math.min(0.1, (ts - (last || ts)) / 1000); last = ts; fn(d, frame++); raf = requestAnimationFrame(t); }; raf = requestAnimationFrame(t); return () => cancelAnimationFrame(raf); }
