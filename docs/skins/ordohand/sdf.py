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
FING=[('index',V(-.335,.56,-5.60),-.16,[.74,.47,.36],.185),('middle',V(.31,.55,-5.74),.03,[.82,.53,.38],.19),('ring',V(.70,.55,-5.63),.13,[.76,.49,.37],.18),('pinky',V(1.03,.59,-5.38),.26,[.58,.37,.32],.155)]
BIND=[.42,.42,.30]
def chain():
    out=[]
    for n,p,sp,L,r in FING:
        f=V(np.sin(sp),0,-np.cos(sp));a=nz(np.cross(f,UP));J=[p];D=[];t=0
        for l,b in zip(L,BIND): t+=b;d=rot(a,t,f);D.append(d);J.append(J[-1]+d*l)
        out.append(dict(name=n,J=J,D=D,A=[a,a,a],r=r,L=L))
    # 엄지: 손목 옆에서 바깥 위로. 끝 두 마디는 안쪽(+x, +y)으로 굽는다
    p=V(-.36,.50,-4.50);d0=nz(V(-.72,.30,-.72));a=nz(V(.42,.10,-.62)) # a: 안으로 굽는 축을 뒤에서 다시 잡는다
    inn=nz(V(.62,.62,-.25));a=nz(np.cross(d0,inn));J=[p];D=[];t=0
    for l,b in zip([.66,.60,.50],[0,.12,.10]): t+=b;d=rot(a,t,d0);D.append(d);J.append(J[-1]+d*l)
    out.append(dict(name='thumb',J=J,D=D,A=[a,a,a],r=.215,L=[.66,.60,.50]))
    return out
CH=chain()
def seg(P,a,b):
    ab=b-a;t=np.clip(((P-a)@ab)/(ab@ab),0,1);return t,np.linalg.norm(P-a-t[...,None]*ab,axis=-1)
def finger(P,F,i):
    d=np.full(P.shape[:-1],9.);J,D,A,r=F['J'],F['D'],F['A'][0],F['r'];th=F['name']=='thumb'
    R=[r*1.04,r*.95,r*.86,r*.66]
    for k in range(3):
        a,b=J[k],J[k+1]
        if k==2: b=b-D[2]*R[3]*.9
        pal=np.cross(A,D[k]);q=P-a;h=q@pal;w=q@A;l=q@D[k];L=F['L'][k]-(R[3]*.9 if k==2 else 0);t=np.clip(l/L,0,1)
        # 단면은 조금 납작하고, 마디 가운데는 잘록하며 손바닥 쪽 살은 도톰하다
        rad=R[k]+(R[k+1]-R[k])*t; s=np.sin(np.pi*t); hh=h-.0*s; dd=np.sqrt((l-t*L)**2+(w*1.02)**2+np.where(h>0,hh*.95,hh*1.10)**2)-rad+.020*s*ss(h,.06,-.06)+.004*s
        if k==2: dd-=.018*np.exp(-((l-.55*L)/.13)**2)*ss(h,-.02,.10)
        d=smin(d,dd,.045)
    # 등 쪽 마디뼈
    for k,(g,b) in enumerate([(.62,.40),(.62,.30)]):
        j=J[k+1];pal=np.cross(A,D[k]);c=j-pal*R[k+1]*.20;d=smin(d,np.linalg.norm(P-c,axis=-1)-R[k+1]*.74,.12)
    # 마디 주름: 손바닥 쪽은 깊게, 등은 얕게
    for k in range(1,3):
        j=J[k];m=nz(D[k-1]+D[k]);pal=np.cross(A,m);q=P-j;s=q@m;h=q@pal;w=q@A
        pw=ss(h,-.03,.07);d+=.017*np.exp(-((s-.018+.25*w*w)/.020)**2)*pw+.009*np.exp(-((s+.055-.2*w*w)/.016)**2)*pw
        dw=ss(-h,.04,.12);
        for o in(-.05,0,.05):d+=.007*np.exp(-((s-o+o*6*w*w)/.014)**2)*dw
    # 손톱
    e=J[3];pal=np.cross(A,D[2]);q=P-e;u=-(q@D[2]);w=q@A;h=-(q@pal);hw=R[3]*.74;ln=R[3]*1.75
    x=np.abs(w)/hw;y=(u-ln*.52)/(ln*.50);rr=(x**3.2+np.abs(y)**3.0)**(1/3.1);on=ss(h,.02,.06)
    d+=(-.016*ss(rr,1.04,.84)+.018*np.exp(-((rr-1.10)/.10)**2)*ss(u,.02,.10))*on
    return d
def ell(P,c,r):
    q=(P-c)/r;k=np.linalg.norm(q,axis=-1);return (k-1)*min(r)
LINES=[[(-.42,-5.28),(-.12,-5.12),(.28,-5.10),(.72,-4.92)],[(-.46,-5.18),(-.18,-4.98),(.10,-4.66),(.16,-4.34)],[(.98,-5.10),(.70,-5.30),(.36,-5.42),(.05,-5.50)]]
def cat(L,n=24):
    L=[np.array(p,float) for p in L];L=[2*L[0]-L[1]]+L+[2*L[-1]-L[-2]];o=[]
    for i in range(1,len(L)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            a,b,c,d=L[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[L[-2]])
LT=[cKDTree(cat(L)) for L in LINES]
def hand(P):
    x,y,z=P[...,0],P[...,1],P[...,2]
    # 팔뚝과 손목: 타원 단면
    t=np.clip((z+4.35)/1.75,0,1);cy=.40-.05*t;cx=.02*(1-t);rx=.41+.13*t**.8;ry=.31+.13*t**.8
    k=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2);d=(k-1)*np.minimum(rx,ry);cap=-4.45-z;d=smax(d,cap,.12);d=np.maximum(d,z+2.55)
    # 손목의 힘줄 둘(위)과 뼈(옆)
    for xx in(-.09,.07):
        a=np.exp(-((x-xx)/.045)**2)*ss(z,-4.5,-4.2)*ss(z,-3.6,-3.9)*(y>cy);d-=.022*a
    d=smin(d,ell(P,V(.40,.36,-3.98),(.12,.13,.17)),.10)
    # 손바닥: 손허리뼈 넷
    p=np.full(x.shape,9.)
    for (n,m,sp,L,r),w0 in zip(FING,[-.20,.02,.20,.36]):
        a=V(w0,.40,-4.38);b=m-V(0,.035,0);tt,dd=seg(P,a,b);p=smin(p,dd-(.215+(r*1.10-.215)*tt),.13)
    p=smin(p,ell(P,V(.30,.36,-5.0),(.74,.235,.62)),.12)
    # 손등의 힘줄
    for n,m,sp,L,r in FING:
        a=V(m[0]*.35,.18,-4.5);b=m-V(0,.21,0);tt,dd=seg(P,a,b);p=smin(p,dd-.035-.02*tt,.07)
        p=smin(p,np.linalg.norm(P-(m-V(0,.09,0)),axis=-1)-r*1.0,.08) # 주먹뼈
    p=smin(p,ell(P,V(-.33,.50,-4.86),(.30,.29,.52)),.14)     # 엄지 두덩
    p=smin(p,ell(P,V(.76,.48,-4.86),(.27,.25,.58)),.20)      # 새끼 두덩
    d=smin(d,p,.17)
    d=smax(d,-ell(P,V(.20,1.12,-4.98),(.62,.50,.86)),.12)    # 우묵한 손바닥
    f=np.full(x.shape,9.)
    for i,F in enumerate(CH):
        g=finger(P,F,i);f=np.minimum(f,g) if i<4 else smin(f,g,.02)
        d=smin(d,g,.10 if i<4 else .15)
    # 총열이 놓이는 홈
    chn=np.maximum(np.sqrt(x**2+(y-AX)**2)-.150,-(z+0));d=smax(d,-chn,.03)
    # 손금
    top=ss(y,.44,.56)
    for T in LT:
        dd,_=T.query(np.stack([x,z],-1).reshape(-1,2),distance_upper_bound=.09);dd=np.minimum(dd,.09).reshape(x.shape);d+=.020*np.exp(-(dd/.024)**2)*top
    return d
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
        q=P-F['J'][3];pal=np.cross(F['A'][0],F['D'][2]);ok|=(np.linalg.norm(q,axis=1)<F['r']*2.0)&(q@pal<.03)
    return ok
def joints(P): return np.min([np.linalg.norm(P-F['J'][k],axis=1)/F['r'] for F in CH for k in(1,2)],0)<1.25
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
            j=F['J'][k];mdir=nz((F['D'][k-1] if k else (F['D'][0] if not th else F['D'][0]))+F['D'][k]);wd=(.20 if k==0 else .115) if not th else (.42 if k==0 else .13)
            s=(Q-j)@mdir;lat=np.linalg.norm((Q-j)-s[:,None]*mdir,axis=1);w=np.clip(.5+.5*s/wd,0,1)
            if k==0: d0=np.min([seg(Q,F['J'][q],F['J'][q+1])[1] for q in range(3)],0);w*=ss(d0,F['r']*(1.9 if th else 2.0),F['r']*(1.15 if th else 1.3))
            if k and True: w*= (acc>=2*k-.001)
            acc=acc+2*w
        o=np.zeros(len(Q));o=np.where(acc>1e-3,1+7*i+np.minimum(acc,6),0);out[m]=o
    return out
