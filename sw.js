// Offline support. Same-origin files: network first (fresh updates), cached copy when offline.
const V = 'klab2-m2-2';
const SHELL = ['./', 'index.html', 'css/app.css', 'src/app.js', 'src/store.js', 'src/ui/util.js', 'src/ui/plot.js', 'src/engine/integrators.js', 'src/engine/kepler.js', 'src/engine/pendulum.js', 'src/engine/timescales.js', 'src/sims/kepler-view.js', 'src/sims/pendulum-view.js', 'src/tutor.js', 'src/ui/simpage.js', 'src/engine/electrostatics.js', 'src/engine/relativity.js', 'src/engine/projectile.js', 'src/engine/optics.js', 'src/engine/quantum.js', 'src/engine/tunnel-worker.js', 'src/sims/gauss-view.js', 'src/sims/spacetime-view.js', 'src/sims/projectile-view.js', 'src/sims/slit-view.js', 'src/sims/box-view.js', 'src/sims/tunnel-view.js', 'src/ui/tutor-sheet.js', 'vendor/katex.min.js', 'vendor/katex.min.css', 'manifest.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
