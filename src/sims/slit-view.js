// SIM-06 Double slit (Advanced Exploration). Fraunhofer pattern: I = cos²(πd sinθ/λ)·sinc²(πa sinθ/λ).
import * as OP from '../engine/optics.js';
import { simPage } from '../ui/simpage.js';
import { plot } from '../ui/plot.js';

function rgb(nm) {   // approximate visible-spectrum colour for a wavelength in nm
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return [r, g, b].map(v => Math.round(255 * Math.max(0, Math.min(1, v))));
}
export function mount(root, saved) {
  const P = { nm: 600, d: 0.10, a: 0.02, L: 1.0, env: true, ...(saved || {}) };
  const par = () => ({ lambda: P.nm * 1e-9, d: P.d * 1e-3, a: P.env ? P.a * 1e-3 : 0 });
  let maxima = [];
  const api = simPage(root, {
    id: 'slit', code: 'SIM-06 · PHY212 Optics', adv: true, title: 'Double slit', params: P, noPlay: true, graphs: 1,
    eq: String.raw`\frac{I(\theta)}{I_0}=\cos^{2}\!\left(\frac{\pi d\sin\theta}{\lambda}\right)\left[\frac{\sin(\pi a\sin\theta/\lambda)}{\pi a\sin\theta/\lambda}\right]^{2}`,
    eqLegend: 'Far-field (Fraunhofer) pattern of two slits of width a, centres d apart, lit by wavelength λ. The cos² factor is the two-slit interference with maxima at d sinθ = mλ. The bracket is the single-slit diffraction envelope; because it slopes, it pulls the bright fringes slightly towards the centre. For narrow slits (a ≪ d) the fringe spacing on a screen at distance L is close to λL/d.',
    controls: [['nm', 'Wavelength λ', 400, 700, 1, v => v.toFixed(0) + ' nm'], ['d', 'Slit separation d', 0.03, 0.5, 0.005, v => v.toFixed(3) + ' mm'], ['a', 'Slit width a', 0.002, 0.1, 0.001, v => v.toFixed(3) + ' mm'], ['L', 'Screen distance L', 0.3, 3, 0.05, v => v.toFixed(2) + ' m']],
    checks: [['env', 'Include single-slit envelope (finite slit width)']],
    model: [['Model', 'Scalar Fraunhofer diffraction: monochromatic plane wave, far-field screen, flat screen at distance L (y = L tanθ). Polarisation and the near field are ignored.'],
      ['Level', 'Advanced exploration (PHY212 is a second-year course). Introductory courses use the small-angle results only.'],
      ['Physics note', 'With finite slit width the maxima sit slightly inside mλ/d. The app shows that shift (CR-02).'],
      ['Validation', '4 automated tests: interference maxima vs mλ/d, full-pattern maxima vs independent root-finding (10⁻¹¹), narrow-slit positions and spacing within 0.1%.']],
    course: 'PHY212 Waves and Optics', topic: 'Double-slit interference and diffraction',
    tutorContext: () => [['Settings', `λ = ${P.nm} nm, d = ${P.d} mm, a = ${P.a} mm, L = ${P.L} m, envelope ${P.env ? 'on' : 'off'}`], ['Fringe spacing λL/d', (P.nm * 1e-9 * P.L / (P.d * 1e-3) * 1000).toFixed(3) + ' mm'], ['Bright fringes at (mm)', maxima.slice(0, 5).map(y => y.toFixed(3)).join(', ')]],
    onParam: () => draw(), onResize: () => draw()
  });
  const { ctx, fit } = api;
  function draw() {
    const { w, h, dpr } = fit.get(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const p = par(), spacing = p.lambda * P.L / p.d, yMax = Math.max(6 * spacing, 2.2 * p.lambda * P.L / Math.max(P.a * 1e-3, 1e-6) * (P.env ? 1 : 0)) || 6 * spacing, Y = Math.min(yMax, 0.4 * P.L);
    const [r, g, b] = rgb(P.nm), img = ctx.createImageData(Math.max(1, Math.round(w * dpr)), 1), n = img.width;
    for (let i = 0; i < n; i++) { const y = (i / (n - 1) * 2 - 1) * Y, I = OP.intensity(Math.atan(y / P.L), p), k = Math.pow(I, 0.7); img.data.set([r * k, g * k, b * k, 255], i * 4); }
    const off = document.createElement('canvas'); off.width = n; off.height = 1; off.getContext('2d').putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, w, h * 0.62);
    // markers: mλ/d (simple formula) and computed maxima
    const th = OP.findMaxima(p, Math.atan(Y / P.L), 40000); maxima = th.map(t => OP.screenY(t, P.L) * 1000);
    ctx.font = '11px PlexMono, monospace';
    for (let m = -40; m <= 40; m++) { const s = m * p.lambda / p.d; if (Math.abs(s) >= 1) continue; const y = OP.screenY(Math.asin(s), P.L); if (Math.abs(y) > Y) continue; const x = (y / Y + 1) / 2 * w;
      ctx.strokeStyle = 'rgba(232,234,237,.55)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x, h * 0.64); ctx.lineTo(x, h * 0.78); ctx.stroke(); ctx.setLineDash([]); }
    th.filter(t => OP.intensity(t, p) > 0.01).forEach(t => [1, -1].forEach(sg => { const y = sg * OP.screenY(t, P.L), x = (y / Y + 1) / 2 * w; ctx.fillStyle = '#4ADE80'; ctx.beginPath(); ctx.moveTo(x, h * 0.80); ctx.lineTo(x - 4, h * 0.86); ctx.lineTo(x + 4, h * 0.86); ctx.fill(); }));
    ctx.fillStyle = '#8B93A0'; ctx.fillText('dashed: mλ/d    green: computed bright fringes', 8, h - 10);
    api.setHUD('Pattern on the screen', `±${(Y * 1000).toFixed(1)} mm`);
    const xs = [], ys = []; for (let i = 0; i <= 1200; i++) { const y = (i / 1200 * 2 - 1) * Y; xs.push(y * 1000); ys.push(OP.intensity(Math.atan(y / P.L), p)); }
    plot(api.g1, [{ x: xs, y: ys, color: `rgb(${r},${g},${b})` }], { title: 'Relative intensity I/I₀ across the screen', ylabel: 'I/I₀', xlabel: 'y (mm)', yr: [0, 1], yfmt: v => v.toFixed(2) });
    const m1 = th[1] ? OP.screenY(th[1], P.L) : NaN, ideal1 = OP.screenY(Math.asin(p.lambda / p.d), P.L), shift = (1 - m1 / ideal1) * 100;
    api.readouts([['Spacing λL/d', (spacing * 1000).toFixed(3) + ' mm'], ['1st bright fringe', Number.isFinite(m1) ? (m1 * 1000).toFixed(3) + ' mm' : '—'], ['mλ/d predicts', (ideal1 * 1000).toFixed(3) + ' mm'],
      ['Inward shift (envelope)', Number.isFinite(shift) ? shift.toFixed(2) + '%' : '—', Math.abs(shift) < 0.5 ? 'ok' : 'warn'], ['Ratio a/d', (P.a / P.d).toFixed(3) + (P.a / P.d <= 0.05 ? ' (narrow)' : '')]]);
  }
  draw();
  return () => fit.stop();
}
