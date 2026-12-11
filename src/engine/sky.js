// Sky positions computed on the device (spec 4.7). Methods from J. Meeus, Astronomical Algorithms (2nd ed.):
// planets ch. 32–33 (VSOP87D, light-time, FK5 correction, aberration, nutation), Sun ch. 25, Moon ch. 47,
// nutation ch. 22, parallax ch. 40, horizontal coordinates ch. 13. Time scales per change C-01: TT for ephemerides, UT1 for
// Earth rotation. Output is apparent, topocentric, airless (refraction is added separately for display).
import { SKY } from './sky-data.js';
import { jdTT, gmst } from './timescales.js';

const D2R = Math.PI / 180, AS2R = Math.PI / 648000, TAU = 2 * Math.PI;
const norm = a => ((a % TAU) + TAU) % TAU;
export const BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

function series(S, tau) { let sum = 0, p = 1; for (const s of S) { let t = 0; for (const [A, B, C] of s) t += A * Math.cos(B + C * tau); sum += t * p; p *= tau; } return sum * 1e-8; }
/** Heliocentric ecliptic coordinates of date (VSOP87D): L, B in radians, R in AU. tau = Julian millennia TT from J2000. */
export function vsop(name, tau) { const d = SKY.vsop[name]; return [norm(series(d.L, tau)), series(d.B, tau), series(d.R, tau)]; }

/** Nutation in longitude and obliquity (rad), and true obliquity (rad); T = Julian centuries TT from J2000. */
export function nutation(T) {
  const D = (297.85036 + 445267.111480 * T - 0.0019142 * T * T + T ** 3 / 189474) * D2R, M = (357.52772 + 35999.050340 * T - 0.0001603 * T * T - T ** 3 / 300000) * D2R,
    Mp = (134.96298 + 477198.867398 * T + 0.0086972 * T * T + T ** 3 / 56250) * D2R, F = (93.27191 + 483202.017538 * T - 0.0036825 * T * T + T ** 3 / 327270) * D2R,
    Om = (125.04452 - 1934.136261 * T + 0.0020708 * T * T + T ** 3 / 450000) * D2R;
  let dpsi = 0, deps = 0;
  SKY.nutArg.forEach((a, i) => { const arg = a[0] * D + a[1] * M + a[2] * Mp + a[3] * F + a[4] * Om, s = SKY.nutSin[i], c = SKY.nutCos[i]; dpsi += (s[0] + s[1] * T) * Math.sin(arg); if (c) deps += (c[0] + c[1] * T) * Math.cos(arg); });   // the obliquity table has 49 rows (later terms have no cosine part)
  dpsi *= 1e-4 * AS2R; deps *= 1e-4 * AS2R;
  const U = T / 100, eps0 = (84381.448 + U * (-4680.93 + U * (-1.55 + U * (1999.25 + U * (-51.38 + U * (-249.67 + U * (-39.05 + U * (7.12 + U * (27.87 + U * (5.79 + U * 2.45)))))))))) * AS2R;
  return { dpsi, deps, eps0, eps: eps0 + deps };
}
const fk5 = (lam, bet, T) => { const Lp = lam - (1.397 * T + 0.00031 * T * T) * D2R; return [lam + (-0.09033 + 0.03916 * (Math.cos(Lp) + Math.sin(Lp)) * Math.tan(bet)) * AS2R, bet + 0.03916 * (Math.cos(Lp) - Math.sin(Lp)) * AS2R]; };
function aberration(lam, bet, T) {   // Meeus 23.2 (ecliptic form)
  const k = 20.49552 * AS2R, L0 = (280.46646 + 36000.76983 * T + 0.0003032 * T * T) * D2R, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * D2R,
    C = ((1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M)) * D2R, sun = L0 + C,
    e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T, pi = (102.93735 + 1.71946 * T + 0.00046 * T * T) * D2R;
  return [lam + (-k * Math.cos(sun - lam) + e * k * Math.cos(pi - lam)) / Math.cos(bet), bet - k * Math.sin(bet) * (Math.sin(sun - lam) - e * Math.sin(pi - lam))];
}
const toEq = (lam, bet, eps) => [norm(Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps), Math.cos(lam))), Math.asin(Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam))];

/** Apparent geocentric ecliptic longitude/latitude (rad) and distance (AU) of a body at Julian Date TT. */
export function geocentric(body, jde) {
  const T = (jde - 2451545) / 36525, tau = T / 10, N = nutation(T);
  let lam, bet, dist;
  if (body === 'Moon') {
    const Lp = (218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + T ** 3 / 538841 - T ** 4 / 65194000) * D2R, D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + T ** 3 / 545868 - T ** 4 / 113065000) * D2R,
      M = (357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + T ** 3 / 24490000) * D2R, Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + T ** 3 / 69699 - T ** 4 / 14712000) * D2R,
      F = (93.2720950 + 483202.0175233 * T - 0.0036539 * T * T - T ** 3 / 3526000 + T ** 4 / 863310000) * D2R, A1 = (119.75 + 131.849 * T) * D2R, A2 = (53.09 + 479264.290 * T) * D2R, A3 = (313.45 + 481266.484 * T) * D2R,
      E = 1 - 0.002516 * T - 0.0000074 * T * T, ef = m => (Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1);
    let sl = 0, sr = 0, sb = 0;
    for (const [d, m, mp, f, l, r] of SKY.moonLR) { const a = d * D + m * M + mp * Mp + f * F, k = ef(m); sl += l * k * Math.sin(a); sr += r * k * Math.cos(a); }
    for (const [d, m, mp, f, b] of SKY.moonB) sb += b * ef(m) * Math.sin(d * D + m * M + mp * Mp + f * F);
    sl += 3958 * Math.sin(A1) + 1962 * Math.sin(Lp - F) + 318 * Math.sin(A2);
    sb += -2235 * Math.sin(Lp) + 382 * Math.sin(A3) + 175 * Math.sin(A1 - F) + 175 * Math.sin(A1 + F) + 127 * Math.sin(Lp - Mp) - 115 * Math.sin(Lp + Mp);
    lam = Lp + sl * 1e-6 * D2R + N.dpsi; bet = sb * 1e-6 * D2R; dist = (385000.56 + sr / 1000) / 149597870.7;   // AU
    return { lam: norm(lam), bet, dist, N };
  }
  const [L0, B0, R0] = vsop('Earth', tau);
  if (body === 'Sun') { [lam, bet] = fk5(L0 + Math.PI, -B0, T); lam += N.dpsi - 20.4898 * AS2R / R0; return { lam: norm(lam), bet, dist: R0, N }; }
  let x, y, z, delta = 0, tl = 0;
  for (let i = 0; i < 4; i++) {   // light-time iteration
    const [L, B, R] = vsop(body, (jde - tl - 2451545) / 365250);
    x = R * Math.cos(B) * Math.cos(L) - R0 * Math.cos(B0) * Math.cos(L0); y = R * Math.cos(B) * Math.sin(L) - R0 * Math.cos(B0) * Math.sin(L0); z = R * Math.sin(B) - R0 * Math.sin(B0);
    delta = Math.hypot(x, y, z); tl = 0.0057755183 * delta;
  }
  lam = Math.atan2(y, x); bet = Math.atan2(z, Math.hypot(x, y));
  [lam, bet] = aberration(lam, bet, T); [lam, bet] = fk5(lam, bet, T); lam += N.dpsi;
  return { lam: norm(lam), bet, dist: delta, N };
}

/** Topocentric apparent RA/Dec (rad, equator and equinox of date) and airless azimuth/altitude (rad; azimuth from north through east).
 *  date: JS Date (UTC). site: {lat, lon (deg, east +), h (km)}. dut1: UT1 − UTC (s). */
export function position(body, date, site, dut1 = 0) {
  const jde = jdTT(date), g = geocentric(body, jde), { eps, dpsi } = g.N;
  let [ra, dec] = toEq(g.lam, g.bet, eps);
  const theta = norm(gmst(date, dut1) + dpsi * Math.cos(eps)), lst = theta + site.lon * D2R;   // apparent sidereal time
  // parallax (Meeus ch. 40), WGS-84-like flattening as in Meeus
  const phi = site.lat * D2R, f = 1 / 298.257, u = Math.atan((1 - f) * Math.tan(phi)), H0 = site.h * 1000 / 6378140,
    rs = (1 - f) * Math.sin(u) + H0 * Math.sin(phi), rc = Math.cos(u) + H0 * Math.cos(phi), sinpi = (6378.14 / 149597870.7) / g.dist, H = lst - ra;
  const dra = Math.atan2(-rc * sinpi * Math.sin(H), Math.cos(dec) - rc * sinpi * Math.cos(H));
  const dect = Math.atan2((Math.sin(dec) - rs * sinpi) * Math.cos(dra), Math.cos(dec) - rc * sinpi * Math.cos(H));
  ra = norm(ra + dra); dec = dect; const Ht = lst - ra;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(Ht));
  const az = norm(Math.atan2(Math.sin(Ht), Math.cos(Ht) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) + Math.PI);
  return { ra, dec, az, alt, dist: g.dist, lam: g.lam, bet: g.bet };
}
/** Atmospheric refraction for display (Bennett / Meeus 16.4), degrees added to the true altitude. */
export const refraction = altDeg => (altDeg < -1 ? 0 : 1.02 / Math.tan((altDeg + 10.3 / (altDeg + 5.11)) * D2R) / 60);
/** Moon phase: illuminated fraction and phase angle (Meeus ch. 48, simplified using elongation). */
export function moonPhase(date) { const jde = jdTT(date), m = geocentric('Moon', jde), s = geocentric('Sun', jde);
  const cosE = Math.cos(m.bet) * Math.cos(m.lam - s.lam), elong = Math.acos(cosE), i = Math.atan2(s.dist * Math.sin(elong), m.dist - s.dist * cosE);
  const waxing = norm(m.lam - s.lam) < Math.PI; return { fraction: (1 + Math.cos(i)) / 2, waxing, elongation: elong }; }
export const SITES = { Ahmedabad: { lat: 23.0225, lon: 72.5714, h: 0.053 }, Mumbai: { lat: 19.0760, lon: 72.8777, h: 0.014 } };
/** Precess J2000 RA/Dec (rad) to the mean equator and equinox of date (Meeus 21.4, rigorous). Stars on the map are shown
 *  at mean place of date (nutation and aberration, under 40″, are ignored for star plotting). */
export function precessFromJ2000(ra, dec, jde) {
  const T = (jde - 2451545) / 36525, a = AS2R;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) * a, z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) * a, th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) * a;
  const A = Math.cos(dec) * Math.sin(ra + zeta), B = Math.cos(th) * Math.cos(dec) * Math.cos(ra + zeta) - Math.sin(th) * Math.sin(dec), C = Math.sin(th) * Math.cos(dec) * Math.cos(ra + zeta) + Math.cos(th) * Math.sin(dec);
  return [norm(Math.atan2(A, B) + z), Math.asin(Math.max(-1, Math.min(1, C)))];
}
/** Horizontal coordinates (rad) from RA/Dec (rad) for a local apparent sidereal time and latitude (rad). */
export function toHorizon(ra, dec, lst, phi) { const H = lst - ra, alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  return [norm(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) + Math.PI), alt]; }
/** Local apparent sidereal time (rad). */
export function lstAt(date, lonDeg, dut1 = 0) { const T = (jdTT(date) - 2451545) / 36525, N = nutation(T); return norm(gmst(date, dut1) + N.dpsi * Math.cos(N.eps) + lonDeg * D2R); }
/** Times (Date) when a body crosses altitude h0 (deg) going up and down within 24 h after `from`. h0: −0.833 for Sun (refraction + radius), +0.125 for the Moon (Meeus ch. 15). */
export function riseSet(body, from, site, h0) {
  const f = t => position(body, new Date(t), site).alt / D2R - h0, step = 20 * 60000, res = { rise: null, set: null };
  let t = from.getTime(), p = f(t);
  for (let k = 1; k <= 72 && !(res.rise && res.set); k++) { const t2 = t + step, q = f(t2);
    if ((p < 0) !== (q < 0)) { let a = t, b = t2, fa = p; for (let i = 0; i < 25; i++) { const m = (a + b) / 2, fm = f(m); if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m; }
      const when = new Date((a + b) / 2); if (p < 0 && !res.rise) res.rise = when; if (p >= 0 && !res.set) res.set = when; }
    t = t2; p = q; }
  return res;
}
