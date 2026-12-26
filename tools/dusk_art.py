# 시즌 3 기관총 「다시 흐르는 물결」의 여섯 모습을 컨셉아트(docs/skins/dusk/concept.png)에서 입체로 떠낸다 → public/duskmesh.js, public/art/gun-duskskin*.webp
# python3 tools/dusk_art.py 작업폴더  (필요: opencv, scipy, onnxruntime, triangle)
# 작업폴더에 둘 모델: sr.onnx(Real-ESRGAN x4), da.onnx(Depth-Anything-V2-small), bi.onnx(BiRefNet)
import base64, json, os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); W0 = os.path.abspath(sys.argv[1]); sys.argv = ['x', '/tmp']; sys.path.insert(0, HERE); os.chdir(W0); os.makedirs('o', exist_ok=True)
import cv2, numpy as np, onnxruntime as ort
from scipy import ndimage as nd
from relief import puff, mesh
KS = ['0', '1', '2', '3', '4', '5L']; OUT = HERE + '/../public/'
# ---- 1. 네 배로 키우기 ----
A=cv2.imread(HERE + '/../docs/skins/dusk/concept.png')
S=ort.InferenceSession('sr.onnx'); i=S.get_inputs()[0]; print(i.name,i.shape)
P={'5L':(30,0,1250,440)}; xs=[(2,425),(428,852),(855,1279)]; ys=[(482,690),(697,905)]
for k in range(5): P[str(k)]=(xs[k%3][0],ys[k//3][0],xs[k%3][1],ys[k//3][1])
for k,(x0,y0,x1,y1) in P.items():
    c=A[y0:y1,x0:x1]; h,w=c.shape[:2]; q=cv2.copyMakeBorder(c,16,128,16,128,cv2.BORDER_REFLECT)[...,::-1]/255.; O=np.zeros((h*4,w*4,3),'f')
    for y in range(0,h,96):
        for x in range(0,w,96):
            o=S.run(None,{i.name:q[y:y+128,x:x+128].astype('f').transpose(2,0,1)[None]})[0][0].transpose(1,2,0)[64:448,64:448]
            a,b=min(384,h*4-y*4),min(384,w*4-x*4); O[y*4:y*4+a,x*4:x*4+b]=o[:a,:b]
    O=(O.clip(0,1)*255).astype('u1')[...,::-1]
    if k=='5L': O=cv2.resize(O,(w*2,h*2),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f's{k}.png',O); print(k,O.shape,flush=True)
# ---- 2. 바탕에서 떼기 ----
o=ort.SessionOptions(); o.enable_cpu_mem_arena=False
S=ort.InferenceSession('bi.onnx',o); n=S.get_inputs()[0].name
for k in KS:
    c=cv2.imread(f's{k}.png'); h,w=c.shape[:2]; 
    if k!='5L': c[:120,:100]=c[125:245,:100]
    R=[]
    for g in (.55,.8):
        q=cv2.copyMakeBorder(c,(w-h)//2,w-h-(w-h)//2,0,0,cv2.BORDER_CONSTANT,value=c[5,w//2].tolist()); r=cv2.resize((q/255.)**g,(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1]
        t=((r-[.485,.456,.406])/[.229,.224,.225]).astype('f').transpose(2,0,1)[None]; a=S.run(None,{n:t})[-1].reshape(1024,1024)
        if a.min()<-.1 or a.max()>1.1: a=1/(1+np.exp(-a))
        R.append(cv2.resize(a,(w,w),interpolation=cv2.INTER_CUBIC)[(w-h)//2:(w-h)//2+h])
    np.save(f'S{k}.npy',np.max(R,0).astype('f')); print(k)
# ---- 3. 깊이 ----
S=ort.InferenceSession('da.onnx'); n=S.get_inputs()[0].name
def run(im,H,W):
    r=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA)[...,::-1]/255.; r=((r-[.485,.456,.406])/[.229,.224,.225]).astype('f').transpose(2,0,1)[None]
    o=S.run(None,{n:r})[0][0]; return cv2.resize(o,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC)
for k in KS:
    c=cv2.imread(f's{k}.png'); c=(255*(c/255.)**.6).astype('u1'); h,w=c.shape[:2]; W=14*96; H=round(W*h/w/14)*14
    a=run(c,H,W); b=run(c[:,::-1],H,W)[:,::-1]; o=(a+b)/2; np.save(f'D{k}.npy',o.astype('f')); print(k)
# ---- 4. 모양 ----
PX=3 # 패널 픽셀의 세 배 격자
def load(k):
    a=cv2.imread(f's{k}.png'); D=np.load(f'D{k}.npy')
    if k=='5L': m=np.load('S5L.npy')>.5; f=PX*382/1170/2
    else:
        S=np.load(f'S{k}.npy'); h=S.shape[0]; yy=np.arange(h)[:,None]; m=(S>.5)|((D>1.02)&(yy<h*.76)); f=PX/4
        m[:130,:120]=0
    a,D=[cv2.resize(x,None,fx=f,fy=f,interpolation=cv2.INTER_AREA) for x in (a,D)]; m=cv2.resize(m.astype('f'),(a.shape[1],a.shape[0]),interpolation=cv2.INTER_AREA)
    m=cv2.GaussianBlur(m,(0,0),1.2)>.5
    lb,n=nd.label(m); sz=nd.sum(m,lb,range(1,n+1)); print(k,'parts',sorted(sz.astype(int))[-6:]); m=lb==1+np.argmax(sz)
    h,n=nd.label(~m)
    for i in range(1,n+1):
        q=h==i; s=q.sum()
        if s<500000 and s>0 and not q[0,0]:
            ys,xs=np.nonzero(q); print('  hole',s,int(xs.mean()),int(ys.mean()),'fill' if s<350 else ''); 
            if s<350: m|=q
    return a,D,m
for k in KS: a,D,m=load(k); np.savez(f'o/L{k}.npz',a=a,D=D,m=m)
# ---- 5. 두께와 면 ----
U=101.; CUT=[205,205,205,200,205,195]; ME=[.30,.34,.36,.42,.46,.52]; WA=[.34,.52,.42,.62,.54,.52]; GX=[885,890,800,900,832,858]; BUD=[1100,1400,1600,1500,1700,2100]; LO=[300,380,420,420,460,560]
for s,k in enumerate(KS):
    z=np.load(f'o/L{k}.npz'); a,D,m=z['a'].astype('f'),z['D'],z['m'].copy(); full=m.copy(); bz=[(260,335),(262,335),(263,336),(230,345),(236,346),(139,247)][s]; m[bz[0]:bz[1],:CUT[s]]=0; m=cv2.morphologyEx(m.astype('u1'),cv2.MORPH_OPEN,np.ones((5,5),'u1'))>0 if s>2 else m; lb,nn=nd.label(m); m=lb==1+np.argmax(nd.sum(m,lb,range(1,nn+1)))
    # 물(보랏빛, 노을빛)인 곳
    b,g,r=[cv2.GaussianBlur(a[...,i],(0,0),2) for i in range(3)]; amb=np.clip((r-b-14)/40,0,1); vio=np.clip(((r+b)/2-g-3)/9,0,1)*np.clip((r+g+b-55)/60,0,1); wet=np.maximum(amb,vio)*full
    wide=cv2.GaussianBlur(wet,(0,0),22)/np.maximum(cv2.GaussianBlur(full.astype('f'),(0,0),22),.05); wide=np.clip((wide-.12)/.35,0,1); 
    p=puff(m); cap=(ME[s]+(WA[s]-ME[s])*wide)*U; cap*=1-.38*np.clip((np.arange(m.shape[1])-GX[s]-20)/140,0,1); cap=cv2.GaussianBlur(cap.astype('f'),(0,0),14); q=p*(1+.45*wide)/cap; H=cap*(1-np.exp(-q**1.5))**(1/1.5)
    ys,xs=np.nonzero(m); A=np.c_[xs,np.ones(len(xs))]; w=np.linalg.lstsq(A,D[m],rcond=None)[0]; dd=D-(np.arange(m.shape[1])*w[0]+w[1]); 
    M=cv2.GaussianBlur(m.astype('f'),(0,0),45); low=cv2.GaussianBlur(np.where(m,dd,0).astype('f'),(0,0),45)/np.maximum(M,.05); hi=np.clip((dd-low)*.55+low*.10,-.45,.3)*U
    hi=cv2.GaussianBlur(np.where(m,hi,0).astype('f'),(0,0),1.5); tap=np.clip(p/(.3*U),0,1)**1.5; H=np.maximum(H+hi*tap*np.minimum(1,cap/U/.7),np.minimum(p,.05*U)); H*=m
    HS=cv2.GaussianBlur(H,(0,0),1.6); gy,gx=np.gradient(HS); n=np.dstack([np.ones_like(HS),-gx,gy]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    T={}
    for nm,bud in (('hi',BUD[s]),('lo',LO[s])):
        V,F,h=mesh(m,H,np.zeros_like(H),bud,1.0 if nm=='hi' else 3.); T[nm]=(V,F,h)
    print(k,m.sum(),'Hmax',H.max()/U,'V',len(T['hi'][0]),'F',len(T['hi'][1]),'lo',len(T['lo'][0]),flush=True)
    ys,xs=np.nonzero(full); np.savez(f'o/H{k}.npz',H=H,n=n.astype('f'),wet=wet,wide=wide,full=full,m=m,box=[xs.min(),ys.min(),xs.max()+1,ys.max()+1],**{f'{q}{i}':T[q][i] for q in T for i in range(3)})
# ---- 6. 그림 한 장과 자료 ----
C=np.zeros((2048,2048,3),'u1'); N=np.zeros((1024,1024,3),'u1'); N[...]=128; J=[]
POS=[(0,1),(1,1),(0,2),(1,2),(0,3),(0,0)]; rowh={}; B={}
for s,k in enumerate(KS):
    z=dict(np.load(f'o/H{k}.npz')); x0,y0,x1,y1=z['box']; x0-=8;y0-=8;x1+=8;y1+=8; w=2048 if s==5 else 1024; f=w/(x1-x0); B[k]=(z,x0,y0,x1,y1,f); r=POS[s][1]; rowh[r]=max(rowh.get(r,0),int(np.ceil((y1-y0)*f/4)*4))
top={}; t=0
for r in sorted(rowh): top[r]=t; t+=rowh[r]
print('rows',rowh,t)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
for s,k in enumerate(KS):
    z,x0,y0,x1,y1,f=B[k]; a=cv2.imread(f's{k}.png').astype('f'); h,w=z['full'].shape; src=a.shape[1]/w; full=cv2.resize(z['full'].astype('f'),(a.shape[1],a.shape[0]))
    e=cv2.erode((full>.6).astype('u1'),np.ones((3,3),'u1')).astype('f'); blur=a.copy(); acc=a*e[...,None]; ww=e.copy(); fillc=acc.copy()
    for sg in (2,5,12,30):
        g=cv2.GaussianBlur(ww,(0,0),sg); c=cv2.GaussianBlur(acc,(0,0),sg)/np.maximum(g,1e-3)[...,None]; q=np.clip(g*8,0,1)[...,None]; blur=np.where(e[...,None]>.5,a,blur) if sg==2 else blur; 
        if sg==2: out=np.where(e[...,None]>.5,a,c*q); done=np.maximum(e,(g>.1).astype('f'))
        else: out=np.where(done[...,None]>.5,out,c*q); done=np.maximum(done,(g>.1).astype('f'))
    ax,ay=POS[s][0]*1024,top[POS[s][1]]; W=2048 if s==5 else 1024; Hh=int(round((y1-y0)*f))
    M=np.float32([[f/src,0,-x0*f],[0,f/src,-y0*f]]); im=cv2.warpAffine(out,M,(W,Hh),flags=cv2.INTER_AREA if f/src<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); hh=min(Hh,2048-ay); C[ay:ay+hh,ax:ax+W]=im[:hh].clip(0,255)
    n=z['n']; q=np.dstack([z['wide']*0+z['wet'],n[...,2],n[...,1]]); q[...,1:]=q[...,1:]*.5+.5; M=np.float32([[f/2,0,-x0*f/2],[0,f/2,-y0*f/2]]); nn=cv2.warpAffine(q.astype('f'),M,(W//2,(Hh+1)//2),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*255; hh=min(nn.shape[0],1024-ay//2); N[ay//2:ay//2+hh,ax//2:ax//2+W//2]=nn[:hh].clip(0,255)
    d={'a':[ax,ay,int(x0),int(y0),round(float(f),5)]}
    for nm in ('hi','lo'):
        V,F,H=z[nm+'0'],z[nm+'1'],z[nm+'2']; d[nm]=[b64(np.c_[V*8,H*8].round().astype('<i2')),b64(F.astype('<u2'))]
    J.append(d)
# 0킬의 노을 물방울
a=cv2.imread('s0.png'); g=a[205:280,865:942]; v=cv2.cvtColor(g,cv2.COLOR_BGR2GRAY); ys,xs=np.nonzero(v>38); print('drop',xs.min()+865,xs.max()+865,ys.min()+205,ys.max()+205)
cx,cy,r=(xs.min()+xs.max())/2+865,(ys.min()+ys.max())/2+205,(xs.max()-xs.min())/2; q=a[int(cy-r-3):int(cy+r+3),int(cx-r-3):int(cx+r+3)]; ay=top[3]+40; C[ay:ay+128,1100:1228]=cv2.resize(q,(128,128),interpolation=cv2.INTER_CUBIC); J[0]['drop']=[round(cx*.75,1),round(cy*.75,1),round(r*.75,1),1100,ay]
cv2.imwrite(OUT+'art/gun-duskskin.webp',C,[cv2.IMWRITE_WEBP_QUALITY,90]); cv2.imwrite(OUT+'art/gun-duskskin-n.webp',N,[cv2.IMWRITE_WEBP_QUALITY,95])
open(OUT+'duskmesh.js','w').write('// tools/dusk_art.py가 컨셉아트에서 떠낸 여섯 단계의 모양. a: 그림 속 자리, hi·lo: [점(가로, 세로, 두께) × 8, 면]\nwindow.duskMesh = '+json.dumps(J,separators=(',',':'))+';\n')
