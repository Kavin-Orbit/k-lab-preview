// K-Lab v2.0 M4 automated validation. Run: node tests/validation-m4.mjs
import fs from 'fs';
import { FORMULAS, GROUPS } from '../src/data/formulas.js';
import { position, BODIES, SITES } from '../src/engine/sky.js';
import { parseTLE, passes, dataAge } from '../src/engine/iss.js';
const km = { exports: {} }; new Function('module', 'exports', fs.readFileSync(new URL('../vendor/katex.min.js', import.meta.url), 'utf8'))(km, km.exports); const katex = km.exports.default || km.exports;
const results = [], t0 = Date.now();
const check = (module, name, value, threshold, pass, detail = '') => { results.push({ module, name, value, threshold, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  [${module}] ${name}: ${value}  (threshold ${threshold})${detail ? '  — ' + detail : ''}`); };

// ---------- Formula Explorer
{ const SIMS = ['kepler', 'pendulum', 'gauss', 'spacetime', 'projectile', 'slit', 'box', 'tunnel', 'methods', 'montecarlo', 'fourier', 'fitlab', 'uncert'], COURSES = ['phy111', 'phy112', 'mat281', 'mat256', 'mat248'];
  const bad = [], ids = new Set(), tx = s => { try { katex.renderToString(s, { throwOnError: true }); } catch (e) { return e.message; } };
  for (const f of FORMULAS) {
    if (ids.has(f.id)) bad.push(f.id + ' duplicate'); ids.add(f.id);
    if (!GROUPS.some(g => g.id === f.group)) bad.push(f.id + ' unknown group');
    let e = tx(f.tex); if (e) bad.push(`${f.id} formula: ${e}`);
    if (!f.symbols.length) bad.push(f.id + ' no symbols');
    for (const s of f.symbols) { if (s.length !== 3) bad.push(`${f.id} symbol row malformed: ${s.join('|')}`); else if ((e = tx(s[0]))) bad.push(`${f.id} symbol ${s[0]}: ${e}`); }
    if (f.sim && !SIMS.includes(f.sim)) bad.push(f.id + ' bad sim link ' + f.sim);
    if (f.practise && !COURSES.includes(f.practise)) bad.push(f.id + ' bad practise link');
  }
  const v1 = 68, labs = FORMULAS.filter(f => f.group === 'labs').length;
  check('Formula Explorer', `${FORMULAS.length} formulas (${v1} from v1 + ${labs} lab formulas): unique, every formula and symbol renders, every symbol has meaning and unit, all links valid`, bad.length ? bad.slice(0, 3).join('; ') : 'all correct', 'no issues', !bad.length && FORMULAS.length === v1 + labs); }

// ---------- Sky vs NASA JPL Horizons (spec section 5): 20 dates in 2027, Ahmedabad and Mumbai, topocentric apparent, airless
{ const H = JSON.parse(fs.readFileSync(new URL('./fixtures/horizons_2027.json', import.meta.url))), R = Math.PI / 180;
  const sep = (a1, d1, a2, d2) => Math.acos(Math.min(1, Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(a1 - a2)));
  for (const b of BODIES) { let wr = 0, wa = 0, n = 0;
    for (const s of Object.keys(SITES)) H.data[`${s}/${b}`].forEach((h, i) => { const p = position(b, new Date((H.jd_utc[i] - 2440587.5) * 86400000), SITES[s]); n++;
      wr = Math.max(wr, sep(p.ra, p.dec, h[0] * R, h[1] * R) / R); wa = Math.max(wa, sep(p.az, p.alt, h[2] * R, h[3] * R) / R); });
    check('Sky', `${b}: largest error vs JPL Horizons over ${n} positions — RA/Dec of date, and azimuth/altitude`, `${wr.toFixed(4)}°, ${wa.toFixed(4)}°`, '< 0.1° each', wr < 0.1 && wa < 0.1, b === 'Moon' ? 'topocentric: includes about 1° of lunar parallax' : ''); } }

// ---------- ISS passes vs Skyfield (spec section 5 with change CR-04): same orbit data, both sites, 10 days
{ const ref = JSON.parse(fs.readFileSync(new URL('./fixtures/iss_skyfield.json', import.meta.url))), sat = parseTLE(ref.tle.join('\n'));
  for (const s of Object.keys(SITES)) {
    const start = new Date(ref.days[0]), end = new Date(start.getTime() + 10 * 86400000), mine = passes(sat, SITES[s], start, end, ref.minEl);
    let worstT = 0, worstE = 0, matched = 0; const R = ref.passes[s];
    for (const r of R) { const t = Date.parse(r.rise), m = mine.reduce((b, p) => Math.abs(p.rise - t) < Math.abs(b.rise - t) ? p : b, mine[0]);
      if (Math.abs(m.rise - t) < 300000) { matched++; worstT = Math.max(worstT, Math.abs(m.rise - t) / 1000, Math.abs(m.set - Date.parse(r.set)) / 1000); worstE = Math.max(worstE, Math.abs(m.maxEl - r.maxEl)); } }
    check('ISS', `${s}: ${R.length} passes above 10° over 10 days — matched, start/end time and maximum elevation vs Skyfield`, `${matched}/${R.length} matched · ${worstT.toFixed(1)} s · ${worstE.toFixed(3)}°`, 'all matched · < 60 s · < 2°', matched === R.length && worstT < 60 && worstE < 2);
  }
  const ep = sat.epoch, st = [1, 5, 20].map(d => dataAge(ep, new Date(ep.getTime() + d * 86400000)).status).join(', ');
  check('ISS', 'Orbit-data age warning at 1, 5 and 20 days (spec 3.2: amber after 3 days, hidden after 14)', st, 'fresh, stale, expired', st === 'fresh, stale, expired');
  let bad = false; try { parseTLE(ref.tle.join('\n').replace('9994', '9995')); } catch { bad = true; }
  check('ISS', 'Corrupted orbit data (one digit changed) is rejected by the checksum', bad ? 'rejected' : 'accepted', 'rejected', bad); }

// ---------- Lab Notebook: export, calculator, compare, insights ----------
{ const N = await import('../src/engine/notebook-core.js');
  // CSV: units in the header, values round-trip exactly (10 significant figures)
  const xs = Array.from({ length: 50 }, (_, i) => i * 0.137), g = { title: 'Height vs distance', ylabel: 'y (m)', xlabel: 'x (m)', series: [{ name: 'no drag', x: xs, y: xs.map(x => 20 * x - 4.903325 * x * x) }, { name: 'drag', x: xs.slice(0, 30), y: xs.slice(0, 30).map(x => 18 * x - 6 * x * x) }] };
  const csv = N.toCSV(g, [['parameters', '{"v0":30}']]).trim().split('\n'), head = csv[1];
  let maxRel = 0; csv.slice(2).forEach((row, r) => { const c = row.split(','); if (c[0] !== '') { maxRel = Math.max(maxRel, Math.abs(+c[1] - g.series[0].y[r]) / Math.max(1e-12, Math.abs(g.series[0].y[r]))); } });
  const okHead = head === 'x (no drag) [m],y (no drag) [m],x (drag) [m],y (drag) [m]';
  const one = N.toCSV({ title: 'Distance r (AU)', xlabel: 't (yr)', series: [{ x: [0, 1], y: [1, 1.5] }] }).trim().split('\n')[0];
  check('Export', 'CSV: units in every header cell, unequal series kept in separate columns, values exact to 10 significant figures', `${head} · “${one}” · max relative error ${maxRel.toExponential(1)}`, 'units present · < 1e-9', okHead && one === 't [yr],Distance r [AU]' && maxRel < 1e-9 && csv.length === 2 + 50);
  // calculator
  const v = {}; const r1 = N.calc('v0 = 20', v), r2 = N.calc('R = v0^2*sin(2*pi/4)/g', v), r3 = N.calc('2*pi*sqrt(0.8/g)', v), r4 = N.calc('hbar*c/(qe*1e-9)', v);
  let e1 = '', e2 = ''; try { N.calc('x/0', v); } catch (e) { e1 = e.message; } try { N.calc('1/0', v); } catch (e) { e2 = e.message; }
  const want = [20, 400 / 9.80665, 2 * Math.PI * Math.sqrt(0.8 / 9.80665), 1.054571817e-34 * 299792458 / (1.602176634e-19 * 1e-9)], got = [r1.value, r2.value, r3.value, r4.value];
  const err = Math.max(...got.map((x, i) => Math.abs(x - want[i]) / want[i]));
  check('Notebook', 'Calculator: variables, constants (CODATA 2018), functions; unknown names and division by zero give clear messages', `max relative error ${err.toExponential(1)} · ${e1 ? 'unknown-name message' : 'NO message'} · ${e2 ? 'non-finite message' : 'NO message'}`, '< 1e-12 · both messages', err < 1e-12 && /Define it first/.test(e1) && /not a finite number/.test(e2) && /gas constant/.test(r2.note || ''));
  // compare
  const rows = N.compareRows({ params: { v0: 30, angle: 45, ball: 'cricket' }, result: { range: 91.743 } }, { params: { v0: 30, angle: 63, ball: 'cricket' }, result: { range: 74.222 } }, 'params');
  const ang = rows.find(r => r.key === 'angle'), pr = N.pairGraphs({ graphs: [{ title: 'A' }, { title: 'B' }] }, { graphs: [{ title: 'B' }, { title: 'C' }] });
  check('Compare', 'Parameter table: differences and relative change; graphs paired by title (missing ones shown as missing)', `angle Δ=${ang.diff}, ${(ang.rel * 100).toFixed(0)}% · pairs ${pr.map(p => p.title + ':' + (p.a ? 'A' : '-') + (p.b ? 'B' : '-')).join(' ')}`, 'Δ=18, 40% · A:A- B:AB C:-B', ang.diff === 18 && Math.abs(ang.rel - 0.4) < 1e-12 && rows.find(r => r.key === 'v0').same && pr.map(p => p.title + (p.a ? 1 : 0) + (p.b ? 1 : 0)).join() === 'A10,B11,C01');
  // insights
  const problems = { 'PHY111-01': { course: 'PHY111', topic: 'One-dimensional motion' }, 'PHY111-02': { course: 'PHY111', topic: 'One-dimensional motion' }, 'PHY112-05': { course: 'PHY112', topic: 'Gauss’s law' }, 'MAT281-03': { course: 'MAT281', topic: 'Eigenvalues' } };
  const progress = [{ id: 'PHY111-01', solved: true, attempts: 1, hints: 0 }, { id: 'PHY111-02', solved: true, attempts: 2, hints: 0 }, { id: 'PHY112-05', solved: false, attempts: 3, hints: 2 }, { id: 'MAT281-03', solved: true, attempts: 1, hints: 0, revealed: true }, { id: 'sim:gauss', visits: 4, ts: 1 }, { id: 'sim:kepler', visits: 1, ts: 2 }];
  const I = N.insights({ progress, problems, experiments: [{ sim: 'gauss' }], notes: [{}], simNames: { gauss: 'Gauss’s law', kepler: 'Orbits' } });
  const order = I.revise.map(r => r.course).join(' > ');
  check('Insights', 'Totals from on-device records; revision list puts the weakest topic first and suggests its unsolved problem', `attempted ${I.totals.attempted}, solved ${I.totals.solved}, wrong ${I.totals.wrong}, hints ${I.totals.hints}, revealed ${I.totals.revealed} · revise ${order} · retry ${I.revise[0].retry[0]} · top sim ${I.explored[0].name}`, '4, 2, 4, 2, 1 · PHY112 first', I.totals.attempted === 4 && I.totals.solved === 2 && I.totals.wrong === 4 && I.totals.hints === 2 && I.totals.revealed === 1 && I.revise[0].course === 'PHY112' && I.revise[0].retry[0] === 'PHY112-05' && I.explored[0].id === 'gauss' && I.perSim.gauss === 1);
  const t = N.thin(Array.from({ length: 5001 }, (_, i) => i), Array.from({ length: 5001 }, (_, i) => i * i), 600);
  check('Notebook', 'Stored graph data thinned to at most 600 points per series, first and last points kept', `${t.x.length} points, ends ${t.x[0]} and ${t.x[t.x.length - 1]}`, '600 · 0 and 5000', t.x.length === 600 && t.x[0] === 0 && t.x[599] === 5000);
}

const pass = results.filter(r => r.pass).length;
console.log(`\n${pass}/${results.length} M4 checks passed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.mkdirSync('reports', { recursive: true }); fs.writeFileSync('reports/validation-m4.json', JSON.stringify({ date: new Date().toISOString(), results }, null, 1));
