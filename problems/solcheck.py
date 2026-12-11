# Checks that each worked solution quotes a value matching the verified answer (catches slips in the explanation text).
import json, re, sys
def nums(text):
    t = text.replace('\\,', '').replace('{,}', '').replace('\\!', '')
    t = re.sub(r'(\d)\s+(\d{3})', r'\1\2', t)
    out = []
    import math
    for m in re.finditer(r'\\[dt]?frac(?:\{(\d+)\}\{(\d+)\}|(\d)(\d))', t):
        n, d = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        if int(d): v = int(n) / int(d); out += [v, -v]
    for m in re.finditer(r'(\d*)\\sqrt\{?(\d+)\}?', t): v = (int(m.group(1)) if m.group(1) else 1) * math.sqrt(int(m.group(2))); out += [v, -v]
    if '\\pi' in t: out += [math.pi]
    for m in re.finditer(r'(-?\d+(?:\.\d+)?)(?:\s*\\times\s*10\^\{?(-?\d+)\}?)?', t):
        v = float(m.group(1)); v = v * 10 ** int(m.group(2)) if m.group(2) else v; out.append(v); out.append(-v)
    return out
bad = 0
for f in sys.argv[1:]:
    for p in json.load(open(f)):
        sol = ' '.join(p['solution']); ref = p['reference']; vs = nums(sol)
        miss = [r for r in ref if not any(abs(v - r) <= max(6e-3 * abs(r), 6e-3) for v in vs)]
        if miss: bad += 1; print(f'{p["id"]}: solution does not show {miss} (answer {p["answer"]})')
print('solutions checked;', bad, 'to review'); sys.exit(1 if bad else 0)
