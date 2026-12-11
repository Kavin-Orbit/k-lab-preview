// Answer checking for problem sets (no DOM): shared by the app and the automated tests.
import { parse, evaluate } from './expr.js';
/** Check a typed answer against reference numbers. Accepts arithmetic (e.g. 2*sqrt(5), pi/2, e^2). Tolerance 0.5% (relative). */
export function checkAnswer(text, ref) {
  const parts = String(text).split(/[,;]/).map(s => s.trim()).filter(Boolean); if (parts.length !== ref.length) return { ok: false, msg: `Expected ${ref.length} number${ref.length > 1 ? 's' : ''} separated by commas.` };
  const vals = []; for (const p of parts) { try { const c = parse(p.replace(/×/g, '*')); if (c.vars.length) return { ok: false, msg: `“${c.vars[0]}” is not a number. Use pi, e, sqrt( ), ln( ) and numbers only.` }; vals.push(evaluate(c, {})); } catch (e) { return { ok: false, msg: 'Could not read “' + p + '”: ' + e.message }; } }
  const ok = vals.every((v, i) => ref[i] === 0 ? Math.abs(v) <= 1e-6 : Math.abs(v - ref[i]) <= 0.005 * Math.abs(ref[i])); return { ok, vals };
}
