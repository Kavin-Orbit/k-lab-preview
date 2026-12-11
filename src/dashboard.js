// CR-03 · Kavin's dashboard on Home: greeting, the note from Mom & Dad, tonight's sky, NASA picture, carry on, progress, suggested next.
// Everything is computed on the device from data the app already has; only the NASA picture needs the daily data file.
import { esc } from './ui/util.js';
import * as store from './store.js';
import { position, moonPhase, riseSet, SITES } from './engine/sky.js';
import { parseTLE, passes, dataAge, compass } from './engine/iss.js';
import { insights } from './engine/notebook-core.js';
import { LEVELS as SL } from './data/slingshot-levels.js';
import { LEVELS as PL } from './data/photon-levels.js';

export const NOTE = "Kavin — a little lab for your pocket. Problems for every course, every formula you'll need, the sky above Ahmedabad, and games built on real physics. Built for you, with love. — Mom & Dad";
const COURSES = [['PHY111', 'phy111'], ['PHY112', 'phy112'], ['MAT281', 'mat281'], ['MAT256', 'mat256'], ['MAT248', 'mat248']];
const R2D = 180 / Math.PI;
const tm = d => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const dayName = d => { const t = new Date(), a = new Date(t.getFullYear(), t.getMonth(), t.getDate()), b = new Date(d.getFullYear(), d.getMonth(), d.getDate()), n = Math.round((b - a) / 86400000); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
function phaseName({ fraction: f, waxing: w }) { if (f < 0.03) return 'New Moon'; if (f > 0.97) return 'Full Moon'; if (Math.abs(f - 0.5) < 0.04) return w ? 'First quarter' : 'Last quarter'; return (w ? 'Waxing ' : 'Waning ') + (f < 0.5 ? 'crescent' : 'gibbous'); }
function loadSite() { try { const s = JSON.parse(localStorage.getItem('klab.site') || 'null'); if (s && Number.isFinite(s.lat)) return s; } catch (e) { } return { name: 'Ahmedabad', ...SITES.Ahmedabad }; }

/** Remember recently opened places for "Carry on". Called by the router. */
export function remember(hash, label) {
  if (!label) return;
  try { const r = JSON.parse(localStorage.getItem('klab.recent') || '[]').filter(x => x.h !== hash); r.unshift({ h: hash, label, ts: Date.now() }); localStorage.setItem('klab.recent', JSON.stringify(r.slice(0, 8))); } catch (e) { }
}

export function render(root, { VERSION, SIMNAME, cardsHTML }) {
  const now = new Date(), h = now.getHours(), g = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night';
  let noteSeen = false; try { noteSeen = localStorage.getItem('klab.noteSeen') === '1'; } catch (e) { }
  const [body, sign] = NOTE.split(' — Mom & Dad');
  root.innerHTML = `<div class="top"><div><div class="code">${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}</div><h1 class="h1">${g}, Kavin</h1></div><a href="#/settings" class="btn g sm" aria-label="Settings">Settings</a></div>
    <details class="panel dnote" ${noteSeen ? '' : 'open'} id="dNote"><summary><span class="code" style="color:#FFB454">A NOTE FROM MOM &amp; DAD</span></summary>
      <p class="dnote-body">${esc(body)}</p><p class="dnote-sign">— Mom &amp; Dad</p></details>
    <div class="dgrid">
      <div class="panel" id="dSky"><div class="code">TONIGHT · <span id="dSite"></span></div><div class="small muted" style="margin-top:6px">Working out tonight’s sky…</div></div>
      <div class="panel" id="dGo"><div class="code">CARRY ON</div><div id="dRecent"></div></div>
      <div class="panel" id="dProg"><div class="code">YOUR PROGRESS</div><div id="dProgIn" class="small muted" style="margin-top:6px">…</div></div>
      <div class="panel" id="dNext"><div class="code">SUGGESTED NEXT</div><div id="dNextIn" class="small muted" style="margin-top:6px">…</div></div>
    </div>
    <div id="dApod"></div>
    ${cardsHTML}
    <div class="small muted" style="margin-top:18px">K-Lab ${esc(VERSION)}</div>`;
  const note = root.querySelector('#dNote'); try { if (!noteSeen) localStorage.setItem('klab.noteSeen', '1'); } catch (e) { }

  // ---- carry on
  let rec = []; try { rec = JSON.parse(localStorage.getItem('klab.recent') || '[]'); } catch (e) { }
  root.querySelector('#dRecent').innerHTML = rec.length ? rec.slice(0, 3).map(r => `<a class="drow" href="${esc(r.h)}"><span>${esc(r.label)}</span><span class="muted small">${dayName(new Date(r.ts))}</span></a>`).join('')
    : `<div class="small muted" style="margin-top:6px">Nothing yet. A good start: <a href="#/start">the one-page tour</a>, then <a href="#/lab/kepler">Kepler orbits</a>.</div>`;

  // ---- tonight (computed after the page shows)
  setTimeout(async () => {
    const site = loadSite(), el = root.querySelector('#dSky'); if (!el || !el.isConnected) return;
    root.querySelector('#dSite').textContent = (site.name || 'here').toUpperCase();
    try {
      const mp = moonPhase(now), rows = [`<div class="drow"><span>🌙 ${phaseName(mp)}</span><span class="muted small">${Math.round(mp.fraction * 100)}% lit</span></div>`];
      const t0 = new Date(), sr = riseSet('Sun', t0, site, -12); let a = sr.set || t0, b = new Date(a.getTime() + 13 * 3600000);
      if (position('Sun', t0, site).alt * R2D < -12) a = t0; const nr = riseSet('Sun', a, site, -12); if (nr.rise) b = nr.rise;
      // planet: the highest one visible now (or at nightfall); otherwise the next one to climb above 20° before dawn
      const darkNow = position('Sun', now, site).alt * R2D < -12, ref = darkNow ? now : a; let best = null;
      for (const body of ['Venus', 'Jupiter', 'Saturn', 'Mars', 'Mercury']) { const p = position(body, ref, site), alt = p.alt * R2D; if (alt > 15 && (!best || alt > best.alt)) best = { body, alt, az: p.az * R2D, t: ref, now: true }; }
      if (!best) for (let tt = ref.getTime(); tt <= b.getTime() && !best; tt += 15 * 60000) for (const body of ['Venus', 'Jupiter', 'Saturn', 'Mars', 'Mercury']) { const p = position(body, new Date(tt), site), alt = p.alt * R2D; if (alt > 20) { best = { body, alt, az: p.az * R2D, t: new Date(tt), now: false }; break; } }
      rows.push(best ? `<div class="drow"><span>🪐 ${best.body}</span><span class="muted small">${best.now ? (darkNow ? 'now' : 'after dark, ' + tm(best.t)) : 'from ' + tm(best.t)} · ${Math.round(best.alt)}° high, ${compass(best.az)}</span></div>` : '<div class="drow"><span>🪐 No bright planet high in the sky tonight</span></div>');
      let iss = '<div class="drow"><span>🛰 ISS</span><span class="muted small">orbit data not available</span></div>';
      for (const url of ['data/iss.txt', 'src/data/iss-fallback.txt']) { try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) continue; const sat = parseTLE(await r.text());
        if (dataAge(sat.epoch).status === 'expired') { iss = '<div class="drow"><span>🛰 ISS</span><span class="muted small">orbit data too old; open Sky when online</span></div>'; break; }
        const vis = passes(sat, site, new Date(), new Date(Date.now() + 5 * 86400000), 10).filter(q => q.visible), p = vis.find(q => q.maxEl >= 30) || vis[0];   // the next good pass: high ones are much easier to see
        iss = p ? `<div class="drow"><span>🛰 ISS ${dayName(p.rise)}, ${tm(p.rise)}</span><span class="muted small">${Math.round(p.maxEl)}° high · ${compass(p.riseAz)} → ${compass(p.setAz)}</span></div>` : '<div class="drow"><span>🛰 ISS</span><span class="muted small">no visible pass in the next 5 days</span></div>'; break; } catch (e) { } }
      rows.push(iss);
      if (el.isConnected) el.innerHTML = `<div class="code">TONIGHT · ${esc((site.name || 'here').toUpperCase())}</div><div style="margin-top:4px">${rows.join('')}</div><a class="small" href="#/sky">Open the sky map →</a>`;
    } catch (e) { if (el.isConnected) el.innerHTML = `<div class="code">TONIGHT</div><a class="small" href="#/sky">Open the sky map →</a>`; }
  }, 60);

  // ---- progress and suggested next
  (async () => {
    const problems = {}, total = {};
    for (const [C, f] of COURSES) { try { const r = await fetch(`src/data/${f}.json`); if (r.ok) for (const p of await r.json()) { problems[p.id] = { course: p.course, topic: p.topic }; total[C] = (total[C] || 0) + 1; } } catch (e) { } }
    const progress = await store.all('progress').catch(() => []), by = Object.fromEntries(progress.map(p => [p.id, p]));
    const solved = C => progress.filter(p => problems[p.id] && problems[p.id].course === C && p.solved && !p.revealed).length;
    const stars = SL.reduce((s, L) => s + (by['game:slingshot:' + L.id]?.stars || 0), 0), photon = PL.filter(L => by['game:photon:' + L.id]).length;
    const bar = (n, d) => `<span class="dbar"><i style="width:${d ? Math.round(100 * n / d) : 0}%"></i></span>`;
    const pe = root.querySelector('#dProgIn'); if (!pe || !pe.isConnected) return;
    pe.classList.remove('muted');
    pe.innerHTML = COURSES.filter(([C]) => total[C]).map(([C, f]) => `<a class="drow" href="#/study/${f}"><span class="code" style="min-width:64px">${C}</span>${bar(solved(C), total[C])}<span class="small muted">${solved(C)}/${total[C]}</span></a>`).join('')
      + `<a class="drow" href="#/play/slingshot"><span>Slingshot</span><span class="small" style="color:#FFB454">${stars} / ${3 * SL.length} ★</span></a><a class="drow" href="#/play/photon"><span>Photon</span><span class="small muted">${photon}/${PL.length} solved</span></a>`;
    const I = insights({ progress, problems, experiments: [], notes: [] }), ne = root.querySelector('#dNextIn'); if (!ne) return;
    if (I.revise.length) { const r = I.revise[0]; ne.classList.remove('muted'); ne.innerHTML = `<div><b>${esc(r.topic)}</b> <span class="code">${esc(r.course)}</span></div><div class="small muted" style="margin:2px 0 8px">${esc(r.why)}</div><a class="btn g sm" href="#/study/p/${esc(r.retry[0])}">Try ${esc(r.retry[0])} again</a>`; }
    else { const first = Object.keys(problems).find(id => !by[id]); ne.innerHTML = first ? `Start a problem set: <a href="#/study/p/${esc(first)}">${esc(first)}</a>. Suggestions appear here once you have tried a few.` : 'Everything attempted. Try the games, or the Formula Explorer.'; }
  })();

  // ---- NASA picture of the day (only when the daily file is present)
  (async () => { try { const r = await fetch('data/apod.json', { cache: 'no-cache' }); if (!r.ok) return; const a = await r.json(); if (!a || !a.title) return;
    const img = a.media_type === 'image' ? (a.local || a.url) : a.thumbnail_url, el = root.querySelector('#dApod'); if (!el || !el.isConnected || !img) return;
    el.innerHTML = `<a class="panel dapod" href="#/sky" style="text-decoration:none;color:inherit"><img src="${esc(img)}" alt="${esc(a.title)}" loading="lazy"><div><div class="code">NASA PICTURE OF THE DAY · ${esc(a.date)}</div><div style="font:500 17px var(--sans);margin:4px 0">${esc(a.title)}</div><div class="small muted">${esc((a.explanation || '').slice(0, 220))}${(a.explanation || '').length > 220 ? '…' : ''}</div>${a.copyright ? `<div class="small muted" style="margin-top:4px">© ${esc(a.copyright.trim())}</div>` : ''}</div></a>`; } catch (e) { } })();
}
