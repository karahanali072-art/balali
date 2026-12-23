export const NOISE = `
float sq(float x){return x*x;}
float h31(ivec3 p){uvec3 q=uvec3(p)*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z)*1597334673u;n^=n>>15;n*=2246822519u;return float(n>>8)/16777215.;}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);ivec3 c=ivec3(i);
 vec4 a=vec4(h31(c),h31(c+ivec3(1,0,0)),h31(c+ivec3(0,1,0)),h31(c+ivec3(1,1,0))),b=vec4(h31(c+ivec3(0,0,1)),h31(c+ivec3(1,0,1)),h31(c+ivec3(0,1,1)),h31(c+ivec3(1,1,1)));
 vec4 m=mix(a,b,f.z);vec2 n=mix(m.xz,m.yw,f.x);return mix(n.x,n.y,f.y);}
const mat3 RT=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*vn(p);p=RT*p*2.03+11.3;a*=.5;}return s;}
float rid(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*(1.-abs(2.*vn(p)-1.));p=RT*p*2.07+7.1;a*=.5;}return s;}`;
export const LIGHT = `
uniform vec3 uSun,uFC,uFD; uniform float uAmb;
vec3 fillL(vec3 n){return uFC*pow(clamp(dot(n,uFD)*.6+.4,0.,1.),1.6);} /* mekânın ışığı */
vec3 sunL(vec3 p,out vec3 l){vec3 d=uSun-p;float r=length(d);l=d/r;return vec3(1.,.87,.7)*3.6/(1.+.018*r*r);}`;
/* tek seferlik pişirilen gökyüzü: yıldız bulutları, toz şeritleri, H-alfa bölgeleri */
export const SKY = `precision highp float;precision highp int;in vec2 vUv;out vec4 o;uniform vec2 uR;${NOISE}
float stars(vec2 p,float c,float dens,out float t){vec2 g=floor(p/c);float s=0.;t=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 q=g+vec2(i,j);ivec3 k=ivec3(q,int(c*7.));float h=h31(k);if(h>dens)continue;
 vec2 w=(q+vec2(h31(k+ivec3(0,0,91)),h31(k+ivec3(0,0,57))))*c;float m=h31(k+ivec3(0,0,33));float b=pow(m,c>10.?26.:7.)*(c>10.?4.5:.55)+.02*m;float d=length(p-w);s+=b*exp(-d*d/(.42+.75*pow(m,20.)));t+=b*exp(-d*d/2.)*(h31(k+ivec3(0,0,19))-.5);}return s;}
void main(){vec2 px=vUv*uR,p=(vUv-.5)*vec2(uR.x/uR.y,1.);
 float an=.98;vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*(p-vec2(.03,.05));
 vec3 P=vec3(q*3.2,1.7);vec3 w=vec3(fbm(P+3.1,6),fbm(P+17.7,6),fbm(P+29.3,5))-.5;
 float bend=q.y+.10*w.x+.03*sin(q.x*3.);
 float band=exp(-sq(bend/.155)),core=exp(-sq(bend/.075))*exp(-sq((q.x+.12)/.42));
 float cl=fbm(P*1.5+w*1.8,8),cl2=fbm(P*3.4+w*2.6+9.,8);
 float du=rid(P*vec3(1.0,1.7,1.)+w*2.4+4.,8);float lane=smoothstep(.50,.80,du+.30*exp(-sq((bend+.012)/.045))-.10)*band;
 float fil=smoothstep(.56,.80,rid(P*3.1+w*3.5+21.,7))*band;
 float g=band*(.25+1.15*smoothstep(.28,.72,cl))*(.55+.8*cl2)+core*.75;
 vec3 col=mix(vec3(.34,.40,.60),vec3(1.,.80,.58),clamp(core*1.2+.35*cl,0.,1.))*g*.17;
 float ext=exp(-3.1*lane-1.1*fil);col*=mix(vec3(1.),vec3(ext,pow(ext,1.25),pow(ext,1.55)),.97);
 float ha=pow(smoothstep(.50,.80,fbm(P*2.3+w*2.+41.,7)),1.6)*band;col+=vec3(.50,.10,.12)*ha*.17*(.4+.6*ext);
 float bl=pow(smoothstep(.52,.82,fbm(P*1.2+w*1.5+63.,7)),1.5);col+=vec3(.05,.11,.26)*bl*.17*(1.-.5*band);
 col+=vec3(.0012,.0015,.003)*(1.+2.*cl);
 float t1,t2,t3;float d=.10+.75*g*ext;
 float s1=stars(px,5.,clamp(d*1.1,.04,.9),t1),s2=stars(px,13.,.45,t2),s3=stars(px,34.,.34,t3);
 col+=vec3(1.,.95,.88)*s1*.55+vec3(1.)*s2*.55+vec3(1.)*s3*1.0;col+=vec3(-1.,0.,1.2)*(t1*.3+t2*.4+t3*.6)*-.6;
 o=vec4(max(col,0.),1.);}`;
export const SUN_F = `precision highp int;varying vec3 vO,vN,vV;uniform float uT;${NOISE}
void main(){vec3 p=normalize(vO);float mu=clamp(dot(normalize(vN),normalize(vV)),0.,1.);float t=uT*.05;
 vec3 w=vec3(fbm(p*2.2+vec3(0,t,3.),4),fbm(p*2.2+vec3(5.,-t,8.),4),fbm(p*2.2+vec3(9.,t,1.),4))-.5;
 float big=fbm(p*2.6+w*1.5+vec3(t*.6),5);
 float mid=rid(p*7.+w*3.+vec3(0,0,t*1.6),5);
 float gr=rid(p*24.+w*5.+vec3(t*3.),3);
 float fil=smoothstep(.70,.86,rid(p*3.1+w*2.4+vec3(13.+t*.4),5));
 float act=smoothstep(.56,.74,fbm(p*2.9*vec3(.8,1.5,.8)+w+vec3(31.,t*.5,7.),4))*(1.-smoothstep(.55,.85,abs(p.y)));
 float e=.10+.52*big+.42*(mid-.45)+.30*(gr-.5);e+=act*(.42+.5*(mid-.4));e-=fil*.24;
 float spot=smoothstep(.735,.775,fbm(p*4.2+vec3(2.,50.,3.)+w*.5,3))*act;e-=spot*.7;
 e=clamp((e-.5)*1.5+.52,0.,1.3);
 vec3 c=mix(vec3(.20,.018,.002),vec3(.92,.19,.018),smoothstep(0.,.42,e));c=mix(c,vec3(1.5,.62,.11),smoothstep(.35,.74,e));c=mix(c,vec3(2.5,1.75,.85),smoothstep(.72,1.25,e));
 float limb=.42+.58*pow(mu,.55);c*=limb;c+=vec3(1.5,.36,.05)*pow(1.-mu,4.)*.75;
 gl_FragColor=vec4(c*.74,1.);}`;
/* taç küre: gerçek fotoğraflardaki gibi akış çizgileri ve plazma ilmekleri */
export const COR_F = `precision highp int;varying vec2 vP;uniform float uT,uE,uRot,uG;${NOISE}
void main(){float r=length(vP);if(r<.93)discard;float a=atan(vP.y,vP.x)+uRot;vec2 d=vec2(cos(a),sin(a));float h=max(r-1.,0.);
 float s1=fbm(vec3(d*2.1,uT*.018),4),s2=fbm(vec3(d*9.,r*.35-uT*.03),5),s3=rid(vec3(d*22.,r*.25+uT*.02),3);
 float len=.55+2.3*smoothstep(.32,.72,s1);
 float str=pow(max(s2*1.15+.35*s3-.18,0.),1.7)*1.8;
 float base=exp(-h*7.)*.75+exp(-h/len*2.1)*.34*str+.055/(pow(r,3.2));
 vec3 warm=vec3(1.,.40,.10),pearl=vec3(.86,.92,1.);
 vec3 c=mix(warm,pearl,uE)*base*mix(.30,.80,uE);
 float pr=smoothstep(.60,.86,rid(vec3(d*3.4,uT*.022+4.)+.28*vec3(fbm(vec3(d*7.,h*9.-uT*.05),3)),4));
 float arch=fbm(vec3(d*13.,h*15.-uT*.10),4);
 c+=vec3(1.7,.27,.07)*pr*smoothstep(.38,.72,arch)*exp(-h*24.)*1.5;
 c+=mix(vec3(1.3,.34,.06),vec3(1.5,.30,.22),uE)*exp(-h*60.)*mix(.5,.7,uE);
 c*=1.-smoothstep(3.6,5.,r);gl_FragColor=vec4(c*uG,1.);}`;
export const MOON_F = `varying vec2 vU;varying vec3 vO,vW,vN,vT,vB;uniform sampler2D tC,tH;uniform vec3 uHat;${LIGHT}
void main(){vec2 e=vec2(1.3/1024.,1.3/512.);float cs=max(sqrt(1.-vO.y*vO.y),.15);
 float hx=texture2D(tH,vU+vec2(e.x,0)).r-texture2D(tH,vU-vec2(e.x,0)).r,hy=texture2D(tH,vU+vec2(0,e.y)).r-texture2D(tH,vU-vec2(0,e.y)).r;
 vec3 N0=normalize(vN),N=normalize(N0-3.1*(normalize(vT)*hx/cs+normalize(vB)*hy));
 vec3 c=pow(texture2D(tC,vU,-.4).rgb,vec3(2.2));float g=dot(c,vec3(.333));c=mix(vec3(g),c,.8)*1.0;c=pow(c*2.0,vec3(1.35))*.62;
 vec3 l,V=normalize(cameraPosition-vW);vec3 L=sunL(vW,l);float n0=dot(N0,l),nl=max(dot(N,l),0.)*smoothstep(-.10,.14,n0),nv=max(dot(N,V),.06);
 float ls=nl/(nl+nv)*1.25+.38*nl; /* Lommel-Seeliger */
 float a=dot(normalize(vO),uHat),ao=1.-.72*smoothstep(.52,.80,a);
 vec3 col=c*L*ls*.62*ao+c*vec3(.30,.40,.62)*uAmb*(.35+.65*nv)*ao+c*fillL(N)*ao;
 gl_FragColor=vec4(col,1.);}`;
export const FELT_F = `precision highp int;varying vec3 vW,vN;varying vec2 vU;${NOISE}${LIGHT}
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(!gl_FrontFacing)N=-N;
 vec3 q=vec3(vU*vec2(150.,110.),1.);float fz=vn(q)+.6*vn(q*2.3);vec3 b=vec3(vn(vec3(vU*vec2(190.,140.),7.)),vn(vec3(vU*vec2(190.,140.),19.)),vn(vec3(vU*vec2(190.,140.),31.)))-.5;N=normalize(N+b*.42);
 vec3 l;vec3 L=sunL(vW,l);float nl=dot(N,l),d=pow(clamp(nl*.8+.2,0.,1.),1.35),nv=max(dot(N,V),0.);
 vec3 al=vec3(.50,.012,.018)*(.62+.42*fz);float rim=pow(1.-nv,3.);
 float ao=.35+.65*smoothstep(.02,.22,vU.y);
 vec3 c=al*L*d*.95*ao+vec3(.95,.20,.16)*L*rim*clamp(nl*.6+.4,0.,1.)*.20*ao+al*vec3(.62,.66,.95)*uAmb*(1.7+2.2*rim)*ao+al*fillL(N)*1.6*ao;
 gl_FragColor=vec4(c,1.);}`;
/* kürk: her tel ayrı bir geometri */
export const FUR_V = `attribute vec4 aR;attribute vec3 aS;uniform vec3 uPom;uniform float uPomR,uR,uT;varying vec3 vW,vN;varying float vH,vS;
void main(){float t=position.y;vec3 b,n;float len;
 if(aS.z<.5){float a=aR.x*6.28318,q=aR.y*6.28318;float rr=.790+.018*sin(a*5.)+.01*sin(a*11.);vec3 e=vec3(cos(a),0.,sin(a));n=normalize(e*cos(q)+vec3(0.,1.,0.)*sin(q));b=(e*rr+vec3(0.,.635+.012*sin(a*3.+1.),0.)+n*.105)*uR;len=.105;}
 else{float z=aR.x*2.-1.,a=aR.y*6.28318,s=sqrt(1.-z*z);n=vec3(s*cos(a),z,s*sin(a));b=uPom+n*uPomR*.72*uR;len=.14;}
 vec3 j=vec3(aR.z,aR.w,aS.x)-.5;vec3 d=normalize(n+j*1.35);vec3 curl=vec3(sin(aS.x*40.),-.5,cos(aS.y*40.))*.45;
 vec3 p=b+(d*t+curl*t*t*.5)*len*uR*(.6+.7*aS.y);vec3 tg=normalize(d+curl*t);
 vec4 w=modelMatrix*vec4(p,1.);vec3 T=mat3(modelMatrix)*tg,V=normalize(cameraPosition-w.xyz);vec3 sd=normalize(cross(T,V)+1e-4);
 w.xyz+=sd*position.x*.0165*uR*(1.-.75*t);vW=w.xyz;vN=normalize(mat3(modelMatrix)*mix(n,tg,.35));vH=t;vS=aS.x;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const FUR_F = `varying vec3 vW,vN;varying float vH,vS;${LIGHT}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),l;vec3 L=sunL(vW,l);float nl=dot(N,l),d=pow(clamp(nl*.68+.32,0.,1.),1.5);
 float ao=mix(.30,1.,smoothstep(0.,.8,vH));float back=pow(max(dot(-V,l),0.),3.)*vH*.5*smoothstep(-.6,.2,nl+.5);
 vec3 al=mix(vec3(.80,.78,.76),vec3(.97,.96,.95),vS);
 vec3 c=al*L*(d*.42+back)*ao+al*vec3(.45,.55,.85)*uAmb*1.05*ao*(.6+.4*max(dot(N,V),0.))+al*fillL(N)*.55*ao;gl_FragColor=vec4(c,1.);}`;
