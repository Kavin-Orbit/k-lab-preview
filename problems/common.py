# Shared helpers for K-Lab problem banks. Each problem's stated answer is checked against an independent SymPy computation.
import json, sympy as sp
from sympy import *
x, y, z, t, r, th, ph, s, k, w = symbols('x y z t r theta phi s k omega', real=True)
X = Function('X'); Y = Function('Y')
def app_value(ans):
    """Parse an answer written in the app's syntax (^ for power, pi, sqrt, e, ln) into numbers (tuple allowed)."""
    out = []
    for part in ans.split(','):
        e = sympify(part.replace('^', '**').replace('ln(', 'log('), locals={'e': E, 'pi': pi})
        out.append(complex(N(e, 30)))
    return out
def verify(problems, outfile):
    bad = 0
    for p in problems:
        got = p['check']() if callable(p['check']) else eval(p['check'])
        got = list(got) if isinstance(got, (tuple, list)) else [got]
        if p.get('si') is not None:   # dimensional check: convert to the stated unit; anything left over is a unit error
            from sympy.physics.units import convert_to, Quantity
            conv = []
            for g in got:
                from sympy.physics.units import meter, kilogram, second, ampere, kelvin
                v = simplify(convert_to(expand(convert_to(g, [meter, kilogram, second, ampere, kelvin])), p['si']) / p['si'])
                if v.atoms(Quantity): print('UNIT ERROR', p['id'], v); v = nan
                conv.append(v)
            got = conv
        got = [complex(N(v, 30)) for v in got]; want = app_value(p['answer'])
        tol = p.get('tol', 1e-9)
        ok = len(got) == len(want) and all(abs(a - b) <= (tol * abs(a) if abs(a) > 0 else tol) for a, b in zip(got, want))
        p['verified'] = bool(ok); p['reference'] = [float(v.real) for v in got]
        if not ok: bad += 1; print('MISMATCH', p['id'], 'stated', p['answer'], 'sympy', got)
    fix = lambda v: v.replace("\\'", "'") if isinstance(v, str) else [fix(u) for u in v] if isinstance(v, list) else v
    clean = [{k: fix(v) for k, v in p.items() if k not in ('check', 'si')} for p in problems]
    json.dump(clean, open(outfile, 'w'), ensure_ascii=False, indent=1)
    print(f'{outfile}: {len(problems) - bad}/{len(problems)} answers verified by SymPy')
    return bad
