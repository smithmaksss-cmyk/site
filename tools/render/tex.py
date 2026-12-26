import numpy as np, cv2, json, math, glob, os
N=1536
def rgb(h): h=h.lstrip('#'); return np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255
def nz(seed,sx,sy):  # бесшовный шум, вытянутый по осям
    r=np.random.default_rng(seed); a=r.random((N,N)).astype(np.float32); fx=np.fft.fftfreq(N)[None,:]*N;fy=np.fft.fftfreq(N)[:,None]*N
    g=np.exp(-((fx*sx/N)**2+(fy*sy/N)**2)*20); b=np.real(np.fft.ifft2(np.fft.fft2(a-.5)*g)); return (b/b.std()).astype(np.float32)
def stripes(xs,ws):
    m=np.zeros(N,np.float32); x=np.arange(N)
    for c,w in zip(xs,ws): d=np.minimum(abs(x-c),N-abs(x-c)); m=np.maximum(m,np.clip((w-d)/1.5+.5,0,1))
    return np.repeat(m[None],N,0)
def canvas(): return np.zeros((N*2,N*2),np.float32)
def draw_tiled(fn):  # рисуем мотивы с переходом через край
    im=canvas()
    fn(lambda pts,w,closed=False,fill=False: [ (cv2.fillPoly(im,[np.int32((np.array(pts)+[dx,dy])*2*8)],1.,cv2.LINE_AA,3) if fill else cv2.polylines(im,[np.int32((np.array(pts)+[dx,dy])*2*8)],closed,1.,max(1,int(w*2)),cv2.LINE_AA,3)) for dx in(-N,0,N) for dy in(-N,0,N)])
    return cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA)
def leaf(c,a,l,w,n=14):
    t=np.linspace(0,1,n); u=np.array([math.cos(a),math.sin(a)]);v=np.array([-u[1],u[0]]); e=np.sin(t*np.pi)**.8*w/2
    return np.vstack([c+u*(t[:,None]*l)+v*e[:,None],(c+u*(t[:,None]*l)-v*e[:,None])[::-1]])
def stem(c,a,l,b,n=20):
    p=[np.array(c,float)];
    for i in range(n): a+=b/n; p.append(p[-1]+np.array([math.cos(a),math.sin(a)])*l/n)
    return np.array(p)
def sprig(D,c,a,l,s=1,b=.7,k=6,lw=3):
    p=stem(c,a,l,b); D(p,lw)
    for i in range(1,k+1):
        q=p[int(i/k*(len(p)-1))]; d=p[min(len(p)-1,int(i/k*(len(p)-1))+1)]-p[max(0,int(i/k*(len(p)-1))-1)]; aa=math.atan2(d[1],d[0]); 
        for sd in(-1,1): D(leaf(q,aa+sd*.75,52*s*(1.1-.45*i/k),21*s*(1.1-.4*i/k)),1,fill=True)
def rose(D,c,r):
    for i in range(5): a=i*2*math.pi/5; D(leaf(np.array(c)+[math.cos(a)*r*.25,math.sin(a)*r*.25],a-.5,r,r*.9),2.4,True)
    t=np.linspace(0,4.6*math.pi,70); D(np.c_[c[0]+t/14.5*r*.55*np.cos(t),c[1]+t/14.5*r*.55*np.sin(t)],2.6)
    for a in(.7,2.6,4.4): D(leaf(np.array(c)+[math.cos(a)*r*1.0,math.sin(a)*r*1.0],a,r*.95,r*.42),1,fill=True)
def lily(D,c,s):
    c=np.array(c,float)
    for an,l,w in((0,185,52),(-.42,165,46),(.42,165,46),(-.86,135,38),(.86,135,38)): D(leaf(c,-math.pi/2+an,l*s,w*s),2.6,True); D(leaf(c,-math.pi/2+an,l*s*.8,w*s*.42),1,fill=True)
    p=stem(c,math.pi/2-.15,300*s,.35); D(p,4*s); D(leaf(p[7],math.pi/2-1.0,120*s,30*s),1,fill=True); D(leaf(p[11],math.pi/2+1.0,130*s,32*s),1,fill=True)
fab={}
for p in glob.glob('/home/claude/site/src/data/fabrics/*.json'): d=json.load(open(p)); fab[os.path.basename(p)[:-5]]=d
out=[]
S=np.random.default_rng(1)
def save(slug,col,alpha,height,**k):
    d=fab[slug]; col=np.clip(col,0,1); a=np.clip(alpha,0,1) if alpha is not None else np.ones((N,N),np.float32)
    cv2.imwrite(f'tex/{slug}.png',(np.dstack([col[...,::-1],a])*255).astype(np.uint8)); h=height-height.min(); h=h/(h.max()+1e-6); cv2.imwrite(f'tex/{slug}-h.png',(h*255).astype(np.uint8))
    out.append({'slug':slug,'kind':'tulle' if d['type']=='Тюль' else 'portiere','hex':d['colorHex'],'seed':len(out)+3,**k})
def base(h): return np.ones((N,N,1),np.float32)*rgb(h)
linen=lambda s:(nz(s,2.2,60)+nz(s+1,60,2.2)*.8)
W='#F7F6F3'
def tul(slug,hexc=W,a0=.42,lin=.05,layer=None,lcol=None,la=.4,seed=0,**k):
    t=linen(seed+20); al=a0+lin*t; c=base(hexc)*(1+.02*t[...,None]); h=t*.3
    if layer is not None:
        al=al+la*layer
        if lcol is not None: c=c*(1-layer[...,None])+rgb(lcol)*layer[...,None]
        h=h+layer*2.2
    save(slug,c,al,h,**k)
rs=np.random.default_rng
def even(n,off=0): return [(i+.5)*N/n+off for i in range(n)]
rain=lambda s:(np.clip(nz(s,1.2,150)-.75,0,1.2))
tul('organza-len-dozhdik-seraya-poloska',layer=np.clip(stripes(even(6),[26]*6)*.75+stripes(even(6,60),[5]*6)+rain(3)*.35,0,1),lcol='#A3A5AA',la=.34,seed=1)
tul('setka-len-seraya-polosa','#F0F0F0',.3,.07,stripes(even(4),[54]*4),'#9FA1A6',.42,2)
tul('setka-len-mertsayuschaya-poloska','#F4F1EA',.3,.07,stripes(even(9),[9]*9)*np.clip(.65+.5*nz(5,3,14),0,1),'#D9CDB4',.6,3)
tul('organza-len-zolotoy-shtrih','#F6F1E4',.36,.05,np.clip(stripes(even(16),[4]*16)*(nz(9,70,55)>-.1),0,1),'#C39A45',.6,4)
tul('tyul-len-dozhdik-belyy','#F9F9F7',.42,.05,np.clip(rain(12)*.9,0,1),'#FFFFFF',.45,5)
def emb1(D):
    for i,(x,y) in enumerate([(200,560),(720,1240),(1230,480),(980,60)]): sprig(D,(x,y),-1.4+.5*(i%2),330,1.0,(-1)**i*1.0,7,3)
tul('setka-s-vyshivkoy-280','#F6F4EF',.28,.05,draw_tiled(emb1),'#CFC2A8',.8,6)
bam=np.clip(np.abs(nz(31,1.6,190))*.6,0,1)
tul('setka-bambuk-belaya','#F8F8F6',.26,.03,bam,'#FFFFFF',.55,7)
tul('setka-len-polosa-belaya','#F8F8F6',.26,.07,stripes(even(5),[62]*5),'#FFFFFF',.55,8)
def lil(D):
    for i,(x,y) in enumerate([(384,520),(1152,520),(0,1290),(768,1290)]): lily(D,(x,y),1.15)
tul('setka-korolevskie-lilii','#F6F4F0',.26,.05,draw_tiled(lil),'#CDBB9C',.8,9)
def kup(D):
    for x in range(0,N,256): sprig(D,(x+60,N-40),-math.pi/2+.1,620,1.5,.35*(-1)**(x//256),9,4)
    for x in range(0,N,128): D(stem((x,N-24),-.6,140,1.2),6)
tul('setka-kupon-belaya','#F8F8F6',.27,.05,draw_tiled(kup),'#FFFFFF',.95,10,su=1.6,sv=.95)
def roz(D):
    for i,(x,y,r) in enumerate([(300,340,88),(1010,250,74),(690,820,96),(1370,980,82),(230,1210,80),(1010,1330,70)]): rose(D,(x,y),r); D(stem((x,y+r*.8),1.7,240,.9*(-1)**i),4)
tul('setka-bezhevye-rozy','#F3ECE0',.28,.05,draw_tiled(roz),'#C9AE8C',.66,11)
tul('vual-krep-belaya','#FAFAF8',.40,.0,np.clip(nz(41,1.5,7)*.25+.25,0,1),'#FFFFFF',.16,12)
def emb2(D):
    for i,(x,y) in enumerate([(260,900),(1030,900),(640,130),(1410,130)]): sprig(D,(x,y),-math.pi/2,420,.85,.5*(-1)**i,9,3)
tul('setka-bambuk-s-vyshivkoy','#F6F4EF',.24,.03,np.clip(bam*.25+draw_tiled(emb2),0,1),'#D2C5AB',.8,13)
def emb3(D):
    for i,(x,y) in enumerate([(300,400),(1070,400),(690,1010),(1460,1010),(300,1500)]):
        for q in range(8): D(leaf(np.array([x,y],float),q*math.pi/4,82,30),1,fill=True)
        D(stem((x,y+60),1.5,300,1.2),4)
tul('setka-s-vyshivkoy-krem','#F6EEDD',.28,.05,draw_tiled(emb3),'#CFB27C',.8,14)
def por(slug,h,layer=None,lcol=None,seed=0,weave=.04,relief=None,**k):
    h0=fab[slug]['colorHex'] if h is None else h; t=linen(seed+60); c=base(h0)*(1+weave*t[...,None]); hh=t*.5
    if layer is not None:
        if lcol: c=c*(1-layer[...,None])+rgb(lcol)*layer[...,None]
        hh=hh+layer*2.5
    if relief is not None: hh=relief
    save(slug,c,None,hh,**k)
vn=nz(71,14,30)*.03
por('barhat-siren','#8F78A6',weave=.0,relief=nz(91,2,9),seed=1,sheen=.9,rough=.6,bump=.12,spec=.1)
por('zamsha-seraya','#8E8E92',weave=.03,relief=nz(81,5,5)+nz(82,30,30),seed=2,sheen=.35,bump=.25)
x=np.arange(N); rib=np.repeat((np.abs(np.sin(x*math.pi*76/N))**.6)[None].astype(np.float32),N,0)
por('blekaut-rubchik-grafit','#45474E',weave=.02,relief=rib*2+linen(3)*.08,seed=3,bump=.9,sheen=.08)
por('haytek-sero-sinyaya','#5F748A',weave=.03,seed=4,rough=.42,spec=.6,sheen=.05,bump=.15)
def vet(D):
    for i,(x,y) in enumerate([(230,1020),(980,1130),(610,420),(1370,380)]): sprig(D,(x,y),-1.5+.25*(-1)**i,470,1.05,.7*(-1)**i,8,4)
por('vetochki-pylnaya-roza','#C08F96',draw_tiled(vet),'#E0BEC0',5,bump=.4)
def ogee(D):
    for i in range(4):
        for j in range(3):
            cx=(i+.5*(j%2))*384+100;cy=j*512+256; t=np.linspace(0,2*math.pi,60); D(np.c_[cx+150*np.sin(t)*(1+.18*np.cos(2*t)),cy-235*np.cos(t)],5,True); D(np.c_[cx+95*np.sin(t),cy-150*np.cos(t)],3,True)
            for q in(-1,0,1): D(leaf(np.array([cx,cy+70.]),-math.pi/2+q*.6,125,40),1,fill=True)
por('pod-len-bezh-sero-zolotaya','#C4B59A',draw_tiled(ogee),'#9C8A63',6,weave=.07)
por('barhat-seryy','#7D7E84',weave=.0,relief=nz(92,2,9),seed=7,sheen=.9,rough=.6,bump=.12,spec=.1)
por('kanvas-tonkiy-kofeyno-bezhevyy','#A08770',weave=.075,seed=8,bump=.6)
por('kanvas-bezhevyy','#CBB89D',weave=.075,seed=9,bump=.7)
def azh(D):
    for i in range(3):
        for j in range(3):
            cx=(i+.5*(j%2))*512+128;cy=j*512+200
            for q in range(8): D(leaf(np.array([cx,cy],float),q*math.pi/4,150,52),3.4,True); D(leaf(np.array([cx,cy],float),q*math.pi/4+math.pi/8,92,22),1,fill=True)
            t=np.linspace(0,2*math.pi,60); D(np.c_[cx+190*np.cos(t),cy+190*np.sin(t)],3.4,True)
por('vostochnyy-azhur-stalnaya','#87929A',draw_tiled(azh),'#B9C2C8',10,bump=.4,sheen=.2)
assert len(out)==24, len(out)
json.dump(out,open('fabrics.json','w'),ensure_ascii=False)
