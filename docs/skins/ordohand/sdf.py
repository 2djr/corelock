# 황제의 왼손: 손과 팔뚝(한 덩어리), 휘감은 천을 거리장으로 조각한다
import numpy as np
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree
import fast_simplification as fs
AX=.9
V=lambda *a:np.array(a,float)
nz=lambda v:v/np.linalg.norm(v)
def rot(a,t,v):
    a=nz(a);c,s=np.cos(t),np.sin(t);return v*c+np.cross(a,v)*s+a*np.dot(a,v)*(1-c)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ss(x,a,b):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
UP=V(0,1,0)
# 손가락: 뿌리, 앞을 보는 방향의 벌어짐(라디안), 마디 길이, 굵기
FING=[('index',V(-.43,.56,-5.72),-.17,[.80,.54,.46],.255),('middle',V(.43,.55,-5.88),.03,[.88,.60,.48],.265),('ring',V(.95,.55,-5.76),.13,[.81,.56,.47],.250),('pinky',V(1.38,.60,-5.46),.26,[.64,.44,.41],.215)]
BIND=[.42,.42,.30]
def chain():
    out=[]
    for n,p,sp,L,r in FING:
        f=V(np.sin(sp),0,-np.cos(sp));a=nz(np.cross(f,UP));J=[p];D=[];t=0
        for l,b in zip(L,BIND): t+=b;d=rot(a,t,f);D.append(d);J.append(J[-1]+d*l)
        out.append(dict(name=n,J=J,D=D,A=[a,a,a],r=r,L=L))
    # 엄지: 손목 옆에서 바깥 위로. 끝 두 마디는 안쪽(+x, +y)으로 굽는다
    p=V(-.50,.46,-4.52);d0=nz(V(-.72,.30,-.72));a=nz(V(.42,.10,-.62)) # a: 안으로 굽는 축을 뒤에서 다시 잡는다
    inn=nz(V(.62,.62,-.25));a=nz(np.cross(d0,inn));J=[p];D=[];t=0
    for l,b in zip([.74,.62,.56],[0,.12,.10]): t+=b;d=rot(a,t,d0);D.append(d);J.append(J[-1]+d*l)
    out.append(dict(name='thumb',J=J,D=D,A=[a,a,a],r=.315,L=[.74,.62,.56]))
    return out
CH=chain()
def seg(P,a,b):
    ab=b-a;t=np.clip(((P-a)@ab)/(ab@ab),0,1);return t,np.linalg.norm(P-a-t[...,None]*ab,axis=-1)
def finger(P,F,i):
    """석상의 손가락: 굵고 네모진 토막 셋. 마디는 뼈가 아니라 정으로 판 골로 나뉜다"""
    d=np.full(P.shape[:-1],9.);J,D,A,r=F['J'],F['D'],F['A'][0],F['r'];R=[r*1.02,r*1.0,r*.97,r*.84]
    for k in range(3):
        a,b=J[k],J[k+1];pal=np.cross(A,D[k]);q=P-a;h=q@pal;w=q@A;l=q@D[k];L=F['L'][k]-(R[3]*.86 if k==2 else 0);t=np.clip(l/L,0,1)
        rad=R[k]+(R[k+1]-R[k])*(t**2.2 if k==2 else t)+.030*np.sin(np.pi*t)*ss(h,-.10,.10);e=3.0
        x=np.abs(w)*.98;y=np.abs(h)*np.where(h>0,1.0,1.05);z=np.abs(l-t*L);dd=((x**e+y**e)**(2/e)+z*z)**.5-rad
        d=smin(d,dd,.035)
    for k in range(1,3): # 마디의 골: 둘레를 다 돈다
        m=nz(D[k-1]+D[k]);s=(P-J[k])@m;near=ss(np.linalg.norm(P-J[k],axis=-1),r*1.9,r*1.4);d+=(.030*np.exp(-(s/.022)**2)+.006*np.exp(-(s/.07)**2))*near
    # 손톱: 납작하게 깎은 판
    e=J[3];pal=np.cross(A,D[2]);q=P-e;u=-(q@D[2]);w=q@A;h=-(q@pal);hw=R[3]*.74;ln=R[3]*1.25
    x=np.abs(w)/hw;y=(u-ln*.52)/(ln*.50);rr=(x**3.2+np.abs(y)**3.0)**(1/3.1);on=ss(h,.02,.06)
    d+=(-.014*ss(rr,1.04,.84)+.007*np.exp(-((rr-1.10)/.09)**2)*ss(u,.05,.16))*on
    return d
def ell(P,c,r):
    q=(P-c)/r;k=np.linalg.norm(q,axis=-1);return (k-1)*min(r)
LINES=[[(-.62,-5.42),(-.16,-5.26),(.38,-5.24),(1.02,-5.02)],[(-.60,-5.34),(-.12,-5.16),(.14,-4.84),(.16,-4.42)],[(1.36,-5.16),(.98,-5.42),(.52,-5.56),(.06,-5.62)]]
def cat(L,n=24):
    L=[np.array(p,float) for p in L];L=[2*L[0]-L[1]]+L+[2*L[-1]-L[-2]];o=[]
    for i in range(1,len(L)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            a,b,c,d=L[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[L[-2]])
LT=[cKDTree(cat(L)) for L in LINES]
WR=-4.34 # 손과 팔뚝 돌이 맞물린 자리
def hand(P):
    x,y,z=P[...,0],P[...,1],P[...,2]
    # 팔뚝: 넓은 면으로 깎은 돌기둥. 손목에서 조금만 가늘어진다
    t=ss(z,-4.55,-3.55);cy=.40+.10*t;cx=.10*(1-t);rx=.62-.015*t;ry=.44+.15*t
    u,v=(x-cx)/rx,(y-cy)/ry;K=9;fa=np.max(np.stack([u*np.cos(i/K*2*np.pi+.17)+v*np.sin(i/K*2*np.pi+.17) for i in range(K)]),0)/np.cos(np.pi/K)*.985;ro=np.sqrt(u*u+v*v);k=smax(fa*.985,ro,.05)
    d=(k-1)*np.minimum(rx,ry);d=smax(d,-4.62-z,.16);d=np.maximum(d,z+2.55)
    # 손바닥: 두꺼운 돌판
    p=np.full(x.shape,9.)
    for (n,m,sp,L,r),w0 in zip(FING,[-.22,.10,.36,.56]):
        a=V(w0,.36,-4.50);b=m-V(0,.05,0);tt,dd=seg(P,a,b);p=smin(p,dd-(.33+(r*1.12-.33)*tt),.12)
    p=smin(p,ell(P,V(.42,.30,-5.10),(1.0,.36,.78)),.14)
    for n,m,sp,L,r in FING: p=smin(p,np.linalg.norm((P-(m-V(0,.07,0)))*V(1,1,.9),axis=-1)-r*1.10,.08) # 주먹 마루: 둥글고 넓다
    p=smin(p,ell(P,V(-.50,.48,-4.98),(.44,.42,.66)),.08)     # 엄지 두덩
    p=smin(p,ell(P,V(1.02,.46,-4.96),(.42,.36,.72)),.09)     # 새끼 두덩
    d=smin(d,p,.12)
    d=smax(d,-ell(P,V(.28,1.24,-5.10),(.78,.64,.98)),.09)    # 우묵한 손바닥
    f=np.full(x.shape,9.)
    for i,F in enumerate(CH):
        g=finger(P,F,i);d=smin(d,g,.06 if i<4 else .13)
    d+=.040*np.exp(-((z-WR-.05*np.sin(x*3))/.030)**2)*ss(np.hypot(x,y-.45),1.1,.9) # 손목의 이음매
    # 손금: 깊게 판 골
    top=ss(y,.40,.52)
    for T in LT:
        dd,_=T.query(np.stack([x,z],-1).reshape(-1,2),distance_upper_bound=.14);dd=np.minimum(dd,.14).reshape(x.shape);d+=(.030*np.exp(-(dd/.026)**2)+.016*np.exp(-(dd/.06)**2))*top
    return d
def loop(c,m,n=30,sink=.002,up=None):
    """이음매를 따라 겉면을 한 바퀴 도는 금줄의 자리"""
    a=nz(np.cross(m,V(0,1,0) if abs(m[1])<.8 else V(1,0,0)));b=np.cross(m,a);o=[]
    for t in np.arange(n+1)/n*2*np.pi:
        q=a*np.cos(t)+b*np.sin(t);s=.05*np.ones(1)
        for _ in range(60): s=s+np.clip(-hand((c+q*s[0])[None]),-.05,.05)*.8
        o.append(c+q*(s[0]-sink))
    return np.array(o)
def grad(f,P,e=.004):
    N=np.stack([f(P+V(*[(e if i==j else 0) for j in range(3)]))-f(P-V(*[(e if i==j else 0) for j in range(3)])) for i in range(3)],-1);return N/(np.linalg.norm(N,axis=-1,keepdims=True)+1e-12)
def mesh(f,lo,hi,h,tris,size=None):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];G=np.empty([len(a) for a in ax],np.float32)
    X=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1)
    for i in range(0,len(ax[2]),8):
        zz=ax[2][i:i+8];P=np.concatenate([np.broadcast_to(X[:,:,None,:],X.shape[:2]+(len(zz),2)),np.broadcast_to(zz[None,None,:,None],X.shape[:2]+(len(zz),1))],-1);G[:,:,i:i+8]=f(P)
    v,t,_,_=marching_cubes(G,0,spacing=(h,h,h));v=v+np.array(lo);t=t[:,::-1] if 0 else t
    if size is None: v2,t2=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=tris,agg=3)
    else: # 고르게 다시 짠 그물: 굽는 마디가 곱게 휜다
        import gpytoolbox as gp
        v2,t2=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=60000,agg=1);v2,t2=gp.remesh_botsch(v2.astype(float),t2.astype(np.int32),12,size[0],True)
        for q in size[1:]: v2,t2=split(v2,t2,*q)
    for _ in range(2): # 다시 겉면 위로
        d=f(v2);N=grad(f,v2,.008);v2=v2-N*np.clip(d,-.006,.006)[:,None]*.7
    N=grad(f,v2,.007);c=np.cross(v2[t2[:,1]]-v2[t2[:,0]],v2[t2[:,2]]-v2[t2[:,0]]);flip=(c*N[t2].mean(1)).sum(1)
    if np.sign(flip).mean()<0:t2=t2[:,::-1]
    return v2.astype(float),N,t2
def split(v,t,where,l):
    """where에 드는 곳에서 l보다 긴 모서리를 반으로 나눈다. 이웃 세모도 함께 나누어 틈이 없다"""
    ok=where(v);E={};nv=list(v)
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in E:
            if ok[a] and ok[b] and np.linalg.norm(v[a]-v[b])>l: nv.append((v[a]+v[b])/2);E[k]=len(nv)-1
            else:E[k]=-1
        return E[k]
    o=[]
    for a,b,c in t:
        m=[mid(a,b),mid(b,c),mid(c,a)];n=sum(i>=0 for i in m)
        if n==0:o.append((a,b,c));continue
        if n==3:o+=[(a,m[0],m[2]),(m[0],b,m[1]),(m[2],m[1],c),(m[0],m[1],m[2])];continue
        while not(m[0]>=0 and (n==1 or m[1]>=0)): a,b,c=b,c,a;m=m[1:]+m[:1]
        o+=[(a,m[0],c),(m[0],b,c)] if n==1 else [(m[0],b,m[1]),(a,m[0],m[1]),(a,m[1],c)]
    return np.array(nv),np.array(o,np.int32)
def tips(P):
    ok=np.zeros(len(P),bool)
    for F in CH:
        q=P-F['J'][3];pal=np.cross(F['A'][0],F['D'][2]);ok|=(np.linalg.norm(q,axis=1)<F['r']*1.7)&(q@pal<.03)
    return ok
def joints(P): return (np.min([np.linalg.norm(P-F['J'][k],axis=1)/F['r'] for F in CH for k in(1,2)],0)<1.25)|(np.abs(P[:,2]-WR-.05*np.sin(P[:,0]*3))<.10)
def weights(P):
    """꼭짓점마다 (부품 번호 + 다음 뼈로 섞는 비율). 손가락 i의 뼈: 1+7i 가만히, +1 반, +2 첫 마디, +3 반, +4 둘째, +5 반, +6 끝. 0은 몸통"""
    out=np.zeros(len(P));ds=[]
    for F in CH:
        L=[];
        for k in range(3):
            t,d=seg(P,F['J'][k],F['J'][k+1]);L.append(d/F['r'])
        ds.append(np.min(L,0))
    # 손바닥까지의 거리도 견준다: 손가락 뿌리의 평면 뒤는 몸통
    who=np.argmin(ds,0)
    for i,F in enumerate(CH):
        m=who==i;Q=P[m];th=i==4;acc=np.zeros(len(Q))
        for k in range(3):
            j=F['J'][k];mdir=nz((F['D'][k-1] if k else (F['D'][0] if not th else F['D'][0]))+F['D'][k]);wd=(.26 if k==0 else .13) if not th else (.52 if k==0 else .15)
            s=(Q-j)@mdir;lat=np.linalg.norm((Q-j)-s[:,None]*mdir,axis=1);w=np.clip(.5+.5*s/wd,0,1)
            if k==0: d0=np.min([seg(Q,F['J'][q],F['J'][q+1])[1] for q in range(3)],0);w*=ss(d0,F['r']*(1.9 if th else 2.0),F['r']*1.3)
            acc=2*w if k==0 else np.where(w>0,acc+ss(acc,2*k-1.6,2*k-.1)*(2*k+2*w-acc),acc) # 앞마디가 거의 다 돈 곳은 다음 뼈로 잇는다
        o=np.zeros(len(Q));o=np.where(acc>1e-3,1+7*i+np.minimum(acc,6),0);out[m]=o
    return out
