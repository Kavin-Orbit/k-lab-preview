# Independent ISS pass predictions with Skyfield (change CR-04), from the same orbit data the app uses.
# Run: python3 tests/make_iss_reference.py
import json
from skyfield.api import load, wgs84, EarthSatellite
ts = load.timescale(builtin=True)
L = open('tests/fixtures/iss_tle_2026-12-10.txt').read().splitlines()
sat = EarthSatellite(L[1], L[2], L[0].strip(), ts)
SITES = {'Ahmedabad': (23.0225, 72.5714, 53), 'Mumbai': (19.0760, 72.8777, 14)}
out = {'source': f'Skyfield {__import__("skyfield").__version__} (SGP4 {__import__("sgp4").__version__})', 'tle': L, 'minEl': 10, 'days': [], 'passes': {}}
days = [ts.utc(2026, 12, 11 + i) for i in range(10)]
out['days'] = [d.utc_iso() for d in days]
for name, (lat, lon, h) in SITES.items():
    site = wgs84.latlon(lat, lon, elevation_m=h); P = []
    for d in days:
        t, ev = sat.find_events(site, d, d + 1, altitude_degrees=10.0)
        cur = {}
        for ti, e in zip(t, ev):
            if e == 0: cur = {'rise': ti.utc_iso(places=1)}
            elif e == 1 and 'rise' in cur:
                alt, az, _ = (sat - site).at(ti).altaz(); cur['peak'] = ti.utc_iso(places=1); cur['maxEl'] = alt.degrees
            elif e == 2 and 'peak' in cur: cur['set'] = ti.utc_iso(places=1); P.append(cur); cur = {}
    out['passes'][name] = P; print(name, len(P), 'passes;', P[0])
json.dump(out, open('tests/fixtures/iss_skyfield.json', 'w'), indent=1)
