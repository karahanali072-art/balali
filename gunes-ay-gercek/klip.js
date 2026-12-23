/* 15 saniyelik klip: her sözde başka bir mekân, aralarda savrulan kamera. Zaman birimi saniye. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RS, RM, TAU, clamp, lerp, ease, bump, heart } from './koreografi.js';
import * as G from './glsl.js';
import { MEKAN, KARADELIK } from './mekan.js';
const W = 1080, H = 1920, Q = new URLSearchParams(location.search), IG = Q.get('insta') ? 1 : 0; /* IG: Instagram sıkıştırmasında patlamayan yumuşak parlaklar */
const V3 = THREE.Vector3, rnd = (s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(2027);
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
R.setSize(W, H); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; document.body.append(R.domElement);
const scene = new THREE.Scene(), DIST = 42, cam = new THREE.PerspectiveCamera(2 * Math.atan(8.89 / DIST) * 180 / Math.PI, W / H, .4, 200);
const load = f => new THREE.TextureLoader().loadAsync('doku/' + f).then(t => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t; });
const [tMoon, tH, tEarth, tCloud] = await Promise.all(['ay.jpg', 'ay-yukseklik.jpg', 'dunya.jpg', 'bulut.png'].map(load));
const U = { uSun: { value: new V3() }, uAmb: { value: .1 }, uT: { value: 0 }, uFC: { value: new V3() }, uFD: { value: new V3(0, 1, 0) } };
const mat = (o, u = {}) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...u } });

/* mekân gökyüzleri: bir kez pişirilir, kamera savrulurken aynalı döşenir */
const fsq = (frag, u) => { const s = new THREE.Scene(), m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position;in vec2 uv;out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag, uniforms: u, depthTest: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { s, u }; };
const v = (...a) => ({ value: new V3(...a) }), BW = 1350, BH = 2400;
function bake(M, S, A, B, C) { const rt = new THREE.WebGLRenderTarget(BW, BH, { type: THREE.HalfFloatType, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping }), f = fsq(MEKAN, { uR: { value: new THREE.Vector2(BW, BH) }, uM: { value: M }, uS: v(...S), cA: v(...A), cB: v(...B), cC: v(...C) }); R.setRenderTarget(rt); R.render(f.s, cam); R.setRenderTarget(null); return rt.texture; }
const SKY = {
  bulutsu: bake(0, [3.1, 1.7, 2.3], [.42, .10, .34], [1.0, .34, .38], [.10, .34, .85]),
  dunya: bake(3, [9.2, 4.1, 5.5], [.25, .36, .75], [.75, .55, .95], [.10, .25, .55]),
  galaksi: bake(1, [5.7, 8.3, 1.1], [.35, .20, .55], [1, 1, 1], [1, 1, 1]),
  halka: bake(3, [14.2, 2.6, 7.7], [.85, .55, .30], [.95, .75, .50], [.40, .16, .10]),
  sutun: bake(2, [7.4, 3.3, 4.2], [.03, .20, .30], [.16, .52, .62], [1.25, .62, .24]),
  karanlik: bake(3, [21.3, 6.6, 9.1], [.16, .19, .36], [.26, .22, .36], [.06, .09, .22]),
};
const bhRT = new THREE.WebGLRenderTarget(W * .9 | 0, H * .9 | 0, { type: THREE.HalfFloatType });
const bh = fsq(KARADELIK, { uT: U.uT, uZ: { value: 1 }, uI: { value: .12 }, uC: { value: new THREE.Vector2(0, 2.6) }, uSh: { value: new THREE.Vector2() }, tS: { value: SKY.karanlik } });
const uSky = { t: { value: null }, uO: { value: new THREE.Vector2() }, uK: { value: 1 }, uRo: { value: 0 }, uDim: { value: 1 } };
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uSky, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform vec2 uO;uniform float uK,uDim,uRo;void main(){vec2 p=(v-.5)*vec2(.5625,1.);p=mat2(cos(uRo),-sin(uRo),sin(uRo),cos(uRo))*p;gl_FragColor=vec4(texture2D(t,p/vec2(.5625,1.)/uK+.5+uO).rgb*uDim,1.);}' }));
sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
/* güneş */
const sun = new THREE.Mesh(new THREE.SphereGeometry(RS, 96, 64), mat({ vertexShader: 'varying vec3 vO,vN,vV;void main(){vO=position;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: IG ? G.SUN_F.replace('c*.74', 'min(c*.60,vec3(.98,.70,.36))') : G.SUN_F }));
const uE = { value: 0 }, uRot = { value: 0 };
const cor = new THREE.Mesh(new THREE.PlaneGeometry(RS * 10, RS * 10), mat({ vertexShader: `varying vec2 vP;void main(){vP=position.xy/${RS.toFixed(2)};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: G.COR_F, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }, { uE, uRot, uG: { value: 1 } }));
scene.add(sun, cor);

/* ay */
const moon = new THREE.Group(), uHat = { value: new V3(0, 1, 0) };
const ball = new THREE.Mesh(new THREE.SphereGeometry(RM, 128, 96), mat({ vertexShader: 'varying vec2 vU;varying vec3 vO,vW,vN,vT,vB;void main(){vU=uv;vO=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec3 t=normalize(cross(vec3(0.,1.,0.),vO)+vec3(1e-5));mat3 m=mat3(modelMatrix);vN=m*vO;vT=m*t;vB=m*cross(vO,t);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: G.MOON_F }, { tC: { value: tMoon }, tH: { value: tH }, uHat }));
ball.rotation.y = -Math.PI / 2; moon.add(ball); scene.add(moon); moon.rotation.order = 'ZXY';

/* şapka: keçe gövde bir omurga boyunca kıvrılır, uç ağırlığıyla sallanır */
const hat = new THREE.Group(); hat.rotation.set(.16, .35, -.2, 'ZXY'); hat.scale.setScalar(.8); hat.position.set(0, .285 * RM, 0).applyEuler(hat.rotation); moon.add(hat);
uHat.value.set(0, 1, 0).applyEuler(hat.rotation).applyAxisAngle(new V3(0, 1, 0), Math.PI / 2);
const NS = 14, NU = 88, NV = 72, REST = new THREE.CatmullRomCurve3([[0, .60, 0], [.03, .95, 0], [.16, 1.30, 0], [.46, 1.56, .03], [.84, 1.52, .08], [1.12, 1.24, .13], [1.25, .90, .17]].map(p => new V3(...p).multiplyScalar(RM))).getSpacedPoints(NS - 1);
const SEG = REST[1].distanceTo(REST[0]) * .8; let nd = null, pv = null;
const hG = new THREE.BufferGeometry(), hP = new Float32Array((NU + 1) * (NV + 1) * 3), hUV = new Float32Array((NU + 1) * (NV + 1) * 2), hI = [], hN3 = [];
const wr = Array.from({ length: 7 }, () => [2 + Math.floor(rnd() * 6), 3 + rnd() * 10, rnd() * TAU, rnd() * TAU]);
for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const q = j * (NU + 1) + i; hUV[q * 2] = i / NU; hUV[q * 2 + 1] = j / NV; let s = 0; for (const [a, b, c, d] of wr) s += Math.sin(a * i / NU * TAU + c + 1.5 * Math.sin(b * j / NV + d)) / 7; hN3[q] = s; if (i < NU && j < NV) hI.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); }
hG.setAttribute('position', new THREE.BufferAttribute(hP, 3)); hG.setAttribute('uv', new THREE.BufferAttribute(hUV, 2)); hG.setIndex(hI);
const felt = new THREE.Mesh(hG, mat({ vertexShader: 'varying vec3 vW,vN;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: G.FELT_F, side: THREE.DoubleSide })); felt.frustumCulled = false; hat.add(felt);
const uPom = { value: new V3() }, POM = .215;
{ const g = new THREE.InstancedBufferGeometry(), n = 62000, tr = 44000, r = new Float32Array(n * 4), s = new Float32Array(n * 3);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, -.5, .5, 0, .5, .5, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) r[i * 4 + k] = rnd(); s[i * 3] = rnd(); s[i * 3 + 1] = rnd(); s[i * 3 + 2] = i < tr ? 0 : 1; }
  g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 3)); g.instanceCount = n;
  const f = new THREE.Mesh(g, mat({ vertexShader: G.FUR_V, fragmentShader: G.FUR_F, side: THREE.DoubleSide }, { uPom, uPomR: { value: POM }, uR: { value: RM } })); f.frustumCulled = false; hat.add(f); }
const under = mat({ vertexShader: 'varying vec3 vW,vN;varying float vH,vS;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;vH=.25;vS=.5;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: G.FUR_F });
const tor = new THREE.Mesh(new THREE.TorusGeometry(.79 * RM, .11 * RM, 20, 90).rotateX(Math.PI / 2), under); tor.position.y = .635 * RM; hat.add(tor);
const pomS = new THREE.Mesh(new THREE.SphereGeometry(POM * .74 * RM, 24, 18), under); hat.add(pomS);
/* Şapka mekaniği: ponpon, şapkanın ortasına bağlı sönümlü bir sarkaç; kumaş ona doğru sabit uzunlukta düzgün bir kavisle bükülür. */
const HL = 2.12, PL = 1.15 * RM * .8, REST_D = new V3(Math.sin(1.55), Math.cos(1.55), .16).normalize(), PIV = new V3(0, .95 * RM, 0), UC = {};
function simHat(dt) {
  moon.updateMatrixWorld(true); const M = hat.matrixWorld, piv = PIV.clone().applyMatrix4(M), aim = REST_D.clone().transformDirection(M).add(new V3(0, -.38, 0)).normalize();
  if (!nd) { nd = []; UC.p = piv.clone(); UC.a = aim.clone(); UC.b = aim.clone().multiplyScalar(PL).add(piv); UC.vb = new V3(); UC.c = UC.b.clone(); UC.vc = new V3(); }
  const n = 8, h = dt / n, stepP = piv.clone().sub(UC.p).divideScalar(n), p = UC.p.clone(), t = new V3(), ai = new V3(), r = new V3();
  const bob = (x, v, tx, K, C) => { x.addScaledVector(stepP, .66); /* ataletin bir kısmı: ay savrulunca uç geride kalır */ v.addScaledVector(t.copy(tx).sub(x), K * h).multiplyScalar(Math.exp(-C * h)); x.addScaledVector(v, h); r.copy(x).sub(p); const L = r.length() || 1; r.divideScalar(L); x.copy(p).addScaledVector(r, PL); v.addScaledVector(r, -v.dot(r)); };
  for (let i = 1; i <= n; i++) { p.add(stepP); ai.copy(UC.a).lerp(aim, i / n).normalize(); bob(UC.b, UC.vb, ai.multiplyScalar(PL).add(p), 44, 3.6); bob(UC.c, UC.vc, UC.b, 95, 8); }
  UC.p.copy(piv); UC.a.copy(aim);
}
const inv = new THREE.Matrix4();
function shapeHat() {
  inv.copy(hat.matrixWorld).invert(); const bend = q => { const d = q.clone().sub(UC.p).transformDirection(inv), y = Math.hypot(d.x, d.z) || 1e-5, th = 2.85 * Math.tanh(1.5 * Math.acos(clamp(d.y, -1, 1)) / 2.3); return [th * d.x / y, th * d.z / y]; };
  const b1 = bend(UC.b), b2 = bend(UC.c); let pts, turn; /* ponpon aya veya kürke değecekse kavis tam gerektiği kadar açılır */
  const curve = damp => { const q = new V3(0, .60, 0), M2 = 65; pts = [q.clone().multiplyScalar(RM)];
    for (let i = 1; i <= M2; i++) { const s = (i - .5) / M2, m = s * s, bx = lerp(b1[0], b2[0], m) * damp, bz = lerp(b1[1], b2[1], m) * damp, B0 = Math.hypot(bx, bz) || 1e-5, an = B0 * Math.pow(s, 1.45), ds = HL / M2; q.x += Math.sin(an) * bx / B0 * ds; q.y += Math.cos(an) * ds; q.z += Math.sin(an) * bz / B0 * ds; if (i % 5 === 0) pts.push(q.clone().multiplyScalar(RM)); turn = [bx / B0, bz / B0, B0]; }
    return Math.min(Math.hypot(q.x, q.y + .356, q.z) - 1.25 - POM * 1.05, Math.max(Math.hypot(q.x, q.z) - .90 - POM, q.y - .80 - POM)); };
  if (curve(1) < 0) { let lo = .3, hi = 1; for (let i = 0; i < 12; i++) { const c = (lo + hi) / 2; curve(c) < 0 ? hi = c : lo = c; } curve(lo); }
  const cv = new THREE.CatmullRomCurve3(pts), T = new V3(), A = new V3(1, 0, 0), B = new V3(), p = new V3();
  for (let j = 0; j <= NV; j++) {
    const s = j / NV; cv.getPoint(s, p); cv.getTangent(s, T); if (j < 3) T.set(0, 1, 0); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
    const nx = new V3(turn[0], 0, turn[1]).addScaledVector(T, -(turn[0] * T.x + turn[1] * T.z)).normalize(), r = RM * (.80 * Math.pow(1 - s, .95) + .075 * s) * (1 + .05 * Math.sin(Math.PI * Math.min(1, s * 1.5)));
    for (let i = 0; i <= NU; i++) { const a = i / NU * TAU, q = j * (NU + 1) + i, c0 = Math.cos(a), d0 = -Math.sin(a), inn = clamp((A.x * c0 + B.x * d0) * nx.x + (A.y * c0 + B.y * d0) * nx.y + (A.z * c0 + B.z * d0) * nx.z, 0, 1), w = 1 + hN3[q] * .10 * Math.sin(Math.PI * s) + .055 * inn * turn[2] / 2.4 * Math.sin(s * 44 + .8 * Math.sin(a * 2)) * bump(.22, .95, s), c = c0 * r * w, d = d0 * r * w; /* kıvrımlar bükülmenin iç tarafında */
      hP[q * 3] = p.x + A.x * c + B.x * d; hP[q * 3 + 1] = p.y + A.y * c + B.y * d; hP[q * 3 + 2] = p.z + A.z * c + B.z * d; }
  }
  hG.attributes.position.needsUpdate = true; hG.computeVertexNormals();
  const N = hG.attributes.normal; for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU; for (let k = 0; k < 3; k++) { const m = N.array[a * 3 + k] + N.array[b * 3 + k]; N.array[a * 3 + k] = N.array[b * 3 + k] = m; } }
  uPom.value.copy(pts[pts.length - 1]).addScaledVector(T, POM * .5 * RM); pomS.position.copy(uPom.value);
}

const lv = 'varying vec3 vO,vW,vN;varying vec2 vU;void main(){vU=uv;vO=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
const uL = { value: new V3(-.75, .5, .45).normalize() };
const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat({ vertexShader: lv, fragmentShader: `varying vec3 vO,vW,vN;varying vec2 vU;uniform sampler2D tE,tC;uniform vec3 uL;uniform float uT;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float n=dot(N,uL),d=smoothstep(-.12,.9,n),f=pow(1.-max(dot(N,V),0.),2.6);
 vec3 c=pow(texture2D(tE,vU).rgb,vec3(2.0));float k=texture2D(tC,vU+vec2(uT*.0006,0.)).a*.8;float sp=pow(max(dot(reflect(-uL,N),V),0.),40.)*smoothstep(.25,.0,c.r)*(1.-k);c=mix(c*.75,vec3(.85),k*.9);c=c*d*.95+vec3(1.,.85,.6)*sp*.25;c=mix(c,vec3(.22,.48,1.)*smoothstep(-.2,.6,n)*.8,f*.8);gl_FragColor=vec4(c*.62,1.);}` }, { tE: { value: tEarth }, tC: { value: tCloud }, uL }));
scene.add(earth);
const air = new THREE.Mesh(new THREE.SphereGeometry(1.06, 64, 48), mat({ vertexShader: lv, fragmentShader: 'varying vec3 vW,vN;uniform vec3 uL;void main(){vec3 N=normalize(-vN),V=normalize(cameraPosition-vW);float f=pow(clamp(-dot(N,V)*2.6,0.,1.),2.5);f=pow(clamp(dot(normalize(vN),-V)*2.9,0.,1.),2.2);gl_FragColor=vec4(vec3(.18,.42,1.)*f*smoothstep(-.35,.5,dot(normalize(vN),uL))*.55,1.);}', side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }, { uL })); earth.add(air);
const sat = new THREE.Group(); scene.add(sat);
sat.add(new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 48).scale(1, .91, 1), mat({ vertexShader: lv, fragmentShader: `precision highp int;varying vec3 vO,vW,vN;uniform vec3 uL;${G.NOISE}void main(){float y=vO.y;float b=fbm(vec3(y*9.,1.,2.),4)*.6+fbm(vec3(y*34.,vO.x*.6,5.),3)*.4;vec3 c=mix(vec3(.52,.36,.20),vec3(.93,.78,.55),b);float n=dot(normalize(vN),uL);gl_FragColor=vec4(c*c*smoothstep(-.1,1.,n)*.8,1.);}` }, { uL })));
{ const g = new THREE.RingGeometry(1.3, 2.45, 128, 1); sat.add(new THREE.Mesh(g.rotateX(-Math.PI / 2), mat({ vertexShader: lv, fragmentShader: `precision highp int;varying vec3 vO,vW;uniform vec3 uL;${G.NOISE}void main(){float r=length(vO.xz);float a=smoothstep(1.3,1.55,r)*(1.-smoothstep(2.35,2.45,r));a*=.45+.55*fbm(vec3(r*26.,1.,1.),3)*1.5;a*=1.-.93*smoothstep(2.03,2.05,r)*(1.-smoothstep(2.11,2.13,r));vec3 o=vO;vec3 l=vec3(uL);float t=dot(-o,l);float sh=1.-.9*step(0.,-dot(o,l))*(1.-smoothstep(.95,1.05,length(o-l*dot(o,l))));gl_FragColor=vec4(vec3(.62,.50,.36)*a*.55*sh,a*.75);}`, side: THREE.DoubleSide, transparent: true, depthWrite: false }, { uL }))); }
const rocks = Array.from({ length: 15 }, (_, i) => {
  const g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position, v = new V3(), bl = Array.from({ length: 26 }, (_, k) => [new V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), k < 7 ? .5 + rnd() * .5 : .12 + rnd() * .25, k < 7 ? .32 * (rnd() - .35) : -.05 - .07 * rnd()]);
  for (let q = 0; q < p.count; q++) { v.fromBufferAttribute(p, q).normalize(); let r = .85; for (const [c, w, h] of bl) { const d = v.distanceTo(c); r += h * Math.exp(-((d / w) ** 2) * 1.6); } v.multiplyScalar(r); p.setXYZ(q, v.x, v.y * .72, v.z * .85); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat({ vertexShader: lv, fragmentShader: `precision highp int;varying vec3 vO,vW,vN;${G.NOISE}${G.LIGHT}void main(){vec3 l,b=vec3(fbm(vO*7.,4),fbm(vO*7.+9.,4),fbm(vO*7.+19.,4))-.5,N=normalize(normalize(vN)+b*.9);vec3 L=sunL(vW,l);gl_FragColor=vec4(vec3(.30,.25,.21)*(.6+.8*fbm(vO*4.,4))*(L*max(dot(N,l),0.)*.9+vec3(.3,.4,.6)*.02),1.);}` }));
  const near = i < 3, o = { m, s: near ? .20 + rnd() * .16 : .05 + rnd() ** 2 * .17, x: rnd() * 18 - 9, y: near ? [-7.6, 7.4, -6.3][i] : -6.6 + (rnd() - .5) * 2.6, z: near ? 3 : -8 + rnd() * 8, v: (near ? .16 : .07) * (.7 + rnd() * .6), r: [rnd() * 6, rnd() * 6, .1 + rnd() * .3, .1 + rnd() * .3] }; scene.add(m); m.scale.setScalar(o.s); return o; });

sat.scale.setScalar(1); 
/* ışık tozu + kameraya yakın uçuşan parçacıklar */
const ND = 9000, dG = new THREE.BufferGeometry(), dP = new Float32Array(ND * 3), dC = new Float32Array(ND * 3), dS = new Float32Array(ND), dR = Array.from({ length: ND }, () => [rnd(), rnd(), rnd(), rnd(), (rnd() + rnd() + rnd() - 1.5) / 1.5, (rnd() + rnd() + rnd() - 1.5) / 1.5]);
dG.setAttribute('position', new THREE.BufferAttribute(dP, 3)); dG.setAttribute('aC', new THREE.BufferAttribute(dC, 3)); dG.setAttribute('aS', new THREE.BufferAttribute(dS, 1));
const dust = new THREE.Points(dG, mat({ vertexShader: 'attribute vec3 aC;attribute float aS;varying vec3 c;void main(){c=aC;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=aS*42./-v.z;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-d*d*4.5)*(1.-smoothstep(.8,1.,d)),1.);}', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
const ring = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), mat({ vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uA;void main(){float r=length(v);float s=exp(-abs(v.y)*70.)*exp(-abs(v.x)*3.5)+exp(-abs(v.x)*70.)*exp(-abs(v.y)*5.);gl_FragColor=vec4(vec3(1.,.95,.86)*(exp(-r*r*130.)*9.+exp(-r*9.)*.9+s*.8)*uA*(1.-smoothstep(.7,1.,r)),1.);}', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }, { uA: { value: 0 } })); scene.add(ring);

/* söz yazıları: sahnenin içinde durur, kamerayla savrulur, önünden geçen ay onları örter */
const SOZ = await fetch('sozler.json').then(r => r.ok ? r.json() : []).catch(() => []);
await Promise.all([['El', 'el'], ['Baslik', 'baslik']].map(([n, f]) => new FontFace(n, `url(yazi/${f}.woff2)`).load().then(x => document.fonts.add(x))));
const YAZI = SOZ.map(([w, st, ad, a, b, x, y, h, z]) => {
  const el = st.toLowerCase() === 'e', gold = st === 'E' || st === 'B', F = 300, fnt = `${F}px ${el ? 'El' : 'Baslik'}`, c = document.createElement('canvas'), g = c.getContext('2d'); g.font = fnt;
  const pad = 130, tw = g.measureText(w).width; c.width = Math.ceil(tw + pad * 2); c.height = 620; g.font = fnt; g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 34; g.shadowOffsetX = 8; g.shadowOffsetY = 12; g.fillStyle = '#000'; g.fillText(w, pad, 400); g.shadowColor = 'transparent';
  if (gold) { const d = g.createLinearGradient(0, 170, 0, 440); [[0, '#ffe9c0'], [.28, '#f9b552'], [.52, '#b8641c'], [.60, '#ffd596'], [.80, '#e88f30'], [1, '#93480f']].forEach(q => d.addColorStop(...q)); g.fillStyle = d; } else g.fillStyle = '#fff'; g.fillText(w, pad, 400);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter;
  const s = h / 620 * 1.25, m = new THREE.Mesh(new THREE.PlaneGeometry(c.width * s, 620 * s), new THREE.ShaderMaterial({ uniforms: { t: { value: t }, uP: { value: 0 }, uO: { value: 1 }, uG: { value: IG ? (gold ? .95 : .80) : gold ? 1.2 : 1.35 }, uK: { value: new V3(...(gold ? [1, .52, .16] : [.85, .92, 1])) } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D t;uniform float uP,uO,uG;uniform vec3 uK;void main(){float a=smoothstep(0.,.45,uP*1.45-v.x);float b=(1.-a)*5.;vec4 c=texture2D(t,v,b);float h=texture2D(t,v,5.4).a*.55+texture2D(t,v,6.4).a*.45;vec2 ed=smoothstep(vec2(0.),vec2(.16,.34),v)*smoothstep(vec2(0.),vec2(.16,.34),1.-v);h*=ed.x*ed.y;float l=max(max(c.r,c.g),c.b);vec3 k=pow(c.rgb,vec3(1.9))*uG*(1.+1.4*(1.-a));gl_FragColor=vec4((k+uK*h*${IG ? '.034' : '.07'}*(1.+2.*(1.-uP)))*a*uO,max(c.a*(l>.02?1.:.8),0.)*a*uO);}`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  m.renderOrder = 5; scene.add(m); return { m, ad, a, b, x, y, z }; });
function yazilar(t, S, pl) { for (const o of YAZI) { const u = o.m.material.uniforms, on = S.ad === o.ad && t >= o.a; o.m.visible = on; if (!on) continue; const p = seg(t, o.a, o.a + .34), q = 1 - (1 - p) ** 3, out = 1 - ease(o.b, o.b + .16, t); u.uP.value = q; u.uO.value = out; if (out <= 0) o.m.visible = false;
  o.m.position.set(o.x + .02 * Math.sin(t * 1.7 + o.x), o.y - .35 * (1 - q) + .03 * (t - o.a), o.z + .5 * (t - o.a)); o.m.scale.setScalar(1 + .10 * (1 - q) + .015 * pl); o.m.rotation.z = .035; } }

/* görüntü zinciri: sahne -> kamera bulanıklığı -> ışıma -> erime + ton */
const comp = new EffectComposer(R, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(scene, cam));
const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const blur = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uV: { value: new THREE.Vector2() }, uS: { value: 0 }, uA: { value: 0 }, uN: { value: 0 } }, vertexShader: vs, fragmentShader: `precision highp int;varying vec2 v;uniform sampler2D tDiffuse;uniform vec2 uV;uniform float uS,uA,uN;${G.NOISE}
 void main(){float L=length(uV)+abs(uS)*.5+abs(uA)*.5;if(L<.0012){gl_FragColor=texture2D(tDiffuse,v);return;}vec3 c=vec3(0.);float w=0.,j=h31(ivec3(gl_FragCoord.xy,int(uN)));vec2 as=vec2(.5625,1.);
 for(int i=0;i<44;i++){float t=(float(i)+j)/44.-.5;vec2 p=(v-.5)*as;float a=uA*t;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p*(1.+uS*t);p=p/as+.5+uV*t;p=1.-abs(1.-mod(p,2.));float g=1.-1.1*t*t;c+=min(texture2D(tDiffuse,p).rgb,vec3(14.))*g;w+=g;}gl_FragColor=vec4(c/w,1.);}` })); comp.addPass(blur);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .45, .8, .8); comp.addPass(bloom);
const fin = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uF: { value: 1 }, uX: { value: 1 }, uN: { value: 0 }, uM: { value: 0 }, uB: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) } }, vertexShader: vs, fragmentShader: `precision highp int;varying vec2 v;uniform sampler2D tDiffuse;uniform float uF,uX,uN,uM,uB;uniform vec2 uC;${G.NOISE}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 p=v;vec3 c;if(uM>0.){float x=(v.x-uC.x)*.5625;float w=mix(.55,.018,sqrt(uM));float k=exp(-x*x/(w*w));/* erime: her şey dikey bir ışığa çekilir */
   float sx=mix(1.,1.+7.*uM,smoothstep(0.,1.,uM));p.x=uC.x+(v.x-uC.x)*sx;p.y=uC.y+(v.y-uC.y)/(1.+uM*uM*70.*(.15+.85*k));c=vec3(0.);float j=h31(ivec3(gl_FragCoord.xy,7));for(int i=0;i<12;i++){float t=(float(i)+j)/12.-.5;vec2 q=p+vec2(0.,t*.10*uM);c+=texture2D(tDiffuse,1.-abs(1.-mod(q,2.))).rgb;}c/=12.;c*=mix(1.,k,smoothstep(0.,.5,uM));c+=vec3(1.,.80,.62)*uB*exp(-abs(x)/.0035)*3.+vec3(1.,.45,.22)*uB*exp(-abs(x)/.035)*.8;}
 else c=texture2D(tDiffuse,p).rgb;c*=uX;vec2 q=(v-.5)*vec2(.8,1.);c*=1.-.6*dot(q,q)*1.6;c=aces(c);c=pow(c,vec3(1./2.2));${IG ? 'float mx=max(c.r,max(c.g,c.b));if(mx>.70)c*=(.70+.20*(1.-exp(-(mx-.70)/.20)))/mx;' : ''}c+=(h31(ivec3(gl_FragCoord.xy,int(uN)))-.5)*${IG ? '.006' : '.014'};gl_FragColor=vec4(c*uF,1.);}` })); comp.addPass(fin);

/* ---------- kurgu ---------- */
const P = (x, y, z = 0, roll = 0, pitch = 0, yaw = 0) => ({ x, y, z, roll, pitch, yaw });
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), out5 = x => 1 - (1 - x) ** 4.2, in4 = x => x ** 3.6, io = (a, b, t) => ease(a, b, t);
const BEAT = .4735, puls = t => Math.exp(-5 * (((t - .03) / BEAT) % 1 + 1) % 1);
/* d: savrulma yönü (birim ekran), z: içinden geçme, r: dönme. Kesme anları şarkının sözlerine denk */
const CUT = [ { t: 1.08, d: [0, 1.0], r: 0 }, { t: 1.98, d: [-.95, .75], r: .22 }, { t: 3.36, d: [0, 0], z: 1.5, r: -.35 }, { t: 5.34, d: [.22, -1.05], r: -.10 }, { t: 7.36, d: [0, 0], z: 1.45, r: .42 } ];
const SC = [
  { ad: 'bulutsu', a: 0, b: 1.08, fC: [.55, .16, .30], fD: [-.3, .8, .4], g: t => { const w = io(.1, 1.0, t); return [P(-1.95 + .75 * w, -.35 + .15 * w, -.6 + 1.2 * w), P(1.85 + .45 * w, .25 - .1 * w, .8 - 1.6 * w, .10 - .30 * w, 0, .5 - .6 * w)]; } },
  { ad: 'dunya', a: 1.08, b: 1.98, fC: [.16, .34, .75], fD: [0, -1, .3], g: t => { const th = Math.PI + 1.25 * (t - 1.35), c = Math.cos(th), z = Math.sin(th); return [P(1.95 * c, 2.1 - .4 * z, 3 * z), P(-2.05 * c, 2.5 + .4 * z, -3 * z, -.1 + .1 * c, 0, .6 * z)]; } },
  { ad: 'galaksi', a: 1.98, b: 3.36, fC: [.30, .30, .55], fD: [.2, .9, .2], g: t => { const f = io(2.42, 3.0, t); /* önce ay yakın planda, sonra güneş */
    return [P(lerp(8.6, .75, f), lerp(-1.2, -1.5, f) + .1 * (t - 3), lerp(-3, 7, f)), P(lerp(-.1, -3.35, f), lerp(-1.9, 2.1, f), lerp(17, 2, f), lerp(-.08, .22, f), .05, lerp(-.45, .5, io(1.9, 3.1, t)))]; } },
  { ad: 'halka', a: 3.36, b: 5.34, fC: [.60, .40, .22], fD: [.4, .5, .3], g: t => { const f = io(3.42, 4.78, t), s = io(3.9, 4.8, t), w = Math.sin((t - 4.7) * 2.2) * io(4.6, 5, t); /* ay güneşin kollarına düşer */
    return [P(lerp(-2.3, -1.35, s) + .1 * w, lerp(-2.6, -1.45, s), .4), P(lerp(3.3, 1.55, f) + .1 * w, lerp(6.6, -1.9, f), lerp(-3, 1.8, f), lerp(.5, -.78, f) + .08 * w, -.12 * f, lerp(-3.4, 0, f))]; } },
  { ad: 'sutun', a: 5.34, b: 7.36, fC: [.24, .42, .46], fD: [.1, 1, .2], g: t => { const f = io(5.45, 6.75, t), b = io(6.7, 7.5, t); /* ay kaçar, güneş geride kalır; sonra durup döner */
    return [P(lerp(-.4, -1.9, f) + .5 * b, lerp(-.3, 1.7, f), lerp(1, -8, f) + 2 * b), P(lerp(1.9, 1.15, f), lerp(.4, -1.9, f), lerp(-2, 12, f) - 2 * b, lerp(-.1, -.34, f) + .3 * b, .16 * f, lerp(.7, -.9, f) + 1.1 * b)]; } },
  { ad: 'karadelik', a: 7.36, b: 11.12, fC: [.85, .46, .20], fD: [0, .8, -.35], g: t => { const q = t - 7.36, th = Math.PI + .3 - (1.32 * q + .16 * q * q) * 1.0, c = Math.cos(th), z = Math.sin(th), s = 1 - .45 * io(10.0, 10.9, t);
    return [P(1.85 * c * s, -3.3 - .38 * z + .12 * Math.sin(q * 3.3), 3.6 * z * s), P(-2.15 * c * s, -3.15 + .5 * z + .12 * Math.sin(q * 3.3), -4.0 * z * s, -.1 + .18 * c, .08 * z, -.6 * z - TAU * io(8.75, 10.1, t))]; } },
  { ad: 'tutulma', a: 11.12, b: 99, fC: [0, 0, 0], fD: [0, 1, 0], g: t => { const i = io(10.6, 12.38, t), e = io(14.1, 15.6, t); return [P(0, .6, 0), P(lerp(-1.25, 0, i) + 0 * e, lerp(.15, .6, i), 11.6, -.12 + .03 * Math.sin(t * 2), 0, lerp(-.35, 0, i))]; } },
];
const find = t => SC.findIndex(s => t < s.b);
/* kamera: yavaş ilerleme + kesmelerde savrulma */
function rig(t, i) {
  let x = 0, y = 0, z = 0, r = 0; const c1 = CUT[i], c0 = CUT[i - 1];
  if (c1) { const u = in4(seg(t, c1.t - .36, c1.t)); x += c1.d[0] * u; y += c1.d[1] * u; z += (c1.z || 0) * u; r += c1.r * u; }
  if (c0) { const u = 1 - out5(seg(t, c0.t, c0.t + .72)); x -= c0.d[0] * u; y -= c0.d[1] * u; z -= (c0.z || 0) * u * .55; r -= c0.r * u; }
  return { x, y, z, r };
}
function place(t) {
  const i = find(t), S = SC[i], [s, m] = S.g(t); sun.position.set(s.x, s.y, s.z); moon.position.set(m.x, m.y, m.z); moon.rotation.set(m.pitch, m.yaw, m.roll); return i;
}
let done = 0, last = -1;
function render(t, n, fps) {
  const i = place(t), S = SC[i], k = rig(t, i), q = t - S.a, dur = Math.min(S.b, 15.1) - S.a, pl = puls(t); shapeHat(); U.uT.value = t * 2.2 + i * 9;
  const zf = Math.pow(2.6, k.z), push = q / dur, D = (DIST - 2.6 * push * (S.ad === 'tutulma' ? .8 : 1)) / zf;
  cam.position.set(k.x * 12, k.y * 19, D); cam.rotation.set(0, 0, k.r + .012 * Math.sin(t * .8 + i)); cam.updateMatrixWorld();
  if (S.ad === 'tutulma') { const f = (cam.position.z - 11.6) / cam.position.z; moon.position.y += -sun.position.y * (1 - f) + 0; moon.position.y = lerp(moon.position.y, sun.position.y * f, 1 - Math.abs(moon.position.x) / 1.4); }
  /* gökyüzü */
  uSky.uO.value.set(k.x * .62 + .006 * Math.sin(t * .5) - .010 * push, k.y * (S.ad === 'sutun' ? .30 : .62) + .010 * push); uSky.uK.value = 1.03 * (1 + .06 * push) * Math.pow(zf, .8); uSky.uRo.value = k.r; uSky.uDim.value = 1;
  if (S.ad === 'karadelik') { bh.u.uSh.value.set(-k.x * 8, -k.y * 12); bh.u.uZ.value = (1.02 + .20 * push + .5 * io(9.9, 11, t)) * zf; bh.u.uI.value = .135 - .05 * push; bh.u.uC.value.set(0, lerp(3.1, 2.7, push)); R.setRenderTarget(bhRT); R.render(bh.s, cam); R.setRenderTarget(null); uSky.t.value = bhRT.texture; uSky.uO.value.set(0, 0); uSky.uK.value = 1; }
  else uSky.t.value = SKY[S.ad === 'tutulma' ? 'karanlik' : S.ad];
  /* sahne nesneleri */
  earth.visible = S.ad === 'dunya'; sat.visible = S.ad === 'halka';
  if (earth.visible) { earth.scale.setScalar(5.1); earth.position.set(-.3, -5.6, -9); earth.rotation.set(.30, 4.15 + (t - 1) * .10, .28); uL.value.set(-.45, .75, .48).normalize(); }
  if (sat.visible) { sat.scale.setScalar(4.3); sat.position.set(2.6, 3.1, -24); sat.rotation.set(.34, .1, -.42); uL.value.set(-.70, .25, .66).normalize(); }
  rocks.forEach((o, j) => { o.m.visible = (S.ad === 'halka' || S.ad === 'sutun' || S.ad === 'bulutsu') && j < 11; if (!o.m.visible) return; const near = j < 3, h = S.a; let x = ((o.x + h * 3.7 + t * o.v * 3 + 9) % 18 + 18) % 18 - 9; o.m.position.set(x, near ? [-7.8, 7.6, -5.6][j] + h % 1 : o.y + (h % 2) * 3 + x * .16, near ? 9 : o.z); o.m.rotation.set(o.r[0] + t * o.r[2] * 2, o.r[1] + t * o.r[3] * 2, 0); });
  /* ışık */
  const ecl = S.ad === 'tutulma', drop = io(12.22, 12.34, t), fall = Math.exp(-Math.max(0, t - 12.31) * 1.7) * drop;
  sun.rotation.set(.12, t * .10, .13); cor.position.copy(sun.position); uRot.value = t * .012 + i; cor.quaternion.copy(cam.quaternion); cor.visible = true;
  uE.value = ecl ? 1 : 0; cor.material.uniforms.uG.value = (IG && ecl ? .62 : 1) * (ecl ? .035 + .16 * io(11.3, 12.2, t) + drop * (.86 + .55 * fall) : 1 + .12 * pl);
  U.uSun.value.copy(sun.position).add(ecl ? new V3(0, 0, 0) : new V3(0, .3, Math.max(3.1, moon.position.z - sun.position.z + 2.6)));
  U.uAmb.value = ecl ? .05 + .10 * io(11.2, 12.2, t) + .14 * drop : .12; U.uFC.value.set(...S.fC).multiplyScalar(.55); U.uFD.value.set(...S.fD).normalize();
  if (ecl) { uSky.uDim.value = .10 + .25 * io(11.2, 12.2, t) + .65 * drop; sun.visible = cor.visible = t > 11.3; } else sun.visible = true;
  /* toz */
  let c = 0; const put = (x, y, z, r, g, b, a, s) => { if (a < .004) return; dP[c * 3] = x; dP[c * 3 + 1] = y; dP[c * 3 + 2] = z; dC[c * 3] = r * a; dC[c * 3 + 1] = g * a; dC[c * 3 + 2] = b * a; dS[c++] = s; };
  if (!ecl) for (let j = 0; j < 420; j++) { const d = dR[j], z = -14 + 38 * d[2], f = .5 + .5 * Math.sin(t * (1 + d[3] * 3) + d[0] * 40), e = (z + 14) / 38; put((d[0] - .5) * 34 + Math.sin(t * .5 + d[3] * 9) * .4, ((d[1] + t * .012 * (1 + e)) % 1 - .5) * 56, z, S.fC[0] * .7 + .5, S.fC[1] * .7 + .45, S.fC[2] * .7 + .42, (.10 + .55 * d[3] ** 5) * (.5 + .5 * f), 3 + 9 * d[3] ** 6 + 5 * e * e); }
  else if (t > 12.25) {
    const u0 = lerp(Math.PI, 0, out5(seg(t, 12.29, 13.35))), br = 1 + .5 * fall; for (let j = 0; j < 5600; j++) { const d = dR[j], sd = j & 1 ? 1 : -1, u = Math.PI * (1 - j / 5600); if (u < u0) continue; const p = heart(u, sd), g = u - u0, w = .05 + .20 * d[1] ** 2, hot = Math.exp(-g * 3) * (1 - io(13.0, 13.8, t)), a = ((.12 + .9 * d[2] ** 6) * (.6 + .4 * Math.sin(t * 3 * (.5 + d[2]) + d[3] * TAU)) + hot * .6) * br;
      put(p.x * 1.18 + d[4] * w * 2, p.y * 1.18 - .1 + d[5] * w * 2, -1.5, ...(sd < 0 ? [1.5, .78, .32] : [.72, .92, 1.5]), a, 5 + 7 * d[2] ** 6); }
    for (let j = 5600; j < ND; j++) { const d = dR[j], f = (t - 12.31 - d[3] * .10) / 3.4; if (f <= 0 || f >= 1) continue; const a = d[0] * TAU, r = RS + (.6 + 9.5 * d[1]) * (1 - (1 - f) ** 4); put(Math.cos(a) * r, .6 + Math.sin(a) * r - .5 * f * f, 1 + d[4], 1.4, .95 - .25 * d[2], .72, Math.min(1, f * 25) * (1 - f) ** 1.3 * (.14 + 1.0 * d[2] ** 5), 4 + 7 * d[2] ** 6); }
  }
  dG.setDrawRange(0, c); for (const a of ['position', 'aC', 'aS']) dG.attributes[a].needsUpdate = true;
  yazilar(t, S, pl);
  /* patlama anındaki elmas yüzük */
  const dr = ecl ? Math.exp(-(((t - 12.31) / .085) ** 2)) * 1.0 + .25 * fall * (t > 12.31 ? 1 : 0) : 0; ring.visible = dr > .01; ring.material.uniforms.uA.value = dr * (IG ? .2 : .42); ring.position.set(1.25, sun.position.y + .95, 14).multiply(new V3((cam.position.z - 14) / cam.position.z, (cam.position.z - 14) / cam.position.z, 1)); ring.quaternion.copy(cam.quaternion);
  /* kamera hızından bulanıklık (180° örtücü) */
  const h = .5 / fps, a = rig(t - h / 2, i), b = rig(t + h / 2, i), B = blur.uniforms, sh = 1.15; B.uV.value.set((b.x - a.x) * 1.2 * sh, (b.y - a.y) * 1.07 * sh); B.uS.value = -(Math.pow(2.6, b.z) / Math.pow(2.6, a.z) - 1) * sh; B.uA.value = (b.r - a.r) * sh; B.uN.value = n % 61;
  /* kara deliğin içine erime */
  const me = io(10.18, 11.02, t), F = fin.uniforms; F.uM.value = S.ad === 'karadelik' && t > 10.18 ? Math.max(me, .0001) : 0; F.uB.value = bump(10.45, 11.14, t) * 1.2; F.uC.value.set(.5, lerp(.42, .5, me)); F.uX.value = 1 + .05 * pl * (ecl ? 0 : 1); F.uN.value = n % 61;
  F.uF.value = seg(t, -.1, .16) * (S.ad === 'karadelik' ? 1 - seg(t, 11.0, 11.11) : 1) * (1 - io(14.35, 15.05, t)); bloom.strength = (IG ? .55 : 1) * ((S.ad === 'karadelik' ? .24 : .40) + (ecl ? .12 * fall - .12 : .05 * pl)); comp.render();
}
window.kare = async (i, fps) => {
  while (done <= i) { const t = done / fps, s = place(t); if (s !== last) { nd = null; last = s; } simHat(1 / fps); done++; }
  render(i / fps, i, fps);
  const bl = await new Promise(r => R.domElement.toBlob(r, 'image/jpeg', .97)), u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s);
};
window.olcum = fps => { const r = []; let l = -1; nd = null; for (let i = 0; i < 453; i++) { const s = place(i / fps); if (s !== l) nd = null; simHat(1 / fps); shapeHat(); const v = hP.slice((NU + 1) * 40 * 3, (NU + 1) * 40 * 3 + 3); r.push([s === l ? 1 : 0, ...uPom.value.toArray().map(x => x / RM), ...v]); l = s; } nd = null; return r; };
window.hazir = true;
