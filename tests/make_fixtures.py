# Generates reference results with SciPy / SymPy for tests/validation-m3.mjs. Run: python3 tests/make_fixtures.py
import json, numpy as np, sympy as sp
from scipy.optimize import curve_fit
from scipy.stats import chi2
rng = np.random.default_rng(20261211)
models = {'linear': lambda x, a, b: a + b * x, 'power': lambda x, A, n: A * x ** n, 'exponential': lambda x, A, k: A * np.exp(k * x)}
truth = {'linear': (0.35, 2.1), 'power': (2.006, 0.5), 'exponential': (5.0, -0.42)}
xs = {'linear': np.linspace(0.5, 6, 9), 'power': np.array([0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.25]), 'exponential': np.linspace(0, 8, 10)}
out = []
for m, f in models.items():
    for rep in range(3):
        x = xs[m]; ytrue = f(x, *truth[m]); s = 0.02 * np.abs(ytrue) + 0.01 * (1 + rep) * np.abs(ytrue).mean() * 0.2
        y = ytrue + s * rng.standard_normal(len(x))
        p0 = truth[m]
        p, cov = curve_fit(f, x, y, p0=p0, sigma=s, absolute_sigma=True, maxfev=20000, xtol=1e-15, ftol=1e-15, gtol=1e-15)
        r = (y - f(x, *p)) / s; c2 = float(np.sum(r * r)); nu = len(x) - 2
        out.append({'model': m, 'x': x.tolist(), 'y': y.tolist(), 's': s.tolist(), 'p': p.tolist(), 'err': np.sqrt(np.diag(cov)).tolist(), 'chi2': c2, 'p_value': float(chi2.sf(c2, nu))})
json.dump(out, open('tests/fixtures/fits_scipy.json', 'w'), indent=1)
# derivatives with SymPy
L, T, m, k, x, y, a, b, th, V0, w = sp.symbols('L T m k x y a b theta V0 w', positive=True)
cases = [('4*pi^2*L/T^2', 4 * sp.pi**2 * L / T**2, {'L': 0.85, 'T': 1.85}),
         ('2*pi*sqrt(m/k)', 2 * sp.pi * sp.sqrt(m / k), {'m': 0.25, 'k': 12.0}),
         ('a*exp(-b*x)*sin(theta)', a * sp.exp(-b * x) * sp.sin(th), {'a': 3.0, 'b': 0.7, 'x': 1.3, 'theta': 0.6}),
         ('ln(x/y)^2 + atan(x*y)', sp.log(x / y)**2 + sp.atan(x * y), {'x': 2.5, 'y': 0.8}),
         ('x^y/(1+x)', x**y / (1 + x), {'x': 1.7, 'y': 2.3})]
der = []
for src, e, vals in cases:
    subs = {sp.Symbol(n, positive=True): v for n, v in vals.items()}
    der.append({'formula': src, 'values': vals, 'value': float(e.subs(subs)), 'grad': {n: float(sp.diff(e, sp.Symbol(n, positive=True)).subs(subs)) for n in vals}})
json.dump(der, open('tests/fixtures/derivs_sympy.json', 'w'), indent=1)
print(len(out), 'fits,', len(der), 'derivative cases')
