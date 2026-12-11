// Astronomical time scales. UTC (civil, displayed) → TAI → TT (ephemerides); UTC → UT1 (Earth rotation).
// Leap-second table: TAI − UTC in seconds, effective from the given UTC date (IERS Bulletin C). Last entry: 2017-01-01.
export const LEAP = [
  ['1972-01-01',10],['1972-07-01',11],['1973-01-01',12],['1974-01-01',13],['1975-01-01',14],['1976-01-01',15],['1977-01-01',16],
  ['1978-01-01',17],['1979-01-01',18],['1980-01-01',19],['1981-07-01',20],['1982-07-01',21],['1983-07-01',22],['1985-07-01',23],
  ['1988-01-01',24],['1990-01-01',25],['1991-01-01',26],['1992-07-01',27],['1993-07-01',28],['1994-07-01',29],['1996-01-01',30],
  ['1997-07-01',31],['1999-01-01',32],['2006-01-01',33],['2009-01-01',34],['2012-07-01',35],['2015-07-01',36],['2017-01-01',37]
].map(([d, s]) => [Date.parse(d + 'T00:00:00Z'), s]);
export const LEAP_TABLE_CHECKED = '2026-12-11'; // IERS Bulletin C 72: no leap second at end of Dec 2026
export const TT_MINUS_TAI = 32.184;

export function taiMinusUtc(dateUtc) { let s = 10; for (const [t, v] of LEAP) if (dateUtc.getTime() >= t) s = v; return s; }
export const ttMinusUtc = dateUtc => taiMinusUtc(dateUtc) + TT_MINUS_TAI;

/** Julian Date of a JS Date (UTC-based instant). */
export const julianDateUTC = d => d.getTime() / 86400000 + 2440587.5;
/** JD in TT: for ephemerides. */
export const jdTT = d => julianDateUTC(d) + ttMinusUtc(d) / 86400;
/** JD in UT1: for Earth rotation. dut1 = UT1 − UTC in seconds (IERS Bulletin A); |dut1| < 0.9 s. */
export const jdUT1 = (d, dut1 = 0) => julianDateUTC(d) + dut1 / 86400;
/** ΔT = TT − UT1 (seconds). */
export const deltaT = (d, dut1 = 0) => ttMinusUtc(d) - dut1;

/** Earth Rotation Angle (IAU 2000), radians, from UT1. */
export function earthRotationAngle(jdUt1) {
  // θ = 2π(0.7790572732640 + 1.00273781191135448·Du); split Du into whole days + fraction for precision
  const Du = jdUt1 - 2451545.0, frac = Du - Math.floor(Du);
  const turns = frac + 0.7790572732640 + 0.00273781191135448 * Du;
  return ((2 * Math.PI * (turns % 1)) + 2 * Math.PI) % (2 * Math.PI);
}
/** Greenwich mean sidereal time (IAU 2006, ERA-based), radians. Needs UT1 and TT. */
export function gmst(d, dut1 = 0) {
  const era = earthRotationAngle(jdUT1(d, dut1)), T = (jdTT(d) - 2451545.0) / 36525;
  const arcsec = 0.014506 + 4612.156534 * T + 1.3915817 * T * T - 0.00000044 * T ** 3 - 0.000029956 * T ** 4;
  return ((era + arcsec * Math.PI / 648000) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
}
