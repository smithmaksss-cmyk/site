import numpy as np, cv2, os, glob
from PIL import Image
O='/home/claude/render/out/';D='/home/claude/site/public/render/'; os.makedirs(D+'fabrics',exist_ok=True)
L=lambda p:np.asarray(Image.open(O+p).convert('RGB')).astype(np.float32)/255
def sv(a,p,q=80,w=None):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)); 
    if w and im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(D+p,'WEBP',quality=q,method=6); return os.path.getsize(D+p)//1024
def patch(n,a):
    p=O+f'c-{n}.png'
    if os.path.exists(p):
        b=L(f'c-{n}.png'); h,w=a.shape[:2]; x0,x1,y0,y1=int(.862*w),w,int((1-.40)*h),int((1-.12)*h); a=a.copy(); a[y0:y1,x0:x1]=b[y0:y1,x0:x1]
    return a
def deepen(a,m,hi,g,warm=.35):  # глубже складки на шторе, чтобы цвет ложился объёмно
    y=a@np.array([.3,.59,.11],np.float32); sel=m>.95; top=np.percentile(y[sel],97); t=np.clip(y/top,0,1.1); k=(t**g)*hi/np.maximum(y,1e-3); mm=m[...,None]
    neutral=a/np.maximum(y,1e-3)[...,None]; neutral=1+(neutral-1)*warm
    c=np.clip(neutral*((t**g)*hi)[...,None],0,1); return a*(1-mm)+c*mm
for n,hi,g in(('day',.98,1.75),('night',.86,1.35)):
    if not os.path.exists(O+f'mask-{n}.png'): continue
    a=L(f'room-{n}.png'); m=L(f'mask-{n}.png')[...,0]; a=deepen(patch(n,a),m,hi,g,.35 if n=='day' else .7)
    print(n,sv(a,f'room-{n}.webp',82)); al=(cv2.resize(np.clip(m,0,1),(1600,800),interpolation=cv2.INTER_AREA)*255).astype(np.uint8); al[al<6]=0; al[al>249]=255; Image.merge('RGBA',[Image.new('L',al.shape[::-1],255)]*3+[Image.fromarray(al)]).save(D+f'mask-{n}.webp','WEBP',quality=40,alpha_quality=60,method=6); print(os.path.getsize(D+f'mask-{n}.webp')//1024)
    if n=='day' and os.path.exists(O+'room-notulle.png'):
        b=L('room-notulle.png'); h_,w_=b.shape[:2]; bad=((b.max(-1)<.35)).astype(np.uint8); bad[:, :int(.49*w_)]=0; bad[:, int(.775*w_):]=0; bad[int(.84*h_):]=0; bad=cv2.dilate(bad,np.ones((7,7),np.uint8)); b=cv2.inpaint((b*255).astype(np.uint8),bad,5,cv2.INPAINT_TELEA).astype(np.float32)/255; m2=cv2.resize(m,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA); print('notulle',sv(deepen(b,m2,hi,g),'room-notulle.webp',80))
if os.path.exists(O+'room-tulle.png'): print('tulle',sv(L('room-tulle.png'),'room-tulle.webp',80))
if os.path.exists(O+'samples.png'): print('samples',sv(L('samples.png'),'samples.webp',84))
import json
for f in json.load(open('/home/claude/render/fabrics.json')):
    p=O+f['slug']+'.png'
    if os.path.exists(p):
        a=L(f['slug']+'.png')
        if f['kind']=='tulle':  # нейтральный белый и чуть больше контраста, без зелёного оттенка
            hi=np.percentile(a.reshape(-1,3),96,axis=0); a=np.clip(a/hi*np.array([.975,.968,.955],np.float32),0,1); a=np.clip(.97-(.97-a)*1.45,0,1)
        sv(a,f"fabrics/{f['slug']}.webp",80)
print(len(glob.glob(D+'fabrics/*')))
