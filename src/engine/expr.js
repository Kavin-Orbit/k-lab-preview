// Safe formula parser (no eval) with exact derivatives by forward-mode automatic differentiation (dual numbers).
// Grammar: expr = term {(+|−) term}; term = unary {(*|/) unary}; unary = [−|+] power; power = atom [^ unary]; atom = number | name | name(args) | (expr)
const FN = {
  sin: d => D(Math.sin(d.v), d.d.map(x => x * Math.cos(d.v))), cos: d => D(Math.cos(d.v), d.d.map(x => -x * Math.sin(d.v))),
  tan: d => { const c = Math.cos(d.v); return D(Math.tan(d.v), d.d.map(x => x / (c * c))); },
  asin: d => D(Math.asin(d.v), d.d.map(x => x / Math.sqrt(1 - d.v * d.v))), acos: d => D(Math.acos(d.v), d.d.map(x => -x / Math.sqrt(1 - d.v * d.v))),
  atan: d => D(Math.atan(d.v), d.d.map(x => x / (1 + d.v * d.v))), exp: d => { const e = Math.exp(d.v); return D(e, d.d.map(x => x * e)); },
  ln: d => D(Math.log(d.v), d.d.map(x => x / d.v)), log: d => D(Math.log10(d.v), d.d.map(x => x / (d.v * Math.LN10))),
  sqrt: d => { const s = Math.sqrt(d.v); return D(s, d.d.map(x => x / (2 * s))); }, abs: d => D(Math.abs(d.v), d.d.map(x => x * Math.sign(d.v))),
  sinh: d => D(Math.sinh(d.v), d.d.map(x => x * Math.cosh(d.v))), cosh: d => D(Math.cosh(d.v), d.d.map(x => x * Math.sinh(d.v)))
};
FN.log10 = FN.log;
const CONST = { pi: Math.PI, e: Math.E };
function D(v, d) { return { v, d }; }
const add = (a, b) => D(a.v + b.v, a.d.map((x, i) => x + b.d[i])), sub = (a, b) => D(a.v - b.v, a.d.map((x, i) => x - b.d[i]));
const mul = (a, b) => D(a.v * b.v, a.d.map((x, i) => x * b.v + a.v * b.d[i])), div = (a, b) => D(a.v / b.v, a.d.map((x, i) => (x * b.v - a.v * b.d[i]) / (b.v * b.v)));
function pow(a, b) {
  const v = Math.pow(a.v, b.v), constExp = b.d.every(x => x === 0);
  if (constExp) return D(v, a.d.map(x => x * b.v * Math.pow(a.v, b.v - 1)));
  return D(v, a.d.map((x, i) => v * (b.d[i] * Math.log(a.v) + b.v * x / a.v)));
}
function tokenize(s) {
  const t = [], re = /\s*(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z_0-9]*|\*\*|[-+*/^(),×·−])/y; let m, i = 0;
  while (i < s.length) { re.lastIndex = i; m = re.exec(s); if (!m) { if (/\s/.test(s.slice(i))) break; throw new Error(`Unexpected “${s[i]}”`); } i = re.lastIndex; let k = m[1]; if (k === '**') k = '^'; if (k === '×' || k === '·') k = '*'; if (k === '−') k = '-'; t.push(k); }
  return t;
}
/** Compile a formula into an AST. Variable names are returned in `vars` (constants pi and e excluded). */
export function parse(src) {
  const tk = tokenize(src); let p = 0; const vars = new Set();
  const peek = () => tk[p], eat = x => { if (tk[p] !== x) throw new Error(`Expected “${x}”`); p++; };
  function expr() { let n = term(); while (peek() === '+' || peek() === '-') { const o = tk[p++]; n = [o, n, term()]; } return n; }
  function term() { let n = unary(); while (peek() === '*' || peek() === '/' || (peek() && /^[A-Za-z_(\d.]/.test(peek()))) { const o = (peek() === '*' || peek() === '/') ? tk[p++] : '*'; n = [o, n, unary()]; } return n; }
  function unary() { if (peek() === '-') { p++; return ['neg', unary()]; } if (peek() === '+') { p++; return unary(); } return power(); }
  function power() { const b = atom(); if (peek() === '^') { p++; return ['^', b, unary()]; } return b; }
  function atom() {
    const x = tk[p++]; if (x === undefined) throw new Error('Formula ends too early');
    if (x === '(') { const n = expr(); eat(')'); return n; }
    if (/^[\d.]/.test(x)) return ['num', parseFloat(x)];
    if (/^[A-Za-z_]/.test(x)) {
      if (peek() === '(' && FN[x]) { p++; const a = expr(); eat(')'); return ['fn', x, a]; }
      if (FN[x]) throw new Error(`${x} needs brackets, e.g. ${x}(x)`);
      if (x in CONST) return ['num', CONST[x]];
      vars.add(x); return ['var', x];
    }
    throw new Error(`Unexpected “${x}”`);
  }
  const ast = expr(); if (p < tk.length) throw new Error(`Unexpected “${tk[p]}”`);
  return { ast, vars: [...vars] };
}
/** Evaluate with derivatives with respect to `wrt` (array of variable names). Returns {value, grad}. */
export function evalGrad(compiled, values, wrt = compiled.vars) {
  const idx = Object.fromEntries(wrt.map((v, i) => [v, i])), z = () => wrt.map(() => 0);
  const ev = n => {
    switch (n[0]) {
      case 'num': return D(n[1], z());
      case 'var': { if (!(n[1] in values)) throw new Error(`No value for ${n[1]}`); const d = z(); if (n[1] in idx) d[idx[n[1]]] = 1; return D(+values[n[1]], d); }
      case 'neg': { const a = ev(n[1]); return D(-a.v, a.d.map(x => -x)); }
      case 'fn': return FN[n[1]](ev(n[2]));
      case '+': return add(ev(n[1]), ev(n[2])); case '-': return sub(ev(n[1]), ev(n[2]));
      case '*': return mul(ev(n[1]), ev(n[2])); case '/': return div(ev(n[1]), ev(n[2])); case '^': return pow(ev(n[1]), ev(n[2]));
    }
  };
  const r = ev(compiled.ast); return { value: r.v, grad: r.d };
}
export const evaluate = (compiled, values) => evalGrad(compiled, values, []).value;
/** Compile to a plain fast function of the given variables (closures over the AST; no eval). Unknown names throw. */
export function compileFn(src, names) {
  const { ast, vars } = parse(src), bad = vars.filter(v => !names.includes(v)); if (bad.length) throw new Error(`Unknown name: ${bad.join(', ')} (use ${names.join(', ')})`);
  const M = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, exp: Math.exp, ln: Math.log, log: Math.log10, log10: Math.log10, sqrt: Math.sqrt, abs: Math.abs, sinh: Math.sinh, cosh: Math.cosh };
  const idx = Object.fromEntries(names.map((n, i) => [n, i]));
  const c = n => { switch (n[0]) {
    case 'num': { const v = n[1]; return () => v; } case 'var': { const i = idx[n[1]]; return a => a[i]; }
    case 'neg': { const f = c(n[1]); return a => -f(a); } case 'fn': { const g = M[n[1]], f = c(n[2]); return a => g(f(a)); }
    case '+': { const f = c(n[1]), g = c(n[2]); return a => f(a) + g(a); } case '-': { const f = c(n[1]), g = c(n[2]); return a => f(a) - g(a); }
    case '*': { const f = c(n[1]), g = c(n[2]); return a => f(a) * g(a); } case '/': { const f = c(n[1]), g = c(n[2]); return a => f(a) / g(a); }
    case '^': { const f = c(n[1]), g = c(n[2]); return a => Math.pow(f(a), g(a)); } } };
  const fn = c(ast); return (...a) => fn(a);
}
