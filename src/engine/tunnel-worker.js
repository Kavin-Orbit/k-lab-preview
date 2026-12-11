// Background worker for SIM-08 (spec 3.1: heavy calculations off the main thread). Runs the Crank–Nicolson simulation
// and posts down-sampled |ψ|² frames, then the final result.
import { tunnel, averagedT, barrierT } from './quantum.js';

self.onmessage = e => {
  const p = e.data, t0 = performance.now(), STRIDE = 6;
  try {
    const r = tunnel({ ...p, frameEvery: p.frameEvery || 100, onFrame: (t, re, im) => {
      const n = Math.ceil(re.length / STRIDE), f = new Float32Array(n);
      for (let i = 0; i < n; i++) { const j = i * STRIDE; f[i] = re[j] * re[j] + im[j] * im[j]; }
      self.postMessage({ type: 'frame', t, prob: f }, [f.buffer]);
    } });
    const xs = new Float32Array(Math.ceil(r.x.length / STRIDE)); for (let i = 0; i < xs.length; i++) xs[i] = r.x[i * STRIDE];
    self.postMessage({ type: 'done', T: r.T, avgT: averagedT(p.k0, p.sigma, p.V0, p.w), planeT: barrierT(p.k0 * p.k0 / 2, p.V0, p.w), maxDrift: r.maxDrift, steps: r.steps, n: r.n, ms: performance.now() - t0, xs });
  } catch (err) { self.postMessage({ type: 'error', message: String(err && err.message || err) }); }
};
