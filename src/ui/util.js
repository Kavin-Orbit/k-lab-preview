// Small UI helpers shared by all views.
export const $ = (s, el = document) => el.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function tex(src, display = true) { try { return window.katex.renderToString(src, { displayMode: display, throwOnError: false }); } catch (e) { return esc(src); } }
export function toast(msg, ms = 2400) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
/** Tap-to-expand equation: shows the equation large with a plain-language reading of each term. */
export function expandEq(html, legend) {
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<div class="box">${html}${legend ? `<div class="small muted" style="margin-top:14px">${legend}</div>` : ''}<div class="code" style="margin-top:16px">Tap anywhere to close</div></div>`;
  o.onclick = () => o.remove(); document.body.appendChild(o);
}
/** Keep a canvas's backing store matched to its CSS size × devicePixelRatio. Returns a getter for {w,h,dpr}. */
export function fitCanvas(canvas, onResize) {
  let size = { w: 1, h: 1, dpr: 1 };
  const ro = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    size = { w: r.width, h: r.height, dpr }; onResize && onResize(size);
  });
  ro.observe(canvas); return { get: () => size, stop: () => ro.disconnect() };
}
const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
/** Scientific notation with superscript exponent, e.g. 1.34×10⁻⁷ */
export function fmtE(x, d = 2) {
  if (!Number.isFinite(x)) return '—'; if (x === 0) return '0';
  const [m, e] = x.toExponential(d).split('e'); const ex = String(parseInt(e, 10));
  return ex === '0' ? m : `${m}×10${[...ex].map(c => SUP[c]).join('')}`;
}
export const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.05-4.95M5 4v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  compare: '<svg viewBox="0 0 24 24"><path d="M4 5h7v14H4zM13 5h7v14h-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
};
