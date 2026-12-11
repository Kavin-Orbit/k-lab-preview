// Seeded random numbers: xoshiro128** (Blackman & Vigna), 32-bit state words, seeded by splitmix32.
// Same seed → bit-identical sequence on every device (spec section 5, Monte Carlo).
function splitmix32(a) { return () => { a = (a + 0x9E3779B9) | 0; let z = a; z = Math.imul(z ^ (z >>> 16), 0x85EBCA6B); z = Math.imul(z ^ (z >>> 13), 0xC2B2AE35); return (z ^ (z >>> 16)) >>> 0; }; }
export function xoshiro128ss(seed) {
  const sm = splitmix32(seed >>> 0); let a = sm(), b = sm(), c = sm(), d = sm();
  if ((a | b | c | d) === 0) a = 1;
  const next = () => {
    const r = Math.imul(rotl(Math.imul(b, 5), 7), 9) >>> 0, t = b << 9;
    c ^= a; d ^= b; b ^= c; a ^= d; c ^= t; d = rotl(d, 11);
    return r;
  };
  // uniform double in [0, 1) with 53 random bits
  next.float = () => ((next() >>> 5) * 67108864 + (next() >>> 6)) / 9007199254740992;
  return next;
}
const rotl = (x, k) => (x << k) | (x >>> (32 - k));
/** The fixed, documented list of 200 seeds used by every Monte Carlo test: seed_i = 20261211 + 7919·i, i = 0…199. */
export const SEEDS = Array.from({ length: 200 }, (_, i) => 20261211 + 7919 * i);
