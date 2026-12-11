// CR-06 · Colour themes. Pictures (simulation stages, graphs, game boards) and the whole Sky screen always stay dark.
export const THEMES = [
  { id: 'dark', name: 'Dark', icon: '☾', meta: '#0A0B0D' },
  { id: 'midnight', name: 'Midnight blue', icon: '✦', meta: '#0B1426' },
  { id: 'light', name: 'Light', icon: '☀', meta: '#F4F5F7' }
];
export const getTheme = () => { try { const t = localStorage.getItem('klab.theme'); return THEMES.some(x => x.id === t) ? t : 'dark'; } catch (e) { return 'dark'; } };
/** Apply the chosen theme to the page; the Sky screen is kept dark to protect night vision. */
export function applyTheme(onSky = /^#\/?sky/.test(location.hash)) {
  const id = onSky ? 'dark' : getTheme(), t = THEMES.find(x => x.id === id);
  if (id === 'dark') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = id;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t.meta);
}
export function setTheme(id) { try { localStorage.setItem('klab.theme', id); } catch (e) { } applyTheme(); }
export function nextTheme() { const i = THEMES.findIndex(x => x.id === getTheme()), n = THEMES[(i + 1) % THEMES.length]; setTheme(n.id); return n; }
