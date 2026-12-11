# Fetches reference positions from NASA JPL Horizons (spec section 5, Sky). Run: python3 tests/fetch_horizons.py
import json, urllib.parse, time, subprocess
SITES = {'Ahmedabad': (72.5714, 23.0225, 0.053), 'Mumbai': (72.8777, 19.0760, 0.014)}
BODIES = {'Sun': '10', 'Moon': '301', 'Mercury': '199', 'Venus': '299', 'Mars': '499', 'Jupiter': '599', 'Saturn': '699'}
# 20 dates spread over 2027 (UTC), at varied times of day
JD = [2461406.5 + 18.3 * i + (i % 5) * 0.137 for i in range(20)]
out = {'source': 'NASA JPL Horizons API', 'fetched': time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime()), 'settings': 'QUANTITIES=2,4 (apparent RA/Dec of date, apparent azimuth/elevation), APPARENT=AIRLESS, TIME_TYPE=UT, ANG_FORMAT=DEG, EXTRA_PREC=YES, topocentric geodetic site', 'jd_utc': JD, 'sites': SITES, 'data': {}}
for site, (lon, lat, h) in SITES.items():
    for body, cmd in BODIES.items():
        q = {'format': 'json', 'COMMAND': f"'{cmd}'", 'EPHEM_TYPE': 'OBSERVER', 'CENTER': "'coord@399'", 'COORD_TYPE': 'GEODETIC', 'SITE_COORD': f"'{lon},{lat},{h}'",
             'TLIST': ' '.join(f"'{j}'" for j in JD), 'TLIST_TYPE': 'JD', 'TIME_TYPE': 'UT', 'QUANTITIES': "'2,4'", 'ANG_FORMAT': 'DEG', 'APPARENT': 'AIRLESS', 'EXTRA_PREC': 'YES', 'CSV_FORMAT': 'YES'}
        url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q)
        for attempt in range(5):
            r = subprocess.run(['curl', '-s', '-m', '90', url], capture_output=True, text=True)
            try: res = json.loads(r.stdout)['result']; break
            except Exception: time.sleep(5 * (attempt + 1))
        else: raise SystemExit(f'Horizons failed for {site}/{body}')
        rows = res[res.index('$$SOE') + 5:res.index('$$EOE')].strip().splitlines(); vals = []
        for r in rows:
            c = [x.strip() for x in r.split(',')]
            nums = [x for x in c[1:] if x and x.replace('.', '', 1).replace('-', '', 1).replace('+', '', 1).isdigit()]
            vals.append([float(v) for v in nums[:4]])   # RA, Dec, Az, El (degrees)
        out['data'][f'{site}/{body}'] = vals; print(site, body, len(vals), vals[0])
        time.sleep(0.5)
json.dump(out, open('tests/fixtures/horizons_2027.json', 'w'), indent=1)
