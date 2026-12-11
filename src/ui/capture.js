// Captures what is on a simulation screen when an experiment is saved: the graphs (as data) and a small picture of the stage.
import { thin } from '../engine/notebook-core.js';

export function captureGraphs(root = document) {
  return [...root.querySelectorAll('canvas')].filter(c => c._plot && c._plot.series && c._plot.series.length).map(c => ({
    title: c._plot.o.title || 'Graph', ylabel: c._plot.o.ylabel || '', xlabel: c._plot.o.xlabel || 'x',
    series: c._plot.series.filter(s => s.x && s.x.length).map(s => ({ ...thin(s.x, s.y), color: s.color, name: s.name, dots: s.dots, stems: s.stems }))
  })).filter(g => g.series.length);
}

/** A small JPEG of the main stage canvas, about 360 px wide (roughly 15–30 KB). */
export function captureThumb(root = document) {
  const cv = root.querySelector('#cv, #skyCanvas, .stage canvas'); if (!cv || !cv.width) return null;
  try {
    const w = 360, h = Math.round(cv.height / cv.width * w), t = document.createElement('canvas'); t.width = w; t.height = h;
    const x = t.getContext('2d'); x.fillStyle = '#0B0D10'; x.fillRect(0, 0, w, h); x.drawImage(cv, 0, 0, w, h);
    return t.toDataURL('image/jpeg', 0.72);
  } catch (e) { return null; }
}

export const captureAll = (root = document.getElementById('main') || document) => ({ graphs: captureGraphs(root), thumb: captureThumb(root) });
