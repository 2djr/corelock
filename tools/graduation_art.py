# 컨셉아트의 옆모습에서 유리 커튼, 쇠 틀, 편지, 창밖 풍경을 떠서 그림 한 장과 모형 자료로 만든다
import numpy as np,cv2,base64,json
from scipy import ndimage as nd
from scipy.spatial import Delaunay
A=cv2.imread('../docs/skins/graduation.jpg')[:522].astype('f')/255; d=np.load('depth.npy'); d=(d-d.min())/(d.max()-d.min()); H,W=d.shape
S4=cv2.imread('side4.png').astype('f')/255 # x-20, 4배
G4=cv2.imread('gate4.png').astype('f')/255 # y-527, 4배
m=np.zeros((H,W),'u1'); m[:438]=d[:438]>.36; m[438:478]=d[438:478]>.6; m[:, :36]=0
z=lambda L:np.array([[x/4+620,y/4+110] for x,y in L],'f')
def poly(L,s=1): 
    o=np.zeros((H*s,W*s),'u1'); cv2.fillPoly(o,[np.round((np.array(L)*s)*16).astype('i4')],1,shift=4,lineType=cv2.LINE_8); return o
OUT=z([(503,38),(560,75),(610,110),(650,165),(685,240),(705,310),(712,350),(718,440),(720,590),(722,628),(745,612),(800,584),(860,572),(920,580),(980,605),(1040,640),(1090,650),(1140,662),(1110,690),(1095,720),(1088,760),(1100,820),(1150,890),(1200,970),(1250,1060),(1290,1140),(1332,1205),(1310,1250),(1260,1320),(1190,1380),(1110,1425),(1050,1438),(1008,1425),(1050,1370),(1075,1310),(1082,1240),(1070,1150),(1045,1080),(1010,1010),(970,950),(935,912),(880,905),(915,880),(918,840),(900,800),(870,760),(840,735),(800,722),(740,720),(680,730),(620,750),(560,772),(500,785),(440,780),(390,765),(340,735),(300,690),(285,630),(282,560),(285,460),(288,350),(305,270),(340,190),(385,115),(440,70)])
HOLE=z([(492,92),(530,112),(570,147),(600,192),(620,242),(627,300),(628,640),(600,690),(560,706),(420,710),(375,690),(353,650),(352,330),(356,270),(376,212),(410,160),(450,118)])
LET=[z([(375,792),(556,872),(428,1230),(240,1130)]),z([(445,860),(615,895),(573,1363),(366,1298)]),z([(585,900),(703,905),(755,1438),(530,1410)])]
BELL=np.array([(136,168),(152,168),(157,238),(140,244),(112,226),(125,196)],'f')
metal=poly(OUT)&(1-poly(HOLE))
# ---- 커튼의 위아래 선
c=m.copy(); c[poly(OUT)>0]=0
for L in LET: c[cv2.dilate(poly(L),np.ones((5,5),'u1'))>0]=0
c[296:,700:960]=0; c[196:,108:162]=0
c=nd.binary_opening(c,iterations=1).astype('u1'); lb,n_=nd.label(c); sz=nd.sum(c,lb,range(1,n_+1)); c=np.isin(lb,[i+1 for i in range(n_) if sz[i]>400]).astype('u1')
X=np.arange(43,1498); top=np.full(len(X),np.nan); bot=top.copy()
for i,x in enumerate(X):
    y=np.nonzero(c[:,x])[0]
    if len(y): top[i],bot[i]=y[0]-1.5,y[-1]+2.5
g=(X>686)&(X<806); top[g]=np.nan; bot[(X>697)&(X<908)]=np.nan
for X1,Y1 in ((800,265),(845,257),(870,262),(885,269),(905,272)): bot[X1-43]=Y1
for v in (top,bot): k=np.isfinite(v); v[:]=np.interp(X,X[k],v[k])
top=nd.minimum_filter1d(top,5); bot=nd.maximum_filter1d(bot,5); top=nd.gaussian_filter1d(top,2)-.8; bot=nd.gaussian_filter1d(bot,2)+.8
# ---- 깊이의 주름: 큰 흐름을 뺀 나머지
cl=np.zeros((H,W),'u1')
for i,x in enumerate(X): cl[max(0,int(top[i])):int(bot[i])+1,x]=1
hid=cl&(1-c); hid[:,:100]=0; hid[:,165:600]=0; hid[:,965:]=0; hid=cv2.dilate(hid,np.ones((3,3),'u1')); dd=d.copy(); src=(c>0)&(nd.binary_erosion(c,iterations=3))
idx=nd.distance_transform_edt(~src,return_distances=False,return_indices=True); dd=dd[idx[0],idx[1]]; dd=np.where(src,d,nd.gaussian_filter(dd,3))
big=nd.gaussian_filter(dd*cl,34)/np.maximum(nd.gaussian_filter(cl.astype('f'),34),1e-3); fold=nd.gaussian_filter(dd-big,1.6)
NS,NV=150,44; gx=43+(np.linspace(0,1,NS)*1454); fo=np.zeros((NS,NV)); T,B=np.interp(gx,X,top),np.interp(gx,X,bot)
for i in range(NS):
    ph=np.linspace(-np.pi/2,np.pi/2,NV); v=.5+.5*np.sin(ph)*.55+.45*ph/np.pi; y=T[i]+(B[i]-T[i])*v; fo[i]=nd.map_coordinates(fold,[y,np.full(NV,gx[i])],order=1,mode='nearest')
print('fold',np.percentile(fo,[1,10,50,90,99]))
# ---- 그림: 2048 x 1344
W2=2048; k=W2/1476; AT=np.zeros((1344,W2,4),'f'); hc=int(np.ceil(470*k)) # 위 칸: 커튼 x 36~1512, y 8~478
def warp(src,sx,ox,oy,size): return cv2.warpAffine(src,np.array([[k/sx,0,(ox-0)*1.],[0,k/sx,oy*1.]],'f'),size,flags=cv2.INTER_AREA)
s4=cv2.resize(S4,None,fx=k/4,fy=k/4,interpolation=cv2.INTER_AREA) # 그림 자리 (x-20)*k
side=np.zeros((hc,W2,3),'f'); off=int(round(16*k)); y0=int(round(8*k)); part=s4[y0:y0+hc,off:off+W2]; side[:part.shape[0],:part.shape[1]]=part
def big_(a): 
    M=np.array([[k,0,-36*k],[0,k,-8*k]],'f'); return cv2.warpAffine(a.astype('f'),M,(W2,hc),flags=cv2.INTER_LINEAR)
cc=big_(cv2.GaussianBlur(c.astype('f'),(0,0),.8)); cc=np.clip((cc-.55)/.4,0,1)
hb=big_(hid.astype('f'))>.3; r8=(np.clip(side,0,1)*255).astype('u1'); small=cv2.resize(r8,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); hs=cv2.resize(hb.astype('u1'),(small.shape[1],small.shape[0]),interpolation=cv2.INTER_NEAREST); fill=cv2.inpaint(small,cv2.dilate(hs,np.ones((3,3),'u1')),9,cv2.INPAINT_TELEA); fill=cv2.resize(fill,(W2,hc),interpolation=cv2.INTER_CUBIC).astype('f')/255
hf=cv2.GaussianBlur(cv2.dilate(hb.astype('f'),np.ones((5,5))),(0,0),2)[...,None]; side=side*(1-hf)+fill*hf; cc=np.maximum(cc,big_(cl)*(hf[...,0]>.5))
xs=(np.arange(W2)/k+36)[None]; bg=np.array([.165,.125,.135],'f') # b g r
lum=side.max(2); lo=np.interp(xs,[43,300,640,900,1100,1300],[.22,.3,.42,.44,.6,.8]); a=np.clip(np.maximum(lo+(lum-.2)*.75,0),0,.97); dark=np.clip((.30-lum)/.12,0,1)*np.interp(xs,[43,640,960,1000],[1,1,0,0]); a=a*(1-.85*dark)*cc
P=np.clip(side-bg*(1-a[...,None]),0,1)*cc[...,None]; P=np.minimum(P,1)
gm=big_(cv2.GaussianBlur((poly(OUT)|poly(HOLE)).astype('f')*(np.arange(W)<806),(0,0),2)); a*=1-np.clip((gm-.8)/.2,0,1); P*=(1-np.clip((gm-.8)/.2,0,1))[...,None]
# 곱해 둔 색을 a로 나눠 담는다(webp는 곱하지 않은 색). 빈 곳은 가까운 색으로 메워 테두리가 검어지지 않게
C=P/np.maximum(a,.06)[...,None]; over=C.max(2,keepdims=True); C=C/np.maximum(over,1); a=np.clip(a*np.maximum(over[...,0],1),0,1)
idx=nd.distance_transform_edt(a<.05,return_distances=False,return_indices=True); C=C[idx[0],idx[1]]
AT[:hc,:,:3]=C; AT[:hc,:,3]=a
# 아래 칸: 쇠(그림 x 686~958, y 116~474), 편지, 창밖, 종
Y=hc+12; hh=1344-Y-4; km=hh/360; 
def cut(src,sx,x,y,w,h,q): return cv2.resize(src[int(y*sx):int((y+h)*sx),int(x*sx):int((x+w)*sx)],q,interpolation=cv2.INTER_AREA)
mw=int(274*km); me=cut(S4,4,686-20,115,274,360,(mw,hh)); M4=cv2.warpAffine((metal).astype('f'),np.array([[km,0,-686*km],[0,km,-115*km]],'f'),(mw,hh)); im=nd.distance_transform_edt(M4<.98,return_distances=False,return_indices=True); me=me[im[0],im[1]]
AT[Y:Y+hh,4:4+mw,:3]=me; AT[Y:Y+hh,4:4+mw,3]=1
R={'cloth':[36,8,k,0,0],'metal':[686,115,km,4,Y]}
x=4+mw+14; lw,lh=236,460
q=(LET[0]-[20,0])*4; Mx=cv2.getPerspectiveTransform(q.astype('f'),np.array([[3,3],[lw-3,3],[lw-3,lh-3],[3,lh-3]],'f')); le=cv2.warpPerspective(S4,Mx,(lw,lh),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); AT[Y:Y+lh,x:x+lw,:3]=le; AT[Y:Y+lh,x:x+lw,3]=1; R['let']=[x,Y,lw,lh]
x+=lw+14; ww,wh=330,hh; wn=cut(G4,4,161,552-527,172,392,(ww,wh)); AT[Y:Y+wh,x:x+ww,:3]=wn; AT[Y:Y+wh,x:x+ww,3]=1; R['win']=[x,Y,ww,wh]
# 창밖의 하늘만 남긴다: 테는 안쪽 그림을 늘려 덮고, 책상은 입체로 따로 놓으니 구름으로 지운다
w8=np.clip(wn*255,0,255).astype('u1'); fy,fx=np.mgrid[0:wh,0:ww].astype('f'); hw=np.interp(fy,[74,80,100,150,200,620,640,674],[26,36,62,112,152,165,150,60]); w8=cv2.remap(w8,(165+(fx-165)*hw/165).astype('f'),np.clip(fy,74,668).astype('f'),cv2.INTER_LINEAR)
pa=w8[505:665,80:275][:,::-1]; w8=cv2.seamlessClone(pa,w8,np.ones(pa.shape,'u1')*255,(176,443),cv2.NORMAL_CLONE); AT[Y:Y+wh,x:x+ww,:3]=w8/255.
x+=ww+14; bw,bh=300,420; be=cut(S4,4,108-20,186,54,60,(bw,bh)); AT[Y:Y+bh,x:x+bw,:3]=be; AT[Y:Y+bh,x:x+bw,3]=1; R['bell']=[x,Y,bw,bh]
u=(AT*255+.5).astype('u1'); cv2.imwrite('atlas.png',u); cv2.imwrite('atlas.webp',u,[cv2.IMWRITE_WEBP_QUALITY,88]); print(u.shape,R)
pv=np.full((1344,W2,3),[.45,.35,.3],'f'); al=AT[...,3:]; pv=AT[...,:3]*al+pv*(1-al); cv2.imwrite('pv.jpg',(pv*255).astype('u1')[:hc])
# ---- 쇠: 그림 윤곽에서 부풀린 판
K=3; big=cv2.GaussianBlur((poly(OUT,K)&(1-poly(HOLE,K))).astype('f'),(0,0),1.2)>.5; D=nd.distance_transform_edt(big)/K
pts=[]; cs,_=cv2.findContours(big.astype('u1'),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
for q in cs:
    q=q[:,0]; 
    if len(q)<80: continue
    n=max(20,int(len(q)/K/4.2)); pts+=[tuple(q[int(i*len(q)/n)]/K) for i in range(n)]
nb=len(pts); ys,xs_=np.mgrid[0:H:4.6,680:965:4.6]; xs_=xs_+(np.arange(ys.shape[0])%2*2.3)[:,None]
for y,xx in zip(ys.ravel(),xs_.ravel()):
    j,i=int(y*K),int(xx*K)
    if j<H*K and i<W*K and D[j,i]>2.6: pts.append((xx,y))
for y,xx in zip(ys.ravel(),xs_.ravel()): # 가장자리를 둥글게 만드는 줄
    pass
pts=np.array(pts); tri=Delaunay(pts).simplices; cen=pts[tri].mean(1); ok=np.array([big[int(y*K),int(x_*K)] for x_,y in cen]); e=np.max([np.linalg.norm(pts[tri[:,i]]-pts[tri[:,(i+1)%3]],axis=1) for i in range(3)],0); tri=tri[ok&(e<16)]
dp=nd.map_coordinates(nd.gaussian_filter(D,2),[pts[:,1]*K,pts[:,0]*K],order=1); dp[:nb]=0
fm=nd.gaussian_filter(d,1.2)-nd.gaussian_filter(d,14); fm=nd.map_coordinates(fm,[pts[:,1],pts[:,0]],order=1); fm[:nb]=0
print('metal',len(pts),len(tri),dp.max(),np.percentile(fm,[2,98]))
b=lambda a:base64.b64encode(a.tobytes()).decode()
fq=np.clip(np.round(fo/.12*127),-127,127).astype('i1'); 
js='window.graduationMesh='+json.dumps(dict(ns=NS,nv=NV,x0=43,x1=1497,top=b(np.round(T*16).astype('u2')),bot=b(np.round(B*16).astype('u2')),fold=b(fq),pts=b(np.round(pts*16).astype('u2')),dp=b(np.clip(dp*12,0,255).astype('u1')),fm=b(np.clip(np.round(fm/.05*127),-127,127).astype('i1')),tri=b(tri.astype('u2')),uv=[round(1/W2,8),round(1/1344,8)],R={k_:[round(float(v),4) for v in r] for k_,r in R.items()},let=[[[round(float(p[0]),2),round(float(p[1]),2)] for p in L] for L in LET]),separators=(',',':'))+';'
open('graduationmesh.js','w').write('// tools/graduation_art.py가 컨셉아트에서 떠낸 모형 자료\n'+js+'\n'); print(len(js))
