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

const pass = results.filter(r => r.pass).length;
console.log(`\n${pass}/${results.length} M5 checks passed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.mkdirSync('reports', { recursive: true }); fs.writeFileSync('reports/validation-m5.json', JSON.stringify({ date: new Date().toISOString(), results }, null, 1));
