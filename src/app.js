// K-Lab v2 shell: routing, navigation, home, Lab index, settings (backup/restore). Local-first; no accounts.
import { $, esc, toast } from './ui/util.js';
import * as store from './store.js';
import { captureAll } from './ui/capture.js';
import { installGuide, resetSeen } from './ui/guide.js';
import { THEMES, getTheme, setTheme, applyTheme } from './ui/theme.js';
import { START } from './data/guide.js';
export const VERSION = '2.0.0-m5';

const NAV = [['home', 'HOME', '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'],
  ['lab', 'LAB', '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/><ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-25 12 12)" fill="none" stroke="currentColor" stroke-width="1.7"/>'],
  ['study', 'STUDY', '<path d="M5 5h14M5 5l7 7-7 7h14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['notebook', 'NOTEBOOK', '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z M8 17h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>'],
  ['sky', 'SKY', '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>']];
const LOGO = '<svg viewBox="0 0 100 100" width="40" height="40"><rect x="3" y="3" width="94" height="94" rx="14" fill="none" stroke="#5AA9FF" stroke-width="5"/><text x="14" y="27" font-family="PlexMono" font-size="15" fill="#5AA9FF">16</text><text x="50" y="74" font-family="Plex" font-weight="600" font-size="52" fill="currentColor" text-anchor="middle">K</text></svg>';

const SIMS = [
  { id: 'kepler', code: 'PHY111', name: 'Kepler orbits', meta: 'Launch a planet and test Kepler’s three laws', live: true },
  { id: 'pendulum', code: 'CHAOS', name: 'Double pendulum', meta: 'See how a tiny change grows into chaos', live: true },
  { id: 'gauss', code: 'PHY112', name: 'Field lines & Gauss', meta: 'Move charges and watch Gauss’s law hold', live: true },
  { id: 'spacetime', code: 'PHY111', name: 'Spacetime & Lorentz', meta: 'Moving clocks, time dilation and the muon puzzle', live: true },
  { id: 'projectile', code: 'PHY111', name: 'Theory vs Reality', meta: 'How air drag changes a ball’s flight', live: true },
  { id: 'slit', code: 'PHY212', name: 'Double slit', meta: 'Light makes bright and dark fringes', live: true, adv: true }];
const QUANTUM = [
  { id: 'box', code: 'PHY310', adv: true, name: 'Particle in a box', meta: 'Why a trapped electron has fixed energies', live: true },
  { id: 'tunnel', code: 'PHY310', adv: true, name: 'Quantum tunnelling', meta: 'A wave that passes through a wall', live: true }];
const COMPUTE = [
  { id: 'methods', code: 'COMPUTATIONAL', name: 'Numerical methods compared', meta: 'Which way of computing motion stays accurate', live: true },
  { id: 'montecarlo', code: 'COMPUTATIONAL', name: 'Monte Carlo', meta: 'Estimate π with random numbers', live: true },
  { id: 'fourier', code: 'COMPUTATIONAL', name: 'Fourier series', meta: 'Build any wave from sine waves', live: true }];
const EXPER = [
  { id: 'fitlab', code: 'PHY121/122 LAB', name: 'Data & curve fitting', meta: 'Fit a line or curve to your lab readings', live: true },
  { id: 'uncert', code: 'PHY121/122 LAB', name: 'Uncertainty calculator', meta: 'Work out the error in a calculated result', live: true }];
const MODS = { fitlab: () => import('./sims/fitlab-view.js'), uncert: () => import('./sims/uncert-view.js'), methods: () => import('./sims/methods-view.js'), montecarlo: () => import('./sims/montecarlo-view.js'), fourier: () => import('./sims/fourier-view.js'), kepler: () => import('./sims/kepler-view.js'), pendulum: () => import('./sims/pendulum-view.js'), gauss: () => import('./sims/gauss-view.js'), spacetime: () => import('./sims/spacetime-view.js'),
  projectile: () => import('./sims/projectile-view.js'), slit: () => import('./sims/slit-view.js'), box: () => import('./sims/box-view.js'), tunnel: () => import('./sims/tunnel-view.js') };
const SIMNAME = Object.fromEntries([...SIMS, ...QUANTUM, ...COMPUTE, ...EXPER].map(s => [s.id, s.name]));

function thumb(id) {
  if (id === 'kepler') { const a = 52, b = 47, c = 22; return `<svg viewBox="0 0 240 118" width="100%" height="100%"><ellipse cx="${120 - c}" cy="59" rx="${a}" ry="${b}" fill="none" stroke="#5AA9FF" stroke-width="1.4"/><circle cx="120" cy="59" r="5" fill="#FFB454"/><circle cx="${120 - c + a}" cy="59" r="3.5" fill="#E8EAED"/></svg>`; }
  if (id === 'pendulum') return `<svg viewBox="0 0 240 118" width="100%" height="100%"><path d="M120 22 L150 60 L118 92" fill="none" stroke="#E8EAED" stroke-width="1.6"/><path d="M60 80 C90 20 170 110 190 50 S120 10 95 70 150 100 175 85" fill="none" stroke="#5AA9FF" stroke-width="1"/><path d="M62 84 C95 30 160 115 185 40 S110 20 100 80" fill="none" stroke="#FFB454" stroke-width="1" opacity=".8"/><circle cx="120" cy="22" r="3" fill="#8B93A0"/></svg>`;
  const S = c => `<svg viewBox="0 0 240 118" width="100%" height="100%">${c}</svg>`;
  if (id === 'gauss') return S(`<circle cx="120" cy="59" r="36" fill="none" stroke="#E8EAED" stroke-dasharray="5 4"/>${[...Array(12)].map((_, k) => { const a = k * Math.PI / 6; return `<line x1="${120 + 8 * Math.cos(a)}" y1="${59 + 8 * Math.sin(a)}" x2="${120 + 56 * Math.cos(a)}" y2="${59 + 56 * Math.sin(a)}" stroke="#5AA9FF" stroke-width="1"/>`; }).join('')}<circle cx="120" cy="59" r="7" fill="#FFB454"/>`);
  if (id === 'spacetime') return S(`<line x1="120" y1="8" x2="120" y2="112" stroke="#8B93A0"/><line x1="60" y1="60" x2="180" y2="60" stroke="#8B93A0"/><line x1="70" y1="110" x2="170" y2="10" stroke="#FFB454" stroke-dasharray="4 4"/><line x1="70" y1="10" x2="170" y2="110" stroke="#FFB454" stroke-dasharray="4 4"/><line x1="95" y1="110" x2="145" y2="10" stroke="#5AA9FF" stroke-width="1.6"/><line x1="70" y1="85" x2="170" y2="35" stroke="#5AA9FF" stroke-width="1.6"/>`);
  if (id === 'projectile') return S(`<path d="M20 100 Q110 -40 210 100" fill="none" stroke="#8B93A0" stroke-dasharray="5 4"/><path d="M20 100 Q95 -10 160 100" fill="none" stroke="#FFB454" stroke-width="1.6"/><line x1="10" y1="100" x2="230" y2="100" stroke="#2A3039"/>`);
  if (id === 'slit') return S([...Array(17)].map((_, k) => { const x = 20 + k * 12.5, i = Math.cos((k - 8) * 0.9) ** 2 * Math.exp(-(((k - 8) / 6) ** 2)); return `<rect x="${x}" y="25" width="6" height="68" fill="#FF8A3D" opacity="${i.toFixed(2)}"/>`; }).join(''));
  if (id === 'box') return S(`<line x1="40" y1="15" x2="40" y2="100" stroke="#E8EAED" stroke-width="3"/><line x1="200" y1="15" x2="200" y2="100" stroke="#E8EAED" stroke-width="3"/><path d="M40 100 ${[...Array(41)].map((_, k) => `L${40 + k * 4} ${100 - 70 * Math.sin(Math.PI * k / 40 * 2) ** 2}`).join(' ')}" fill="rgba(90,169,255,.2)" stroke="#5AA9FF" stroke-width="1.6"/>`);
  if (id === 'tunnel') return S(`<rect x="120" y="40" width="14" height="60" fill="rgba(255,180,84,.25)" stroke="#FFB454"/><path d="M20 100 ${[...Array(51)].map((_, k) => `L${20 + k * 2} ${100 - 60 * Math.exp(-(((k - 25) / 10) ** 2))}`).join(' ')}" fill="none" stroke="#5AA9FF" stroke-width="1.6"/><path d="M140 100 ${[...Array(31)].map((_, k) => `L${140 + k * 2} ${100 - 22 * Math.exp(-(((k - 15) / 7) ** 2))}`).join(' ')}" fill="none" stroke="#5AA9FF" stroke-width="1.6"/>`);
  if (id === 'methods') return S(`<circle cx="120" cy="59" r="38" fill="none" stroke="#8B93A0" stroke-dasharray="4 4"/><path d="M158 59 ${[...Array(80)].map((_, k) => { const a = k * 0.12, r = 38 * Math.exp(a * 0.035); return `L${120 + r * Math.cos(a)} ${59 - r * Math.sin(a)}`; }).join(' ')}" fill="none" stroke="#F87171" stroke-width="1.3"/><circle cx="120" cy="59" r="38" fill="none" stroke="#4ADE80" stroke-width="1.3"/>`);
  if (id === 'montecarlo') return S(`<rect x="70" y="10" width="98" height="98" fill="none" stroke="#8B93A0"/><path d="M70 10 A98 98 0 0 1 168 108" fill="none" stroke="#8B93A0"/>${[...Array(160)].map((_, k) => { const x = (k * 0.618034 % 1), y = (k * 0.754877 % 1); return `<rect x="${70 + x * 98}" y="${10 + (1 - y) * 98}" width="2" height="2" fill="${x * x + y * y < 1 ? '#5AA9FF' : '#FFB454'}"/>`; }).join('')}`);
  if (id === 'fourier') return S(`<path d="M20 90 L20 28 L120 28 L120 90 L220 90" fill="none" stroke="#8B93A0"/><path d="M20 59 ${[...Array(101)].map((_, k) => { const t = k / 100 * 2 * Math.PI; let s = 0; for (let n = 1; n <= 9; n += 2) s += 4 / (n * Math.PI) * Math.sin(n * t); return `L${20 + k * 2} ${59 - s * 31}`; }).join(' ')}" fill="none" stroke="#5AA9FF" stroke-width="1.5"/>`);
  if (id === 'fitlab') return S(`<line x1="30" y1="100" x2="215" y2="20" stroke="#5AA9FF" stroke-width="1.6"/>${[[45, 92], [75, 78], [105, 68], [135, 52], [165, 42], [195, 26]].map(([x, y], k) => `<line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y + 8}" stroke="#E8EAED"/><circle cx="${x}" cy="${y + (k % 2 ? 3 : -3)}" r="3" fill="#E8EAED"/>`).join('')}`);
  if (id === 'uncert') return S(`${[...Array(30)].map((_, k) => { const z = (k - 14.5) / 5, hh = 80 * Math.exp(-z * z / 2); return `<rect x="${45 + k * 5}" y="${100 - hh}" width="4" height="${hh}" fill="rgba(90,169,255,.6)"/>`; }).join('')}<text x="120" y="22" text-anchor="middle" font-family="PlexMono" font-size="13" fill="#E8EAED">9.81 ± 0.08</text>`);
  return S(`<text x="120" y="64" text-anchor="middle" font-family="PlexMono" font-size="11" fill="#5D6470">IN DEVELOPMENT</text>`);
}
const XICON = Object.fromEntries([...NAV.map(([k, l, svg]) => [k, `<svg viewBox="0 0 24 24">${svg}</svg>`]),
  ['play', '<svg viewBox="0 0 24 24"><path d="M4 15a8 8 0 0 1 16 0M12 15l4-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/></svg>'],
  ['book', '<svg viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z M8 17h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'],
  ['start', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor"/></svg>']]);
const simCard = s => `<a class="card" ${s.live ? `href="#/lab/${s.id}"` : 'aria-disabled="true" style="opacity:.55;pointer-events:none"'}><div class="code">${s.code}${s.adv ? ' <span class="badge adv">ADVANCED EXPLORATION</span>' : ''}</div><div class="thumb">${thumb(s.id)}</div><div class="t">${s.name}</div><div class="m">${s.meta}</div></a>`;

const VIEWS = {
  start: root => { try { localStorage.setItem('klab.started', '1'); } catch (e) { }
    root.innerHTML = `<div class="top"><div><div class="code">START HERE · A ONE-PAGE TOUR</div><h1 class="h1">Welcome to K-Lab</h1></div></div>
      <p class="lead" style="max-width:760px">${esc(START.hello)}</p>
      <div class="cards">${START.areas.map(([h, t, d]) => `<a class="card" href="${h}"><div class="t">${esc(t)}</div><div class="m" style="white-space:normal">${esc(d)}</div></a>`).join('')}</div>
      <div class="h2">GOOD TO KNOW</div><div class="panel" style="max-width:760px"><ul class="startlist">${START.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="row" style="margin-top:14px"><a class="btn" href="#/">Go to Home</a></div>`; },
  home: async root => { const D = await import('./dashboard.js'); D.render(root, { VERSION, SIMNAME, cardsHTML: `<div class="h2">EXPLORE</div><div class="explore">${[
      ['#/lab', 'lab', 'Lab', '13 simulations · orbits, chaos, fields, light, quantum, lab tools'],
      ['#/study', 'study', 'Study', '5 courses · 170 problems · 70 formulas · maths tools'],
      ['#/play', 'play', 'Play', 'Slingshot and Photon · 25 levels'],
      ['#/sky', 'sky', 'Sky', 'Tonight’s sky · planets · ISS passes'],
      ['#/notebook', 'book', 'Notebook', 'Notes · saved experiments · Compare · Insights'],
      ['#/start', 'start', 'Start here', 'A one-page tour of K-Lab']].map(([h, ic, t, m]) => `<a class="xtile" href="${h}"><span class="xic">${XICON[ic]}</span><span><span class="t">${t}</span><span class="m">${m}</span></span></a>`).join('')}</div>` }); },
  lab: async root => { root.innerHTML = `<div class="top"><div><div class="code">PHYSICS LAB</div><h1 class="h1">Simulations</h1></div></div>
      <p class="lead">Every simulation runs a stated mathematical model with live accuracy checks. Open the model card on any simulation to see the equations, method and tests.</p>
      <div class="gamesrow"><a class="panel row" href="#/play/slingshot" style="text-decoration:none;color:inherit;justify-content:space-between"><div><div class="code">GAME · GRAVITY</div><div style="font:500 17px var(--sans)">Slingshot</div><div class="small muted">Plan space missions with gravity assists</div></div><span class="btn g sm">Play</span></a><a class="panel row" href="#/play/photon" style="text-decoration:none;color:inherit;justify-content:space-between"><div><div class="code">GAME · LIGHT</div><div style="font:500 17px var(--sans)">Photon</div><div class="small muted">Guide light with mirrors, prisms and lenses</div></div><span class="btn g sm">Play</span></a></div>
      <div class="h2">CLASSICAL AND RELATIVITY</div><div class="cards">${SIMS.map(simCard).join('')}</div><div class="h2">QUANTUM WORLD</div><p class="small muted">Advanced exploration · PHY310 Quantum Mechanics, a later-year course. A first look, beyond first-year work.</p><div class="cards">${QUANTUM.map(simCard).join('')}</div><div class="h2">COMPUTATIONAL PHYSICS</div><div class="cards">${COMPUTE.map(simCard).join('')}</div><div class="h2">EXPERIMENTAL PHYSICS</div><p class="small muted">For your PHY121 and PHY122 lab sessions.</p><div class="cards">${EXPER.map(simCard).join('')}</div><div class="h2">SAVED EXPERIMENTS</div><p class="small muted">Compare, export graphs and write notes in the <a href="#/notebook/experiments">Lab Notebook</a>.</p><div id="saved" class="grid"></div>`;
    const ex = (await store.all('experiments').catch(() => [])).sort((a, b) => b.createdAt - a.createdAt);
    $('#saved', root).innerHTML = ex.length ? ex.slice(0, 20).map(e => `<div class="panel row" style="justify-content:space-between"><div><div class="small">${esc(SIMNAME[e.sim] || e.sim)} · ${new Date(e.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div><div class="code">${esc(Object.entries(e.params).filter(([k, v]) => !['speed', 'areas', 'twin', 'dth', 'show', 'scen', 'ball', 'rows', 'v'].includes(k) && typeof v !== 'object').map(([k, v]) => k + '=' + v).join(' · '))}</div></div><div class="row"><a class="btn g sm" href="#/lab/${e.sim}/${e.id}">Open</a><a class="btn g sm" href="#/notebook/exp/${e.id}">Details</a><button class="btn g sm" data-del="${e.id}">Delete</button></div></div>`).join('')
      : '<div class="panel small muted">Use the save button on any simulation to keep its exact settings here.</div>';
    root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { await store.del('experiments', b.dataset.del); route(); }); },
  play: root => placeholder(root, 'PLAY', 'Games', 'Slingshot (gravity assists) and Photon (optics puzzles) arrive in milestone M5.'),
  study: root => placeholder(root, 'STUDY', 'Study', 'Problem sets (PHY111, PHY112), Mathematics Studio, Formula Explorer and the Lab Notebook arrive in milestones M3–M4.'),
  sky: root => placeholder(root, 'SKY', 'Tonight’s sky', 'The live sky map, planets, Moon and ISS passes arrive in milestone M4.'),
  settings: async root => {
    const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false;
    const n = (await store.all('experiments').catch(() => [])).length;
    root.innerHTML = `<div class="top"><div><div class="code">SETTINGS</div><h1 class="h1">Your data</h1></div></div>
      <div class="grid" style="max-width:720px">
      <div class="panel"><div class="t" style="font-weight:500">Stored only on this device</div><p class="small muted">No account, no tracking, no sharing. ${n} saved experiment${n === 1 ? '' : 's'}. Persistent storage: ${persisted ? '<span style="color:var(--green)">granted</span>' : 'not granted by this browser (install K-Lab to the home screen and keep backups)'}.</p></div>
      <div class="panel"><div style="font-weight:500">Backup and restore</div><p class="small muted">Download one file with everything. Restore it on this or another device (phone ↔ laptop). Restoring replaces the data on this device.</p>
        <div class="row"><button class="btn" id="bk">Download backup</button><label class="btn g">Restore from file<input type="file" id="rs" accept="application/json,.json" hidden></label></div></div>
      <div class="panel"><div style="font-weight:500">Colours</div><p class="small muted">Pictures, graphs, game boards and the Sky screen always stay dark (bright screens spoil night vision).</p><div class="row" style="gap:6px;flex-wrap:wrap" id="themes">${THEMES.map(t => `<button class="btn ${t.id === getTheme() ? '' : 'g'}" data-theme="${t.id}">${t.icon} ${t.name}</button>`).join('')}</div></div>
      <div class="panel"><div style="font-weight:500">Help</div><p class="small muted">Every screen has an ⓘ button that explains it. Each explanation also opens by itself the first time you visit a screen.</p><div class="row" style="gap:6px;flex-wrap:wrap"><a class="btn g" href="#/start">Tour of the whole app</a><button class="btn g" id="bGuides">Show page explanations again</button></div></div>
      <div class="panel"><label class="row" style="min-height:44px;justify-content:space-between"><span>Reduce motion</span><input type="checkbox" id="rm" ${localStorage.getItem('klab.rm') === '1' ? 'checked' : ''}></label>
        <div class="row" style="min-height:44px;justify-content:space-between"><span>Offline copy</span><b id="offst" class="small" style="color:var(--mu)">checking…</b></div>
        <label class="row" style="min-height:44px;justify-content:space-between"><span>Show performance meter (frames per second)</span><input type="checkbox" id="fpsT" ${localStorage.getItem('klab.fps') === '1' ? 'checked' : ''}></label></div>
      <div class="panel small muted">K-Lab ${VERSION} · Milestone ${VERSION.split("-m")[1] || ""} preview</div></div>`;
    root.querySelectorAll('#themes [data-theme]').forEach(b => b.onclick = () => { setTheme(b.dataset.theme); root.querySelectorAll('#themes [data-theme]').forEach(x => x.classList.toggle('g', x !== b)); });
    $('#bGuides', root).onclick = () => { resetSeen(); toast('Each screen will explain itself again on your next visit'); };
    $('#bk', root).onclick = async () => { const b = await store.exportBackup(VERSION), blob = new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = `k-lab-backup-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); localStorage.setItem('klab.lastBackup', Date.now()); toast('Backup downloaded'); };
    $('#rs', root).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader();
      r.onload = async () => { try { const c = await store.restoreBackup(JSON.parse(r.result)); toast(`Restored: ${c.experiments} experiments, ${c.notes} notes`); route(); } catch (err) { toast(err.message || 'Could not read that file'); } }; r.readAsText(f); };
    offlineStatus($('#offst', root));
    $('#fpsT', root).onchange = e => { localStorage.setItem('klab.fps', e.target.checked ? '1' : '0'); fpsMeter(e.target.checked); };
    $('#rm', root).onchange = e => { localStorage.setItem('klab.rm', e.target.checked ? '1' : '0'); document.documentElement.classList.toggle('reduced', e.target.checked); };
  }
};
function placeholder(root, code, title, text) { root.innerHTML = `<div class="top"><div><div class="code">${code}</div><h1 class="h1">${title}</h1></div></div><div class="panel lead">${text}</div>`; }

let unmount = null;
/** Count simulation visits for Insights (on this device only). */
async function visit(id) { try { const k = 'sim:' + id, r = (await store.get('progress', k)) || { id: k, visits: 0 }; await store.put('progress', { ...r, visits: (r.visits || 0) + 1, ts: Date.now() }); } catch (e) { } }
store.setBeforeSave(item => (item.graphs ? {} : captureAll()));
const TOOLS = { plotter: 'Plotter', surface: '3D surfaces', matrix: 'Matrix visualiser', ode: 'Slope fields' };
async function placeLabel(p) {
  if (p[0] === 'lab' && p[1] && SIMNAME[p[1]]) return SIMNAME[p[1]];
  if (p[0] === 'study' && p[1] === 'p' && p[2]) return 'Problem ' + p[2];
  if (p[0] === 'study' && p[1] === 'formulas') return 'Formula Explorer';
  if (p[0] === 'study' && p[1] === 'tool' && TOOLS[p[2]]) return TOOLS[p[2]];
  if (p[0] === 'sky') return 'Tonight’s sky';
  if (p[0] === 'notebook' && p[1] === 'note' && p[2]) { try { const n = await store.get('notes', p[2]); return 'Note: ' + ((n && n.title) || 'untitled'); } catch (e) { return 'A note'; } }
  if (p[0] === 'play' && p[2]) return (p[1] === 'slingshot' ? 'Slingshot' : 'Photon') + ' level ' + p[2];
  return null;
}
async function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/'); const main = $('#main'); applyTheme(parts[0] === 'sky'); if (parts[0] !== 'sky') document.body.classList.remove('sky-dark');
  placeLabel(parts).then(l => { if (l) import('./dashboard.js').then(D => D.remember(location.hash, l)); });
  if (unmount) { try { unmount(); } catch (e) { } unmount = null; }
  const sec = parts[0] === 'settings' || parts[0] === 'start' ? 'home' : parts[0] === 'play' ? 'lab' : parts[0];
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.k === sec));
  window.scrollTo(0, 0);
  if (parts[0] === 'sky') { const m = await import('./skyview.js'); unmount = m.mount(main); visit('sky'); return; }
  if (parts[0] === 'play') { const m = await import('./play.js'); unmount = m.mount(main, parts.slice(1)); if (parts[1]) visit('game-' + parts[1]); return; }
  if (parts[0] === 'notebook') { const m = await import('./notebook.js'); unmount = m.mount(main, parts.slice(1), SIMNAME); return; }
  if (parts[0] === 'study') { const m = await import('./study.js'); unmount = m.mount(main, parts.slice(1)); return; }
  if (parts[0] === 'lab' && parts[1]) {
    const mod = MODS[parts[1]] ? await MODS[parts[1]]() : null;
    if (!mod) return VIEWS.lab(main);
    let saved = null; if (parts[2]) { const e = await store.get('experiments', parts[2]).catch(() => null); saved = e && e.params; }
    unmount = mod.mount(main, saved); visit(parts[1]); return;
  }
  await (VIEWS[parts[0]] || VIEWS.home)(main);
}

document.getElementById('nav').innerHTML = `<div class="brand">${LOGO}</div>` + NAV.map(([k, l, svg]) => `<a href="#/${k}" data-k="${k}"><svg viewBox="0 0 24 24">${svg}</svg>${l}</a>`).join('');
if (localStorage.getItem('klab.rm') === '1') document.documentElement.classList.add('reduced');
installGuide(document.getElementById('main'));
try { if (!localStorage.getItem('klab.started') && !location.hash.replace(/^#\/?/, '')) location.hash = '#/start'; } catch (e) { }
window.addEventListener('hashchange', route); route();
// Performance meter (spec 3.1 acceptance). Runs a 30-second test per screen, excludes time when the page is hidden or
// Shows whether this page is controlled by the offline worker and how many files are stored.
function offlineStatus(el) {
  if (!el) return; const sw = navigator.serviceWorker;
  if (!sw) { el.textContent = 'not supported in this browser'; return; }
  if (!sw.controller) { el.textContent = 'not ready yet — reload the app once while online'; el.style.color = 'var(--amber)'; return; }
  const h = ev => { if (ev.data && ev.data.type === 'status') { sw.removeEventListener('message', h); const ok = ev.data.files >= ev.data.expected;
    el.textContent = ok ? `ready · ${ev.data.files} files stored` : `downloading · ${ev.data.files} of ${ev.data.expected} files`; el.style.color = ok ? 'var(--green)' : 'var(--amber)'; } };
  sw.addEventListener('message', h); sw.controller.postMessage('status');
}
// unfocused (browsers pause drawing then), and reports average fps, lowest 1-second fps and the longest frame gap.
let fpsRaf = 0;
function fpsMeter(on) {
  cancelAnimationFrame(fpsRaf); let el = document.getElementById('fps'); if (!on) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'fps'; el.className = 'fpsm'; document.body.appendChild(el); }
  const DUR = 30000; let secs = [], frames = 0, secStart = 0, prev = 0, gap = 0, active = 0, done = false, paused = false;
  const pause = () => { paused = true; prev = 0; secStart = 0; frames = 0; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause); window.addEventListener('focus', () => { paused = false; });
  window.addEventListener('hashchange', () => { secs = []; gap = 0; active = 0; done = false; pause(); paused = !document.hasFocus(); });
  const show = () => {
    if (!secs.length) { el.textContent = paused ? 'Performance test paused (page not in focus)' : 'Measuring…'; el.style.color = '#8B93A0'; return; }
    const avg = secs.reduce((x, y) => x + y, 0) / secs.length, mn = Math.min(...secs);
    el.innerHTML = `<button aria-label="Turn off performance meter" title="Turn off">×</button>${done ? 'TEST COMPLETE · ' : ''}${avg.toFixed(0)} fps avg · ${mn.toFixed(0)} min<br><span style="color:#8B93A0">longest frame ${gap.toFixed(0)} ms · ${(active / 1000).toFixed(0)}/30 s</span>`;
    el.firstChild.onclick = () => { localStorage.setItem('klab.fps', '0'); fpsMeter(false); const t = document.getElementById('fpsT'); if (t) t.checked = false; };
    el.style.color = mn >= 45 ? '#4ADE80' : mn >= 30 ? '#FFB454' : '#F87171';
  };
  const tick = t => {
    if (!done && !paused && document.hasFocus() && !document.hidden) {
      if (prev) { const d = t - prev; if (d < 1000) { gap = Math.max(gap, d); active += d; } }   // gaps ≥ 1 s mean the browser suspended drawing
      prev = t; if (!secStart) secStart = t; frames++;
      if (t - secStart >= 1000) { secs.push(frames * 1000 / (t - secStart)); frames = 0; secStart = t; show(); }
      if (active >= DUR) { done = true; show(); }
    } else if (!done) { prev = 0; secStart = 0; frames = 0; show(); }
    fpsRaf = requestAnimationFrame(tick);
  };
  show(); fpsRaf = requestAnimationFrame(tick);
}
if (localStorage.getItem('klab.fps') === '1') fpsMeter(true);
store.requestPersistence();
const lb = +localStorage.getItem('klab.lastBackup') || 0;
if (lb && Date.now() - lb > 14 * 864e5) setTimeout(() => toast('It has been 14 days since your last backup. Settings → Download backup.', 5000), 1500);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
const off = () => { let b = document.getElementById('offl'); if (!navigator.onLine) { if (!b) { b = document.createElement('div'); b.id = 'offl'; b.className = 'banner'; b.textContent = 'Offline: simulations work normally. ISS updates and the AI tutor need internet.'; document.getElementById('main').prepend(b); } } else if (b) b.remove(); };
window.addEventListener('online', off); window.addEventListener('offline', off);
