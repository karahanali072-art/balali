"""Sahneye göre yazılmış özgün geçici vals (Circe DEĞİL). 3/4, 100 vuruş/dk, 27 ölçü."""
import numpy as np, wave, sys
from scipy.signal import fftconvolve, butter, sosfilt
SR=44100; B=.6; BAR=3*B; N=int(27*BAR*SR); rng=np.random.default_rng(4)
L=np.zeros((2,N+SR*6)); f=lambda m:440*2**((m-69)/12)
def put(x,t,g,pan):
    i=int(max(0,t)*SR); x=x[:L.shape[1]-i]; L[0,i:i+len(x)]+=x*g*np.cos(pan*np.pi/2); L[1,i:i+len(x)]+=x*g*np.sin(pan*np.pi/2)
def box(m,t,g=.2,pan=.5):   # müzik kutusu
    n=np.arange(int(2.6*SR))/SR; F=f(m)
    x=sum(a*np.sin(2*np.pi*F*h*n)*np.exp(-n*d) for h,a,d in[(1,1,2.2),(2.0,.25,3.5),(3.01,.22,6),(5.4,.12,12)]); x[:60]*=np.linspace(0,1,60); put(x,t+rng.normal(0,.004),g,pan)
def piano(m,t,g=.15,pan=.45):
    n=np.arange(int(2.2*SR))/SR; F=f(m)
    x=sum(np.sin(2*np.pi*F*h*np.sqrt(1+.0004*h*h)*n)*np.exp(-n*(1.3+.8*h))/h**1.5 for h in range(1,8)); x[:120]*=np.linspace(0,1,120); put(x,t+rng.normal(0,.005),g,pan)
def pad(m,t,d,g=.05):       # yaylılar
    n=np.arange(int((d+1.2)*SR))/SR; env=np.minimum(1,n/.7)*np.clip((d+1.2-n)/1.2,0,1)
    for det,pan in[(-.07,.15),(.06,.85),(0,.5)]:
        ph=2*np.pi*f(m+det)*n+.25*np.sin(2*np.pi*5.1*n+det*40); x=sum(np.sin(h*ph)/h**1.7 for h in range(1,9)); put(x*env,t,g,pan)
# akorlar: La minör -> Do majör; [bas, üçlü]
c={'Am':(45,[57,60,64]),'F':(41,[57,60,65]),'C':(48,[55,60,64]),'G':(43,[55,59,62]),'E':(40,[56,59,64]),'Dm':(50,[57,62,65]),'Em':(40,[55,59,64])}
ch=['Am','F','C']+['F','G']+['Am','F','C','G']+['Am','Em','F','C']+['Dm','E']+['Am','F']+['Dm','G','E']+['F','C','G','F']+['C','F','C']
R=None
mel=[[R,R,76],[R,81,R],[R,79,76]]+[[77,R,81],[79,R,83]]+[[84,83,81],[81,79,77],[79,76,72],[74,R,79]]+[[84,88,86],[83,R,79],[81,84,88],[86,84,79]]+[[81,86,89],[88,86,83]]+[[84,R,R],[81,R,R]]+[[77,81,86],[86,83,79],[80,83,88]]+[[93,R,88],[91,R,88],[86,88,91],[89,88,84]]+[[88,R,84],[81,84,77],[79,R,84]]
en=[.25,.3,.4,.5,.55,.75,.75,.8,.8,.95,.95,1,1,.85,.85,.35,.4,.7,.85,1,1.1,1.15,1.1,.8,.6,.5,.35]
for b,(k,ml,e) in enumerate(zip(ch,mel,en)):
    t=b*BAR; bs,tr=c[k]
    for m in tr: pad(m,t-.15,BAR,.028*e)
    pad(bs,t-.1,BAR,.04*e)
    if e>.45:
        piano(bs,t,.34*e); [piano(m,t+q*B,.085*e,.4+.1*q) for q in(1,2) for m in tr]
    if e>=.95: [box(tr[i%3]+24+(12 if i>2 else 0),t+i*B/2,.035,.2+.12*i) for i in range(6)]
    for q,m in enumerate(ml):
        if m: box(m,t+q*B,.2*(.6+.4*e),.55); (e>=1 and box(m-12,t+q*B,.09,.4))
    if e>1: [pad(m+12,t-.15,BAR,.02) for m in tr]
# tutulma parıltısı ve dönüş çıngırağı
for at in(21.25,22.85):
    for i,m in enumerate([72,76,79,84,88,91,96,100]): box(m,at*BAR+i*.045,.07,i/8)
for i in range(18):
    n=np.arange(int(.18*SR))/SR; x=sum(np.sin(2*np.pi*q*n) for q in(4300,5150,6420))*np.exp(-n*28); put(x,(9+i*2/3)*BAR if i<6 else (20+(i-6)/3)*BAR,.014,.7)
n=np.arange(int(2.8*SR))/SR; ir=rng.normal(size=(2,len(n)))*np.exp(-n*2.4); ir=sosfilt(butter(2,[250,5200],'band',fs=SR,output='sos'),ir); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
wet=np.stack([fftconvolve(L[i],ir[i])[:N] for i in(0,1)]); y=L[:,:N]+.42*wet
y=np.tanh(y/np.abs(y).max()*1.5)*.85; fo=int(2.5*SR); y[:,-fo:]*=np.linspace(1,0,fo)**1.5
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T*32767).astype('<i2').tobytes())
