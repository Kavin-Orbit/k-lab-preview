// Runs the automatic solver on every Slingshot level and records the best solution (spec 4.8 / section 5: every level solvable).
import fs from 'fs';
import { LEVELS } from '../src/data/slingshot-levels.js';
import { solve, simulate, KMS, DAYS, STEP, snap } from '../src/engine/slingshot.js';
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null, out = {}, FILE = process.env.OUT || 'tests/fixtures/slingshot_solutions.json';
try { Object.assign(out, JSON.parse(fs.readFileSync(FILE))); } catch (e) { }
for (const L of LEVELS) {
  if (only && !only.includes(L.id)) continue;
  const t0 = Date.now(), b = solve(L, { dw: +(process.env.DW || 0.25), da: +(process.env.DA || 5), ndv: +(process.env.NDV || 20) });
  let tol = null;
  if (b) { let ok = 0, n = 0; for (const dw of [-1, 0, 1]) for (const da of [-1, 0, 1]) for (const dd of [0, 1, 2]) { n++; if (simulate(L, snap({ wait: Math.max(0, b.wait + dw * STEP.wait), angle: b.angle + da * STEP.angle, dv: b.dv + dd * STEP.dv }), { record: false }).status === 'success') ok++; } tol = ok + '/' + n; }
  out[L.id] = b ? { wait: b.wait, angle: b.angle, dv: b.dv, waitDays: Math.round(b.wait * DAYS), dvKms: +(b.dv * KMS).toFixed(2), budgetKms: +(L.budget * KMS).toFixed(2), neighbours: tol } : null;
  console.log(L.id, L.name, b ? `dv ${(b.dv * KMS).toFixed(2)} km/s of ${(L.budget * KMS).toFixed(2)} · wait ${Math.round(b.wait * DAYS)} d · angle ${b.angle}° · neighbours ok ${tol}` : 'NO SOLUTION', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
fs.mkdirSync('tests/fixtures', { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(out, null, 1));
