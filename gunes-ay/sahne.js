/* Güneş ile Ay: ASCII vals. Zaman birimi ölçü (bar); tempo dışarıdan gelir. */
const W = 432, H = 600, k = .432, LH = 1389, COLS = 216, ROWS = 300;
const RS = 150, RM = 114, C = { x: 500, y: 690 }, BARS = 27;
const S = mk(W, H), sx = S.getContext('2d', { willReadFrequently: true });
const mix = (o, p, w) => { const r = {}; for (const q in o) r[q] = lerp(o[q], p[q], w); return r; };
const bump = (a, b, x) => x <= a || x >= b ? 0 : Math.sin(Math.PI * (x - a) / (b - a)) ** 2;
/* her vuruşta atılan yumuşak adım */
const stepE = v => Math.floor(v) + smooth(.05, .7, v - Math.floor(v));
const hop = v => Math.abs(Math.sin(Math.PI * v));

/* ---------- kalp eğrisi: yarısı güneşin, yarısı ayın ---------- */
const HS = 23;
function heart(u, side) {
  return { x: C.x + side * HS * 16 * Math.sin(u) ** 3,
    y: C.y - 10 - HS * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) };
}
const heartU = b => lerp(Math.PI, 0, smooth(17.2, 20, b));

/* ---------- koreografi ---------- */
const P = (x, y, s = 1, tilt = 0, spin = 0) => ({ x, y, s, tilt, spin });
const ACTS = [
  { at: 0, f: b => { // doğuş: biri aşağıdan, diğeri yukarıdan süzülür
    const e = smooth(.1, 2.6, b), m = smooth(.8, 3, b);
    return [P(lerp(-120, 300, e), lerp(1420, 740, e) - 60 * Math.sin(Math.PI * e), 1, .5 * (1 - e)),
      P(lerp(1180, 715, m), lerp(60, 700, m) + 50 * Math.sin(Math.PI * m), 1, -.6 * (1 - m))];
  } },
  { at: 3, f: b => { // selam
    const s = bump(3.1, 4.1, b), m = bump(4, 5, b);
    return [P(300 + 30 * s, 740 + 45 * s, 1, .5 * s), P(715 - 30 * m, 700 + 60 * m, 1, -.55 * m)];
  } },
  { at: 5, f: (b, v, n) => { // güneş ileri, ay geri; sonra tersi
    const q = v - 5 * n, tri = x => { const c = ((x % (2 * n)) + 2 * n) % (2 * n); return (c < n ? c : 2 * n - c) * 3 / n; };
    const a = tri(stepE(q)), m = tri(stepE(q - .16));
    const dir = Math.floor(b) % 2 ? 1 : -1;
    return [P(215 + a * 62, 720 - 34 * hop(v), 1, .16 * dir * hop(v)), P(570 + m * 62, 720 - 34 * hop(v - .16), 1, .16 * dir * hop(v - .16))];
  } },
  { at: 7, f: (b, v, n) => { // aynı adım derinlikte: biri yaklaşır, öteki çekilir
    const z = Math.sin(stepE(v - 7 * n) * Math.PI / n);
    return [P(330 + 30 * z, 720 + 70 * z - 26 * hop(v), 1 + .3 * z, .2 * Math.cos(v * Math.PI / n)),
      P(690 + 30 * z, 720 - 70 * z - 26 * hop(v), 1 - .3 * z, -.2 * Math.cos(v * Math.PI / n))];
  } },
  { at: 9, f: b => { // birbirinin yörüngesinde
    const th = Math.PI + (b - 9) * Math.PI * (1.5 + .125 * (b - 9)), z = Math.sin(th), y = 90 * Math.sin((b - 9) * Math.PI / 2);
    return [P(500 + 205 * Math.cos(th), 700 + 95 * z - y, 1 + .22 * z, .15 * Math.cos(th)),
      P(500 - 205 * Math.cos(th), 700 - 95 * z - y, 1 - .22 * z, .15 * Math.cos(th))];
  } },
  { at: 13, f: (b, v) => { // sırayla dönüş
    const m = smooth(13.1, 14.1, b), s = smooth(14, 15, b);
    return [P(310, 740 - 70 * bump(14, 15, b) - 16 * hop(v), 1, 0, s * TAU), P(700, 720 - 110 * bump(13.1, 14.1, b) - 16 * hop(v), 1, 0, m * TAU * 2)];
  } },
  { at: 15, f: b => { // ayrılık ve özlem
    const e = smooth(15, 16, b), w = Math.sin((b - 15) * Math.PI) * 14;
    return [P(lerp(310, 205, e), lerp(740, 1040, e) + w, .92, .18 * e), P(lerp(700, 800, e), lerp(720, 330, e) - w, .92, -.3 * e)];
  } },
  { at: 17, f: b => { // kalbin iki yarısını çizerler
    const u = heartU(b), l = heart(u, -1), r = heart(u, 1), gap = 132;
    return [P(500 - Math.hypot(500 - l.x, gap), l.y, .86, -.35 * Math.sin(u)), P(500 + Math.hypot(r.x - 500, gap * .95), r.y, .86, .35 * Math.sin(u))];
  } },
  { at: 20, f: b => { // tutulma
    const i = smooth(20.1, 21.4, b), o = smooth(22.7, 23.9, b), g = i - o;
    return [P(lerp(362, 500, i) - 140 * o, 660, 1 + .12 * g, 0), P(lerp(632, 500, i) + 150 * o, 660, lerp(1, 1.42, g), -.1 * o)];
  } },
  { at: 23.8, f: b => { // yan yana salınış
    const w = Math.sin((b - 23.8) * Math.PI);
    return [P(364 + 16 * w, 700 - 10 * Math.abs(w), 1, .1 + .1 * w), P(630 + 16 * w, 712 - 10 * Math.abs(w), 1, -.24 + .1 * w)];
  } },
];
function pose(b, beats) {
  const v = b * beats; let i = 0;
  while (i + 1 < ACTS.length && b >= ACTS[i + 1].at) i++;
  let r = ACTS[i].f(b, v, beats);
  if (i) { // perdeler arası yumuşak geçiş
    const w = smooth(0, .55, b - ACTS[i].at);
    if (w < 1) { const o = ACTS[i - 1].f(b, v, beats); r = r.map((q, j) => { const m = mix(o[j], q, w); m.spin = q.spin; return m; }); }
  }
  return r;
}

/* ---------- ay yüzeyi: küreye sarılan krater haritası ---------- */
const TW = 512, TH = 256, tAlb = new Float32Array(TW * TH), tGx = new Float32Array(TW * TH), tGy = new Float32Array(TW * TH);
function buildMoonMap() {
  const rnd = mulberry32(42);
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) {
    const lo = i / TW * TAU, la = (j / TH - .5) * Math.PI, cx = Math.cos(la) * Math.cos(lo) * 1.6 + 5, cz = Math.cos(la) * Math.sin(lo) * 1.6 + 5, cy = Math.sin(la) * 1.6;
    const mar = smooth(.47, .6, fbm(cx + cy * .7, cz - cy * .7));
    tAlb[j * TW + i] = .92 - .26 * mar + .12 * (fbm(cx * 5, cz * 5 + cy * 4) - .5);
  }
  for (let n = 0; n < 230; n++) {
    const lo = rnd() * TAU, la = Math.asin(rnd() * 1.8 - .9), rc = .03 + .19 * rnd() ** 3, co = Math.cos(la);
    const j0 = Math.floor((la - rc * 1.6) / Math.PI * TH + TH / 2), j1 = Math.ceil((la + rc * 1.6) / Math.PI * TH + TH / 2), di = Math.ceil(rc * 1.6 / co / TAU * TW), ic = Math.round(lo / TAU * TW);
    for (let j = Math.max(0, j0); j < Math.min(TH, j1); j++) for (let i = ic - di; i <= ic + di; i++) {
      const dx = (i / TW * TAU - lo) * co / rc, dy = ((j / TH - .5) * Math.PI - la) / rc, d = Math.hypot(dx, dy) || 1e-4;
      if (d > 1.6) continue;
      const q = j * TW + ((i % TW) + TW) % TW, sl = d < 1 ? .55 * d : -5 * (d - 1) * Math.exp(-(((d - 1) / .22) ** 2));
      tGx[q] += sl * dx / d; tGy[q] += sl * dy / d; tAlb[q] += d < 1 ? -.07 : .05;
    }
  }
}
const MB = 156, mC = mk(MB, MB), mX = mC.getContext('2d'), mI = mX.createImageData(MB, MB);
function paintMoon(yaw, L, dark) {
  const D = mI.data, R = MB / 2 - 1;
  for (let j = 0; j < MB; j++) for (let i = 0; i < MB; i++) {
    const o = (j * MB + i) * 4, nx = (i + .5 - MB / 2) / R, ny = (j + .5 - MB / 2) / R, r2 = nx * nx + ny * ny;
    if (r2 >= 1) { D[o + 3] = 0; continue; }
    const nz = Math.sqrt(1 - r2), lo = Math.atan2(nx, nz) - yaw + 20 * TAU, la = Math.asin(ny);
    const q = Math.min(TH - 1, Math.floor((la / Math.PI + .5) * TH)) * TW + Math.floor(lo / TAU * TW) % TW;
    const l = (nx - tGx[q] * .4) * L[0] + (ny - tGy[q] * .4) * L[1] + nz * L[2];
    const lam = smooth(-.12, .75, l), v = tAlb[q] * lerp(.3, 1.06, lam) * (1 - .8 * dark), rim = (1 - nz) ** 4 * dark;
    D[o] = v * lerp(196, 255, lam) + rim * 255; D[o + 1] = v * lerp(204, 247, lam) + rim * 170; D[o + 2] = v * lerp(255, 232, lam) + rim * 90;
    D[o + 3] = 255 * clamp((1 - Math.sqrt(r2)) * R, 0, 1);
  }
  mX.putImageData(mI, 0, 0);
}

/* ---------- güneş yüzeyi ---------- */
const uB = mk(MB, MB), uX = uB.getContext('2d'), uI = uX.createImageData(MB, MB);
function paintSun(yaw, t) {
  const D = uI.data, R = MB / 2 - 1;
  for (let j = 0; j < MB; j++) for (let i = 0; i < MB; i++) {
    const o = (j * MB + i) * 4, nx = (i + .5 - MB / 2) / R, ny = (j + .5 - MB / 2) / R, r2 = nx * nx + ny * ny;
    if (r2 >= 1) { D[o + 3] = 0; continue; }
    const nz = Math.sqrt(1 - r2), lo = Math.atan2(nx, nz) - yaw;
    const la = Math.sqrt(1 - ny * ny), pz = Math.cos(lo) * la, X = Math.sin(lo) * la * 2.6 + pz * 1.3 + 9, Y = ny * 2.6 + pz * 1.7 + 9;
    const g = vnoise(X * 1.5 + t * .35, Y * 1.5 - t * .2) * .65 + vnoise(X * 3.4 - t * .4, Y * 3.4) * .35;
    const e = nz ** .55, h = smooth(.3, .75, g);
    D[o] = 255; D[o + 1] = lerp(96, lerp(172, 226, h), e); D[o + 2] = lerp(20, lerp(48, 120, h), e);
    D[o + 3] = 255 * clamp((1 - Math.sqrt(r2)) * R, 0, 1);
  }
  uX.putImageData(uI, 0, 0);
}
function drawRays(x, R, t, pulse, spin) {
  for (const [n, len, col, dir] of [[14, .52, 'rgba(255,104,24,.85)', -1], [14, .36, 'rgba(255,190,70,.95)', 1]]) {
    x.fillStyle = col; x.beginPath();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + t * .16 * dir + spin * .5, l = R * (1.04 + len * (.62 + .22 * Math.sin(t * 2.1 + i * 2.4) + .42 * pulse)), w = .85 * Math.PI / n, c = .13 * Math.sin(t * 1.7 + i);
      const p = (r, q) => [Math.cos(q) * r, Math.sin(q) * r];
      x.moveTo(...p(R * .95, a - w)); x.quadraticCurveTo(...p(R * 1.16, a - w * .3), ...p(l, a + c)); x.quadraticCurveTo(...p(R * 1.16, a + w * .6), ...p(R * .95, a + w));
    }
    x.fill();
  }
}

/* ---------- yüz: küre üstünde, bakış yönüyle kayar ---------- */
function drawFace(x, R, yaw, o) {
  const at = (lo, la, f) => {
    const a = lo + yaw, c = Math.cos(a); if (c < .12) return;
    x.save(); x.translate(Math.sin(a) * Math.cos(la) * R, Math.sin(la) * R); x.scale(c, 1); x.globalAlpha = o.a * smooth(.12, .4, c); f(); x.restore();
  };
  x.lineCap = 'round'; x.strokeStyle = x.fillStyle = o.ink;
  for (const s of [-1, 1]) {
    at(s * .68, .3, () => { const g = x.createRadialGradient(0, 0, 0, 0, 0, R * .2); g.addColorStop(0, `rgba(255,70,100,${o.blush})`); g.addColorStop(.6, `rgba(255,70,100,${o.blush * .7})`); g.addColorStop(1, 'rgba(255,70,100,0)'); x.fillStyle = g; x.fillRect(-R * .2, -R * .2, R * .4, R * .4); });
    at(s * .38, -.02, () => {
      x.fillStyle = x.strokeStyle = o.ink; x.lineWidth = R * .075;
      if (o.open > .25) { x.beginPath(); x.ellipse(0, 0, R * .092, R * .15 * o.open, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(R * .03, -R * .055 * o.open, R * .04, 0, TAU); x.fill(); }
      else { x.beginPath(); x.arc(0, -R * .03, R * .13, .15 * Math.PI, .85 * Math.PI); x.stroke(); if (o.lash) for (const q of [-1, 1]) { x.lineWidth = R * .035; x.beginPath(); x.moveTo(q * R * .1, R * .05); x.lineTo(q * R * .17, R * .1); x.stroke(); } }
    });
  }
  at(0, .3, () => { x.strokeStyle = o.ink; x.lineWidth = R * .07; x.beginPath(); x.arc(0, -R * .08, R * .17, .14 * Math.PI, .86 * Math.PI); x.stroke(); });
}

/* ---------- yılbaşı şapkası ---------- */
function drawHat(x, R, tip, yaw) {
  const bw = R * .74, by = -R * .66, tx = tip.x * R, ty = tip.y * R, side = Math.sign(tx) || 1;
  x.save(); x.rotate(.12);
  const g = x.createLinearGradient(-bw, 0, bw, 0); g.addColorStop(0, '#ff3b3b'); g.addColorStop(.5, '#e01228'); g.addColorStop(1, '#8d0618');
  x.fillStyle = g; x.beginPath(); x.moveTo(-bw, by);
  x.bezierCurveTo(-bw * .8, -R * 1.25, -bw * .35 + tx * .12, -R * 1.85, tx * .45, -R * 1.78);
  x.quadraticCurveTo(tx * .95, -R * 1.72, tx, ty);
  x.quadraticCurveTo(tx * .72, -R * 1.42, tx * .42 + side * R * .06, -R * 1.36);
  x.bezierCurveTo(bw * .8, -R * 1.2, bw, -R * .95, bw, by); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(80,0,16,.7)'; x.lineWidth = R * .035;
  x.beginPath(); x.moveTo(-bw * .1 + tx * .1, -R * 1.62); x.quadraticCurveTo(tx * .3, -R * 1.45, tx * .42, -R * 1.36); x.stroke();
  const puff = (px, py, r) => { const f = x.createRadialGradient(px - r * .3, py - r * .35, r * .1, px, py, r); f.addColorStop(0, '#fff'); f.addColorStop(.7, '#eef2ff'); f.addColorStop(1, '#aab4d8'); x.fillStyle = f; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); };
  for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; puff(u * bw * 1.02, by + R * .1 * (1 - u * u) - R * .02 + R * .02 * Math.sin(i * 5 + yaw), R * .165); }
  puff(tx, ty, R * .2);
  x.restore();
}
/* şapkanın ucu bir yay: sallanır, dönüşte savrulur */
const tip = { x: .95, y: -1.05, vx: 0, vy: 0, px: null, py: 0 };
function simTip(m, dt) {
  if (tip.px === null) { tip.px = m.x; tip.py = m.y; tip.ux = tip.uy = 0; }
  const ux = (m.x - tip.px) / dt, uy = (m.y - tip.py) / dt, ax = clamp((ux - tip.ux) / dt, -5000, 5000), ay = clamp((uy - tip.uy) / dt, -5000, 5000);
  tip.px = m.x; tip.py = m.y; tip.ux = ux; tip.uy = uy;
  const gx = .92 * Math.cos(m.spin) - .5 * m.tilt, gy = -1.05 - .25 * Math.abs(Math.sin(m.spin));
  tip.vx += ((gx - tip.x) * 70 - tip.vx * 6 - ax / RM * .35) * dt; tip.vy += ((gy - tip.y) * 70 - tip.vy * 6 - ay / RM * .35) * dt;
  tip.x = clamp(tip.x + tip.vx * dt, -1.35, 1.35); tip.y = clamp(tip.y + tip.vy * dt, -1.7, -.6);
}

/* ---------- uzay çerezleri ---------- */
const R1 = mulberry32(2027), many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const STARS = many(330, () => ({ x: R1(), y: R1(), s: R1(), ph: R1() * TAU, sp: .5 + R1() * 2, c: ['235,235,255', '255,226,190', '190,210,255', '255,205,225'][R1() * 4 | 0] }));
const DUST = many(70, () => ({ x: R1(), y: R1(), v: .012 + R1() * .03, z: 1 + (R1() < .35), ph: R1() * TAU }));
const ROCKS = many(26, () => ({ u: R1(), o: (R1() - .5) * 90, r: 4 + R1() ** 2 * 17, ph: R1() * TAU, v: .004 + R1() * .004, n: 5 + R1() * 4 | 0 }));
const SHOTS = many(13, i => ({ b: 1.2 + i * 2.05 + R1(), x: .35 + R1() * .75, y: R1() * .4, d: R1() < .5 ? 1 : -1 }));
const BURST = many(64, () => ({ a: R1() * TAU, v: 170 + R1() * 430, r: 9 + R1() * 17, d: R1() * .5, h: R1() }));
let NEB;
const heartPath = (x, r) => { x.beginPath(); x.moveTo(0, r); x.bezierCurveTo(-r * 1.6, -r * .1, -r * .8, -r * 1.2, 0, -r * .4); x.bezierCurveTo(r * .8, -r * 1.2, r * 1.6, -r * .1, 0, r); x.closePath(); };
const spark = (px, py, s, c) => { sx.fillStyle = c; sx.beginPath(); sx.moveTo(px, py - s); for (const [a, d] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) sx.quadraticCurveTo(px, py, px + a * s * .75, py + d * s); sx.fill(); };
function glow(x, y, r, col, a) { const g = sx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.45, `rgba(${col},${a * .3})`); g.addColorStop(1, `rgba(${col},0)`); sx.fillStyle = g; sx.fillRect(x - r, y - r, r * 2, r * 2); }

function drawSpace(t, b, dark) {
  sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1;
  const bg = sx.createRadialGradient(W * .4, H * .3, 0, W * .4, H * .3, H); bg.addColorStop(0, '#0b0c26'); bg.addColorStop(.5, '#05060f'); bg.addColorStop(1, '#010103');
  sx.fillStyle = bg; sx.fillRect(0, 0, W, H);
  sx.globalAlpha = 1 - .45 * dark; sx.drawImage(NEB, -20 + 14 * Math.sin(t * .06), -20 + 14 * Math.cos(t * .05)); sx.globalAlpha = 1;
  for (const s of STARS) {
    const tw = .55 + .45 * Math.sin(t * s.sp + s.ph), a = (.3 + .7 * s.s) * tw, px = ((s.x + t * .0012 * (1 + s.s)) % 1) * W, py = s.y * H, z = s.s > .55 ? 2 : 1;
    sx.fillStyle = `rgba(${s.c},${a})`; sx.fillRect(px, py, z, z);
    if (s.s > .84) { const L = 2 + 7 * s.s * tw; sx.fillStyle = `rgba(${s.c},${a * .6})`; sx.fillRect(px - L + 1, py + .5, L * 2, 1); sx.fillRect(px + .5, py - L + 1, 1, L * 2); }
  }
  for (const s of SHOTS) {
    const q = (b - s.b) / .5; if (q < 0 || q > 1) continue;
    const px = (s.x - .7 * q * s.d) * W, py = (s.y + .28 * q) * H, a = Math.sin(Math.PI * q), g = sx.createLinearGradient(px, py, px + 60 * s.d, py - 26);
    g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(180,190,255,0)'); sx.strokeStyle = g; sx.lineWidth = 2; sx.beginPath(); sx.moveTo(px, py); sx.lineTo(px + 60 * s.d, py - 26); sx.stroke();
  }
  sx.setTransform(k, 0, 0, k, 0, 0);
  // asteroit kuşağı
  for (const r of ROCKS) {
    const u = (r.u + t * r.v) % 1, x = lerp(-60, 1060, u), y = 1290 - 170 * u + r.o - 50 * Math.sin(u * 3);
    sx.save(); sx.translate(x, y); sx.rotate(r.ph + t * .4); const g = sx.createLinearGradient(-r.r, -r.r, r.r, r.r); g.addColorStop(0, '#a08c86'); g.addColorStop(1, '#2c2530'); sx.fillStyle = g; sx.beginPath();
    for (let i = 0; i < r.n; i++) { const a = i / r.n * TAU, q = r.r * (.75 + .25 * Math.sin(r.ph * 7 + i * 3)); sx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } sx.fill(); sx.restore();
  }
  // uydu
  { const q = (b - 5) / 7; if (q > 0 && q < 1) { sx.save(); sx.translate(lerp(-80, 1080, q), 250 - 120 * Math.sin(q * 3)); sx.rotate(.4 + t * .15); sx.fillStyle = '#4f7de0'; sx.fillRect(-52, -13, 34, 26); sx.fillRect(18, -13, 34, 26); sx.fillStyle = '#e6e2da'; sx.fillRect(-15, -17, 30, 34); if (t % 1 < .3) glow(0, 24, 26, '255,60,60', 1); sx.restore(); } }
  // kuyruklu yıldız
  { const q = (b - 14.6) / 3; if (q > 0 && q < 1) { const x = lerp(1150, -400, q), y = lerp(120, 520, q); const g = sx.createLinearGradient(x, y, x + 330, y - 85); g.addColorStop(0, 'rgba(170,230,255,.9)'); g.addColorStop(1, 'rgba(90,120,255,0)'); sx.fillStyle = g; sx.beginPath(); sx.moveTo(x, y + 9); sx.lineTo(x + 340, y - 125); sx.lineTo(x + 330, y - 50); sx.fill(); glow(x, y, 46, '220,245,255', 1); } }
}

/* ---------- kare ---------- */
function drawScene(t, b, beats, dt, draw = true) {
  const [s, m] = pose(b, beats), v = b * beats, pulse = Math.exp(-3.2 * (v % 1)) * (v % beats < 1 ? 1 : .55);
  simTip(m, dt); if (!draw) return;
  const ecl = smooth(20.9, 21.4, b) * (1 - smooth(22.7, 23.1, b));
  drawSpace(t, b, ecl);
  const zoom = 1 + .1 * smooth(20, 21.4, b) * (1 - smooth(22.8, 24, b)) + .05 * bump(9, 13, b);
  sx.setTransform(k * zoom, 0, 0, k * zoom, W / 2 * (1 - zoom), 690 * k * (1 - zoom));

  // kalp izi
  if (b > 17.2) {
    const u0 = heartU(b), keep = lerp(1, .6, smooth(20, 21, b)) * (1 - .55 * ecl) + .3 * pulse * smooth(23.5, 24, b);
    sx.globalCompositeOperation = 'lighter';
    for (const side of [-1, 1]) for (let i = 0; i < 110; i++) {
      const u = Math.PI * (1 - i / 109); if (u < u0) break;
      const p = heart(u, side), n = hash2(i, side + 3), n2 = hash2(i + 50, side + 9), fresh = Math.exp(-(u - u0) * 3) * (b < 20 ? 1 : 0), col = side < 0 ? '255,186,90' : '176,206,255';
      const a = clamp(keep * (.55 + .45 * Math.sin(t * 3 + n * 40)) + fresh, 0, 1), px = p.x + (n - .5) * 22, py = p.y + (n2 - .5) * 22;
      sx.fillStyle = `rgba(${col},${a})`; sx.beginPath(); sx.arc(px, py, 4 + 5 * n2 + 5 * fresh, 0, TAU); sx.fill();
      if (i % 9 === 0) spark(px, py, 14 + 14 * a, `rgba(${col},${a})`);
    }
    sx.globalCompositeOperation = 'source-over';
  }
  // özlem: güneşten aya akan ışık
  const lng = smooth(15.6, 16.1, b) * (1 - smooth(16.9, 17.3, b));
  if (lng) for (let i = 0; i < 46; i++) {
    const q = (i / 46 + t * .22) % 1, wv = Math.sin(q * 9 - t * 2.5) * 48 * Math.sin(Math.PI * q), dx = m.x - s.x, dy = m.y - s.y, l = Math.hypot(dx, dy);
    const px = lerp(s.x, m.x, q) - dy / l * wv, py = lerp(s.y, m.y, q) + dx / l * wv;
    sx.save(); sx.translate(px, py); sx.fillStyle = `rgba(255,${lerp(170, 215, q) | 0},${lerp(70, 255, q) | 0},${lng * Math.sin(Math.PI * q)})`; if (i % 4) { sx.beginPath(); sx.arc(0, 0, 6, 0, TAU); sx.fill(); } else { heartPath(sx, 15); sx.fill(); } sx.restore();
  }

  const dx = s.x - m.x, dy = s.y - m.y, dist = Math.hypot(dx, dy) || 1, near = 1 - smooth(270, 620, dist);
  const land = q => 1 - .07 * Math.exp(-7 * (q % 1)) * smooth(5, 5.5, b) * (1 - smooth(20, 20.5, b));
  const sq = land(v), blink = q => (t + q) % 3.7 < .13 ? 0 : 1;
  const happy = Math.max(smooth(9, 9.3, b) * (1 - smooth(15, 15.3, b)), smooth(20.6, 20.9, b), bump(3.1, 4.1, b));
  const happyM = Math.max(smooth(9.4, 9.7, b) * (1 - smooth(15.2, 15.5, b)), smooth(20.3, 20.6, b), bump(4, 5, b));

  const sun = () => {
    const R = RS * s.s, look = clamp(-dx / 300, -1, 1) * .34;
    sx.globalCompositeOperation = 'lighter'; glow(s.x, s.y, R * (2.5 + .25 * pulse + .7 * ecl), '255,130,40', .55 + .1 * pulse); sx.globalCompositeOperation = 'source-over';
    sx.save(); sx.translate(s.x, s.y); sx.rotate(s.tilt); sx.scale(2 - sq, sq);
    drawRays(sx, R, t, pulse, s.spin); paintSun(s.spin, t); sx.drawImage(uB, -R, -R, R * 2, R * 2);
    drawFace(sx, R, s.spin + look, { ink: '#4a1200', a: 1, blush: .5 + .35 * near, open: blink(0) * (1 - happy) });
    sx.restore();
  };
  const moon = () => {
    const R = RM * m.s, look = clamp(dx / 300, -1, 1) * .34 * (1 - ecl), sm = land(v + .84), c = Math.cos(m.tilt), n = Math.sin(m.tilt);
    const lx = dx / dist * smooth(0, 160, dist), ly = dy / dist * smooth(0, 160, dist), lz = .62, ll = Math.hypot(lx, ly, lz);
    glow(m.x, m.y, R * 1.9, '170,195,255', .3 * (1 - ecl));
    sx.save(); sx.translate(m.x, m.y); sx.rotate(m.tilt); sx.scale(2 - sm, sm);
    paintMoon(m.spin, [(lx * c + ly * n) / ll, (-lx * n + ly * c) / ll, lz / ll], ecl); sx.drawImage(mC, -R, -R, R * 2, R * 2);
    drawFace(sx, R, m.spin + look, { ink: ecl > .5 ? '#ffd9b0' : '#1a1c3c', a: ecl > .5 ? .9 * (2 * ecl - 1) : 1 - 2 * ecl, blush: .5 + .4 * near, open: blink(1.6) * (1 - happyM), lash: true });
    drawHat(sx, R, tip, m.spin);
    sx.restore();
  };
  const front = b >= 19.8 || m.s >= s.s;
  if (front) sun();
  if (ecl) { // taç küre
    sx.globalCompositeOperation = 'lighter'; const R = RS * s.s;
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + .02 * Math.sin(t + i), l = R * (1.35 + 1.15 * hash2(i, 5) ** 2 * (1 + .25 * Math.sin(t * 1.6 + i * 1.7))); const g = sx.createLinearGradient(s.x + Math.cos(a) * R, s.y + Math.sin(a) * R, s.x + Math.cos(a) * l, s.y + Math.sin(a) * l); g.addColorStop(0, `rgba(255,226,190,${.75 * ecl})`); g.addColorStop(1, 'rgba(255,120,120,0)'); sx.strokeStyle = g; sx.lineWidth = 9; sx.beginPath(); sx.moveTo(s.x + Math.cos(a) * R * .9, s.y + Math.sin(a) * R * .9); sx.lineTo(s.x + Math.cos(a) * l, s.y + Math.sin(a) * l); sx.stroke(); }
    sx.globalCompositeOperation = 'source-over';
  }
  moon(); if (!front) sun();

  // elmas yüzük parlamaları
  for (const [at, sd] of [[21.25, -1], [22.85, -1]]) { const f = Math.exp(-(((b - at) / .13) ** 2)); if (f > .02) { const R = RS * s.s, px = s.x + sd * R * .9, py = s.y - R * .42; sx.globalCompositeOperation = 'lighter'; glow(px, py, 330 * f, '255,240,215', f); spark(px, py, 260 * f, `rgba(255,255,255,${f})`); sx.globalCompositeOperation = 'source-over'; } }
  // kalp yağmuru
  for (const p of BURST) {
    const q = (b - 21.3 - p.d) / 2.6; if (q < 0 || q > 1) continue;
    const e = 1 - (1 - q) ** 3, r0 = RS * 1.1, x = 500 + Math.cos(p.a) * (r0 + p.v * e), y = 660 + Math.sin(p.a) * (r0 + p.v * e) + 90 * q * q;
    sx.save(); sx.translate(x, y); sx.rotate(.4 * Math.sin(t * 2 + p.a * 5)); sx.globalAlpha = Math.min(1, q * 8) * (1 - q) ** .7; sx.fillStyle = p.h < .4 ? '#ff5c7f' : p.h < .75 ? '#ffb7c9' : '#ffd98a'; heartPath(sx, p.r * 1.3); sx.fill(); sx.restore();
  }
  // yıldız tozu, kar gibi
  sx.setTransform(1, 0, 0, 1, 0, 0);
  for (const d of DUST) { sx.fillStyle = `rgba(240,244,255,${.35 + .4 * Math.sin(t * 1.5 + d.ph) ** 2})`; sx.fillRect(((d.x + .02 * Math.sin(t * .8 + d.ph)) % 1) * W, ((d.y + t * d.v) % 1) * H, d.z, d.z); }
  const fade = 1 - smooth(0, .7, b) + smooth(BARS - .9, BARS - .1, b);
  if (fade > 0) { sx.fillStyle = `rgba(0,0,0,${Math.min(1, fade)})`; sx.fillRect(0, 0, W, H); }
}
