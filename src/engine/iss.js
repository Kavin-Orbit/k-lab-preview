// ISS passes (spec 4.7): SGP4 orbit propagation (satellite.js, MIT) from the daily orbit data (TLE), observer look angles,
// pass search with 1-second refinement, and visibility (ISS in sunlight while the observer's sky is dark).
import { twoline2satrec, propagate, gstime, eciToEcf, ecfToLookAngles, degreesToRadians } from '../../vendor/satellite/index.js';
import { geocentric, nutation } from './sky.js';
import { jdTT } from './timescales.js';

const R2D = 180 / Math.PI;
export function parseTLE(text) {
  const L = String(text).split(/\r?\n/).map(l => l.trimEnd()).filter(Boolean), i = L.findIndex(l => l.startsWith('1 '));
  if (i < 0 || !L[i + 1] || !L[i + 1].startsWith('2 ')) throw new Error('Orbit data not recognised');
  const sum = l => [...l.slice(0, 68)].reduce((a, c) => a + (/\d/.test(c) ? +c : c === '-' ? 1 : 0), 0) % 10;
  if (sum(L[i]) !== +L[i][68] || sum(L[i + 1]) !== +L[i + 1][68]) throw new Error('Orbit data checksum failed');
  const rec = twoline2satrec(L[i], L[i + 1]), yr = +L[i].slice(18, 20), day = +L[i].slice(20, 32);
  const epoch = new Date(Date.UTC(yr < 57 ? 2000 + yr : 1900 + yr, 0, 1) + (day - 1) * 86400000);
  return { rec, epoch, name: i > 0 ? L[i - 1].trim() : 'ISS' };
}
/** Look angles (deg) and range (km) of the satellite from a site {lat, lon, h km} at a Date; plus the ECI position (km). */
export function look(sat, date, site) {
  const pv = propagate(sat.rec, date); if (!pv || !pv.position) return null;
  const g = gstime(date), ecf = eciToEcf(pv.position, g), obs = { latitude: degreesToRadians(site.lat), longitude: degreesToRadians(site.lon), height: site.h };
  const la = ecfToLookAngles(obs, ecf); return { az: la.azimuth * R2D, el: la.elevation * R2D, range: la.rangeSat, eci: pv.position };
}
/** Unit vector to the Sun in the (approximately) true-of-date equatorial frame, used for the ISS shadow test. */
function sunVec(date) { const s = geocentric('Sun', jdTT(date)), e = s.N.eps, x = Math.cos(s.bet) * Math.cos(s.lam), y = Math.cos(s.bet) * Math.sin(s.lam), z = Math.sin(s.bet);
  return [x, y * Math.cos(e) - z * Math.sin(e), y * Math.sin(e) + z * Math.cos(e)]; }
/** True when the satellite is in sunlight (cylindrical Earth-shadow model). */
export function sunlit(eci, date) { const s = sunVec(date), d = eci.x * s[0] + eci.y * s[1] + eci.z * s[2]; if (d > 0) return true;
  const px = eci.x - d * s[0], py = eci.y - d * s[1], pz = eci.z - d * s[2]; return Math.hypot(px, py, pz) > 6378.137; }
/** Sun altitude (deg) at the site — via the full Sky engine. */
import { position } from './sky.js';
export const sunAlt = (date, site) => position('Sun', date, site).alt * R2D;

/** Passes above minEl (deg) between start and end (Dates). Each: rise, peak, set (Date), maxEl (deg), azimuths, visible flag. */
export function passes(sat, site, start, end, minEl = 10, stepS = 20) {
  const out = [], el = t => { const l = look(sat, new Date(t), site); return l ? l.el - minEl : -90; };
  const edge = (a, b, up) => { for (let k = 0; k < 30 && b - a > 500; k++) { const m = (a + b) / 2; ((el(m) > 0) === up ? (b = m) : (a = m)); } return (a + b) / 2; };
  let t = start.getTime(), prev = el(t), riseT = prev > 0 ? t : null;
  for (t += stepS * 1000; t <= end.getTime(); t += stepS * 1000) {
    const v = el(t);
    if (prev <= 0 && v > 0) riseT = edge(t - stepS * 1000, t, true);
    if (prev > 0 && v <= 0 && riseT !== null) {
      const setT = edge(t - stepS * 1000, t, false); let a = riseT, b = setT;
      for (let k = 0; k < 60; k++) { const m1 = a + (b - a) * 0.382, m2 = a + (b - a) * 0.618; el(m1) > el(m2) ? (b = m2) : (a = m1); }
      const peakT = (a + b) / 2, pk = look(sat, new Date(peakT), site), r = look(sat, new Date(riseT), site), s2 = look(sat, new Date(setT), site);
      const lit = [riseT, peakT, setT].some(tt => sunlit(look(sat, new Date(tt), site).eci, new Date(tt))), dark = sunAlt(new Date(peakT), site) < -6;
      out.push({ rise: new Date(riseT), peak: new Date(peakT), set: new Date(setT), maxEl: pk.el, riseAz: r.az, setAz: s2.az, peakAz: pk.az, visible: lit && dark, sunlit: lit, dark });
      riseT = null;
    }
    prev = v;
  }
  return out;
}
/** Age of the orbit data in days, and the status the Sky screen shows (spec 3.2): fresh, stale (amber, over 3 days), expired (over 14 days, hidden). */
export function dataAge(epoch, now = new Date()) { const d = (now - epoch) / 86400000; return { days: d, status: d > 14 ? 'expired' : d > 3 ? 'stale' : 'fresh' }; }
export const compass = az => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((az % 360) + 360) % 360 / 45) % 8];
