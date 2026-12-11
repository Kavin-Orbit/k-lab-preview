// Lab Notebook logic with no screen code, so the automated tests can check it: graph capture format, CSV export,
// the notebook calculator, experiment comparison and the on-device Insights summary.
import { parse, evaluate } from './expr.js';

/** Keep at most n points per series (evenly spaced, always including the last point). */
export function thin(xs, ys, n = 600) {
  if (xs.length <= n) return { x: Array.from(xs), y: Array.from(ys) };
  const x = [], y = [], step = (xs.length - 1) / (n - 1);
  for (let i = 0; i < n; i++) { const j = Math.round(i * step); x.push(xs[j]); y.push(ys[j]); }
  return { x, y };
}

/** Split "Distance r (AU)" into { name: "Distance r", unit: "AU" }. A label without brackets has no unit. */
export function splitUnit(label) {
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(String(label || '').trim());
  return m ? { name: m[1].trim(), unit: m[2].trim() } : { name: String(label || '').trim(), unit: '' };
}

const q = v => { const s = String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const num = v => (Number.isFinite(v) ? (Math.abs(v) !== 0 && (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6) ? v.toExponential(8) : +v.toPrecision(10)) : '');

/**
 * One graph to CSV. Header cells carry units in square brackets, e.g. "t [yr]", "Distance r [AU]".
 * Series that share the same x values become extra columns; otherwise each series gets its own x and y columns.
 */
export function toCSV(graph, meta = []) {
  const xl = splitUnit(graph.xlabel || 'x'), yl = splitUnit(graph.ylabel || graph.title || 'y');
  const head = (l, extra = '') => q(l.name + extra + (l.unit ? ` [${l.unit}]` : ''));
  const S = graph.series || [];
  const same = S.length > 1 && S.every(s => s.x.length === S[0].x.length && s.x.every((v, i) => v === S[0].x[i]));
  const lines = meta.map(([k, v]) => '# ' + k + ': ' + v);
  if (S.length === 1 || same) {
    lines.push([head(xl), ...S.map((s, i) => head(yl, S.length > 1 ? ` (${s.name || 'series ' + (i + 1)})` : ''))].join(','));
    for (let r = 0; r < S[0].x.length; r++) lines.push([num(S[0].x[r]), ...S.map(s => num(s.y[r]))].join(','));
  } else {
    lines.push(S.map((s, i) => { const n = ` (${s.name || 'series ' + (i + 1)})`; return head(xl, n) + ',' + head(yl, n); }).join(','));
    const rows = Math.max(0, ...S.map(s => s.x.length));
    for (let r = 0; r < rows; r++) lines.push(S.map(s => (r < s.x.length ? num(s.x[r]) + ',' + num(s.y[r]) : ',')).join(','));
  }
  return lines.join('\n') + '\n';
}

/** File-name-safe slug. */
export const slug = s => String(s || 'graph').toLowerCase().replace(/\[.*?\]|\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'graph';

// ---------- calculator ----------
/** CODATA 2018 exact or recommended values, SI units. Names avoid clashing with e (Euler's number). */
export const PHYS = {
  c: [299792458, 'm/s', 'speed of light'], G: [6.67430e-11, 'N m²/kg²', 'gravitational constant'], h: [6.62607015e-34, 'J s', 'Planck constant'],
  hbar: [1.054571817e-34, 'J s', 'reduced Planck constant'], kB: [1.380649e-23, 'J/K', 'Boltzmann constant'], NA: [6.02214076e23, '1/mol', 'Avogadro constant'],
  qe: [1.602176634e-19, 'C', 'elementary charge'], me: [9.1093837015e-31, 'kg', 'electron mass'], mp: [1.67262192369e-27, 'kg', 'proton mass'],
  eps0: [8.8541878128e-12, 'F/m', 'vacuum permittivity'], mu0: [1.25663706212e-6, 'N/A²', 'vacuum permeability'], g: [9.80665, 'm/s²', 'standard gravity'],
  R: [8.314462618, 'J/(mol K)', 'gas constant'], sigma: [5.670374419e-8, 'W/(m² K⁴)', 'Stefan–Boltzmann constant'], AU: [1.495978707e11, 'm', 'astronomical unit'],
  ly: [9.4607304725808e15, 'm', 'light year'], Msun: [1.98847e30, 'kg', 'solar mass'], Mearth: [5.9722e24, 'kg', 'Earth mass'], Rearth: [6.3781e6, 'm', 'Earth equatorial radius'],
  eV: [1.602176634e-19, 'J', 'electronvolt']
};

/**
 * Evaluate one calculator line. "name = expression" stores a variable in vars; "ans" is the last result.
 * Angles are in radians. Returns { value, name } or throws with a readable message.
 */
export function calc(line, vars = {}) {
  let src = String(line).trim(), name = null;
  const m = /^([A-Za-z_][A-Za-z_0-9]*)\s*=(?!=)\s*(.+)$/.exec(src);
  if (m) { name = m[1]; src = m[2]; if (name === 'pi' || name === 'e' || name === 'ans') throw new Error(`“${name}” is reserved; choose another name`); }
  if (!src) throw new Error('Type a calculation, e.g. 2*pi*sqrt(1/g)');
  const ast = parse(src), values = {};
  for (const v of ast.vars) {
    if (v in vars) values[v] = vars[v]; else if (PHYS[v]) values[v] = PHYS[v][0];
    else throw new Error(`Unknown name “${v}”. Define it first, e.g. ${v} = 2.5`);
  }
  const value = evaluate(ast, values);
  if (!Number.isFinite(value)) throw new Error('The result is not a finite number (check for division by zero or a negative square root)');
  vars.ans = value; if (name) vars[name] = value;
  const note = name && PHYS[name] ? `${name} now means your value, not the ${PHYS[name][2]}` : null;
  return { value, name, note, text: name ? (/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(src.trim()) ? `${name} = ${src.trim()}` : `${name} = ${src.trim()} = ${fmt(value, 6)}`) : `${src.trim()} = ${fmt(value, 6)}` };
}

/** Display a number with up to `d` significant figures, switching to ×10ⁿ for very large or small values. */
export function fmt(v, d = 6) {
  if (!Number.isFinite(v)) return String(v);
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e6) return String(+v.toPrecision(d));
  const [m, ex] = v.toExponential(d - 1).split('e');
  return `${+m} × 10^${+ex}`;
}

// ---------- compare ----------
const flat = (o, pre = '') => Object.entries(o || {}).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, pre + k + '.') : (Array.isArray(v) ? [] : [[pre + k, v]])));
/** Rows { key, a, b, diff, rel } for every parameter and result present in either experiment. */
export function compareRows(A, B, part) {
  const a = Object.fromEntries(flat(A && A[part])), b = Object.fromEntries(flat(B && B[part]));
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return keys.map(key => {
    const x = a[key], y = b[key], both = typeof x === 'number' && typeof y === 'number';
    return { key, a: x, b: y, same: x === y, diff: both ? y - x : null, rel: both && x !== 0 ? (y - x) / Math.abs(x) : null };
  });
}

/** Pair graphs of two experiments by title so they can be overlaid. */
export function pairGraphs(A, B) {
  const ga = (A && A.graphs) || [], gb = (B && B.graphs) || [];
  return ga.map(g => ({ title: g.title, xlabel: g.xlabel, a: g, b: gb.find(h => h.title === g.title) || null }))
    .concat(gb.filter(h => !ga.some(g => g.title === h.title)).map(h => ({ title: h.title, xlabel: h.xlabel, a: null, b: h })));
}

// ---------- insights ----------
/**
 * On-device learning summary.
 * progress: records from the 'progress' store (problem records have ids like "PHY111-07"; simulation visits are "sim:<id>").
 * problems: { [id]: { course, topic, title } }. Everything stays on the device.
 */
export function insights({ progress = [], problems = {}, experiments = [], notes = [], simNames = {} }) {
  const probs = progress.filter(p => problems[p.id]), sims = progress.filter(p => String(p.id).startsWith('sim:'));
  const attempted = probs.filter(p => p.attempts > 0 || p.solved || p.revealed);
  const solved = attempted.filter(p => p.solved && !p.revealed), revealed = attempted.filter(p => p.revealed);
  const byTopic = {};
  for (const p of attempted) {
    const P = problems[p.id], k = P.course + ' · ' + P.topic, t = byTopic[k] || (byTopic[k] = { course: P.course, topic: P.topic, attempted: 0, solved: 0, wrong: 0, hints: 0, revealed: 0, ids: [] });
    t.attempted++; t.ids.push(p.id);
    if (p.solved && !p.revealed) t.solved++;
    if (p.revealed) t.revealed++;
    t.wrong += Math.max(0, (p.attempts || 0) - (p.solved ? 1 : 0)); t.hints += p.hints || 0;
  }
  const topics = Object.values(byTopic).map(t => ({ ...t, struggle: t.wrong + t.hints * 0.5 + t.revealed * 2 + (t.attempted - t.solved) }))
    .sort((a, b) => b.struggle - a.struggle || a.topic.localeCompare(b.topic));
  // Revision: topics with wrong answers, hints or revealed solutions, worst first; within each, the problems still unsolved first.
  const revise = topics.filter(t => t.struggle > 0).slice(0, 5).map(t => {
    const items = t.ids.map(id => ({ id, rec: probs.find(p => p.id === id) })).sort((x, y) => (x.rec.solved && !x.rec.revealed) - (y.rec.solved && !y.rec.revealed) || (y.rec.attempts || 0) - (x.rec.attempts || 0));
    const why = []; if (t.wrong) why.push(`${t.wrong} wrong answer${t.wrong > 1 ? 's' : ''}`); if (t.hints) why.push(`${t.hints} hint${t.hints > 1 ? 's' : ''}`); if (t.revealed) why.push(`${t.revealed} solution${t.revealed > 1 ? 's' : ''} revealed`); if (t.attempted - t.solved - t.revealed > 0) why.push(`${t.attempted - t.solved - t.revealed} not yet solved`);
    return { course: t.course, topic: t.topic, why: why.join(', '), retry: items.slice(0, 3).map(i => i.id) };
  });
  const explored = sims.map(s => ({ id: s.id.slice(4), name: simNames[s.id.slice(4)] || s.id.slice(4), visits: s.visits || 1, last: s.ts || 0 })).sort((a, b) => b.visits - a.visits);
  const perSim = {}; for (const e of experiments) perSim[e.sim] = (perSim[e.sim] || 0) + 1;
  return {
    totals: { attempted: attempted.length, solved: solved.length, revealed: revealed.length, hints: attempted.reduce((s, p) => s + (p.hints || 0), 0), wrong: attempted.reduce((s, p) => s + Math.max(0, (p.attempts || 0) - (p.solved ? 1 : 0)), 0), experiments: experiments.length, notes: notes.length, simsExplored: explored.length },
    topics, revise, explored, perSim
  };
}
