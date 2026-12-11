# Runs once a day on GitHub's servers (see .github/workflows/daily-sky-data.yml). Fetches the ISS orbit data from CelesTrak
# and NASA's Astronomy Picture of the Day, checks them, and stores them in data/ next to the app so phones load them quickly
# from the same place as the app. If a source is slow or down, the previous files are kept and the app shows their age.
import json, os, time, urllib.request, urllib.error
UA = {'User-Agent': 'K-Lab daily sky data (GitHub Actions)'}
def get(url, tries=4, timeout=40):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r: return r.read()
        except Exception as e:
            print(f'  attempt {i + 1} failed: {e}'); time.sleep(15 * (i + 1))
    return None
def tle_ok(text):
    L = [l.rstrip() for l in text.splitlines() if l.strip()]
    if len(L) < 3 or not L[1].startswith('1 25544') or not L[2].startswith('2 25544'): return False
    cs = lambda l: sum(int(c) if c.isdigit() else (1 if c == '-' else 0) for c in l[:68]) % 10
    return cs(L[1]) == int(L[1][68]) and cs(L[2]) == int(L[2][68])
os.makedirs('data', exist_ok=True)
print('ISS orbit data:')
raw = get('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE')
if raw and tle_ok(raw.decode()): open('data/iss.txt', 'w').write(raw.decode().strip() + '\n'); print('  updated')
else: print('  kept previous file')
print('NASA picture of the day:')
key = os.environ.get('NASA_API_KEY') or 'DEMO_KEY'
raw = get(f'https://api.nasa.gov/planetary/apod?api_key={key}&thumbs=true', timeout=60)
try:
    a = json.loads(raw) if raw else None
    if a and a.get('title') and a.get('date'):
        a.pop('service_version', None)
        if a.get('media_type') == 'image':
            img = get(a['url'], timeout=60)
            if img and len(img) < 8_000_000:
                ext = '.png' if a['url'].lower().endswith('.png') else '.jpg'
                for old in ('data/apod.jpg', 'data/apod.png'):
                    if os.path.exists(old): os.remove(old)
                open('data/apod' + ext, 'wb').write(img); a['local'] = 'data/apod' + ext
        json.dump(a, open('data/apod.json', 'w'), indent=1); print('  updated:', a['date'], a['title'])
    else: print('  kept previous file')
except Exception as e: print('  kept previous file:', e)
