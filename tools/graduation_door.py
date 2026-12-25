# 문(정면 그림, 초록 바탕)에서 겉면 그림 gun-graduation-d.webp와 입체 자료 graduationMesh.door를 뜬다
import numpy as np,cv2,base64,sys
from scipy import ndimage as nd
from scipy.spatial import Delaunay
a=cv2.imread('docs/skins/graduation-door.jpg')[:,:,:3].astype('f')/255; b,g,r=a[...,0],a[...,1],a[...,2]
al=1-np.clip((g-np.maximum(r,b)-.06)/.5,0,1); g2=np.minimum(g,np.maximum(r,b)*1.0); c=np.dstack([b,g2,r])/np.maximum(al,.35)[...,None]
m=(al>.5).astype('u1'); n,l,s,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(s[1:,4]); m=(l==k).astype('u1'); al*=nd.binary_dilation(m,iterations=3)
x0,y0,w,h=s[k][:4]; P=6; x0-=P;y0-=P;w+=2*P;h+=2*P; print(x0,y0,w,h)
idx=nd.distance_transform_edt(nd.binary_erosion(m,iterations=3)==0,return_distances=False,return_indices=True); c=c[idx[0],idx[1]] # 바깥은 가까운 쇠의 색으로 채운다
S=1024/h; W=int(round(w*S)); cr=lambda q:cv2.resize(q[y0:y0+h,x0:x0+w],(W,1024),interpolation=cv2.INTER_AREA)
C,M=cr(np.clip(c,0,1).astype('f')),(cr(m.astype('f'))>.5).astype('u1')
from PIL import Image
Image.fromarray((C[:,:,::-1]*255).astype('u1')).resize((512,1024),Image.LANCZOS).save('door.webp',quality=86,method=6)
d=nd.distance_transform_edt(M); lum=nd.gaussian_filter(C.mean(2),5)
R=26.; e=np.clip(d/R,0,1); H=np.sqrt(1-(1-e)**2); H=nd.gaussian_filter(H*M,1.5)*M*(1+.35*np.clip((lum-lum[M>0].mean())/.2,-1,1)*np.clip(d/12,0,1))
cs,_=cv2.findContours(M,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); pts=[];
for q in cs:
    q=q[:,0]; 
    if len(q)<30: continue
    q=cv2.approxPolyDP(q.reshape(-1,1,2),1.1,True)[:,0]; Q=[]
    for i in range(len(q)):
        p,z=q[i].astype('f'),q[(i+1)%len(q)].astype('f'); n=max(1,int(np.hypot(*(z-p))/26)); Q+= [p+(z-p)*t/n for t in range(n)]
    pts+=Q
nb=len(pts); 
for step,lo,hi in ((9,7,12),(14,12,99)):
    for y in range(4,1024,step):
        for x in range(4+(y//step%2)*step//2,W,step):
            if lo<=d[y,x]<hi: pts.append((x,y))
p=np.array(pts,'f'); t=Delaunay(p).simplices; ct=p[t].mean(1).astype(int); t=t[M[ct[:,1],ct[:,0]]>0]
hh=np.array([0 if i<nb else H[int(q[1]),int(q[0])] for i,q in enumerate(p)]); print(len(p),len(t),W,hh.max())
f=cv2.drawContours(np.zeros_like(M),cs,-1,1,-1); f=cv2.erode(cv2.copyMakeBorder(f,1,1,1,1,cv2.BORDER_CONSTANT),np.ones((25,25),'u1'))[1:-1,1:-1]; o=cv2.approxPolyDP(cv2.findContours(f,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0][0],2.5,True)[:,0]
B=lambda v,T:base64.b64encode(np.asarray(v).astype(T).tobytes()).decode()
t=t.astype('u2')
js=f"window.graduationMesh.door={{w:{W},h:1024,pts:'{B((p*16).round().ravel(),'<u2')}',top:'{B((hh/hh.max()*255).round(),'u1')}',tri:'{B(t.ravel(),'<u2')}',hole:{o.ravel().tolist()}}};\n"
open('door.js','w').write(js); print(len(js),len(o))
