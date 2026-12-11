// Offline support (spec 3.2). Same-origin files: network first so updates arrive, with a 4-second limit; the cached copy
// is used when offline or the network is too slow. Page loads (navigations) are handled separately because Safari
// rejects redirected responses and request options on them.
const V = 'klab2-m5-9';
const SHELL = ['./', 'index.html', 'css/app.css', 'src/app.js', 'src/store.js', 'src/ui/util.js', 'src/ui/plot.js', 'src/engine/integrators.js', 'src/engine/kepler.js', 'src/engine/pendulum.js', 'src/engine/timescales.js', 'src/sims/kepler-view.js', 'src/sims/pendulum-view.js', 'src/tutor.js', 'src/ui/simpage.js', 'src/engine/electrostatics.js', 'src/engine/relativity.js', 'src/engine/projectile.js', 'src/engine/optics.js', 'src/engine/quantum.js', 'src/engine/tunnel-worker.js', 'src/sims/gauss-view.js', 'src/sims/spacetime-view.js', 'src/sims/projectile-view.js', 'src/sims/slit-view.js', 'src/sims/box-view.js', 'src/sims/tunnel-view.js', 'src/engine/rng.js', 'src/engine/montecarlo.js', 'src/engine/fourier.js', 'src/engine/methods.js', 'src/sims/methods-view.js', 'src/sims/montecarlo-view.js', 'src/sims/fourier-view.js', 'src/engine/expr.js', 'src/engine/stats.js', 'src/engine/fitting.js', 'src/sims/fitlab-view.js', 'src/sims/uncert-view.js', 'src/study.js', 'src/ui/viz.js', 'src/data/mat281.json', 'src/data/mat256.json', 'src/data/mat248.json', 'src/data/phy111.json', 'src/data/phy112.json', 'src/engine/answers.js', 'src/data/formulas.js', 'src/skyview.js', 'src/engine/sky.js', 'src/engine/sky-data.js', 'src/engine/iss.js', 'src/data/stars.js', 'src/data/iss-fallback.txt', 'vendor/satellite/common-types.js', 'vendor/satellite/constants.js', 'vendor/satellite/dopplerFactor.js', 'vendor/satellite/ext.js', 'vendor/satellite/index.js', 'vendor/satellite/io.js', 'vendor/satellite/propagation.js', 'vendor/satellite/propagation/SatRec.js', 'vendor/satellite/propagation/check-for-decay.js', 'vendor/satellite/propagation/dpper.js', 'vendor/satellite/propagation/dscom.js', 'vendor/satellite/propagation/dsinit.js', 'vendor/satellite/propagation/dspace.js', 'vendor/satellite/propagation/gstime.js', 'vendor/satellite/propagation/initl.js', 'vendor/satellite/propagation/propagate.js', 'vendor/satellite/propagation/sgp4.js', 'vendor/satellite/propagation/sgp4init.js', 'vendor/satellite/shadow.js', 'vendor/satellite/sun.js', 'vendor/satellite/transforms.js', 'src/ui/tutor-sheet.js', 'src/notebook.js', 'src/engine/notebook-core.js', 'src/ui/capture.js', 'src/ui/guide.js', 'src/data/guide.js', 'src/play.js', 'src/dashboard.js', 'src/ui/theme.js', 'src/data/readouts.js', 'src/engine/slingshot.js', 'src/data/slingshot-levels.js', 'src/data/slingshot-best.js', 'src/engine/photon.js', 'src/data/photon-levels.js', 'vendor/katex.min.js', 'vendor/katex.min.css', 'manifest.json'];
const LIMIT = 4000;
const timeout = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }); });
const clean = async r => (r && r.redirected ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r);
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V);
  // Cache each file on its own so one slow or missing file cannot stop the rest being stored.
  await Promise.allSettled(SHELL.map(async f => { const r = await fetch(new Request(f, { cache: 'reload' })); if (r.ok) await c.put(f === './' ? './' : f, await clean(r)); }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keep = await caches.open(V), have = (await keep.keys()).length;
  if (have >= Math.min(10, SHELL.length)) for (const k of await caches.keys()) if (k !== V) await caches.delete(k);   // drop old copies only when the new one is in place
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try { const r = await clean(await timeout(fetch(req), LIMIT)); if (r.ok) { const c = await caches.open(V); c.put('./', r.clone()); } return r; }
      catch { return (await caches.match('./', { ignoreSearch: true })) || (await caches.match('index.html', { ignoreSearch: true })) || Response.error(); }
    })());
    return;
  }
  e.respondWith((async () => {
    try { const r = await clean(await timeout(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }), LIMIT)); if (r.ok) { const c = await caches.open(V); c.put(req.url, r.clone()); } return r; }
    catch { return (await caches.match(req.url, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true })) || Response.error(); }
  })());
});
self.addEventListener('message', e => { if (e.data === 'status') caches.open(V).then(c => c.keys()).then(k => e.source.postMessage({ type: 'status', version: V, files: k.length, expected: SHELL.length })); });
