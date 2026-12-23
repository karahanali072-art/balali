/* Çiçekten devralınan yardımcılar, gürültü ve samanyolu */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const backOut = t => { const c = 1.6; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

function hash2(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}
function fbm(x, y) {
  let s = 0, a = .5;
  for (let o = 0; o < 5; o++) { s += a * vnoise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 31; a *= .5; }
  return s;
}
function makeNebula(w, h) {
  const c = mk(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), D = img.data, r = mulberry32(77);
  // samanyolu: sol alttan sağ üste uzanan, alan bükülmesiyle (domain warp) kıvrılan ince bir bant
  const ax = -.05, ay = 1.05, bx = 1.05, by = -.05, lx = bx - ax, ly = by - ay, ll = Math.hypot(lx, ly);
  const sc = 3 / Math.max(w, h);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const u = px / w, v = py / h;
    const dist = ((u - ax) * ly - (v - ay) * lx) / ll;
    const X = px * sc, Y = py * sc;
    const q1 = fbm(X + 1.7, Y + 9.2), q2 = fbm(X + 8.3, Y + 2.8);
    const warp = fbm(X + 2.2 * q1, Y + 2.2 * q2);
    const band = Math.exp(-(((dist + (warp - .5) * .12) / .17) ** 2));
    let dens = band * smooth(.3, .85, warp);
    const lane = smooth(.5, .72, fbm(X * 2.4 + 5, Y * 2.4 + 1)) * Math.exp(-(((dist - .01) / .05) ** 2));
    dens *= 1 - .75 * lane;
    const hue = fbm(X * .8 + 11, Y * .8 + 4);
    const cr = lerp(38, 170, smooth(.35, .7, hue)), cg = lerp(52, 82, hue), cb = lerp(130, 160, hue);
    const core = Math.exp(-((dist / .05) ** 2)) * band * .5;
    const o = (py * w + px) * 4;
    D[o] = cr + core * 70; D[o + 1] = cg + core * 70; D[o + 2] = cb + core * 60;
    D[o + 3] = 255 * clamp(dens * .8 + core * .2, 0, .75);
  }
  x.putImageData(img, 0, 0);
  // bant boyunca yoğun, soluk yıldız tozu
  for (let i = 0; i < 2600; i++) {
    const t = r(), off = (r() + r() + r() + r() - 2) * .075;
    const px = (lerp(-.05, 1.05, t) + off) * w, py = (lerp(1.05, -.05, t) + off) * h;
    x.fillStyle = `rgba(230,226,255,${.05 + r() ** 2 * .45})`;
    x.fillRect(px, py, 1, 1);
  }
  // uzak sarmal galaksi
  x.save(); x.translate(w * .84, h * .1); x.rotate(-.5); x.scale(1, .42);
  const G = w * .055;
  const gc = x.createRadialGradient(0, 0, 0, 0, 0, G * .5);
  gc.addColorStop(0, 'rgba(255,240,225,.75)'); gc.addColorStop(1, 'rgba(200,190,255,0)');
  x.fillStyle = gc; x.beginPath(); x.arc(0, 0, G * .5, 0, TAU); x.fill();
  for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 260; i++) {
    const th = i / 260 * 3.4 * Math.PI, rad = G * .12 * Math.exp(.19 * th), a = th + arm * Math.PI + (r() - .5) * .35;
    x.fillStyle = `rgba(${200 + r() * 40},${200 + r() * 30},255,${(.5 - i / 600) * r()})`;
    x.fillRect(Math.cos(a) * rad, Math.sin(a) * rad, 1.2, 1.2);
  }
  x.restore();
  // halkalı uzak gezegen
  const P = { x: w * .88, y: h * .83, r: w * .045 };
  const ring = (front) => {
    x.save(); x.translate(P.x, P.y); x.rotate(-.35); x.scale(1, .3);
    x.strokeStyle = 'rgba(215,195,165,.55)'; x.lineWidth = P.r * .5;
    x.beginPath(); x.arc(0, 0, P.r * 2, front ? 0 : Math.PI, front ? Math.PI : TAU); x.stroke();
    x.strokeStyle = 'rgba(180,160,135,.35)'; x.lineWidth = P.r * .2;
    x.beginPath(); x.arc(0, 0, P.r * 2.45, front ? 0 : Math.PI, front ? Math.PI : TAU); x.stroke();
    x.restore();
  };
  ring(false);
  const pg = x.createRadialGradient(P.x - P.r * .4, P.y - P.r * .4, P.r * .1, P.x, P.y, P.r);
  pg.addColorStop(0, '#d9b98f'); pg.addColorStop(.6, '#8a6a52'); pg.addColorStop(1, '#2a1f22');
  x.fillStyle = pg; x.beginPath(); x.arc(P.x, P.y, P.r, 0, TAU); x.fill();
  ring(true);
  return c;
}
