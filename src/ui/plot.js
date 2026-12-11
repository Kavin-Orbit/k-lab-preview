// Minimal, dependency-free line plot for live graphs.
export function plot(canvas, series, o = {}) {
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, dpr = o.dpr || W / (canvas.getBoundingClientRect().width || W / 2);
  ctx.clearRect(0, 0, W, H);
  canvas._plot = { series: series.map(s => ({ x: s.x, y: s.y, color: s.color, name: s.name, dots: s.dots, stems: s.stems })), o: { title: o.title, xlabel: o.xlabel, ylabel: o.ylabel } };   // kept for Notebook save, compare and export
  const pl = 52 * dpr, pr = 10 * dpr, pt = 30 * dpr, pb = 22 * dpr;
  let xs = [], ys = []; series.forEach(s => { xs = xs.concat(s.x); ys = ys.concat(s.y); });
  if (!xs.length) return;
  let [x0, x1] = o.xr || [Math.min(...xs), Math.max(...xs)], [y0, y1] = o.yr || [Math.min(...ys), Math.max(...ys)];
  if (x1 === x0) x1 = x0 + 1; if (y1 === y0) { y1 = y0 + (Math.abs(y0) || 1) * 0.5; y0 = y0 - (Math.abs(y0) || 1) * 0.5; }
  if (!o.yr) { const pad = (y1 - y0) * 0.08; y0 -= pad; y1 += pad; }
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr), Y = y => H - pb - (y - y0) / (y1 - y0) * (H - pt - pb);
  ctx.strokeStyle = '#1D2229'; ctx.lineWidth = 1 * dpr; ctx.font = `${10.5 * dpr}px PlexMono, monospace`; ctx.fillStyle = '#8B93A0';
  for (let i = 0; i <= 3; i++) { const yv = y0 + (y1 - y0) * i / 3, yy = Y(yv); ctx.beginPath(); ctx.moveTo(pl, yy); ctx.lineTo(W - pr, yy); ctx.stroke();
    ctx.textAlign = 'right'; ctx.fillText((o.yfmt || (v => v.toPrecision(3)))(yv), pl - 6 * dpr, yy + 3.5 * dpr); }
  ctx.textAlign = 'left'; ctx.fillStyle = '#C4C9D2'; ctx.fillText(o.title || '', 4 * dpr, 13 * dpr); ctx.fillStyle = '#8B93A0';
  ctx.textAlign = 'right'; ctx.fillText(o.xlabel || '', W - pr, H - 6 * dpr);
  for (const s of series) {
    ctx.strokeStyle = s.color; ctx.lineWidth = (s.w || 1.4) * dpr; ctx.beginPath();
    const n = s.x.length, step = Math.max(1, Math.floor(n / 1500)); if (s.stems) { ctx.beginPath(); for (let i = 0; i < n; i++) { const px = X(s.x[i]); ctx.moveTo(px, Y(Math.max(y0, Math.min(y1, s.base ?? 0)))); ctx.lineTo(px, Y(s.y[i])); } ctx.stroke(); continue; }
    for (let i = 0; i < n; i += step) { const px = X(s.x[i]), py = Y(s.y[i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    if (s.dots) { ctx.stroke(); ctx.fillStyle = s.color; for (let i = 0; i < n; i += step) { ctx.fillRect(X(s.x[i]) - dpr, Y(s.y[i]) - dpr, 2 * dpr, 2 * dpr); } }
    else ctx.stroke();
  }
}
