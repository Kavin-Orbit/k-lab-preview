// STUDY: Mathematics Studio (MAT281, MAT256, MAT248), physics problem sets, and the Studio tools.
import { $, esc, tex, toast } from './ui/util.js';
import { parse, evaluate } from './engine/expr.js';
import { checkAnswer } from './engine/answers.js';
import { openTutor } from './ui/tutor-sheet.js';
import * as store from './store.js';
import * as V from './ui/viz.js';

export const COURSES = [
  { id: 'mat281', code: 'MAT281', name: 'Multivariable Calculus', meta: '30 problems · surfaces, gradients, integrals', kind: 'maths' },
  { id: 'mat256', code: 'MAT256', name: 'Differential Equations', meta: '30 problems · slope fields, oscillators, systems', kind: 'maths' },
  { id: 'mat248', code: 'MAT248', name: 'Applied Linear Algebra', meta: '30 problems · matrices, eigenvalues, linear maps', kind: 'maths' },
  { id: 'phy111', code: 'PHY111', name: 'Mechanics and Relativity', meta: '40 problems · kinematics to special relativity', kind: 'physics' },
  { id: 'phy112', code: 'PHY112', name: 'Electromagnetic Theory', meta: '40 problems · electrostatics to induction', kind: 'physics' }];
const TOOLS = [
  { id: 'plotter', name: 'Plotter', meta: 'Functions · parametric curves · vector fields' },
  { id: 'surface', name: '3D surfaces', meta: 'z = f(x, y) · contour map · gradient' },
  { id: 'matrix', name: 'Matrix visualiser', meta: '2×2 transformations · determinant · eigenvectors' },
  { id: 'ode', name: 'Slope fields', meta: 'y′ = F(x, y) · tap to draw solutions' }];
const CONSTS = { phy111: 'Unless given: $g=9.81\\ \\mathrm{m/s^2}$, $G=6.674\\times10^{-11}\\ \\mathrm{N\\,m^2/kg^2}$, $c=2.998\\times10^8\\ \\mathrm{m/s}$. Ignore air resistance.',
  phy112: 'Unless given: $\\varepsilon_0=8.854\\times10^{-12}\\ \\mathrm{F/m}$ ($k=8.988\\times10^9$), $\\mu_0=4\\pi\\times10^{-7}\\ \\mathrm{T\\,m/A}$, $e=1.602\\times10^{-19}\\ \\mathrm C$, $m_e=9.109\\times10^{-31}\\ \\mathrm{kg}$, $m_p=1.673\\times10^{-27}\\ \\mathrm{kg}$.' };
const cache = {};
async function load(course) { if (!cache[course]) { const r = await fetch(`src/data/${course}.json`); if (!r.ok) throw new Error('Could not load problems'); cache[course] = await r.json(); } return cache[course]; }
/** Text with $inline$ and $$display$$ maths. */
export function rich(s) { return String(s).split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g).map(part => part.startsWith('$$') ? tex(part.slice(2, -2), true) : part.startsWith('$') ? tex(part.slice(1, -1), false) : esc(part)).join(''); }
const prog = async () => Object.fromEntries((await store.all('progress').catch(() => [])).map(p => [p.id, p]));

export function mount(root, parts) {
  let stop = null; const done = () => { if (stop) stop(); };
  (async () => {
    if (!parts.length) return home(root);
    if (parts[0] === 'tool') { stop = tool(root, parts[1]); return; }
    if (parts[0] === 'formulas') return formulas(root, parts[1]);
    if (parts[0] === 'p') { stop = await problem(root, parts[1]); return; }
    return course(root, parts[0]);
  })().catch(e => { root.innerHTML = `<div class="note">${esc(e.message)}</div>`; });
  return done;
}
async function home(root) {
  const P = await prog(); const n = c => Object.values(P).filter(p => p.solved && p.id.toLowerCase().startsWith(c)).length;
  root.innerHTML = `<div class="top"><div><div class="code">STUDY</div><h1 class="h1">Mathematics Studio & problem sets</h1></div></div>
    <p class="lead">Every answer has been checked independently by computer algebra. Hints come in three levels, and every problem has a full worked solution.</p>
    <a class="panel row" href="#/study/formulas" style="text-decoration:none;color:inherit;justify-content:space-between;margin-bottom:6px"><div><div class="code">FORMULA EXPLORER</div><div style="font:500 16px var(--sans);margin-top:4px">70 formulas by course · every symbol explained · linked to the Lab</div></div><div class="code" style="color:var(--blue)">OPEN →</div></a>
    <div class="h2">COURSES</div><div class="cards">${COURSES.map(c => `<a class="card" ${c.soon ? 'aria-disabled="true" style="opacity:.55;pointer-events:none"' : `href="#/study/${c.id}"`}><div class="code">${c.code}</div><div class="t" style="margin-top:6px">${c.name}</div><div class="m">${c.soon ? '' : c.meta}</div>${c.soon ? '' : `<div class="m" style="color:var(--green);margin-top:6px">${n(c.id)} solved</div>`}</a>`).join('')}</div>
    <div class="h2">MATHEMATICS STUDIO TOOLS</div><div class="cards">${TOOLS.map(t => `<a class="card" href="#/study/tool/${t.id}"><div class="t">${t.name}</div><div class="m">${t.meta}</div></a>`).join('')}</div>`;
}
async function course(root, id) {
  const c = COURSES.find(x => x.id === id); if (!c) throw new Error('Unknown course'); const list = await load(id), P = await prog();
  const topics = [...new Set(list.map(p => p.topic))];
  root.innerHTML = `<div class="top"><div><div class="code"><a href="#/study" style="color:inherit">STUDY</a> · ${c.code}</div><h1 class="h1">${c.name}</h1></div></div>
    <p class="small muted">${list.filter(p => P[p.id]?.solved).length} of ${list.length} solved</p>
    ${topics.map(t => `<div class="h2">${esc(t.toUpperCase())}</div><div class="grid">${list.filter(p => p.topic === t).map(p => { const s = P[p.id]; return `<a class="panel row" href="#/study/p/${p.id}" style="text-decoration:none;color:inherit;justify-content:space-between"><div><div class="code">${p.id}</div><div style="font:500 15.5px var(--sans);margin-top:2px">${esc(p.title)}</div></div><div class="code" style="color:${s?.solved ? 'var(--green)' : s ? 'var(--amber)' : 'var(--dim)'}">${s?.solved ? 'SOLVED' : s ? 'STARTED' : ''}</div></a>`; }).join('')}</div>`).join('')}`;
}
async function problem(root, pid) {
  const cid = pid.split('-')[0].toLowerCase(), list = await load(cid), i = list.findIndex(p => p.id === pid), p = list[i]; if (!p) throw new Error('Problem not found');
  const rec = (await store.get('progress', pid).catch(() => null)) || { id: pid, solved: false, attempts: 0, hints: 0, revealed: false };
  const save = () => store.put('progress', { ...rec, ts: Date.now() }).catch(() => {});
  const prev = list[i - 1], next = list[i + 1];
  root.innerHTML = `<div class="top"><div><div class="code"><a href="#/study" style="color:inherit">STUDY</a> · <a href="#/study/${cid}" style="color:inherit">${p.course}</a> · ${esc(p.topic.toUpperCase())}</div><h1 class="h1">${esc(p.title)}</h1></div><button class="btn g sm" id="bTutor">Ask tutor</button></div>
    <div class="tool two"><div class="grid">
      <div class="panel" style="font-size:16.5px;line-height:1.65">${rich(p.q)}${cid.startsWith('phy') ? `<div class="small muted cst" style="margin-top:10px;font-size:12.5px">${rich(CONSTS[cid])}</div>` : ''}</div>
      <div class="panel"><div class="code" style="margin-bottom:6px">YOUR ANSWER${p.unit ? ' (in ' + esc(p.unit) + ')' : ''}${p.format ? ' · ' + esc(p.format) : ''}</div>
        <div class="row" style="gap:8px"><input class="field" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. 3/2, 2*sqrt(5), pi/4, e^2" style="flex:1"><button class="btn" id="bCheck">Check</button></div>
        <div id="fb" style="margin-top:10px;min-height:22px"></div><div class="small muted">Arithmetic is allowed: pi, e, sqrt( ), ln( ), sin( ), ^, and powers of ten as 2.3e-8. Answers within 0.5% are accepted.</div></div>
      <div class="panel"><div class="row" style="justify-content:space-between"><div class="code">HINTS</div><div class="row" style="gap:6px"><button class="btn g sm" id="bHint">Show hint 1 of 3</button><button class="btn g sm" id="bSol">Full solution</button></div></div><div id="hints"></div><div id="sol"></div></div>
      <div class="row" style="justify-content:space-between">${prev ? `<a class="btn g sm" href="#/study/p/${prev.id}">← ${prev.id}</a>` : '<span></span>'}${next ? `<a class="btn g sm" href="#/study/p/${next.id}">${next.id} →</a>` : ''}</div>
    </div><div class="grid">${p.viz ? `<div class="plotbox"><canvas id="vz" style="height:420px"></canvas></div><div class="small muted">${p.viz.type === 'surface' ? 'Drag to rotate the surface.' : p.viz.type === 'slope' ? 'Tap anywhere to draw the solution through that point.' : p.viz.type === 'matrix' ? 'Watch the plane being transformed. Tap the picture to replay.' : ''}</div>` : `<div class="panel small muted"><b style="color:var(--tx)">Tip:</b> start with a quick sketch: write down what you know, what you need, and the units. To see a function, open the <a href="#/study/tool/plotter">Plotter</a>.</div>`}</div></div>`;
  const fb = $('#fb', root), H = $('#hints', root), S = $('#sol', root), hb = $('#bHint', root);
  const showHints = () => { H.innerHTML = p.hints.slice(0, rec.hints).map((h, k) => `<div class="note" style="margin-top:8px"><b style="color:var(--amber)">Hint ${k + 1}.</b> ${rich(h)}</div>`).join(''); hb.textContent = rec.hints >= 3 ? 'All hints shown' : `Show hint ${rec.hints + 1} of 3`; hb.disabled = rec.hints >= 3; };
  const showSol = () => { S.innerHTML = `<div class="code" style="margin:14px 0 6px">WORKED SOLUTION</div>${p.solution.map(s => `<div style="margin:8px 0;line-height:1.7">${rich(s)}</div>`).join('')}<div class="small" style="color:var(--green)">Answer: ${rich('$' + p.answer.replace(/\*/g, '\\,').replace(/sqrt\(([^)]*)\)/g, '\\sqrt{$1}').replace(/\bpi\b/g, '\\pi').replace(/exp\(([^)]*)\)/g, 'e^{$1}') + '$')}${p.unit ? ' ' + esc(p.unit) : ''} ≈ ${p.reference.map(v => +v.toPrecision(6)).join(', ')}</div>`; };
  hb.onclick = () => { rec.hints = Math.min(3, rec.hints + 1); save(); showHints(); };
  $('#bSol', root).onclick = () => { if (!rec.solved && !rec.attempts && !confirm('See the full solution before trying? You can still answer afterwards.')) return; rec.revealed = true; save(); showSol(); };
  const check = () => { const r = checkAnswer($('#ans', root).value, p.reference); if (r.msg) { fb.innerHTML = `<span style="color:var(--amber)">${esc(r.msg)}</span>`; return; }
    rec.attempts++; if (r.ok) { rec.solved = true; fb.innerHTML = `<span style="color:var(--green);font-weight:500">Correct.</span> <span class="muted">${rec.hints ? `Solved with ${rec.hints} hint${rec.hints > 1 ? 's' : ''}.` : 'Solved without hints.'}</span>`; showSol(); }
    else fb.innerHTML = `<span style="color:#F87171">Not yet</span> <span class="muted">— your value ${r.vals.map(v => +v.toPrecision(5)).join(', ')} doesn’t match. ${rec.hints < 3 ? 'Try a hint.' : 'Compare with the solution.'}</span>`; save(); };
  $('#bCheck', root).onclick = check; $('#ans', root).onkeydown = e => { if (e.key === 'Enter') check(); };
  $('#bTutor', root).onclick = () => openTutor({ course: p.course, topic: p.title, context: () => [['Problem', p.q.replace(/\$/g, '')], ['My answer so far', $('#ans', root).value || '(none yet)'], ['Hints I have seen', p.hints.slice(0, rec.hints).map(h => h.replace(/\$/g, '')).join(' | ') || 'none']] });
  showHints(); if (rec.solved || rec.revealed) showSol();
  let stopViz = null; if (p.viz) { const cv = $('#vz', root); stopViz = V.show(cv, p.viz); if (p.viz.type === 'matrix') cv.onclick = () => stopViz.replay(); }
  return () => stopViz && stopViz();
}
// ---------- Studio tools
function tool(root, id) {
  const T = TOOLS.find(t => t.id === id); if (!T) throw new Error('Unknown tool');
  let stopV = null; const rerun = (fn) => { if (stopV) stopV(); try { stopV = fn(); $('#err', root).textContent = ''; } catch (e) { $('#err', root).textContent = e.message; stopV = null; } };
  const head = `<div class="top"><div><div class="code"><a href="#/study" style="color:inherit">STUDY</a> · MATHEMATICS STUDIO</div><h1 class="h1">${T.name}</h1></div></div>`;
  const field = (k, label, v, w = 1) => `<label style="flex:${w};min-width:0"><span class="code" style="font-size:10px">${label}</span><input class="field" id="${k}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`;
  const layout = (controls) => { root.innerHTML = head + `<div class="tool two"><div class="grid"><div class="panel">${controls}<div id="err" class="small" style="color:#F87171;margin-top:8px"></div></div></div><div class="grid"><div class="plotbox"><canvas id="vz" style="height:min(70vh,560px)"></canvas></div></div></div>`; return $('#vz', root); };
  const num = s => evaluate(parse(String(s)), {});
  if (id === 'plotter') {
    const cv = layout(`<div class="row" style="gap:6px;margin-bottom:10px">${['Functions', 'Parametric', 'Vector field'].map((m, i) => `<button class="btn ${i ? 'g' : ''} sm" data-mode="${i}">${m}</button>`).join('')}</div><div id="ctl"></div>`);
    const modes = [
      [`<div class="row" style="gap:8px;flex-wrap:wrap">${field('f1', 'y₁ = f(x)', 'sin(x)', 2)}${field('f2', 'y₂ (optional)', 'x - x^3/6', 2)}</div><div class="row" style="gap:8px;margin-top:8px">${field('a', 'x from', '-2*pi')}${field('b', 'x to', '2*pi')}</div>`, () => V.graph(cv, { f: [$('#f1', root).value, $('#f2', root).value].filter(s => s.trim()), range: [num($('#a', root).value), num($('#b', root).value)] })],
      [`<div class="row" style="gap:8px">${field('px', 'x(t)', 'cos(3*t)', 2)}${field('py', 'y(t)', 'sin(2*t)', 2)}</div><div class="row" style="gap:8px;margin-top:8px">${field('a', 't from', '0')}${field('b', 't to', '2*pi')}</div>`, () => V.parametric(cv, { x: $('#px', root).value, y: $('#py', root).value, t: [num($('#a', root).value), num($('#b', root).value)] })],
      [`<div class="row" style="gap:8px">${field('vp', 'P(x, y)', '-y', 2)}${field('vq', 'Q(x, y)', 'x', 2)}</div><div class="row" style="gap:8px;margin-top:8px">${field('a', 'range ±', '3')}</div>`, () => { const r = num($('#a', root).value); return V.field(cv, { P: $('#vp', root).value, Q: $('#vq', root).value, range: [-r, r] }); }]];
    const setMode = k => { root.querySelectorAll('[data-mode]').forEach(b => b.className = 'btn sm ' + (+b.dataset.mode === k ? '' : 'g')); $('#ctl', root).innerHTML = modes[k][0] + '<div class="small muted" style="margin-top:10px">Type a formula; the picture updates as you type. Use x (or t), pi, e, sqrt, sin, cos, exp, ln, ^.</div>'; $('#ctl', root).querySelectorAll('input').forEach(i => i.oninput = () => rerun(modes[k][1])); rerun(modes[k][1]); };
    root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(+b.dataset.mode)); setMode(0);
  } else if (id === 'surface') {
    const cv = layout(`<div class="row" style="gap:8px">${field('f', 'z = f(x, y)', 'sin(x)*cos(y)', 3)}${field('r', 'range ±', '3')}</div><div class="row" style="gap:6px;margin-top:10px">${['Surface', 'Contour map'].map((m, i) => `<button class="btn ${i ? 'g' : ''} sm" data-v="${i}">${m}</button>`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${['x^2+y^2', 'x^2-y^2', 'exp(-(x^2+y^2))', 'x*y*exp(-(x^2+y^2)/2)', 'sin(sqrt(x^2+y^2))'].map(s => `<button class="btn g sm" data-ex="${s}">${s}</button>`).join('')}</div><div class="small muted" style="margin-top:10px">Contour map: tap a point to see the gradient there.</div>`);
    let mode = 0, pt = null; const go = () => rerun(() => { const r = num($('#r', root).value), f = $('#f', root).value; return mode ? V.contour(cv, { f, range: [-r, r], point: pt }) : V.surface(cv, { f, range: [-r, r] }); });
    root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { mode = +b.dataset.v; root.querySelectorAll('[data-v]').forEach(x => x.className = 'btn sm ' + (+x.dataset.v === mode ? '' : 'g')); go(); });
    root.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { $('#f', root).value = b.dataset.ex; go(); });
    cv.addEventListener('click', e => { if (!mode) return; const r = cv.getBoundingClientRect(), side = Math.min(r.width, r.height), ox = (r.width - side) / 2, R = num($('#r', root).value); pt = [-R + (e.clientX - r.left - ox - 6) / (side - 12) * 2 * R, R - (e.clientY - r.top - 6) / (side - 12) * 2 * R]; go(); });
    ['f', 'r'].forEach(k => $('#' + k, root).oninput = go); go();
  } else if (id === 'matrix') {
    const cv = layout(`<div class="code" style="margin-bottom:6px">MATRIX</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:260px">${['a', 'b', 'c', 'd'].map((k, i) => `<input class="field" id="m${k}" inputmode="decimal" value="${[2, 1, 1, 2][i]}" aria-label="${k}">`).join('')}</div>
      <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${[['Rotation 45°', [0.7071, -0.7071, 0.7071, 0.7071]], ['Shear', [1, 1, 0, 1]], ['Reflection', [1, 0, 0, -1]], ['Projection', [1, 0, 0, 0]], ['Stretch', [3, 0, 0, 0.5]]].map(([l, v]) => `<button class="btn g sm" data-m="${v}">${l}</button>`).join('')}</div><div id="minfo" style="margin-top:12px"></div>`);
    let h = null; const read = () => ['a', 'b', 'c', 'd'].map(k => num($('#m' + k, root).value));
    const info = M => { const [a, b, c, d] = M, tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det; $('#minfo', root).innerHTML = `<div class="readouts"><div class="ro"><div class="k">det (area factor)</div><div class="v">${+det.toPrecision(5)}</div></div><div class="ro"><div class="k">trace</div><div class="v">${+tr.toPrecision(5)}</div></div><div class="ro"><div class="k">eigenvalues</div><div class="v">${disc >= 0 ? [(tr + Math.sqrt(disc)) / 2, (tr - Math.sqrt(disc)) / 2].map(v => +v.toPrecision(4)).join(', ') : `${+(tr / 2).toPrecision(4)} ± ${+(Math.sqrt(-disc) / 2).toPrecision(4)}i`}</div></div></div><div class="small muted" style="margin-top:8px">${det === 0 ? 'det = 0: the plane is squashed onto a line (no inverse).' : det < 0 ? 'det < 0: orientation is flipped (a mirror image).' : 'det > 0: orientation is kept.'}${disc < 0 ? ' Complex eigenvalues: no real direction is kept, the map rotates every vector.' : ''}</div>`; };
    const go = () => { try { const v = read(); if (!v.every(Number.isFinite)) throw new Error('Enter four numbers'); const M = [[v[0], v[1]], [v[2], v[3]]]; if (h) h.set(M); else h = V.matrix(cv, { M }); stopV = h; info(v); $('#err', root).textContent = ''; } catch (e) { $('#err', root).textContent = e.message; } };
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { b.dataset.m.split(',').forEach((v, i) => $('#m' + 'abcd'[i], root).value = v); go(); });
    ['a', 'b', 'c', 'd'].forEach(k => $('#m' + k, root).oninput = go); cv.onclick = () => h && h.replay(); go();
  } else if (id === 'ode') {
    const cv = layout(`<div class="row" style="gap:8px">${field('F', "y′ = F(x, y)", 'x - y', 3)}</div><div class="row" style="gap:8px;margin-top:8px">${field('x0', 'x from', '-3')}${field('x1', 'x to', '3')}${field('y0', 'y from', '-3')}${field('y1', 'y to', '3')}</div>
      <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${['x - y', 'y*(1-y)', 'sin(x)*y', 'x^2 - y^2', '-x/y'].map(s => `<button class="btn g sm" data-ex="${s}">${s}</button>`).join('')}</div><div class="small muted" style="margin-top:10px">Tap the picture to draw the solution through that point (computed with RK4).</div>`);
    const go = () => rerun(() => V.slope(cv, { F: $('#F', root).value, range: ['x0', 'x1', 'y0', 'y1'].map(k => num($('#' + k, root).value)) }));
    root.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { $('#F', root).value = b.dataset.ex; go(); }); ['F', 'x0', 'x1', 'y0', 'y1'].forEach(k => $('#' + k, root).oninput = go); go();
  }
  return () => stopV && stopV();
}

// ---------- Formula Explorer (spec 4.6)
const SIMNAMES = { kepler: 'Kepler orbits', pendulum: 'Double pendulum', gauss: 'Field lines & Gauss', spacetime: 'Spacetime & Lorentz', projectile: 'Theory vs Reality', slit: 'Double slit', box: 'Particle in a box', tunnel: 'Quantum tunnelling', methods: 'Numerical methods', montecarlo: 'Monte Carlo', fourier: 'Fourier series', fitlab: 'Data & curve fitting', uncert: 'Uncertainty calculator' };
async function formulas(root, open) {
  const { FORMULAS, GROUPS } = await import('./data/formulas.js'); const { expandEq } = await import('./ui/util.js');
  let group = 'all', q = '';
  root.innerHTML = `<div class="top"><div><div class="code"><a href="#/study" style="color:inherit">STUDY</a> · FORMULA EXPLORER</div><h1 class="h1">Formulas</h1></div></div>
    <input class="field" id="q" placeholder="Search: e.g. orbit, capacitor, entropy, λ" autocomplete="off" style="margin-bottom:10px">
    <div class="row" id="chips" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><button class="btn sm" data-g="all">All</button>${GROUPS.map(g => `<button class="btn g sm" data-g="${g.id}">${esc(g.short)}</button>`).join('')}</div>
    <div id="list"></div>`;
  const L = $('#list', root);
  const card = f => `<details class="panel fcard" id="f-${f.id}" ${open === f.id ? 'open' : ''} style="margin-bottom:10px"><summary style="list-style:none;cursor:pointer"><div class="row" style="justify-content:space-between;gap:8px"><div style="font:500 16px var(--sans)">${esc(f.name)}</div><div class="code" style="color:var(--dim)">+</div></div><div class="eq" style="margin-top:6px;overflow-x:auto">${tex(f.tex, true)}</div></summary>
    <table class="dtab" style="margin-top:4px"><thead><tr><th>SYMBOL</th><th>MEANING</th><th>UNIT</th></tr></thead><tbody>${f.symbols.map(([sy, m, u]) => `<tr><td style="width:auto;text-align:left;color:var(--tx);font-size:15px">${tex(sy, false)}</td><td>${esc(m)}</td><td class="code" style="white-space:nowrap">${esc(u)}</td></tr>`).join('')}</tbody></table>
    ${f.assumptions ? `<div class="note" style="margin-top:8px"><b>When it applies.</b> ${esc(f.assumptions)}</div>` : ''}
    <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn g sm" data-big="${f.id}">Enlarge</button>${f.sim ? `<a class="btn g sm" href="#/lab/${f.sim}">Open in Lab: ${SIMNAMES[f.sim]}</a>` : ''}${f.practise ? `<a class="btn g sm" href="#/study/${f.practise}">Practise: ${f.practise.toUpperCase()}</a>` : ''}<button class="btn g sm" data-tutor="${f.id}">Ask tutor</button></div></details>`;
  const render = () => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean).map(w => w.length > 6 ? w.slice(0, Math.max(5, w.length - 3)) : w);   // simple stem: capacitor → capaci (matches capacitance)
    const hit = f => (group === 'all' || f.group === group) && words.every(w => (f.name + ' ' + f.assumptions + ' ' + f.symbols.map(x => x.join(' ')).join(' ') + ' ' + f.tex).toLowerCase().includes(w));
    const gs = GROUPS.filter(g => group === 'all' || g.id === group);
    const html = gs.map(g => { const fs = FORMULAS.filter(f => f.group === g.id && hit(f)); return fs.length ? `<div class="h2">${esc(g.title.toUpperCase())}</div>${fs.map(card).join('')}` : ''; }).join('');
    L.innerHTML = html || '<div class="note">No formula matches. Try a shorter word.</div>';
    L.querySelectorAll('[data-big]').forEach(b => b.onclick = () => { const f = FORMULAS.find(x => x.id === b.dataset.big); expandEq(tex(f.tex, true), f.symbols.map(([sy, m, u]) => `${sy.replace(/\\[a-z]+\{?|[{}]/g, '')}: ${m} (${u})`).join(' · ')); });
    L.querySelectorAll('[data-tutor]').forEach(b => b.onclick = () => { const f = FORMULAS.find(x => x.id === b.dataset.tutor); openTutor({ course: GROUPS.find(g => g.id === f.group).title, topic: f.name, context: () => [['Formula (LaTeX)', f.tex], ['Symbols', f.symbols.map(x => `${x[0]} = ${x[1]} [${x[2]}]`).join('; ')], ['When it applies', f.assumptions || '—']] }); });
  };
  root.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { group = b.dataset.g; root.querySelectorAll('[data-g]').forEach(x => x.className = 'btn sm ' + (x.dataset.g === group ? '' : 'g')); render(); });
  $('#q', root).oninput = e => { q = e.target.value; render(); };
  render(); if (open) { const el = $('#f-' + open, root); if (el) el.scrollIntoView({ block: 'start' }); }
}
