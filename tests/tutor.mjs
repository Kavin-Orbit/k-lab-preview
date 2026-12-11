// Tutor request builder tests (spec 4.9): provider-independent, deterministic, faithful content.
import { buildRequest, MODES } from '../src/tutor.js';
import fs from 'fs';
const R = []; const check = (n, ok, d = '') => { R.push({ module: 'AI tutor', name: n, pass: ok, value: d }); console.log(`${ok ? 'PASS' : 'FAIL'}  [AI tutor] ${n}${d ? ' — ' + d : ''}`); };
const args = { mode: 'socratic', course: 'PHY111', topic: 'Kepler orbits', context: [['Eccentricity e', '0.4198'], ['Integrator', 'velocity Verlet']], question: 'Why is T²/a³ the same for every orbit? ∮ θ₁ ½mv² ✓' };
const a = buildRequest(args), b = buildRequest(args);
check('Same input gives identical text (deterministic)', a === b);
check('Socratic mode forbids giving the final answer', a.includes('Do NOT give me the final answer'));
check('Every mode has its own rule text', Object.keys(MODES).every(k => buildRequest({ ...args, mode: k }).includes(MODES[k].rule)));
check('Course, topic and all context lines included', ['PHY111', 'Kepler orbits', 'Eccentricity e: 0.4198', 'Integrator: velocity Verlet'].every(s => a.includes(s)));
check('Unicode and maths symbols preserved exactly', a.includes('∮ θ₁ ½mv² ✓'));
check('Empty question handled with a prompt to ask', buildRequest({ ...args, question: '' }).includes('Start by asking me'));
check('No personal data beyond what is shown (no name, no device data)', !/Kavin|Jaywant|userAgent|localStorage/.test(a));
const long = buildRequest({ ...args, question: 'x'.repeat(9000) });
check('Long request (>6,000 encoded chars) still builds intact for copy fallback', long.length > 9000 && long.endsWith('x'));
fs.mkdirSync('reports', { recursive: true }); fs.writeFileSync('reports/tutor.json', JSON.stringify(R, null, 1));
console.log(`\n${R.filter(r => r.pass).length}/${R.length} tutor checks passed`); process.exit(R.every(r => r.pass) ? 0 : 1);
