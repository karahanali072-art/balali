import { NOISE } from './glsl.js';
/* Mekânlar. uM: 0 bulutsu, 1 galaksi, 2 sütunlar, 3 sakin uzay */
export const MEKAN = `precision highp float;precision highp int;in vec2 vUv;out vec4 o;uniform vec2 uR;uniform int uM;uniform vec3 uS,cA,cB,cC;${NOISE}
vec3 star(vec2 p,float c,float dens,float pw,float amp){vec2 g=floor(p/c);vec3 s=vec3(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 q=g+vec2(i,j);ivec3 k=ivec3(q,int(c*7.+uS.z*3.));if(h31(k)>dens)continue;
 vec2 w=(q+vec2(h31(k+ivec3(0,0,91)),h31(k+ivec3(0,0,57))))*c;float m=h31(k+ivec3(0,0,33)),b=pow(m,pw)*amp+.015*m,d=length(p-w),t=h31(k+ivec3(0,0,19));vec3 cl=mix(vec3(1.,.74,.5),vec3(.62,.78,1.),t);
 s+=mix(cl,vec3(1.),.45)*b*(exp(-d*d/(.45+1.1*pow(m,24.)))+.05*exp(-d/2.5)*step(.985,m));}return s;}
float pil(vec2 p){float m=0.;for(int i=0;i<3;i++){float f=float(i);float x0=i==0?-.20:i==1?.02:.205,top=i==0?.24:i==1?.02:-.13,wd=i==0?.044:i==1?.034:.030;
 vec2 q=p;float n=fbm(vec3(q*5.+f*7.,3.),6)-.5,n2=fbm(vec3(q*vec2(17.,11.)+f*3.,8.),5)-.5;q.x+=n*.10+n2*.03+.05*sin(q.y*5.+f*2.)+(q.y-top)*-.10;q.y+=n*.13+n2*.05;
 float w=wd*(1.+.75*smoothstep(0.,-.6,q.y-top))*(1.-.35*smoothstep(-.10,0.,q.y-top));float d=max(abs(q.x-x0)-w,q.y-top);m=max(m,smoothstep(.016,-.030,d));}
 float b=p.y+.50+.16*(fbm(vec3(p*4.,1.),6)-.5)*2.;return max(m,smoothstep(.03,-.06,b));}
void main(){vec2 px=vUv*uR,p=(vUv-.5)*vec2(uR.x/uR.y,1.);vec3 col=vec3(.0012,.0015,.003),st;float hide=0.;
 vec3 P=vec3(p*2.6,0.)+uS;vec3 w=vec3(fbm(P,6),fbm(P+17.7,6),fbm(P+29.3,5))-.5;vec3 w2=vec3(fbm(P*1.7+w*2.+5.,6),fbm(P*1.7+w*2.+13.,6),fbm(P*1.7+w*2.+23.,5))-.5;
 if(uM==0){float n=fbm(P*1.1+w2*1.9,8),f=rid(P*1.9+w2*1.7+3.,8),du=fbm(P*2.0+w2*2.3+40.,8);
  vec2 c1=p-vec2(-.05,.10)-w.xy*.12,c2=p-vec2(.20,-.26)-w2.xy*.16;float k1=exp(-dot(c1,c1)/.030),k2=exp(-dot(c2,c2)/.05),env=.22+exp(-dot(p,p)/.20);
  float d=smoothstep(.34,.78,n)*env;col+=cA*pow(d,1.35)*.62+cB*pow(smoothstep(.45,.95,f),2.2)*env*.62+cC*k2*(.25+n)*.42+mix(cB,vec3(1.,.9,.85),.6)*k1*(.25+f*.8)*.5;
  float a=smoothstep(.40,.66,du)*(1.-.45*k1);hide=a*.9;col*=mix(vec3(1.),vec3(.10,.055,.06),a*.95);col=pow(col*1.05,vec3(1.35))*.62;}
 else if(uM==1){float n=fbm(P*1.2+w2*1.5,7);col+=cA*pow(smoothstep(.45,.85,n),2.)*.05;
  vec2 q=p-vec2(.0,.13);float an=.50;q=mat2(cos(an),sin(an),-sin(an),cos(an))*q;q.y/=.52;q+=w.xy*.018;float r=length(q),th=atan(q.y,q.x),lr=log(r+.006);
  float ph=2.*th+5.6*lr,ns=fbm(vec3(q*9.,2.)+w2*.8,8),fi=fbm(vec3(r*30.,cos(ph*.5)*4.,sin(ph*.5)*4.)+ns*2.,5);ph+=(ns-.5)*2.6;
  float arm=pow(.5+.5*cos(ph),2.1),spur=pow(.5+.5*cos(ph*2.+1.1+2.*(fi-.5)),3.)*.35,disk=exp(-r/.135)*(1.-smoothstep(.42,.62,r));
  float dl=pow(.5+.5*cos(ph+.95),7.)*smoothstep(.03,.09,r)*(.4+1.1*rid(vec3(q*16.,5.)+w2,6));
  float bul=exp(-r*r/.0007)*1.1+exp(-r/.024)*.42;vec3 dc=mix(vec3(1.,.77,.50),vec3(.44,.62,1.),smoothstep(.03,.24,r));
  vec3 g=dc*disk*((arm+spur)*(.55+1.5*ns*ns*1.6)+.10)*.78+vec3(1.,.82,.58)*bul*.8;
  float hii=pow(smoothstep(.60,.80,fbm(vec3(q*34.,9.),4)),1.4)*arm*disk;g+=vec3(1.4,.22,.42)*hii*2.0;float cl=pow(smoothstep(.62,.84,fbm(vec3(q*52.,19.),4)),2.)*arm*disk;g+=vec3(.55,.75,1.5)*cl*4.;
  g*=exp(-dl*vec3(1.5,2.1,2.7)*1.05*smoothstep(.5,.2,r));col+=g;hide=clamp(bul*.8+disk*.5,0.,.85);
  col+=star(px,4.,.75,9.,.9)*disk*arm*2.5;}
 else if(uM==2){float n=fbm(P*.9+w2*1.6,8),f=rid(P*1.6+w2*1.3+3.,7);vec2 L=p-vec2(.08,.52);float lg=exp(-dot(L,L)/.20);
  vec3 bg=mix(cA*.35,cB,smoothstep(.25,.85,n+.5*lg))*(.02+.30*lg+.42*pow(smoothstep(.32,.85,n),1.7))+cB*pow(f,4.)*.32*(.3+lg);
  float m=pil(p);vec2 ld=normalize(vec2(.10,1.));float mu=pil(p+ld*.020),mr=pil(p+vec2(.013,.006)),ml=pil(p+vec2(-.013,.006)),mf=pil(p+ld*.055);
  float rim=clamp(m-mu,0.,1.)*1.3+clamp(m-mr,0.,1.)*.75+clamp(m-ml,0.,1.)*.40+clamp(m-mf,0.,1.)*.35;float tx=rid(vec3(p*vec2(16.,8.),4.)+w2*2.5,7);
  float up=smoothstep(-.55,.30,p.y);vec3 body=vec3(.075,.034,.018)*(.25+1.5*pow(tx,2.2))*(.35+.9*up)+cC*pow(tx,5.)*.24*up;
  col=mix(bg,body,m)+cC*rim*(.25+.95*up)*(.35+tx)*1.05+cB*exp(-abs(m-.4)*7.)*.07*up;hide=max(m,.25);}
 else{float n=fbm(P*1.2+w2*1.8,8),du=rid(P*1.5+w2*2.+4.,7);float b=exp(-sq((p.x*.55+p.y*.85-.08*w.x*4.)/.20));col+=mix(cA,cB,n)*b*pow(smoothstep(.3,.8,n),1.4)*.26*exp(-2.4*smoothstep(.5,.8,du));col+=cC*pow(smoothstep(.5,.85,fbm(P*.8+w+70.,6)),1.6)*.07;}
 st=star(px,5.5,.38,7.,.5)+star(px,14.,.45,22.,2.6)+star(px,41.,.42,18.,7.);col+=st*(1.-hide);o=vec4(max(col,0.),1.);}`;
/* kara delik: ışık ışınlarını Schwarzschild uzayında büker; disk hem önden hem arkadan görünür */
export const KARADELIK = `precision highp float;precision highp int;in vec2 vUv;out vec4 o;uniform float uT,uZ,uI;uniform vec2 uC,uSh;uniform sampler2D tS;${NOISE}
vec4 disk(vec3 p){float r=length(p.xz);if(r<2.55||r>13.)return vec4(0.);float a=atan(p.z,p.x)+uT*2.6/pow(r,1.1)*1.4;vec2 d=vec2(cos(a),sin(a));
 float s=fbm(vec3(d*2.2,r*4.2),4)*.55+fbm(vec3(d*1.3+7.,r*8.5),3)*.45,fl=fbm(vec3(d*5.*r*.35,r*1.6+uT*.1),4);
 float e=smoothstep(2.55,3.1,r)*pow(3.1/max(r,3.1),1.55)*(1.-smoothstep(8.5,13.,r));float b=e*(.05+3.6*pow(s,3.)*(.35+1.3*fl));
 float dp=1.+.30*sin(atan(p.z,p.x)+3.14);vec3 c=mix(vec3(1.,.36,.10),vec3(1.,.74,.46),clamp(e*1.25-.15,0.,1.));return vec4(c*b*1.75*dp,clamp(b*1.6,0.,.93));}
void main(){vec2 p=(vUv-.5)*vec2(10.,17.78)-uC-uSh;p/=uZ;float R=30.;float el=uI;vec3 ro=vec3(0.,R*sin(el),R*cos(el)),f=normalize(-ro),rt=vec3(1.,0.,0.),up=cross(rt,f);float ro2=.075;p=mat2(cos(ro2),sin(ro2),-sin(ro2),cos(ro2))*p;
 vec3 v=normalize(f*R+rt*p.x*1.55+up*p.y*1.55),x=ro;float bimp=length(cross(x,v));vec3 h=cross(x,v);float h2=dot(h,h);vec3 col=vec3(0.);float tr=1.;bool cap=false;float glow=0.;
 x+=v*(R-15.);for(int i=0;i<230;i++){float r2=dot(x,x),r=sqrt(r2);if(r<1.02){cap=true;break;}if(r>16.5&&dot(x,v)>0.)break;float dt=clamp(.075*r-.03,.035,.62);if(abs(x.y)<.6)dt=min(dt,max(.05,abs(x.y)/max(abs(v.y),.08)*.8+.03));
  vec3 a=-1.5*h2*x/(r2*r2*r);vec3 v1=v+a*dt*.5;vec3 nx=x+v1*dt;vec3 nr=nx;float q=length(nr);v=v1-1.5*h2*nx/(q*q*q*q*q)*dt*.5;
  if(x.y*nx.y<0.&&tr>.02){vec3 hp=mix(x,nx,x.y/(x.y-nx.y));vec4 d=disk(hp);col+=d.rgb*tr;tr*=1.-d.a;}
  glow+=dt*exp(-abs(nx.y)*5.)*exp(-sq((q-3.6)/2.4))*.0045;x=nx;}
 if(!cap){vec3 d=normalize(v);vec2 s=vec2(d.x,d.y*.5625)*.9+.5;col+=texture(tS,s+uSh*vec2(-.02,-.012)).rgb*tr*1.1;}
 col+=vec3(1.,.55,.24)*glow;o=vec4(col,1.);}`;
