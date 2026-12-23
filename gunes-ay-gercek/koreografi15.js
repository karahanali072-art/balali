/* 15 saniyelik sürüm: 4 ağır ölçü. Adım, tek dönüş, tutulma, kalp. */
import { RS, RM, TAU, clamp, lerp, ease, bump, heart } from './koreografi.js';
export { RS, RM, TAU, clamp, lerp, ease, bump, heart };
export const BARS = 4;
export const heartU = b => lerp(Math.PI, 0, ease(2.35, 3.15, b));
export const Z = { kE: [3, 3.01], kGeri: [3.0, 3.4], kalp: 2.35, sicak: [3.05, 3.35], akis: [[90, 91], [92, 93]], sac: [2.72, 1.5], ecl: [[2.4, 2.7], [3.2, 3.5]], isik: [[2.05, 2.6], [3.22, 3.65]], elmas: [2.6, 3.29], kam: [[2, 2.8], [3.2, 4.2]], yor: [.9, 2.6], hiza: [[2.0, 2.7], [3.2, 3.85]], kuyruk: [.2, 2.2], ac: [-.06, .1], kapa: .12 };
const P = (x, y, z = 0, roll = 0, pitch = 0, yaw = 0) => ({ x, y, z, roll, pitch, yaw });
const mix = (o, q, w) => { const m = {}; for (const k in q) m[k] = lerp(o[k], q[k], w); return m; };
export function pose(b) {
  /* güneş ileri, ay geri; sonra ay ileri, güneş geri */
  const go = c => ease(.04, .5, c) - ease(.54, 1.06, c), a = go(b), m = go(b - .04), h = .26 * (bump(.04, .5, b) + bump(.54, 1.06, b));
  const A = [P(-2.55 + 1.15 * a, .05 + h, -1.0 + 2.2 * a), P(1.75 + 1.1 * m, .5 + h, 1.0 - 2.4 * m, -.06 - .2 * m, .04, -.22 * m)];
  /* ay güneşin arkasından dolanır ve tam önünde durur */
  const th = Math.PI - TAU * .75 * ease(.72, 3.0, b), c = Math.cos(th), z = Math.sin(th);
  const O = [P(2.0 * c, .5 - .5 * z, 5 * z), P(-2.4 * c, .6 + .75 * z, -5.6 * z, -.12 + .16 * c, 0, -.5 * z)];
  const w1 = ease(.7, 1.25, b); let r = A.map((q, i) => mix(q, O[i], w1));
  const w2 = ease(2.0, 2.7, b), o = ease(3.2, 3.85, b), g = w2 * (1 - o), sw = Math.sin((b - 3.6) * Math.PI) * o;
  const E = [P(-1.75 * o, .8, 0), P(1.95 * o, .8, 11.6 * (1 - o), -.12 - .12 * o + .05 * sw)];
  return r.map((q, i) => mix(q, E[i], w2));
}
