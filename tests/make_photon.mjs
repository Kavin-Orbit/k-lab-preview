// Runs the automatic solver on every Photon level (spec 4.8 / section 5: every level solvable within its move budget).
import fs from 'fs';
import { LEVELS } from '../src/data/photon-levels.js';
import { solve } from '../src/engine/photon.js';
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null, FILE = process.env.OUT || 'tests/fixtures/photon_solutions.json', out = {};
try { Object.assign(out, JSON.parse(fs.readFileSync(FILE))); } catch (e) { }
for (const L of LEVELS) { if (only && !only.includes(L.id)) continue;
  const t0 = Date.now(), r = solve(L); out[L.id] = r ? { pieces: r.pieces, n: r.pieces.length, budget: Object.values(L.inventory).reduce((a, b) => a + b, 0) } : null;
  console.log(L.id, L.name, r ? `${r.pieces.length} piece(s): ${r.pieces.map(p => `${p.kind}@${p.x},${p.y} ${p.rot}°`).join(' · ')} · ${r.nodes} positions tried` : 'NO SOLUTION', ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
fs.mkdirSync('tests/fixtures', { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(out, null, 1));
