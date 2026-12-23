/* Ağır dans. Birim: ölçü (4 ağır vuruş). Circe ~126 BPM; yarım zamanda 63 ağır vuruş/dk. */
export const BARS = 20, RS = 1.75, RM = 1.25;
export const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
export const bump = (a, b, x) => x <= a || x >= b ? 0 : Math.sin(Math.PI * (x - a) / (b - a)) ** 2;
/* her adım iki vuruş sürer: ağırlık aktarımı, sonra kısa bir bekleyiş */
const step = q => Math.floor(q) + ease(0, .86, q - Math.floor(q));
const tri = x => { const c = ((x % 4) + 4) % 4; return c < 2 ? c : 4 - c; };
export const heart = (th, s) => ({ x: s * .188 * 16 * Math.sin(th) ** 3, y: .188 * (13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) + .35 });
export const heartU = b => lerp(Math.PI, 0, ease(13.3, 15.4, b));
const P = (x, y, z = 0, roll = 0, pitch = 0, yaw = 0) => ({ x, y, z, roll, pitch, yaw });
const A = [
  [0, b => { const s = ease(-.3, 2.3, b), m = ease(.4, 2.6, b); // doğuş
    return [P(lerp(-7.5, -2.15, s), lerp(-8, -.5, s)), P(lerp(7, 2.35, m), lerp(8.5, .7, m), 0, lerp(-.5, -.08, m), 0, lerp(-1.6, 0, m))]; }],
  [2.6, b => { const s = bump(2.7, 3.6, b), m = bump(3.2, 4.2, b); // selam
    return [P(-2.15 + .35 * s, -.5 - .55 * s), P(2.35 - .25 * m, .7 - .7 * m, 0, -.08 + .5 * m, .3 * m)]; }],
  [4, b => { const q = (b - 4) * 2, a = step(q), m = step(q - .09); // güneş ileri, ay geri; sonra tersi
    const r = Math.sin(Math.PI * q) ** 2, d = Math.cos(Math.PI * q / 2);
    return [P(-2.9 + tri(a) * .8, -.35 + .28 * r, -1.2 + tri(a) * 1.3), P(1.35 + tri(m) * .85, .35 + .28 * r, 1.4 - tri(m) * 1.5, -.1 - .16 * d, .05, -.25 * d)]; }],
  [6.5, b => { const t = b - 6.5, th = Math.PI + TAU * (.40 * t + .038 * t * t), c = Math.cos(th), z = Math.sin(th), h = .9 * Math.sin(t * 1.5); // yörünge
    return [P(2.05 * c, -.62 * z + h, 5 * z), P(-2.35 * c, .72 * z + h, -5.4 * z, -.12 + .16 * c, .08 * z, .5 * Math.sin(th))]; }],
  [10, b => { const e = ease(10, 11.1, b), d = bump(10.7, 12, b); // ay döner, güneş üstüne eğilirken geriye yatar
    return [P(-1.75 + .55 * d, .1 + .55 * d, -.6), P(2.05 + .25 * d, .15 - .75 * d, .8, -.1 - .62 * d, -.1 * d, TAU * e)]; }],
  [11.6, b => { const e = ease(11.5, 12.5, b); // ayrılış
    return [P(lerp(-1.6, -1.95, e), lerp(.1, -4.4, e)), P(lerp(2.1, 2.5, e), lerp(.1, 4.2, e), 0, -.1 - .16 * e)]; }],
  [12.7, b => { const u = heartU(b), l = heart(u, -1), r = heart(u, 1), g = 1.62; // kalbi birlikte çizerler
    return [P(-Math.hypot(l.x, g), l.y, -1), P(Math.hypot(r.x, g), r.y, .6, .22 * Math.sin(u) - .1, 0, -.35 * Math.sin(u))]; }],
  [15.5, b => { const i = ease(15.6, 16.8, b), o = ease(17.7, 18.8, b), g = i * (1 - o); // tutulma
    return [P(lerp(-1.62, 0, i) - 1.75 * o, .8, -1 + g), P(lerp(1.62, 0, i) + 2.0 * o, .8, lerp(.6, 11.6, g), -.1 - .1 * o)]; }],
  [18.7, b => { const w = Math.sin((b - 18.7) * Math.PI); return [P(-1.75 + .14 * w, .8, 0), P(1.98 + .14 * w, .8, 0, -.2 + .09 * w)]; }],
];
/* sahnedeki ışık, toz ve kamera olaylarının zamanı (ölçü) */
export const Z = { kE: [16, 16.8], kGeri: [18.4, 19], kalp: 13.3, sicak: [15.2, 15.8], akis: [[11.7, 12.3], [13, 13.5]], sac: [16.8, 2.6], ecl: [[16.25, 16.8], [17.75, 18.25]], isik: [[15.8, 16.7], [17.8, 18.6]], elmas: [16.62, 17.86], kam: [[15.7, 17], [17.8, 19.2]], yor: [6.5, 10], hiza: [[15.6, 16.8], [17.7, 18.8]], kuyruk: [10.6, 3.6], ac: [0, .7], kapa: .75 };
export function pose(b) {
  let i = 0; while (i + 1 < A.length && b >= A[i + 1][0]) i++;
  let r = A[i][1](b);
  if (i) { const w = ease(0, A[i][0] === 12.7 ? 1.25 : .8, b - A[i][0]); if (w < 1) { const o = A[i - 1][1](b);
    r = r.map((q, j) => { const m = {}; for (const k in q) m[k] = lerp(k === 'yaw' ? Math.atan2(Math.sin(o[j][k] - q[k]), Math.cos(o[j][k] - q[k])) + q[k] : o[j][k], q[k], w); return m; }); } }
  return r;
}
