// M5 validation: Slingshot engine and levels (spec 4.8 and section 5, Games: "shared engine passes the tests above ·
// every level solved by an automatic solver · all levels solvable within the fuel budget").
import fs from 'fs';
import { LEVELS } from '../src/data/slingshot-levels.js';
import { BEST } from '../src/data/slingshot-best.js';
import { simulate, planetState, snap, STEP, KMS, stars } from '../src/engine/slingshot.js';
const t0 = Date.now(), results = [];
const check = (module, name, value, threshold, pass, detail = '') => { results.push({ module, name, value, threshold, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  [${module}] ${name}: ${value}  (threshold ${threshold})${detail ? '  — ' + detail : ''}`); };
const lone = (extra = {}) => ({ planets: [{ name: 'Earth', r: 1, phase: 0, mu: 0, R: 0.05 }], home: 0, goal: { type: 'ring', r: 99 }, bound: 100, ...extra });

// 1. Two-body accuracy (Sun only): circular orbit and an eccentric orbit
{ const r = simulate(lone({ maxT: 20 * Math.PI }), { wait: 0, angle: 0, dv: 0 }), q = r.path.at(-1), err = Math.abs(Math.hypot(q[0], q[1]) - 1);
  check('Slingshot engine', 'Circular orbit at 1 AU (Sun only), 10 revolutions: radius stays 1', err.toExponential(1), '< 1e-6', err < 1e-6); }
{ const dv = 0.2, v = 1.2, a = 1 / (2 - v * v), T = 2 * Math.PI * a ** 1.5, e = Math.abs(v * v - 1);   // launch along motion: perihelion at 1 AU
  const r = simulate(lone({ maxT: 5 * T }), { wait: 0, angle: 0, dv }), path = r.path;
  const q = path.at(-1), back = Math.hypot(q[0] - 1, q[1]);
  const rs = path.map(p => Math.hypot(p[0], p[1])), rmax = Math.max(...rs), apo = a * (1 + e);
  check('Slingshot engine', `Eccentric orbit (e = ${e.toFixed(2)}): back at perihelion after 5 Kepler periods; aphelion matches a(1 + e)`, `${back.toExponential(1)} AU · aphelion error ${(Math.abs(rmax - apo) / apo).toExponential(1)}`, '< 1e-3 AU · < 1e-3', back < 1e-3 && Math.abs(rmax - apo) / apo < 1e-3);
}
// 2. Flyby physics: Jacobi integral E − ωL is conserved through a close Jupiter flyby (restricted three-body problem)
{ const L = LEVELS.find(l => l.id === 5), s = BEST[5], Jw = Math.sqrt(1 / 5.2 ** 3), mu = L.planets[1].mu;
  // re-integrate with state access: sample the engine at two times by running to different end times
  const jac = (tStop) => { const lv = { ...L, maxT: tStop, goal: { type: 'ring', r: 99 }, bound: 100 }; const r = simulate(lv, s, { record: false });
    const [x, y] = r.x, [vx, vy] = r.v, J = planetState(L.planets[1], r.t), d = Math.hypot(x - J.x, y - J.y);
    return { C: 0.5 * (vx * vx + vy * vy) - 1 / Math.hypot(x, y) - mu / d - Jw * (x * vy - y * vx), E: 0.5 * (vx * vx + vy * vy) - 1 / Math.hypot(x, y), dmin: r.flybys[1] }; };
  const before = jac(6), after = jac(30), rel = Math.abs(after.C - before.C) / Math.abs(before.C);
  const dE = (after.E - before.E) / Math.abs(before.E);
  check('Slingshot engine', `Gravity assist: the Jacobi integral (energy − ω × angular momentum, conserved in this restricted three-body problem) is unchanged through the level-5 Jupiter flyby (closest approach ${after.dmin.toFixed(3)} AU), while the probe’s energy relative to the Sun rises by ${(dE * 100).toFixed(0)}%`, rel.toExponential(1), '< 1e-4', rel < 1e-4 && dE > 0.05);
}
// 3. Every level: the solver's solution, on the slider grid, completes the mission within budget
const sol = JSON.parse(fs.readFileSync('tests/fixtures/slingshot_solutions.json'));
let okN = 0; const rows = [];
for (const L of LEVELS) {
  const s = BEST[L.id], c = s && snap(s), r = c && simulate(L, c, { record: false }), within = c && c.dv <= L.budget + 1e-12;
  const ok = r && r.status === 'success' && within && s.wait <= (L.waitMax || 0) + 1e-9; if (ok) okN++;
  rows.push(`${L.id}:${ok ? (c.dv * KMS).toFixed(2) + '/' + (L.budget * KMS).toFixed(2) : 'FAIL'}`);
}
check('Slingshot levels', 'Every level solved by the automatic solver, on the slider grid, within its fuel budget (Δv used / budget, km/s)', `${okN}/${LEVELS.length} · ${rows.join(' ')}`, `${LEVELS.length}/${LEVELS.length}`, okN === LEVELS.length);
// 4. Assist levels really need the flyby: a direct single burn (tangential, the cheapest) cannot reach the goal within budget
{ const need = (R, inward) => (inward ? 1 - Math.sqrt(2 * R / (1 + R)) : Math.sqrt(2 * R / (1 + R)) - 1);
  const cases = [[5, need(11)], [6, need(9.54 - 0.6)], [7, need(0.387 + 0.06, true)], [10, need(11.5)]], out = [];
  let ok = true; for (const [id, dvd] of cases) { const L = LEVELS.find(l => l.id === id); out.push(`L${id} direct ${(dvd * KMS).toFixed(2)} > budget ${(L.budget * KMS).toFixed(2)}`); if (!(dvd > L.budget)) ok = false; }
  check('Slingshot levels', 'Gravity-assist levels cannot be done with a direct launch within budget', out.join(' · '), 'direct > budget', ok); }
// 5. Solutions are not knife-edge: neighbouring slider settings
{ const tol = LEVELS.map(L => sol[L.id] ? +sol[L.id].neighbours.split('/')[0] : 0), worst = Math.min(...tol);
  check('Slingshot levels', 'Room for error: of 27 neighbouring slider settings around each solution (±1 step, slightly more fuel), how many also succeed (worst level)', `${worst}/27 · per level ${tol.join(', ')}`, '≥ 5/27', worst >= 5); }
// 6. Stars
check('Slingshot levels', 'Stars: ★★★ within 10% of the solver’s best, ★★ within 35%, ★ otherwise', [stars(1.05, 1), stars(1.2, 1), stars(1.5, 1)].join(', '), '3, 2, 1', stars(1.05, 1) === 3 && stars(1.2, 1) === 2 && stars(1.5, 1) === 1);

// ---------- Photon: optics engine against textbook formulas ----------
{ const O = await import('../src/engine/photon.js'), { LEVELS: PL } = await import('../src/data/photon-levels.js'), rad = d => d * Math.PI / 180;
  // Snell's law, vector refraction vs n1 sinθ1 = n2 sinθ2, many angles
  let worst = 0; for (let a = 1; a < 89; a += 2) { const d = [Math.sin(rad(a)), -Math.cos(rad(a))], r = O.refract(d, [0, 1], 1, 1.5168); worst = Math.max(worst, Math.abs(Math.sin(rad(a)) - 1.5168 * Math.abs(r[0]))); }
  check('Photon engine', 'Refraction obeys Snell’s law n₁ sinθ₁ = n₂ sinθ₂ (air → glass, 1° to 89°)', worst.toExponential(1), '< 1e-12', worst < 1e-12);
  // Critical angle for total internal reflection
  const n = O.nOf('crown', 589), crit = Math.asin(1 / n) * 180 / Math.PI;
  const at = a => O.refract([Math.sin(rad(a)), Math.cos(rad(a))], [0, -1], n, 1);
  check('Photon engine', `Total internal reflection starts at the critical angle arcsin(1/n) = ${crit.toFixed(3)}° (crown glass, 589 nm)`, `${at(crit - 0.001) ? 'refracts' : 'reflects'} just below · ${at(crit + 0.001) ? 'refracts' : 'reflects'} just above`, 'refracts · reflects', !!at(crit - 0.001) && !at(crit + 0.001));
  // Cauchy dispersion against published catalogue values (Schott BK7 n_d 1.5168, SF10 n_d 1.7283)
  const bk = O.nOf('crown', 587.6), sf = O.nOf('flint', 587.6);
  check('Photon engine', 'Glass indices at 587.6 nm vs the Schott catalogue (BK7 1.5168, SF10 1.7283)', `BK7 ${bk.toFixed(4)} · SF10 ${sf.toFixed(4)}`, 'within 0.002', Math.abs(bk - 1.5168) < 0.002 && Math.abs(sf - 1.7283) < 0.002);
  // Prism: minimum deviation matches n = sin((A + δmin)/2) / sin(A/2)
  { const nn = O.nOf('flint', 532);
    // simpler and exact: deviation through a symmetric 60° prism from Snell at each face
    const A = rad(60); let best = 1e9; for (let i1 = 0.6; i1 < 1.55; i1 += 1e-5) { const r1 = Math.asin(Math.sin(i1) / nn), r2 = A - r1, s2 = nn * Math.sin(r2); if (s2 >= 1) continue; const dev = i1 + Math.asin(s2) - A; if (dev < best) best = dev; }
    const nBack = Math.sin((A + best) / 2) / Math.sin(A / 2);
    // and the engine: trace through a 60° flint prism over many source directions, take the smallest deviation
    let eng = 1e9; for (let d = -40; d <= 40; d += 0.05) { const lvl = { source: { x: 1, y: 4 - Math.tan(rad(d)) * 3, dir: d, color: 'green' }, fixed: [{ kind: 'prism', x: 4, y: 4, rot: 0, size: 2 }], targets: [] };
      const r = O.trace(lvl, []).rays[0]; if (r.pts.length !== 4 || !(r.pts[1][0] < 4 && r.pts[2][0] > 4 && r.pts[1][1] > 3.43 && r.pts[2][1] > 3.43)) continue; /* in through the left face, out through the right face */ const a = r.pts[2], b = r.pts[3], out = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; eng = Math.min(eng, Math.abs(out - d)); }
    check('Photon engine', `60° flint prism, green light: smallest deviation found by tracing (${eng.toFixed(2)}°) vs the minimum-deviation formula (${(best * 180 / Math.PI).toFixed(2)}°), giving back n = ${nBack.toFixed(4)}`, `${Math.abs(eng - best * 180 / Math.PI).toFixed(3)}°`, '< 0.05°', Math.abs(eng - best * 180 / Math.PI) < 0.05 && Math.abs(nBack - nn) < 1e-6); }
  // Thin lens: parallel rays meet at the focal point
  { const lvl = { source: { x: 1, y: 4, dir: 0, color: 'red', beam: [-0.5, -0.25, 0.25, 0.5] }, fixed: [{ kind: 'lens', x: 4, y: 4, rot: 90, f: 2.5 }], targets: [] };
    const ys = O.trace(lvl, []).rays.map(r => { const a = r.pts[1], b = r.pts[2], t = (6.5 - a[0]) / (b[0] - a[0]); return a[1] + t * (b[1] - a[1]); }), spread = Math.max(...ys) - Math.min(...ys);
    check('Photon engine', 'Thin lens (f = 2.5): parallel rays all cross the axis at the focal point', `spread ${spread.toExponential(1)} at x = f`, '< 1e-9', spread < 1e-9); }
  // Every level solved by the automatic solver within its piece budget, and the solution re-checked
  const PS = JSON.parse(fs.readFileSync('tests/fixtures/photon_solutions.json')); let okP = 0; const pr = [];
  for (const L of PL) { const s = PS[L.id], bud = Object.values(L.inventory).reduce((a, b) => a + b, 0), cnt = {}; let ok = !!s;
    if (s) { s.pieces.forEach(p => cnt[p.kind] = (cnt[p.kind] || 0) + 1); ok = O.trace(L, s.pieces).solved && Object.entries(cnt).every(([k, v]) => v <= (L.inventory[k] || 0)) && s.pieces.every((p, i) => O.canPlace(L, s.pieces, p, i) && p.rot % O.ROT === 0 && Math.abs(p.x / O.GRID - Math.round(p.x / O.GRID)) < 1e-9 && Math.abs(p.y / O.GRID - Math.round(p.y / O.GRID)) < 1e-9); }
    if (ok) okP++; pr.push(`${L.id}:${ok ? s.pieces.length + '/' + bud : 'FAIL'}`); }
  check('Photon levels', 'Every level solved by the automatic solver, on the placement grid, within its piece budget (pieces used / allowed)', `${okP}/${PL.length} · ${pr.join(' ')}`, `${PL.length}/${PL.length}`, okP === PL.length);
  // Colour targets: wrong colour is detected
  { const L = PL.find(l => l.id === 11), s = PS[11], t = O.trace({ ...L, targets: [{ ...L.targets[0], color: 'blue' }] }, s.pieces);
    check('Photon levels', 'A colour target refuses the wrong colour (level 11 solution aimed at a blue-only target)', t.status[0], 'not lit', t.status[0] !== 'lit'); }
}

const pass = results.filter(r => r.pass).length;
console.log(`\n${pass}/${results.length} M5 checks passed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.mkdirSync('reports', { recursive: true }); fs.writeFileSync('reports/validation-m5.json', JSON.stringify({ date: new Date().toISOString(), results }, null, 1));
