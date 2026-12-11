// CR-05 · ⓘ "What is this page?" button on every screen, the card it opens, and showing each card once automatically.
import { GUIDE, guideKey } from '../data/guide.js';
import { esc, toast } from './util.js';
import { THEMES, getTheme, nextTheme } from './theme.js';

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
  const close = () => { o.remove(); open = null; document.removeEventListener('keydown', esc_); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-x]')) close(); });
  document.addEventListener('keydown', esc_);
  document.body.appendChild(o); open = o; o.querySelector('button[data-x]').focus();
}

function paint(tb) { const t = THEMES.find(x => x.id === getTheme()); if (tb.dataset.t === t.id) return; tb.dataset.t = t.id; tb.textContent = t.icon; tb.title = 'Colours: ' + t.name + ' (tap to change)'; tb.setAttribute('aria-label', 'Colour theme: ' + t.name + '. Tap to change.'); }

/** Keeps an ⓘ button in each screen's header and shows a screen's card the first time it is visited. */
export function installGuide(main) {
  let lastKey = null, timer = 0;
  const ensure = () => {
    const top = main.querySelector('.top'); if (!top) return;
    const key = guideKey(location.hash);
    let wrap = top.querySelector(':scope > .topbtns');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'topbtns'; [...top.children].slice(1).forEach(k => wrap.appendChild(k)); top.appendChild(wrap); }
    let b = wrap.querySelector('.ibtn');
    if (!b) { b = document.createElement('button'); b.className = 'btn g sm gbtn ibtn'; b.setAttribute('aria-label', 'What is this page?'); b.title = 'What is this page?'; b.textContent = 'ⓘ'; wrap.prepend(b); }
    b.onclick = () => openGuide(guideKey(location.hash));
    let tb = wrap.querySelector('.tbtn'); const onSky = /^#\/?sky/.test(location.hash);
    if (!tb && !onSky) { tb = document.createElement('button'); tb.className = 'btn g sm gbtn tbtn'; wrap.prepend(tb);
      tb.onclick = () => { const n = nextTheme(); paint(tb); toast('Colours: ' + n.name); }; }
    if (tb) paint(tb);
    if (key !== lastKey) {
      lastKey = key; clearTimeout(timer);
      if (key !== 'start' && GUIDE[key] && !seen()[key]) timer = setTimeout(() => { if (guideKey(location.hash) === key && !document.querySelector('.overlay')) openGuide(key); }, 700);
    }
  };
  new MutationObserver(ensure).observe(main, { childList: true, subtree: true });
  window.addEventListener('hashchange', () => { lastKey = null; });
  ensure();
}
