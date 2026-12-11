// SKY (spec 4.7): live sky map for his location, planets, Moon and phase, bright stars and constellations, ISS passes,
// tonight's observing list, and NASA's image of the day when the daily data file is present and recent.
import { $, esc, toast, fitCanvas } from './ui/util.js';
import { position, moonPhase, refraction, precessFromJ2000, toHorizon, lstAt, riseSet, BODIES, SITES } from './engine/sky.js';
import { parseTLE, passes, look, dataAge, compass } from './engine/iss.js';
import { jdTT } from './engine/timescales.js';
import { STARS, LINES, CONS } from './data/stars.js';
import { openTutor } from './ui/tutor-sheet.js';

const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const PCOL = { Sun: '#FFD36B', Moon: '#E8EAED', Mercury: '#C9B8A6', Venus: '#FFF3C4', Mars: '#FF8A65', Jupiter: '#F5D6A8', Saturn: '#E9D08F' };
const IST = d => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
const ISTd = d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
const starColor = bv => bv < 0 ? '#AFC8FF' : bv < 0.4 ? '#E8EEFF' : bv < 0.8 ? '#FFF6E0' : bv < 1.3 ? '#FFD9A8' : '#FFB98A';
function loadSite() { try { const s = JSON.parse(localStorage.getItem('klab.site') || 'null'); if (s && Number.isFinite(s.lat)) return s; } catch {} return { name: 'Ahmedabad', ...SITES.Ahmedabad }; }

export function mount(root) {
  document.body.classList.add('sky-dark');   // the Sky screen always uses dark colours (night vision), whatever theme is chosen
  let site = loadSite(), offsetH = 0, sat = null, tleText = '', stopped = false, hover = null;
  root.innerHTML = `<div class="top"><div><div class="code">SKY · <span id="locName"></span></div><h1 class="h1" id="skyTitle">Tonight’s sky</h1></div><button class="btn g sm" id="bTutor">Ask tutor</button></div>
  <div id="ageNote"></div>
  <div class="ws skyws"><div class="stage" id="skyStage" style="aspect-ratio:auto;height:min(78vh,640px)"><canvas id="sky" style="width:100%;height:100%;touch-action:pan-y"></canvas><div class="hud"><span id="hudL"></span><span id="hudR"></span></div><div class="ctl"><span id="zInfo" class="ztxt"></span><button class="iconbtn" id="zOut" aria-label="Zoom out">−</button><button class="iconbtn" id="zIn" aria-label="Zoom in">+</button><button class="iconbtn" id="zReset" aria-label="Reset view">⟲</button></div></div>
    <div class="side grid"><div class="readouts" id="ro"></div>
      <details class="fold desk-open" open><summary>TIME AND PLACE</summary><div class="body">
        <div class="ctrl"><div class="lab"><span>Time</span><b id="tLab"></b></div><input type="range" id="tSlide" min="-12" max="36" step="0.25" value="0"></div>
        <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn g sm" id="bNow">Now</button><button class="btn g sm" data-site="Ahmedabad">Ahmedabad</button><button class="btn g sm" data-site="Mumbai">Mumbai</button><button class="btn g sm" id="bGeo">Use my location</button></div>
        <label class="row small" style="min-height:44px;margin-top:6px"><input type="checkbox" id="cLines" checked> Constellation lines and names</label>
        <label class="row small" style="min-height:40px"><input type="checkbox" id="cRefr" checked> Include atmospheric refraction</label><div class="small muted" style="margin:-2px 0 4px 28px">The air bends starlight slightly, lifting objects near the horizon by up to about half a degree, so you see them a little higher than they really are.</div></div></details></div>
    <div class="graphs grid" style="grid-column:1/-1">
      <div class="panel"><div class="code" style="margin-bottom:8px">TONIGHT’S OBSERVING LIST</div><div id="tonight"></div></div>
      <div class="panel"><div class="code" style="margin-bottom:8px">ISS — VISIBLE PASSES, NEXT 5 DAYS</div><div id="issList"></div></div>
      <div class="panel" id="apod" style="display:none"></div>
      <details class="fold"><summary>MODEL CARD</summary><div class="body"><dl class="mc">
        <dt>Planets, Sun, Moon</dt><dd>Computed on this device: VSOP87 planetary theory and the Meeus lunar theory, with light-time, aberration, nutation and parallax (J. Meeus, Astronomical Algorithms). Checked against NASA JPL Horizons: worst error 0.002° (limit 0.1°).</dd>
        <dt>Stars</dt><dd>1,627 stars to magnitude 5 and 89 constellation figures (d3-celestial, from Hipparcos/Yale data), precessed to today’s date.</dd>
        <dt>ISS</dt><dd>SGP4 orbit propagation from the daily orbit data. Checked against Skyfield: pass times within 0.4 s, peak height within 0.005°. Visible = ISS in sunlight while your sky is dark (Sun more than 6° below the horizon).</dd>
        <dt>Time</dt><dd>Times shown in IST. Calculations use UTC, TT for the planets and UT1 for the Earth’s rotation.</dd>
        <dt>Refraction</dt><dd>The air lifts objects near the horizon by up to about half a degree; the switch shows the sky with or without it.</dd></dl></div></details></div></div>`;
  const cv = $('#sky', root), F = fitCanvas(cv, () => draw()), ctx = cv.getContext('2d');
  const now = () => new Date(Date.now() + offsetH * 3600000);
  // B4: zoom and pan (pinch, drag, mouse wheel, or the + − buttons)
  const view = { z: 1, px: 0, py: 0 };
  const clampView = () => { const { w, h } = F.get(), R0 = Math.min(w, h - 34) / 2 - 34, lim = R0 * view.z; view.z = Math.min(6, Math.max(1, view.z)); if (view.z === 1) { view.px = 0; view.py = 0; } view.px = Math.max(-lim, Math.min(lim, view.px)); view.py = Math.max(-lim, Math.min(lim, view.py)); cv.style.touchAction = view.z > 1 ? 'none' : 'pan-y'; $('#zInfo', root).textContent = view.z > 1 ? '×' + view.z.toFixed(1) : ''; };
  const zoomAt = (f, x, y) => { const { w, h } = F.get(), cx = w / 2 + view.px, cy = (h + 34) / 2 + view.py, nz = Math.min(6, Math.max(1, view.z * f)), k = nz / view.z; view.px += (x - cx) * (1 - k); view.py += (y - cy) * (1 - k); view.z = nz; clampView(); draw(); };
  const setLoc = () => { $('#locName', root).textContent = `${(site.name || 'My location').toUpperCase()} · ${site.lat.toFixed(2)}° N, ${site.lon.toFixed(2)}° E`; root.querySelectorAll('[data-site]').forEach(b => b.className = 'btn sm ' + (b.dataset.site === site.name ? '' : 'g')); };
  root.querySelectorAll('[data-site]').forEach(b => b.onclick = () => { site = { name: b.dataset.site, ...SITES[b.dataset.site] }; localStorage.setItem('klab.site', JSON.stringify(site)); setLoc(); refreshLists(); draw(); });
  $('#bGeo', root).onclick = () => { if (!navigator.geolocation) return toast('Location is not available in this browser');
    navigator.geolocation.getCurrentPosition(p => { site = { name: 'My location', lat: p.coords.latitude, lon: p.coords.longitude, h: Math.max(0, (p.coords.altitude || 0) / 1000) }; localStorage.setItem('klab.site', JSON.stringify(site)); setLoc(); refreshLists(); draw(); toast('Using your location (kept on this device only)'); },
      () => toast('Location permission was not given. Using ' + (site.name || 'the saved place') + '.'), { timeout: 10000, maximumAge: 3600000 }); };
  $('#tSlide', root).oninput = e => { offsetH = +e.target.value; draw(); };
  $('#bNow', root).onclick = () => { offsetH = 0; $('#tSlide', root).value = 0; draw(); };
  ['cLines', 'cRefr'].forEach(k => $('#' + k, root).onchange = () => draw());

  // ---------- map: zenith at the centre, horizon on the circle, north at the top, east on the left (as when looking up)
  let objects = [];
  function draw() {
    if (stopped) return; const { w, h, dpr } = F.get(); if (w < 50) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = now(), jde = jdTT(t), lst = lstAt(t, site.lon), phi = site.lat * D2R, refr = $('#cRefr', root).checked, cx = w / 2, cy = (h + 34) / 2, R0 = Math.min(w, h - 34) / 2 - 34, phone = R0 < 220;
    // B4 zoom and pan: the map is scaled by view.z about its centre and shifted by (view.px, view.py)
    const R = R0 * view.z, mcx = cx + view.px, mcy = cy + view.py;
    const sun = position('Sun', t, site), sunAlt = sun.alt * R2D;
    const proj = (az, alt) => { const r = R * (90 - alt) / 90; return [mcx - r * Math.sin(az), mcy - r * Math.cos(az)]; };   // azimuth equidistant, east on the left
    const A = alt => refr ? alt + refraction(alt) : alt;
    ctx.clearRect(0, 0, w, h);
    const day = Math.max(0, Math.min(1, (sunAlt + 12) / 12)), g = ctx.createRadialGradient(mcx, mcy, 0, mcx, mcy, R);
    g.addColorStop(0, `rgb(${Math.round(8 + 30 * day)},${Math.round(12 + 60 * day)},${Math.round(24 + 110 * day)})`); g.addColorStop(1, `rgb(${Math.round(14 + 60 * day)},${Math.round(20 + 90 * day)},${Math.round(36 + 130 * day)})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mcx, mcy, R, 0, 2 * Math.PI); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(mcx, mcy, R, 0, 2 * Math.PI); ctx.clip();
    ctx.strokeStyle = 'rgba(139,147,160,.18)'; ctx.lineWidth = 1; [30, 60].forEach(a => { ctx.beginPath(); ctx.arc(mcx, mcy, R * (90 - a) / 90, 0, 2 * Math.PI); ctx.stroke(); });
    const starAlpha = Math.max(0.15, 1 - day * 0.95);
    // stars (J2000 → date)
    const hz = (raD, decD) => { const [ra, dec] = precessFromJ2000(raD * D2R, decD * D2R, jde); const [az, alt] = toHorizon(ra, dec, lst, phi); return [az, A(alt * R2D)]; };
    if ($('#cLines', root).checked) { ctx.strokeStyle = `rgba(90,169,255,${0.35 * starAlpha + 0.05})`; ctx.lineWidth = 1;
      for (const fig of LINES) for (const seg of fig) { ctx.beginPath(); let on = false; for (const [ra, dec] of seg) { const [az, alt] = hz(ra, dec); if (alt < -2) { on = false; continue; } const [x, y] = proj(az, alt); on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } ctx.stroke(); }
      ctx.font = (phone ? '11px' : '10px') + ' PlexMono, monospace'; ctx.fillStyle = `rgba(139,147,160,${0.75 * starAlpha})`; ctx.textAlign = 'center';
      for (const [ra, dec, name, rank] of CONS) { if (+rank > (R < 220 ? 0 : R < 600 ? 2 : 3)) continue; const [az, alt] = hz(ra, dec); if (alt < 8) continue; const [x, y] = proj(az, alt); ctx.fillText(name, x, y); } }
    objects = [];
    for (const s of STARS) { const [az, alt] = hz(s[0], s[1]); if (alt < 0) continue; const [x, y] = proj(az, alt), r = Math.max(0.6, 3.1 - 0.55 * s[2]);
      ctx.globalAlpha = starAlpha * Math.min(1, 1.2 - s[2] / 6); ctx.fillStyle = starColor(s[3]); ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); ctx.globalAlpha = 1;
      if (s[4] && s[2] < (R < 220 ? 0.5 : R < 450 ? 1.6 : R < 900 ? 2.6 : 3.5) && starAlpha > 0.4) { ctx.font = (phone ? '12px' : '10.5px') + ' PlexSans, sans-serif'; ctx.fillStyle = 'rgba(232,234,237,.8)'; const lft = x > w - 110; ctx.textAlign = lft ? 'right' : 'left'; ctx.fillText(s[4], lft ? x - r - 3 : x + r + 3, y + 3); }
      if (s[4]) objects.push({ x, y, name: s[4], kind: `star · magnitude ${s[2]}`, alt, az }); }
    // planets, Moon, Sun
    for (const b of BODIES) { const p = b === 'Sun' ? sun : position(b, t, site), alt = A(p.alt * R2D); if (alt < -1) continue; const [x, y] = proj(p.az, alt);
      if (b === 'Moon') { const mp = moonPhase(t), r = 9; ctx.fillStyle = '#2A3039'; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); ctx.fillStyle = '#E8EAED'; ctx.beginPath();
        const k = mp.fraction * 2 - 1, s = mp.waxing ? 1 : -1; ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, s < 0); ctx.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (s > 0)); ctx.fill(); }
      else { ctx.fillStyle = PCOL[b]; ctx.beginPath(); ctx.arc(x, y, b === 'Sun' ? 10 : b === 'Venus' || b === 'Jupiter' ? 5.5 : 4.5, 0, 2 * Math.PI); ctx.fill(); }
      ctx.font = '600 ' + (phone ? '12.5px' : '11px') + ' PlexSans, sans-serif'; ctx.fillStyle = PCOL[b]; const lft = x > w - 110; ctx.textAlign = lft ? 'right' : 'left'; ctx.fillText(b, lft ? x - 12 : x + 12, y - 8);   // label inward near the right edge so it is not cut off
      objects.push({ x, y, name: b, kind: b === 'Sun' ? 'our star' : b === 'Moon' ? `${Math.round(moonPhase(t).fraction * 100)}% lit` : 'planet', alt, az: p.az, dist: p.dist }); }
    // ISS right now
    if (sat) { const l = look(sat, t, site); if (l && l.el > 0) { const [x, y] = proj(l.az * D2R, l.el); ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 2; ctx.strokeRect(x - 5, y - 5, 10, 10); ctx.fillStyle = '#4ADE80'; ctx.font = '600 11px PlexSans, sans-serif'; ctx.fillText('ISS', x + 9, y + 4); objects.push({ x, y, name: 'ISS', kind: `${Math.round(l.range)} km away`, alt: l.el, az: l.az * D2R }); } }
    ctx.restore();
    ctx.strokeStyle = '#3A4250'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(mcx, mcy, R, 0, 2 * Math.PI); ctx.stroke();
    ctx.font = '600 12px PlexMono, monospace'; ctx.fillStyle = '#8B93A0'; ctx.textAlign = 'center';
    [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([l, a]) => { const [x, y] = proj(a * D2R, -7); ctx.fillText(l, x, y + 4); });
    if (hover) { const o = hover; ctx.fillStyle = 'rgba(10,11,13,.9)'; const txt = `${o.name} · ${o.kind} · altitude ${o.alt.toFixed(1)}°, ${compass(o.az * R2D)} (${(o.az * R2D).toFixed(0)}°)`; ctx.font = '12px PlexSans, sans-serif'; const tw = ctx.measureText(txt).width;
      ctx.fillRect(8, h - 30, tw + 16, 22); ctx.fillStyle = '#E8EAED'; ctx.textAlign = 'left'; ctx.fillText(txt, 16, h - 15); }
    $('#hudL', root).textContent = sunAlt > -0.8 ? 'Daytime sky (stars shown faint)' : sunAlt > -12 ? 'Twilight' : 'Night · tap an object';
    $('#hudR', root).textContent = `${ISTd(t)} · ${IST(t)}`;
    $('#tLab', root).textContent = offsetH === 0 ? 'now' : `${offsetH > 0 ? '+' : ''}${offsetH} h · ${IST(t)}`;
    readouts(t, sun);
  }
  const pts = new Map(); let pinch = null, dragged = false;
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); dragged = false; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.z }; } if (view.z > 1 || pts.size === 2) cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const r = cv.getBoundingClientRect();
    if (pts.size === 2 && pinch) { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((pinch.z * d / pinch.d) / view.z, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); dragged = true; return; }
    if (view.z > 1) { const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.abs(dx) + Math.abs(dy) > 3) dragged = true; view.px += dx; view.py += dy; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); clampView(); draw(); } });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; }));
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  $('#zIn', root).onclick = () => { const { w, h } = F.get(); zoomAt(1.5, w / 2, (h + 34) / 2); };
  $('#zOut', root).onclick = () => { const { w, h } = F.get(); zoomAt(1 / 1.5, w / 2, (h + 34) / 2); };
  $('#zReset', root).onclick = () => { view.z = 1; clampView(); draw(); };
  clampView();
  cv.addEventListener('click', e => { if (dragged) { dragged = false; return; } const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = 22; for (const o of objects) { const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } } hover = best; draw(); });
  let lastRO = 0;
  function readouts(t, sun) {
    if (Date.now() - lastRO < 400) return; lastRO = Date.now();
    const mp = moonPhase(t), phaseName = mp.fraction < 0.03 ? 'New Moon' : mp.fraction > 0.97 ? 'Full Moon' : `${mp.waxing ? 'Waxing' : 'Waning'} ${mp.fraction < 0.5 ? 'crescent' : mp.fraction < 0.53 && mp.fraction > 0.47 ? (mp.waxing ? 'first quarter' : 'last quarter') : 'gibbous'}`;
    const start = new Date(t.getTime() - 6 * 3600000), sr = riseSet('Sun', start, site, -0.833);
    $('#ro', root).innerHTML = [['Sunrise', sr.rise ? IST(sr.rise) : '—'], ['Sunset', sr.set ? IST(sr.set) : '—'], [`Moon · ${phaseName.toLowerCase()}`, `${Math.round(mp.fraction * 100)}% lit`], ['Sun altitude', `${(sun.alt * R2D).toFixed(1)}°`]]
      .map(([k, v]) => `<div class="ro"><div class="k">${k}</div><div class="v" style="font-size:15px">${v}</div></div>`).join('');
  }
  // ---------- tonight's list: planets and Moon above 10° while the Sun is below −12°, tonight (sunset → sunrise)
  function tonight() {
    const t0 = new Date(), sr = riseSet('Sun', t0, site, -12); let a = sr.set || t0, b = new Date(a.getTime() + 13 * 3600000);
    if (position('Sun', t0, site).alt * R2D < -12) a = t0;
    const nr = riseSet('Sun', a, site, -12); if (nr.rise) b = nr.rise;
    const rows = [];
    for (const body of ['Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) { let best = null;
      for (let tt = a.getTime(); tt <= b.getTime(); tt += 15 * 60000) { const p = position(body, new Date(tt), site), alt = p.alt * R2D; if (alt > 10 && (!best || alt > best.alt)) best = { alt, az: p.az * R2D, t: new Date(tt) }; }
      if (best) rows.push(`<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px solid #1D2229"><div><b style="color:${PCOL[body]}">${body}</b> <span class="small muted">highest at ${IST(best.t)}</span></div><div class="code">${best.alt.toFixed(0)}° · ${compass(best.az)}</div></div>`); }
    $('#tonight', root).innerHTML = `<div class="small muted" style="margin-bottom:6px">Dark from ${IST(a)} to ${IST(b)} · objects that climb above 10°</div>` + (rows.join('') || '<div class="small muted">No planets above 10° in darkness tonight.</div>');
  }
  // ---------- ISS
  async function loadISS() {
    for (const url of ['data/iss.txt', 'src/data/iss-fallback.txt']) { try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) continue; tleText = await r.text(); sat = parseTLE(tleText); return; } catch {} }
  }
  function issList() {
    const el = $('#issList', root), note = $('#ageNote', root); if (!sat) { el.innerHTML = '<div class="small muted">ISS orbit data not available yet.</div>'; return; }
    const age = dataAge(sat.epoch); const d = age.days.toFixed(1);
    note.innerHTML = age.status === 'fresh' ? '' : `<div class="note" style="margin-bottom:10px;border-color:${age.status === 'expired' ? '#F87171' : 'var(--amber)'}">${age.status === 'expired' ? `ISS orbit data is ${d} days old, too old to trust. ISS passes are hidden until it is refreshed (connect to the internet and reopen Sky).` : `ISS orbit data is ${d} days old. Pass times may be off by a few minutes.`}</div>`;
    if (age.status === 'expired') { el.innerHTML = '<div class="small muted">Hidden: orbit data older than 14 days.</div>'; return; }
    const ps = passes(sat, site, new Date(), new Date(Date.now() + 5 * 86400000), 10).filter(p => p.visible);
    el.innerHTML = `<div class="small muted" style="margin-bottom:6px">Orbit data ${d} days old · visible = sunlit ISS in a dark sky</div>` + (ps.length ? ps.map(p => `<div class="row" style="justify-content:space-between;padding:7px 0;border-bottom:1px solid #1D2229"><div><b>${ISTd(p.rise)}</b> <span class="small muted">${IST(p.rise)} → ${IST(p.set)}</span></div><div class="code">${p.maxEl.toFixed(0)}° high · ${compass(p.riseAz)}→${compass(p.setAz)}</div></div>`).join('') : '<div class="small muted">No visible passes in the next 5 days. The ISS still passes, but in daylight or in the Earth’s shadow.</div>');
  }
  async function loadAPOD() {
    try { const r = await fetch('data/apod.json', { cache: 'no-cache' }); if (!r.ok) return; const a = await r.json(); if (!a || !a.title) return;
      const box = $('#apod', root); box.style.display = '';
      const media = a.media_type === 'image' ? `<img src="${esc(a.local || a.url)}" alt="${esc(a.title)}" loading="lazy" style="width:100%;border-radius:10px;margin:8px 0">` : a.thumbnail_url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener"><img src="${esc(a.thumbnail_url)}" alt="${esc(a.title)}" style="width:100%;border-radius:10px;margin:8px 0"></a>` : `<a class="btn g sm" href="${esc(a.url)}" target="_blank" rel="noopener">Open today’s video</a>`;
      box.innerHTML = `<div class="code">NASA ASTRONOMY PICTURE OF THE DAY · ${esc(a.date)}</div><div style="font:500 16px var(--sans);margin-top:6px">${esc(a.title)}</div>${media}<details><summary class="small" style="cursor:pointer">About this picture</summary><p class="small muted" style="line-height:1.6">${esc(a.explanation || '')}</p></details>${a.copyright ? `<div class="small muted">Image: ${esc(a.copyright)}</div>` : ''}`;
    } catch {}
  }
  const refreshLists = () => { tonight(); issList(); };
  $('#bTutor', root).onclick = () => openTutor({ course: 'Astronomy (Sky)', topic: 'what I can see in the sky tonight', context: () => { const t = now(); return [['Place', `${site.name} (${site.lat.toFixed(2)}° N, ${site.lon.toFixed(2)}° E)`], ['Time', `${ISTd(t)} ${IST(t)} IST`], ['Positions (altitude, azimuth)', BODIES.map(b => { const p = position(b, t, site); return `${b} ${(p.alt * R2D).toFixed(1)}°, ${(p.az * R2D).toFixed(0)}°`; }).join('; ')]]; } });
  setLoc(); draw();
  setTimeout(() => { tonight(); loadISS().then(() => { issList(); draw(); }); loadAPOD(); }, 50);
  const iv = setInterval(() => { if (offsetH === 0) draw(); }, 30000);
  return () => { stopped = true; clearInterval(iv); F.stop(); document.body.classList.remove('sky-dark'); };
}
