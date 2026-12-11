// SIM-10 Monte Carlo: estimating π and random-walk diffusion (Computational Physics). Seeded xoshiro128**.
import { xoshiro128ss, SEEDS } from '../engine/rng.js';
import { piSigma } from '../engine/montecarlo.js';
import { simPage } from '../ui/simpage.js';
import { plot } from '../ui/plot.js';

export function mount(root, saved) {
  const P = { mode: 'pi', seed: 0, lmax: 6, walkers: 2000, ...(saved || {}) };
  let st = null;
  const api = simPage(root, {
    id: 'montecarlo', code: 'SIM-10 · Computational Physics', title: 'Monte Carlo', params: P, graphs: 1,
    eq: String.raw`\begin{gathered}\pi\approx 4\,\frac{N_{\text{inside}}}{N},\qquad \sigma_{\pi}=\frac{4\sqrt{p(1-p)}}{\sqrt N}\;\;(p=\pi/4)\\ \text{random walk: }\langle r^{2}\rangle=n\end{gathered}`,
    eqLegend: 'Throw random points into a square: the fraction landing inside the quarter circle is π/4. The typical error shrinks as 1/√N, so 100 times more points buys one more correct digit. A random walker taking n unit steps ends, on average, a squared distance n from the start — the signature of diffusion.',
    controls: [['seed', 'Seed (from the fixed list of 200)', 0, 199, 1, v => `#${v} · ${SEEDS[v]}`], ['lmax', 'Points to throw', 3, 6, 1, v => '10' + '⁰¹²³⁴⁵⁶'[v]], ['walkers', 'Walkers (random walk)', 200, 5000, 100, v => String(v)]],
    extraControls: `<div class="row" style="margin-top:6px;gap:6px"><button class="btn g sm" data-m="pi">Estimate π</button><button class="btn g sm" data-m="walk">Random walk</button></div>`,
    model: [['Generator', 'xoshiro128** (Blackman & Vigna), seeded by splitmix32; checked against the authors’ C code. Same seed gives identical results on every device.'],
      ['π estimate', 'Uniform points in the unit square; σ = 4√(p(1 − p)/N) with p = π/4.'],
      ['Random walk', 'Square lattice, each step one unit north, south, east or west with equal chance. Theory: ⟨r²⟩ = n after n steps.'],
      ['Validation', '6 automated tests over a fixed list of 200 seeds: coverage 94% and 97.5% (target 92–98%), error slope −0.506 (target −0.5 ± 0.05), bit-identical repeats, generator matches C reference, random-walk ⟨r²⟩ within 0.8%.']],
    course: 'Computational Physics', topic: 'Monte Carlo methods, statistical error and random walks',
    tutorContext: () => st ? (P.mode === 'pi' ? [['Seed', SEEDS[P.seed]], ['Points so far', st.n.toLocaleString()], ['Estimate', st.est.toFixed(6)], ['Error vs π', (st.est - Math.PI).toExponential(2)], ['Expected σ', piSigma(st.n).toExponential(2)]] : [['Walkers', P.walkers], ['Steps', st.s], ['⟨r²⟩', st.msd[st.s].toFixed(2)]]) : [],
    onParam: () => start(), onReset: () => start()
  });
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { P.mode = b.dataset.m; start(); });
  function start() {
    const rng = xoshiro128ss(SEEDS[P.seed]);
    st = P.mode === 'pi' ? { rng, n: 0, inside: 0, est: 0, hist: [], pts: [] } : { rng, s: 0, x: new Int32Array(P.walkers), y: new Int32Array(P.walkers), msd: [0] };
    const { w, h, dpr } = api.fit.get(); api.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); api.ctx.clearRect(0, 0, w, h); firstFrame = true;
  }
  let firstFrame = true;
  const { ctx, fit } = api;
  // Points accumulate on a fixed off-screen layer (unit square → 900 px) that is redrawn into the canvas every frame,
  // so the picture always fits the current canvas size and never sits under the captions.
  const layer = document.createElement('canvas'); layer.width = layer.height = 900; const lc = layer.getContext('2d');
  function stepPi() {
    const N = Math.pow(10, P.lmax);
    if (firstFrame) { lc.clearRect(0, 0, 900, 900); firstFrame = false; }
    if (st.n < N) {
      const batch = Math.min(N - st.n, Math.max(200, Math.ceil(st.n * 0.04))), keep = Math.max(1, Math.floor(batch / 3000));
      for (let i = 0; i < batch; i++) { const x = st.rng.float(), y = st.rng.float(), inn = x * x + y * y < 1; if (inn) st.inside++;
        if (st.n < 200000 && i % keep === 0) { lc.fillStyle = inn ? 'rgba(90,169,255,.85)' : 'rgba(255,180,84,.85)'; lc.fillRect(x * 900, (1 - y) * 900, 2.4, 2.4); } }
      st.n += batch; st.est = 4 * st.inside / st.n; st.hist.push([Math.log10(st.n), Math.log10(Math.abs(st.est - Math.PI) + 1e-12)]);
    }
    const { w, h, dpr } = fit.get(); if (w < 80 || h < 80) return;
    const top = 40, bot = 60, S = Math.max(10, Math.min(w - 32, h - top - bot)), ox = (w - S) / 2, oy = top + (h - top - bot - S) / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.imageSmoothingEnabled = true; ctx.drawImage(layer, ox, oy, S, S);
    ctx.strokeStyle = '#8B93A0'; ctx.lineWidth = 1; ctx.strokeRect(ox, oy, S, S); ctx.beginPath(); ctx.arc(ox, oy + S, S, -Math.PI / 2, 0); ctx.stroke();
  }
  function stepWalk() {
    if (st.s >= 1000) return; const { w, h, dpr } = fit.get(); if (w < 80) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) { let sum = 0; for (let i = 0; i < P.walkers; i++) { const r = st.rng() >>> 30; if (r === 0) st.x[i]++; else if (r === 1) st.x[i]--; else if (r === 2) st.y[i]++; else st.y[i]--; sum += st.x[i] ** 2 + st.y[i] ** 2; } st.s++; st.msd.push(sum / P.walkers); }
    const sc = Math.min(w, h - 50) / (2 * 3.2 * Math.sqrt(Math.max(st.s, 25))); ctx.fillStyle = 'rgba(90,169,255,.65)';
    for (let i = 0; i < P.walkers; i++) ctx.fillRect(w / 2 + st.x[i] * sc - 1, h / 2 - st.y[i] * sc - 1, 2.2, 2.2);
    ctx.setLineDash([5, 5]); ctx.strokeStyle = '#FFB454'; ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.sqrt(st.s) * sc, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
  }
  let lastUI = 0;
  function ui(ts) {
    if (ts - lastUI < 200) return; lastUI = ts;
    if (P.mode === 'pi') {
      const err = st.est - Math.PI, sig = st.n ? piSigma(st.n) : 0, within = Math.abs(err) <= 1.96 * sig;
      api.setHUD('Blue: inside the circle · Amber: outside', `N = ${st.n.toLocaleString('en-IN')}`);
      api.readouts([['Estimate of π', st.n ? st.est.toFixed(6) : '—'], ['Error', st.n ? err.toExponential(2) : '—'], ['Expected σ (1/√N)', st.n ? sig.toExponential(2) : '—'], ['Within ±1.96σ?', st.n ? (within ? 'yes' : 'no (happens 5% of the time)') : '—', st.n ? (within ? 'ok' : 'warn') : ''], ['Seed', `#${P.seed}`]]);
      const xs = st.hist.map(r => r[0]); plot(api.g1, [{ x: xs, y: st.hist.map(r => r[1]), color: '#5AA9FF', dots: true, name: 'measured' }, { x: xs, y: xs.map(l => Math.log10(piSigma(Math.pow(10, l)))), color: '#FFB454', name: 'expected σ' }], { title: 'Error |estimate − π| vs N (log–log). Amber: expected σ ∝ 1/√N', ylabel: 'log₁₀ |estimate − π|', xlabel: 'log₁₀ N', yfmt: v => '10^' + v.toFixed(1) });
    } else {
      api.setHUD(`${P.walkers} walkers · amber circle: radius √n`, `n = ${st.s} steps`);
      api.readouts([['Steps n', String(st.s)], ['⟨r²⟩ measured', st.msd[st.s].toFixed(2)], ['Theory ⟨r²⟩ = n', String(st.s)], ['Difference', st.s ? ((st.msd[st.s] / st.s - 1) * 100).toFixed(1) + '%' : '—']]);
      const n = st.msd.map((_, i) => i); plot(api.g1, [{ x: n, y: st.msd, color: '#5AA9FF', name: 'simulated' }, { x: n, y: n, color: '#FFB454', name: 'theory n' }], { title: 'Mean squared displacement ⟨r²⟩ vs steps (amber: theory n)', ylabel: '⟨r²⟩ (step²)', xlabel: 'steps n' });
    }
  }
  start();
  let raf = 0; const tick = ts => { if (api.running) (P.mode === 'pi' ? stepPi : stepWalk)(); ui(ts); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); fit.stop(); };
}
