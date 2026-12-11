// CR-05 · ⓘ "What is this page?" button on every screen, the card it opens, and showing each card once automatically.
import { GUIDE, guideKey } from '../data/guide.js';
import { esc, toast } from './util.js';
import { THEMES, getTheme, nextTheme } from './theme.js';
import { meaning } from '../data/readouts.js';

const SEEN = 'klab.guideSeen';
const seen = () => { try { return JSON.parse(localStorage.getItem(SEEN) || '{}'); } catch (e) { return {}; } };
const markSeen = k => { try { const s = seen(); s[k] = 1; localStorage.setItem(SEEN, JSON.stringify(s)); } catch (e) { } };
export const resetSeen = () => { try { localStorage.removeItem(SEEN); } catch (e) { } };

let open = null;
export function openGuide(key) {
  const g = GUIDE[key]; if (!g || open) return;
  markSeen(key);
  const o = document.createElement('div'); o.className = 'overlay guide'; o.style.cursor = 'default';
  const list = (h, a) => (a && a.length ? `<div class="code gh">${h}</div><ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  o.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="About this page: ${esc(g.title)}">
    <div class="code">ABOUT THIS PAGE</div><div class="gt">${esc(g.title)}</div>
    <p class="gw">${esc(g.what)}</p>${list('HOW TO USE IT', g.how)}${list('WHAT THE NUMBERS MEAN', g.nums)}
    ${g.try ? `<div class="gtry"><div class="code gh" style="margin-top:0">TRY THIS</div>${esc(g.try)}</div>` : ''}
    <div class="row" style="justify-content:space-between;margin-top:14px;gap:8px;flex-wrap:wrap"><a class="btn g sm" href="#/start" data-x>Tour of the whole app</a><button class="btn sm" data-x>Got it</button></div></div>`;
  const close = () => { o.remove(); open = null; document.removeEventListener('keydown', esc_); window.removeEventListener('hashchange', close); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-x]')) close(); });
  document.addEventListener('keydown', esc_); window.addEventListener('hashchange', close);   // leaving the page closes its card
  document.body.appendChild(o); open = o; o.querySelector('button[data-x]').focus();
}

function paint(tb) { const t = THEMES.find(x => x.id === getTheme()); if (tb.dataset.t === t.id) return; tb.dataset.t = t.id; tb.innerHTML = t.icon + '<span class="bl">Colours</span>'; tb.title = 'Colours: ' + t.name + ' (tap to change)'; tb.setAttribute('aria-label', 'Colour theme: ' + t.name + '. Tap to change.'); }

const SHORT = { bSave: 'Save', bCmp: 'Compare', bReset: 'Reset' };
/** Keeps the header buttons (colours, ⓘ About, Settings) on every screen, labels icon buttons, and shows a slim
 *  "new here?" banner the first time a screen is visited (A3: a banner, not a pop-up; ⓘ opens the full card). */
export function installGuide(main) {
  const ensure = () => {
    const top = main.querySelector('.top'); if (!top) return;
    const key = guideKey(location.hash), onSky = /^#\/?sky/.test(location.hash), onSettings = /^#\/?settings/.test(location.hash);
    let wrap = top.querySelector(':scope > .topbtns');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'topbtns'; [...top.children].slice(1).forEach(k => wrap.appendChild(k)); top.appendChild(wrap); }
    let b = wrap.querySelector('.ibtn');
    if (!b) { b = document.createElement('button'); b.className = 'btn g sm gbtn ibtn'; b.setAttribute('aria-label', 'What is this page?'); b.title = 'What is this page?'; b.innerHTML = 'ⓘ<span class="bl">About</span>'; wrap.prepend(b); b.onclick = () => openGuide(guideKey(location.hash)); }
    let tb = wrap.querySelector('.tbtn');
    if (!tb && !onSky) { tb = document.createElement('button'); tb.className = 'btn g sm gbtn tbtn'; wrap.prepend(tb);
      tb.onclick = () => { const n = nextTheme(); paint(tb); toast('Colours: ' + n.name); }; }
    if (tb) paint(tb);
    if (!onSettings && !wrap.querySelector('a[href="#/settings"]')) { const sb = document.createElement('a'); sb.className = 'btn g sm gbtn sbtn'; sb.href = '#/settings'; sb.title = 'Settings'; sb.setAttribute('aria-label', 'Settings'); sb.innerHTML = '⚙<span class="bl">Settings</span>'; wrap.appendChild(sb); }
    // A5: short text labels on the icon buttons over the pictures (shown where there is room), and tooltips
    main.querySelectorAll('.iconbtn:not([data-lb])').forEach(btn => { btn.dataset.lb = '1'; if (!btn.title) btn.title = btn.getAttribute('aria-label') || '';
      const t = SHORT[btn.id]; if (t) { btn.classList.add('withlbl'); btn.insertAdjacentHTML('beforeend', `<span class="bl">${t}</span>`); } });
    // A3: first visit → a slim banner under the header
    if (key !== 'start' && GUIDE[key] && !seen()[key] && !main.querySelector('.gbanner')) {
      const g = GUIDE[key], bn = document.createElement('div'); bn.className = 'gbanner'; bn.setAttribute('role', 'note');
      bn.innerHTML = `<span class="gbi">ⓘ</span><div class="gbt"><b>New here?</b> ${esc(g.what)}</div><div class="gbb"><button class="btn sm" data-g="open">How it works</button><button class="btn g sm" data-g="x" aria-label="Dismiss">✕</button></div>`;
      top.insertAdjacentElement('afterend', bn); setTimeout(() => { if (bn.isConnected) markSeen(key); }, 1200);   // counted as seen only once it has stayed on screen
      bn.querySelector('[data-g="open"]').onclick = () => { markSeen(key); bn.remove(); openGuide(key); };
      bn.querySelector('[data-g="x"]').onclick = () => { markSeen(key); bn.remove(); };
    }
  };
  new MutationObserver(ensure).observe(main, { childList: true, subtree: true });
  ensure();
  // B3: tap a readout on a simulation to see what it means
  let pop = null; const closePop = () => { if (pop) { pop.remove(); pop = null; } };
  main.addEventListener('click', e => {
    const ro = e.target.closest('.ws:not(.skyws) .ro'); const m = /^#\/?lab\/([a-z]+)/.exec(location.hash);
    if (!ro || !m) return; const k = ro.querySelector('.k'); if (!k) return;
    const label = k.textContent.trim(), txt = meaning(m[1], label); closePop(); if (!txt) return;
    pop = document.createElement('div'); pop.className = 'ropop'; pop.setAttribute('role', 'tooltip');
    pop.innerHTML = `<b>${esc(label)}</b><div>${esc(txt)}</div>`; document.body.appendChild(pop);
    const r = ro.getBoundingClientRect(), w = Math.min(320, innerWidth - 16), left = Math.max(8, Math.min(innerWidth - w - 8, r.left));
    pop.style.width = w + 'px'; pop.style.left = left + 'px';
    const below = r.bottom + 6, h = pop.offsetHeight; pop.style.top = (below + h < innerHeight - 70 ? below : Math.max(8, r.top - h - 6)) + 'px';
    e.stopPropagation();
  });
  document.addEventListener('click', e => { if (pop && !e.target.closest('.ropop')) closePop(); });
  window.addEventListener('scroll', closePop, { passive: true }); window.addEventListener('hashchange', closePop);
}
