import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import * as G from './glsl.js';

const Q = new URLSearchParams(location.search), { BARS, RS, RM, TAU, Z, clamp, lerp, ease, bump, heart, heartU, pose } = await import(Q.get('k') === '15' ? './koreografi15.js' : './koreografi.js');
const W = 1080, H = 1920;
const V3 = THREE.Vector3, rnd = (s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(2027);
const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
R.setSize(W, H); R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; document.body.append(R.domElement);
const scene = new THREE.Scene(), DIST = 42, cam = new THREE.PerspectiveCamera(2 * Math.atan(8.89 / DIST) * 180 / Math.PI, W / H, 5, 200);
const load = f => new THREE.TextureLoader().loadAsync('doku/' + f).then(t => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t; });
const [tMoon, tH, tEarth, tCloud] = await Promise.all(['ay.jpg', 'ay-yukseklik.jpg', 'dunya.jpg', 'bulut.png'].map(load));
const U = { uSun: { value: new V3() }, uAmb: { value: .1 }, uT: { value: 0 }, uFC: { value: new V3() }, uFD: { value: new V3(0, 1, 0) } };
const mat = (o, u = {}) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...u } });

/* gökyüzünü bir kez pişir */
const skyW = 1500, skyH = 2500, skyRT = new THREE.WebGLRenderTarget(skyW, skyH, { type: THREE.HalfFloatType });
{ const s = new THREE.Scene(), m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position;in vec2 uv;out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: G.SKY, uniforms: { uR: { value: new THREE.Vector2(skyW, skyH) } } });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); R.setRenderTarget(skyRT); R.render(s, cam); R.setRenderTarget(null); }
const SKYZ = -60, pxu = 2 * 8.89 / 1920 * (DIST - SKYZ) / DIST;
const sky = new THREE.Mesh(new THREE.PlaneGeometry(skyW * pxu, skyH * pxu), mat({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D t;uniform float uDim;void main(){gl_FragColor=vec4(texture2D(t,v).rgb*uDim,1.);}', depthWrite: false }, { t: { value: skyRT.texture }, uDim: { value: 1 } }));
sky.position.z = SKYZ; sky.renderOrder = -10; scene.add(sky);

/* güneş */
const sun = new THREE.Mesh(new THREE.SphereGeometry(RS, 96, 64), mat({ vertexShader: 'varying vec3 vO,vN,vV;void main(){vO=position;vec4 w=modelMatrix*vec4(position,1.);vN=mat3(modelMatrix)*normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: G.SUN_F }));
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
function simHat(dt) {
  moon.updateMatrixWorld(true); const M = hat.matrixWorld;
  if (!nd) { nd = REST.map(p => p.clone().applyMatrix4(M)); pv = nd.map(p => p.clone()); }
  const n = 4, h = dt / n, t = new V3(), v = new V3();
  for (let s = 0; s < n; s++) {
    for (let i = 0; i < NS; i++) {
      t.copy(REST[i]).applyMatrix4(M); if (i < 3) { pv[i].copy(nd[i]); nd[i].copy(t); continue; }
      const u = (i - 2) / (NS - 3), K = lerp(300, 20, Math.sqrt(u));
      v.copy(nd[i]).sub(pv[i]).multiplyScalar(Math.exp(-2.6 * h)); pv[i].copy(nd[i]); nd[i].add(v).addScaledVector(t.sub(nd[i]), K * h * h);
    }
    for (let k = 0; k < 6; k++) for (let i = 3; i < NS; i++) { t.copy(nd[i]).sub(nd[i - 1]); const L = t.length(); nd[i].addScaledVector(t, (SEG - L) / L * (i === 3 ? 1 : .6)); if (i > 3) nd[i - 1].addScaledVector(t, -(SEG - L) / L * .4); }
    for (let i = 7; i < NS; i++) { t.copy(nd[i]).sub(moon.position); const L = t.length(), m = RM * lerp(1.12, 1.27, (i - 7) / (NS - 8)); if (L < m) nd[i].addScaledVector(t, m / L - 1); }
  }
}
const inv = new THREE.Matrix4();
function shapeHat() {
  inv.copy(hat.matrixWorld).invert(); const pts = nd.map(p => p.clone().applyMatrix4(inv)), cv = new THREE.CatmullRomCurve3(pts), T = new V3(), A = new V3(1, 0, 0), B = new V3(), p = new V3();
  for (let j = 0; j <= NV; j++) {
    const s = j / NV; cv.getPoint(s, p); cv.getTangent(s, T); if (j < 3) T.set(0, 1, 0); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
    const r = RM * (.80 * Math.pow(1 - s, .95) + .075 * s) * (1 + .05 * Math.sin(Math.PI * Math.min(1, s * 1.5)));
    for (let i = 0; i <= NU; i++) { const a = i / NU * TAU, q = j * (NU + 1) + i, w = 1 + hN3[q] * .16 * Math.sin(Math.PI * clamp(s, 0, 1)) + .022 * Math.sin(s * 46 + 1.6 * Math.cos(a)) * bump(.18, .85, s), c = Math.cos(a) * r * w, d = -Math.sin(a) * r * w;
      hP[q * 3] = p.x + A.x * c + B.x * d; hP[q * 3 + 1] = p.y + A.y * c + B.y * d; hP[q * 3 + 2] = p.z + A.z * c + B.z * d; }
  }
  hG.attributes.position.needsUpdate = true; hG.computeVertexNormals();
  const N = hG.attributes.normal; for (let j = 0; j <= NV; j++) { const a = j * (NU + 1), b = a + NU; for (let k = 0; k < 3; k++) { const m = N.array[a * 3 + k] + N.array[b * 3 + k]; N.array[a * 3 + k] = N.array[b * 3 + k] = m; } }
  uPom.value.copy(pts[NS - 1]).addScaledVector(T, POM * .5 * RM); pomS.position.copy(uPom.value);
}

/* uzak dünya, halkalı gezegen, asteroitler */
const lv = 'varying vec3 vO,vW,vN;varying vec2 vU;void main(){vU=uv;vO=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
const uL = { value: new V3(-.75, .5, .45).normalize() };
const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat({ vertexShader: lv, fragmentShader: `varying vec3 vO,vW,vN;varying vec2 vU;uniform sampler2D tE,tC;uniform vec3 uL;uniform float uT;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float n=dot(N,uL),d=smoothstep(-.12,.9,n),f=pow(1.-max(dot(N,V),0.),2.6);
 vec3 c=pow(texture2D(tE,vU).rgb,vec3(2.0));float k=texture2D(tC,vU+vec2(uT*.0006,0.)).a*.8;float sp=pow(max(dot(reflect(-uL,N),V),0.),40.)*smoothstep(.25,.0,c.r)*(1.-k);c=mix(c*.75,vec3(.85),k*.9);c=c*d*.95+vec3(1.,.85,.6)*sp*.25;c=mix(c,vec3(.22,.48,1.)*smoothstep(-.2,.6,n)*.8,f*.8);gl_FragColor=vec4(c*.62,1.);}` }, { tE: { value: tEarth }, tC: { value: tCloud }, uL }));
earth.scale.setScalar(1.35); earth.position.set(-5.3, -11.2, -26); scene.add(earth);
const air = new THREE.Mesh(new THREE.SphereGeometry(1.06, 64, 48), mat({ vertexShader: lv, fragmentShader: 'varying vec3 vW,vN;uniform vec3 uL;void main(){vec3 N=normalize(-vN),V=normalize(cameraPosition-vW);float f=pow(clamp(-dot(N,V)*2.6,0.,1.),2.5);f=pow(clamp(dot(normalize(vN),-V)*2.9,0.,1.),2.2);gl_FragColor=vec4(vec3(.18,.42,1.)*f*smoothstep(-.35,.5,dot(normalize(vN),uL))*.55,1.);}', side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }, { uL })); earth.add(air);
const sat = new THREE.Group(); sat.position.set(6.1, -9.2, -40); sat.rotation.set(.32, 0, -.38); scene.add(sat);
sat.add(new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 48).scale(1, .91, 1), mat({ vertexShader: lv, fragmentShader: `precision highp int;varying vec3 vO,vW,vN;uniform vec3 uL;${G.NOISE}void main(){float y=vO.y;float b=fbm(vec3(y*9.,1.,2.),4)*.6+fbm(vec3(y*34.,vO.x*.6,5.),3)*.4;vec3 c=mix(vec3(.52,.36,.20),vec3(.93,.78,.55),b);float n=dot(normalize(vN),uL);gl_FragColor=vec4(c*c*smoothstep(-.1,1.,n)*.8,1.);}` }, { uL })));
{ const g = new THREE.RingGeometry(1.3, 2.45, 128, 1); sat.add(new THREE.Mesh(g.rotateX(-Math.PI / 2), mat({ vertexShader: lv, fragmentShader: `precision highp int;varying vec3 vO,vW;uniform vec3 uL;${G.NOISE}void main(){float r=length(vO.xz);float a=smoothstep(1.3,1.55,r)*(1.-smoothstep(2.35,2.45,r));a*=.45+.55*fbm(vec3(r*26.,1.,1.),3)*1.5;a*=1.-.93*smoothstep(2.03,2.05,r)*(1.-smoothstep(2.11,2.13,r));vec3 o=vO;vec3 l=vec3(uL);float t=dot(-o,l);float sh=1.-.9*step(0.,-dot(o,l))*(1.-smoothstep(.95,1.05,length(o-l*dot(o,l))));gl_FragColor=vec4(vec3(.62,.50,.36)*a*.55*sh,a*.75);}`, side: THREE.DoubleSide, transparent: true, depthWrite: false }, { uL }))); }
const rocks = Array.from({ length: 15 }, (_, i) => {
  const g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position, v = new V3(), bl = Array.from({ length: 26 }, (_, k) => [new V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), k < 7 ? .5 + rnd() * .5 : .12 + rnd() * .25, k < 7 ? .32 * (rnd() - .35) : -.05 - .07 * rnd()]);
  for (let q = 0; q < p.count; q++) { v.fromBufferAttribute(p, q).normalize(); let r = .85; for (const [c, w, h] of bl) { const d = v.distanceTo(c); r += h * Math.exp(-((d / w) ** 2) * 1.6); } v.multiplyScalar(r); p.setXYZ(q, v.x, v.y * .72, v.z * .85); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat({ vertexShader: lv, fragmentShader: `precision highp int;varying vec3 vO,vW,vN;${G.NOISE}${G.LIGHT}void main(){vec3 l,b=vec3(fbm(vO*7.,4),fbm(vO*7.+9.,4),fbm(vO*7.+19.,4))-.5,N=normalize(normalize(vN)+b*.9);vec3 L=sunL(vW,l);gl_FragColor=vec4(vec3(.30,.25,.21)*(.6+.8*fbm(vO*4.,4))*(L*max(dot(N,l),0.)*.9+vec3(.3,.4,.6)*.02),1.);}` }));
  const near = i < 3, o = { m, s: near ? .20 + rnd() * .16 : .05 + rnd() ** 2 * .17, x: rnd() * 18 - 9, y: near ? [-7.6, 7.4, -6.3][i] : -6.6 + (rnd() - .5) * 2.6, z: near ? 3 : -8 + rnd() * 8, v: (near ? .16 : .07) * (.7 + rnd() * .6), r: [rnd() * 6, rnd() * 6, .1 + rnd() * .3, .1 + rnd() * .3] }; scene.add(m); m.scale.setScalar(o.s); return o; });

/* ışık tozu: kalp izi, özlem akışı, tutulma saçılması */
const ND = 15000, dG = new THREE.BufferGeometry(), dP = new Float32Array(ND * 3), dC = new Float32Array(ND * 3), dS = new Float32Array(ND), dR = Array.from({ length: ND }, () => [rnd(), rnd(), rnd(), rnd(), (rnd() + rnd() + rnd() - 1.5) / 1.5, (rnd() + rnd() + rnd() - 1.5) / 1.5]);
dG.setAttribute('position', new THREE.BufferAttribute(dP, 3)); dG.setAttribute('aC', new THREE.BufferAttribute(dC, 3)); dG.setAttribute('aS', new THREE.BufferAttribute(dS, 1));
const dust = new THREE.Points(dG, mat({ vertexShader: 'attribute vec3 aC;attribute float aS;varying vec3 c;void main(){c=aC;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=aS*42./-v.z;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-d*d*4.5)*(1.-smoothstep(.8,1.,d)),1.);}', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
/* kuyruklu yıldız */
const comet = new THREE.Mesh(new THREE.PlaneGeometry(13, 4), mat({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp int;varying vec2 v;uniform float uA,uT;${G.NOISE}void main(){float x=v.x*13.-.8,y=v.y*4.-2.;float r=length(vec2(x,y));float c=.012/(r*r+.008)*(1.-smoothstep(.5,.8,r));float t=max(x,0.);float w1=.05+t*.035,w2=.08+t*.12;float n=fbm(vec3(t*1.2-uT*.5,y*9./(1.+t*.6),2.),4);float ion=exp(-sq(y/w1))*exp(-t*.24)*(.5+n);float du=exp(-sq((y+t*t*.013)/w2))*exp(-t*.36)*(.7+.5*n);float s=smoothstep(-.12,.1,x)*(1.-smoothstep(9.,12.,x));gl_FragColor=vec4((vec3(.8,.95,1.)*c+(vec3(.25,.5,1.)*ion*.55+vec3(.9,.8,.62)*du*.30)*s)*uA,1.);}`, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }, { uA: { value: 0 } })); comet.rotation.z = .52; scene.add(comet);

/* görüntü işleme */
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: +(Q.get('ms') || 4) });
const comp = new EffectComposer(R, rt); comp.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .42, .75, .85); comp.addPass(bloom);
const fin = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uF: { value: 1 }, uX: { value: 1 }, uN: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp int;varying vec2 v;uniform sampler2D tDiffuse;uniform float uF,uX,uN;${G.NOISE}
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec3 c=texture2D(tDiffuse,v).rgb*uX;vec2 q=(v-.5)*vec2(.8,1.);c*=1.-.55*dot(q,q)*1.6;c=aces(c);c=pow(c,vec3(1./2.2));c+=(h31(ivec3(gl_FragCoord.xy,int(uN)))-.5)*.014;gl_FragColor=vec4(c*uF,1.);}` })); comp.addPass(fin);

/* kare */
let done = 0, barS = 3.81; const sp = new V3(), mp = new V3();
function place(b) { const [s, m] = pose(b), t = b * barS, k = ease(...Z.kam[0], b) * (1 - ease(...Z.kam[1], b));
  cam.position.set(.28 * Math.sin(t * .09), .22 * Math.cos(t * .075) - .1 + .5 * k, DIST - 4.2 * k - .9 * bump(...Z.yor, b)); cam.lookAt(0, .5 * k, 0);
  sun.position.set(s.x, s.y, s.z); moon.position.set(m.x, m.y, m.z);
  /* tutulmada kamera, ay ve güneş aynı doğruda */
  const g = ease(...Z.hiza[0], b) * (1 - ease(...Z.hiza[1], b)); if (g > 0) { const f = (cam.position.z - m.z) / (cam.position.z - s.z); moon.position.x += g * (cam.position.x - s.x) * (1 - f); moon.position.y += g * (cam.position.y - s.y) * (1 - f); }
  moon.rotation.set(m.pitch, m.yaw, m.roll); return [s, m]; }
function dustUpdate(t, b, s, m) {
  let n = 0; const put = (x, y, z, r, g, bl, a, sz) => { if (a < .004 || n >= ND) return; dP[n * 3] = x; dP[n * 3 + 1] = y; dP[n * 3 + 2] = z; dC[n * 3] = r * a; dC[n * 3 + 1] = g * a; dC[n * 3 + 2] = bl * a; dS[n++] = sz; };
  const kE = ease(...Z.kE, b), fadeH = (1 - .55 * kE + .3 * ease(...Z.kGeri, b));
  if (b > Z.kalp) { const u0 = heartU(b); for (let i = 0; i < 9000; i++) { const q = dR[i], sd = i & 1 ? 1 : -1, u = Math.PI * (1 - (i / 9000 * 1 + q[0] * .0004)); if (u < u0) continue;
    const p = heart(u, sd), age = (u - u0), w = .05 + .17 * q[1] ** 2 * (1 + .4 * ease(0, 1.4, age)), hot = Math.exp(-age * 5) * (1 - ease(...Z.sicak, b)), tw = .55 + .45 * Math.sin(t * (.6 + q[2] * 1.6) + q[3] * TAU), a = (.10 + .9 * q[2] ** 7) * tw * fadeH + hot * .7;
    const dx = Math.sin(t * .22 + q[3] * TAU + u * 3) * .05, dy = Math.cos(t * .19 + q[0] * TAU + u * 2) * .05;
    sd < 0 ? put(p.x + q[4] * w * 2 + dx, p.y + q[5] * w * 2 + dy, -1.5, 1.5, .78, .32, a, 5 + 7 * q[2] ** 6) : put(p.x + q[4] * w * 2 + dx, p.y + q[5] * w * 2 + dy, -1.5, .72, .92, 1.5, a, 5 + 7 * q[2] ** 6); } }
  const L = ease(...Z.akis[0], b) * (1 - ease(...Z.akis[1], b));
  if (L > 0) for (let i = 9000; i < 12500; i++) { const q = dR[i], f = (q[0] + t * (.05 + .02 * q[1])) % 1, wv = Math.sin(f * 7 - t * .9) * .45 * Math.sin(Math.PI * f), e = f * f * (3 - 2 * f), dx = m.x - s.x, dy = m.y - s.y, l = Math.hypot(dx, dy) || 1, sw = (.10 + .30 * q[1] ** 2) * (.35 + Math.sin(Math.PI * f));
    put(lerp(s.x, m.x, e) - dy / l * (wv + q[4] * sw), lerp(s.y, m.y, e) + dx / l * (wv + q[5] * sw), lerp(s.z, m.z, e) - .4 + q[4] * .3, lerp(1.6, .8, f), lerp(.72, .95, f), lerp(.25, 1.5, f), L * Math.sin(Math.PI * f) * (.12 + .8 * q[2] ** 5), 5 + 6 * q[2] ** 6); }
  for (let i = 12500; i < ND; i++) { const q = dR[i], f = (b - Z.sac[0] - q[3] * .35 * Z.sac[1] / 2.6) / Z.sac[1]; if (f <= 0 || f >= 1) continue; const a = q[0] * TAU, r = RS + (1.0 + 7 * q[1]) * (1 - (1 - f) ** 3);
    put(Math.cos(a) * r, .8 + Math.sin(a) * r - .5 * f * f, 1 + q[4], 1.4, .95 - .25 * q[2], .75 - .1 * q[2], Math.min(1, f * 9) * (1 - f) ** 1.4 * (.12 + .9 * q[2] ** 6), 4 + 6 * q[2] ** 6); }
  dG.setDrawRange(0, n); for (const k of ['position', 'aC', 'aS']) dG.attributes[k].needsUpdate = true;
}
function render(t, b, i) {
  const [s, m] = place(b), ecl = ease(...Z.ecl[0], b) * (1 - ease(...Z.ecl[1], b)); shapeHat(); U.uT.value = t; uE.value = ecl;
  sun.rotation.set(.12, t * .035, .13); cor.position.copy(sun.position); uRot.value = t * .006;
  const al = 1 - ease(...Z.isik[0], b) + ease(...Z.isik[1], b); /* ışığı biraz kameraya al: ayın yüzü seçilsin */
  U.uSun.value.copy(sun.position).add(new V3(0, .3 * al, al * (Math.max(3.1, moon.position.z - sun.position.z + 2.4)))); U.uAmb.value = lerp(.13, .26, ecl); sky.material.uniforms.uDim.value = 1 - .25 * ecl;
  cor.quaternion.copy(cam.quaternion);
  sky.position.x = .9 * Math.sin(t * .02) - .3; earth.rotation.set(.35, 2.2 + t * .012, .3);
  for (const o of rocks) { let x = o.x + t * o.v; x = ((x + 9) % 18 + 18) % 18 - 9; o.m.position.set(x, o.y + x * .16, o.z); o.m.rotation.set(o.r[0] + t * o.r[2], o.r[1] + t * o.r[3], 0); }
  const q = clamp((b - Z.kuyruk[0]) / Z.kuyruk[1], 0, 1); comet.material.uniforms.uA.value = Math.sin(Math.PI * q) ** .6; comet.position.set(lerp(14, -9, q), lerp(10.5, 1.5, q), -18);
  dustUpdate(t, b, s, m);
  /* elmas yüzük */
  const dr = Math.exp(-(((b - Z.elmas[0]) / .06) ** 2)) + Math.exp(-(((b - Z.elmas[1]) / .07) ** 2)); bloom.strength = .36 + .1 * dr - .16 * ecl;
  ring.visible = dr > .01; ring.position.set(sun.position.x + RS * .86 * (b < 3 && BARS === 4 ? 1 : -1), sun.position.y + RS * .5, moon.position.z + 1.5).multiplyScalar(1); ring.material.uniforms.uA.value = dr * .2;
  const vs = (DIST - moon.position.z - 1.5) / (DIST - sun.position.z); ring.position.x *= vs; ring.position.y = cam.position.y + (ring.position.y - cam.position.y) * vs; ring.quaternion.copy(cam.quaternion);
  fin.uniforms.uF.value = ease(...Z.ac, b) * (1 - ease(BARS - Z.kapa, BARS - .01, b)); fin.uniforms.uN.value = i % 61; comp.render();
}
const ring = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), mat({ vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uA;void main(){float r=length(v);float s=exp(-abs(v.y)*70.)*exp(-abs(v.x)*3.5)+exp(-abs(v.x)*70.)*exp(-abs(v.y)*5.);gl_FragColor=vec4(vec3(1.,.95,.86)*(exp(-r*r*130.)*9.+exp(-r*9.)*.9+s*.8)*uA*(1.-smoothstep(.7,1.,r)),1.);}', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false }, { uA: { value: 0 } })); scene.add(ring);
window.kare = async (i, fps, bar) => { barS = bar;
  const f = n => { place(n / fps / bar); simHat(1 / fps); };
  while (done <= i) f(done++);
  render(i / fps, i / fps / bar, i);
  const bl = await new Promise(r => R.domElement.toBlob(r, 'image/jpeg', .97)), u = new Uint8Array(await bl.arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s);
};
window.hazir = true;
