# 황제의 왼손 전체를 짓는다: 조각(sdf.py) + 건축. 결과는 mesh.json(작업대용)과 ordohandmesh.js(게임용)
import sys,json,base64,math
from sdf import *
from scipy.ndimage import distance_transform_edt
TAU=2*math.pi;rng=np.random.default_rng(5)
MARBLE,CHAR,BRONZE,GOLD,LIGHT,CITY,ROOF,DARK,LAPIS,GEM=1,2,3,4,5,6,7,8,9,10
BASE,LAMP,STAIR,BRIDGE,GATE,TOWN,MAG,BOLT,TRIG=0,36,37,38,39,40,48,49,50
LO=len(sys.argv)>1 and sys.argv[1]=='lo'
class Bag:
    def __init__(s): s.d={};s.part=0;s.X=np.eye(4)
    def put(s,m,P,N,I,W=None,seed=0):
        P=np.asarray(P,float).reshape(-1,3);N=np.asarray(N,float).reshape(-1,3);I=np.asarray(I,int).reshape(-1,3)
        P=P@s.X[:3,:3].T+s.X[:3,3];N=N@np.linalg.inv(s.X[:3,:3]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        if np.linalg.det(s.X[:3,:3])<0:I=I[:,::-1]
        b=s.d.setdefault(m,dict(P=[],N=[],I=[],W=[],S=[],n=0));b['P'].append(P);b['N'].append(N);b['I'].append(I+b['n']);b['W'].append(np.full(len(P),float(s.part)) if W is None else W);b['S'].append(np.full(len(P),float(seed)) if np.isscalar(seed) else np.asarray(seed,float));b['n']+=len(P)
B=Bag()
def face(m,P,out,seed=0):
    P=np.array(P,float);n=np.cross(P[1]-P[0],P[2]-P[0])
    if np.linalg.norm(n)<1e-10 and len(P)>3:n=np.cross(P[2]-P[0],P[3]-P[0])
    if np.linalg.norm(n)<1e-10:return
    n=nz(n);I=[(0,i,i+1) for i in range(1,len(P)-1)]
    if n@np.array(out,float)<0:n=-n;I=[t[::-1] for t in I]
    B.put(m,P,np.repeat(n[None],len(P),0),I,seed=seed)
def net(m,G,ring=False,out=None,flip=None,seed=0):
    """점의 그물을 매끈한 면으로. out(점)=바깥 방향"""
    G=np.array(G,float);n,w=G.shape[:2];du=np.gradient(G,axis=0)
    if ring: e=np.concatenate([G[:,-2:-1],G,G[:,1:2]],1);dv=(e[:,2:]-e[:,:-2])/2
    else: dv=np.gradient(G,axis=1)
    N=np.cross(du,dv);l=np.linalg.norm(N,axis=-1,keepdims=True);N=N/(l+1e-12)
    O=out(G) if out else G-G.mean(1,keepdims=True);f=(N*O).sum()<0 if flip is None else flip
    if f:N=-N
    bad=l[...,0]<1e-9
    if bad.any():N[bad]=O[bad]/(np.linalg.norm(O[bad],axis=-1,keepdims=True)+1e-9)
    I=[]
    for i in range(1,n):
        for j in range(1,w):
            a,b,c,d=(i-1)*w+j-1,(i-1)*w+j,i*w+j,i*w+j-1;I+=[(a,b,c),(a,c,d)] if f else [(a,c,b),(a,d,c)]
    B.put(m,G,N,I,seed=seed)
def turn(m,L,at=(0,AX,0),n=24,soft=False,axis='z',rx=1,ry=1,a0=0,seed=0,arc=1):
    """돌려 깎기. L=[(축 방향, 반지름)...]"""
    a=a0+np.arange(n+1)/n*TAU*arc
    def row(z,r):
        c,s=np.cos(a)*r*rx,np.sin(a)*r*ry;o=np.zeros(n+1)+z
        return np.stack({'z':[c,s,o],'y':[c,o,-s],'x':[o,s,c]}[axis],-1)+np.array(at)
    ax={'z':2,'y':1,'x':0}[axis]
    def go(R,Z):
        G=np.array(R);dz=np.gradient(np.array(Z,float)) if len(Z)>2 else np.array([Z[1]-Z[0]]*2)
        def out(G):
            o=G-np.array(at);o=o.copy();o[...,ax]=0;return o
        net(m,G,arc==1,out,seed=seed)
    if soft:go([row(*l) for l in L],[l[0] for l in L]);return
    for (z0,r0),(z1,r1) in zip(L,L[1:]):
        if abs(z0-z1)<1e-5: # 마개
            s=1 if (r1<r0)==(True) else -1;c=np.mean([l[0] for l in L]);d=np.zeros(3);d[ax]=1 if z0>c else -1
            G=np.array([row(z0,r0),row(z1,r1)]);net(m,G,arc==1,lambda G:np.broadcast_to(d,G.shape),seed=seed)
        else:go([row(z0,r0),row(z1,r1)],[z0,z1])
def tube(m,L,r,n=6,close=False,seed=0,flat=1):
    L=np.array(L,float);k=len(L);R=[r(i/(k-1)) if callable(r) else r for i in range(k)];G=[];up=None
    for i in range(k):
        a,b=(L[(i-1)%(k-1)] if close else L[max(0,i-1)]),(L[(i+1)%(k-1)] if close else L[min(k-1,i+1)]);d=nz(b-a)
        if up is None: up=nz(np.cross(d,V(0,1,0) if abs(d[1])<.9 else V(1,0,0)))
        x=nz(up-d*(up@d));up=x;y=np.cross(d,x);w=np.arange(n+1)/n*TAU;G.append(L[i]+np.outer(np.cos(w),x)*R[i]*flat+np.outer(np.sin(w),y)*R[i])
    net(m,G,True,lambda G:G-L[:,None],seed=seed)
def box(m,c,s,bev=.012,seed=0,R=None):
    """모서리를 깎은 상자"""
    c=np.array(c,float);h=np.array(s,float)/2;bev=min(bev,min(h)*.8);R=np.eye(3) if R is None else R;small=bev<.01
    if small:bev=0
    for ax in range(3):
        u,v=(ax+1)%3,(ax+2)%3
        for sg in(1,-1):
            q=[]
            for a,b in((-1,-1),(1,-1),(1,1),(-1,1)):
                p=np.zeros(3);p[ax]=sg*h[ax];p[u]=a*(h[u]-bev);p[v]=b*(h[v]-bev);q.append(c+R@p)
            o=np.zeros(3);o[ax]=sg;face(m,q,R@o,seed)
            for sv in(()if small else(1,-1)): # ax와 u 사이의 빗면
                q=[]
                for b in(-1,1):
                    p=np.zeros(3);p[ax]=sg*h[ax];p[u]=sv*(h[u]-bev);p[v]=b*(h[v]-bev);r=p.copy();r[ax]=sg*(h[ax]-bev);r[u]=sv*h[u];q+=[p,r] if b<0 else [r,p]
                o=np.zeros(3);o[ax]=sg;o[u]=sv;face(m,[c+R@x for x in q],R@o,seed)
def area(P):P=np.array(P);x,y=P[:,0],P[:,1];return (x*np.roll(y,-1)-np.roll(x,-1)*y).sum()/2
def tri2(P):
    P=[tuple(p) for p in P];idx=list(range(len(P)));o=[];X=lambda a,b,c:(P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[b][1]-P[a][1])*(P[c][0]-P[a][0]);g=0
    if area(P)<0:idx=idx[::-1]
    while len(idx)>3 and g<999:
        g+=1
        for i in range(len(idx)):
            a,b,c=idx[i-1],idx[i],idx[(i+1)%len(idx)]
            if X(a,b,c)<=1e-12:continue
            if any(X(a,b,q)>-1e-12 and X(b,c,q)>-1e-12 and X(c,a,q)>-1e-12 for q in idx if q not in(a,b,c)):continue
            o.append((a,b,c));idx.pop(i);break
    return o+[tuple(idx)]
def slab(m,P,w,bev=.03,x0=0,trim=0,tm=GOLD):
    """옆모습 [(z,y)..]를 두께 2w로 세운 것"""
    P=np.array(P,float);P=P[np.linalg.norm(P-np.roll(P,1,0),axis=1)>1e-6];P=P if area(P)>0 else P[::-1];a=P-np.roll(P,1,0);b=np.roll(P,-1,0)-P;a/=np.linalg.norm(a,axis=1,keepdims=True);b/=np.linalg.norm(b,axis=1,keepdims=True)
    k=np.stack([-(a[:,1]+b[:,1]),a[:,0]+b[:,0]],1);k*=2/np.maximum((k**2).sum(1,keepdims=True),.7);J=P+k*bev;T=tri2(J);n=len(P)
    for s in(1,-1):
        X=x0+s*w
        for t in T:face(m,[(X,J[i][1],J[i][0]) for i in t],(s,0,0))
        for i in range(n):
            j=(i+1)%n;o=(s*.8,-(P[j]-P[i])[0],(P[j]-P[i])[1]);face(m,[(X,J[i][1],J[i][0]),(X,J[j][1],J[j][0]),(X-s*bev,P[j][1],P[j][0]),(X-s*bev,P[i][1],P[i][0])],o)
        if trim: q=(P+J)/2;tube(tm,[(X-s*bev*.45,p[1],p[0]) for p in [*q,q[0]]],trim,4 if LO else 5,True)
    for i in range(n):
        j=(i+1)%n;face(m,[(x0+w-bev,P[i][1],P[i][0]),(x0+w-bev,P[j][1],P[j][0]),(x0-w+bev,P[j][1],P[j][0]),(x0-w+bev,P[i][1],P[i][0])],(0,-(P[j]-P[i])[0],(P[j]-P[i])[1]))
def facade(m,O,U,Vv,N,W,H,cols=1,rows=1,dep=.03,n=4,wide=.56,lit=.8,low=.14,mould=0,pointed=0,tall=.62):
    """아치 창이 뚫린 벽. O 왼쪽 아래, 창 안쪽은 dep만큼 파이고 뒤에 빛이 있다"""
    O,U,Vv,N=[np.array(q,float) for q in(O,U,Vv,N)];w,h=W/cols,H/rows;n=3 if LO else n
    at=lambda u,v,d=0:O+U*u+Vv*v-N*d
    n=min(n,2 if W/cols<.16 else 4)
    for i in range(cols):
        for j in range(rows):
            u0,v0=i*w,j*h;r=w*wide/2;cu=u0+w/2;b=v0+h*low;top=v0+h*(low+tall);rise=min(r*(1.5 if pointed else 1),(top-b)*.8);sp=top-rise;sd=rng.uniform(.02,1) if rng.random()<lit else 1.6
            arc=[(cu+r*math.cos(t),sp+rise*(math.sin(t) if not pointed else math.sin(t)**.8*(1-.10*abs(math.cos(t))))) for t in np.linspace(0,math.pi,2*n+1)]
            if LO: # 멀리서 볼 때: 평평한 벽 위의 창
                L=[(cu-r,b),(cu+r,b),(cu+r,sp),(cu,top),(cu-r,sp)];o=np.cross(U,Vv)@N>0
                if j==0 and i==0:face(m,[at(0,0),at(W,0),at(W,H),at(0,H)],N)
                B.put(LIGHT if sd<1.5 else DARK,[at(*p,-.004) for p in L],np.repeat(N[None],5,0),[(0,k,k+1) if o else (0,k+1,k) for k in(1,2,3)],seed=sd);continue
            loop=[(cu-r,b),(cu+r,b)]+arc;q=[(u0,v0),(u0+w,v0),(u0+w,v0+h),(u0,v0+h)]+loop;c0,c1,c2,c3,p0,p1=range(6);ar=list(range(6,6+2*n+1))
            T=[(c0,c1,p1),(c0,p1,p0),(c1,c2,ar[0]),(c1,ar[0],p1),(c2,c3,ar[n]),(c3,c0,p0),(c3,p0,ar[-1])]+[((c2 if k<n else c3),ar[k+1],ar[k]) for k in range(2*n)]
            s_=1 if np.cross(U,Vv)@N>0 else -1;fl=lambda T:T if s_>0 else [t[::-1] for t in T]
            B.put(m,[at(*p) for p in q],np.repeat(N[None],len(q),0),fl(T))
            L=np.array(loop);C=L.mean(0);nn=[]
            for k in range(len(L)):
                d=L[(k+1)%len(L)]-L[k-1];o=np.array([-d[1],d[0]]);o=o if o@(C-L[k])>0 else -o;nn.append(U*o[0]+Vv*o[1])
            M_=len(L);R=[t for k in range(M_) for t in((k,(k+1)%M_,(k+1)%M_+M_),(k,(k+1)%M_+M_,k+M_))]
            B.put(m,[at(*p) for p in loop]+[at(*p,dep) for p in loop],nn+nn,fl([t[::-1] for t in R]) if 0 else fl(R));B.put(LIGHT if sd<1.5 else DARK,[at(*p,dep*.9) for p in loop],np.repeat(N[None],M_,0),fl([(0,k,k+1) for k in range(1,M_-1)]),seed=sd)
            if mould and not LO:
                L=[at(cu+r+mould,b,-.002)]+[at(cu+(p[0]-cu)*(1+mould/r),sp+(p[1]-sp)*(1+mould/rise),-.002) for p in arc]+[at(cu-r-mould,b,-.002)];tube(GOLD,L,mould*.55,4)
def prism(m,c,r,y0,y1,sides=4,a0=math.pi/4,cols=1,rows=1,**k):
    """둘레에 창이 난 탑의 몸통"""
    p=[(c[0]+r*math.cos(a0+i/sides*TAU),c[1]+r*math.sin(a0+i/sides*TAU)) for i in range(sides+1)]
    k_=0
    for a,b in zip(p,p[1:]):
        k_=k_+1
        if sides>4 and k_%2 and rows>1:face(m,[(a[0],y0,a[1]),(b[0],y0,b[1]),(b[0],y1,b[1]),(a[0],y1,a[1])],((a[0]+b[0])/2-c[0],0,(a[1]+b[1])/2-c[1]));continue
        A=V(a[0],y0,a[1]);U=V(b[0]-a[0],0,b[1]-a[1]);W=np.linalg.norm(U);U=U/W;N=V((a[0]+b[0])/2-c[0],0,(a[1]+b[1])/2-c[1]);facade(m,A,U,V(0,1,0),nz(N),W,y1-y0,cols,rows,**k)
def house(c,w,d,y0,h,cols,rows,roof='gable',rh=None,deg=0,m=CITY,**k):
    """네 벽에 창이 난 집: c=(x,z), 폭 w(x), 깊이 d(z)"""
    X=B.X.copy();B.X=X@np.array([[math.cos(deg),0,math.sin(deg),c[0]],[0,1,0,0],[-math.sin(deg),0,math.cos(deg),c[1]],[0,0,0,1]]);y1=y0+h;rh=rh or w*.7;x,z=w/2,d/2;cw,cd=cols
    facade(m,(-x,y0,z),(1,0,0),(0,1,0),(0,0,1),w,h,cw,rows,**k);facade(m,(x,y0,-z),(-1,0,0),(0,1,0),(0,0,-1),w,h,cw,rows,**k);facade(m,(x,y0,z),(0,0,-1),(0,1,0),(1,0,0),d,h,cd,rows,**k);facade(m,(-x,y0,-z),(0,0,1),(0,1,0),(-1,0,0),d,h,cd,rows,**k)
    for (p,q),o in((((-x,z),(x,z)),(0,0,1)),(((x,-z),(-x,-z)),(0,0,-1)),(((x,z),(x,-z)),(1,0,0)),(((-x,-z),(-x,z)),(-1,0,0))):face(m,[(p[0],y0-.17,p[1]),(q[0],y0-.17,q[1]),(q[0],y0,q[1]),(p[0],y0,p[1])],o)
    e=.022;box(m,(0,y1,0),(w+2*e,.03,d+2*e),.008)
    if roof=='gable':
        x+=.03;z+=.03;y=y1+.012;R=[(-x,y,z),(x,y,z),(0,y+rh,z),(-x,y,-z),(x,y,-z),(0,y+rh,-z)];face(ROOF,[R[0],R[2],R[5],R[3]],(-1,1,0));face(ROOF,[R[1],R[4],R[5],R[2]],(1,1,0));face(m,[R[0],R[1],R[2]],(0,0,1));face(m,[R[3],R[5],R[4]],(0,0,-1));tube(GOLD,[(0,y+rh,z),(0,y+rh,-z)],.008,4)
    elif roof=='hip':
        x+=.03;z+=.03;y=y1+.012;q=max(0,z-x);A,b=(0,y+rh,q),(0,y+rh,-q);face(ROOF,[(-x,y,z),A,b,(-x,y,-z)],(-1,1,0));face(ROOF,[(x,y,z),(x,y,-z),b,A],(1,1,0));face(ROOF,[(-x,y,z),(x,y,z),A],(0,1,1));face(ROOF,[(-x,y,-z),b,(x,y,-z)],(0,1,-1))
    elif roof=='wall':merlons(0,0,x,z,y1+.015,m)
    elif roof=='dome':dome((0,0),min(x,z)*.92,y1+.012)
    B.X=X
def merlons(cx,cz,x,z,y,m=CITY,s=.045):
    for a,b,L,ax in((x,0,z,2),(-x,0,z,2),(0,z,x,0),(0,-z,x,0)):
        k=max(2,int(L/s*.9))
        for t in np.linspace(-L,L,k+1):
            if LO:continue
            c=[cx+a,y+s*.4,cz+b];c[ax]+=t;box(m,c,(s*.62,s*.9,s*.62),.004)
def finial(c,y,s=.05):
    turn(GOLD,[(0,s*.10),(s*.3,s*.34),(s*.6,s*.12),(s*.9,s*.26),(s*1.2,s*.08),(s*2.4,.001)],(c[0],y,c[1]),5 if LO else 8,True,'y')
def dome(c,r,y,m=ROOF):
    k=5 if LO else 9;turn(CITY,[(0,r*1.08),(.03,r*1.08),(.03,r*.98),(r*.28,r*.98)],(c[0],y,c[1]),8 if LO else 16,False,'y');turn(m,[(r*.28+r*1.05*math.sin(t),max(.002,r*(math.cos(t)**.85))) for t in np.linspace(0,math.pi/2*.985,k)],(c[0],y,c[1]),8 if LO else 18,True,'y');finial(c,y+r*1.32,r*.28)
    if not LO:
        for i in range(8):
            a=i/8*TAU;tube(GOLD,[(c[0]+math.cos(a)*r*1.01*math.cos(t)**.85,y+r*.28+r*1.06*math.sin(t),c[1]+math.sin(a)*r*1.01*math.cos(t)**.85) for t in np.linspace(0,1.45,6)],r*.022,3)
def spire(c,r,y,h,n=8):
    k=6 if LO else n;turn(CITY,[(0,r*.96),(.025,r*1.22),(.05,r*1.22),(.05,r*1.1)],(c[0],y,c[1]),k,False,'y',a0=math.pi/k);turn(ROOF,[(.05,r*1.16),(h*.28+.05,r*.70),(h*.62+.05,r*.30),(h+.05,.004)],(c[0],y,c[1]),k,False,'y',a0=math.pi/k);finial(c,y+h+.03,r*.32)
def tower(c,r,y0,h,rows,sp,n=8,m=CITY,**k):
    n=6 if LO else n;turn(m,[(y0-.16,r*.96),(y0,r*1.0)],(c[0],0,c[1]),n,False,'y',a0=math.pi/n);prism(m,c,r,y0,y0+h,n,math.pi/n,1,rows,**{**dict(wide=.46,lit=.75,dep=.02,n=3),**k});spire(c,r,y0+h,sp,n)
    for j in range(1,rows): turn(m,[(-.01,r*1.0),(-.006,r*1.09),(.006,r*1.09),(.01,r)],(c[0],y0+h*j/rows,c[1]),n,False,'y',a0=math.pi/n)
S=1/123;Zp=lambda x:(x-1165)*S;Yp=lambda y:AX-(y-347)*S;pq=lambda L:[(Zp(a),Yp(b)) for a,b in L]
# ---------------------------------------------------------------- 조각: 손과 팔
def sculpt():
    Q=np.load('hand.npz');v,n,f,w=Q['v'],Q['n'],Q['f'],Q['w']
    if LO:
        v2,f2=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=6800,agg=7);k=cKDTree(v).query(v2)[1];n=n[k];w=weights(v2);v,f=v2.astype(float),f2
    B.put(MARBLE,v,n,f,w)
# 휘감은 천: 두 끝에서 모여 늘어진 주름과 비스듬히 넘어간 한 겹
def cloth():
    Z0,Z1=-2.98,-.18;prof=np.array([(-2.98,.475,.455,.50),(-2.6,.56,.56,.45),(-2.05,.60,.70,.33),(-1.5,.55,.64,.36),(-.9,.47,.52,.44),(-.45,.40,.44,.49),(-.18,.355,.40,.49)])
    from scipy.interpolate import PchipInterpolator as Pc
    fr,fy,fc=[Pc(prof[:,0],prof[:,i]) for i in(1,2,3)]
    def crease(p,k): # 둥근 등과 좁은 골. k가 작을수록 골이 날카롭다
        return np.sqrt(np.sin(math.pi*p)**2+k*k)
    hem=lambda a:-.80-1.30*(np.sin(a*.5+.35)+.2)+.05*np.sin(a*3)
    def body(a,z,h):
        th=a+math.pi/2;v=np.abs(a)/math.pi;rx,ry,cy=fr(z)+h,fy(z)+h*1.05,fc(z);hang=.10*np.exp(-((z+2.05)/.34)**2)*np.exp(-((v-1)/.18)**2)
        e=2.2;c_,s_=np.cos(th),np.sin(th);k=(np.abs(c_)**e+np.abs(s_)**e)**(-1/e);return np.stack([rx*k*c_,cy+ry*k*s_-hang,z],-1)
    def swag(a,z):
        s=(z-Z0)/(Z1-Z0);v=np.abs(a)/math.pi;q=np.clip((s-.12+.10*np.sin(-a))/1.0,0,1)**1.05;c=(4*q*(1-q))**.62+.12;ph=v/c
        # 늘어진 주름: 두 끝에서 모였다가 가운데에서 벌어진다
        A=.085*np.minimum(1,c*1.1)*ss(v,.0,.16)*ss(ph,2.2,1.3);h=A*(crease(3.7*ph**.85+.2+.06*np.sin(z*2.2),.12)-.6)+.30*A*(crease(7.4*ph**.85+.3+.15*np.sin(z*1.7+1),.2)-.6)*ss(ph,.45,.8)
        g=np.exp(-((z-Z1)/.20)**2);return h*(1-.8*g)
    def over(a,u): # u: 0 가장자리(안으로 접힘) ~ 1 띠
        z=hem(a)+(Z0-hem(a))*u;d=hem(a)-z;g=np.exp(-((z-Z0)/.35)**2);wd=ss(d,.04,.30)
        h=.050+.070*wd*(1-.55*g)*(crease(d*2.9+.22*np.sin(a*2+.6)+.25*a,.12)-.55)+.024*wd*(crease(d*5.8+.5*a+.4,.2)-.6)+.022*np.exp(-((d-.05)/.035)**2)-.10*ss(d,.03,-.0)
        return body(a,z,h+.030*g*(crease(4.5*a/math.pi+.6*(z-Z0)*np.sin(a),.2)-.6))
    def lay(f,na,nb,u0,u1,warp=lambda u:u):
        A,U=np.meshgrid(np.linspace(-math.pi,math.pi,na+1),u0+(u1-u0)*warp(np.linspace(0,1,nb+1)));P=f(A,U);e=.003;N=np.cross(f(A+e,U)-f(A-e,U),f(A,U+e)-f(A,U-e));N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9
        if (N*(P-np.stack([0*A,fc(P[...,2]),P[...,2]],-1))).sum()<0:N=-N
        w=na+1;I=np.array([t for i in range(1,nb+1) for j in range(1,w) for a_,b_,c_,d_ in [((i-1)*w+j-1,(i-1)*w+j,i*w+j,i*w+j-1)] for t in((a_,b_,c_),(a_,c_,d_))]);v,n=P.reshape(-1,3),N.reshape(-1,3);cr=np.cross(v[I[:,1]]-v[I[:,0]],v[I[:,2]]-v[I[:,0]])
        if (cr*n[I].mean(1)).sum()<0:I=I[:,::-1]
        B.put(LAPIS,v,n,I)
    lay(lambda a,u:body(a,(hem(a)-.22)+(Z1-hem(a)+.22)*u,(lambda z:swag(a,z)*ss(z,hem(a)-.06,hem(a)+.10)-.07*ss(z,hem(a)+.05,hem(a)-.08))((hem(a)-.22)+(Z1-hem(a)+.22)*u)),20 if LO else 66,10 if LO else 32,0,1);lay(over,20 if LO else 66,8 if LO else 24,0,1,lambda u:u**1.35)
    A=np.linspace(-math.pi,math.pi,25 if LO else 73)
    for u,t in((.004,.030),(.075,.011),(.10,.011)):
        L=np.array([over(np.array(a),np.array(u)) for a in A]);C=np.stack([0*A,fc(L[:,2]),L[:,2]],-1);tube(GOLD,L+(L-C)/np.linalg.norm(L-C,axis=1,keepdims=True)*.012,t,4 if LO else 6,True)
def leaf(p,d,n,l,w,curl=.0,m=GOLD,fold=.25,ex=.8,pw=.8):
    """잎 한 장: 뿌리 p, 방향 d, 겉면 n. 가운데 줄이 솟고 끝이 뒤로 말린다"""
    p,d,n=V(*p),nz(V(*d)),V(*n);n=nz(n-d*(n@d));x=np.cross(d,n);T=np.linspace(0,1,(4 if ex<1 else 7) if LO else 8)
    for s in(1,-1):
        G=[[p+d*l*t+n*(curl*l*t*t+s*.012+(w*fold*b if s>0 else 0)*(1-t))+x*c*w*(math.sin(math.pi*min(1,t**ex*.97+.03))**pw+.02) for c,b in((-1,0),(-.45,.55),(0,1.15),(.45,.55),(1,0))] for t in T];net(m,G,out=lambda G:np.broadcast_to(n*s,G.shape))
def gem(p,n,r,m=GEM):
    """금 테에 물린 둥근 보석"""
    p,n=V(*p),nz(V(*n));x=nz(np.cross(n,V(0,.3,1) if abs(n[1])>.9 else V(0,1,0)));y=np.cross(n,x);k=7 if LO else 14;a=np.arange(k+1)/k*TAU;c=lambda q,h:[p+n*h+x*math.cos(b)*q+y*math.sin(b)*q for b in a]
    net(m,[c(r*q,r*h) for q,h in((1,.0),(.92,.38),(.7,.68),(.36,.88),(.02,.95))],True,lambda G:G-p);tube(GOLD,c(r*1.08,.01),r*.24,4 if LO else 6,True)
RING=[]
def gun():
    B.part=BASE;q=10 if LO else 28;T=5 if LO else 8
    # 팔뚝은 손과 한 돌(sdf.py). 뒤끝만 두꺼운 청동 고리가 문다
    ce=dict(at=(0,.50,0),rx=1.0,ry=.97,n=14 if LO else 44);el=lambda a,r,z:(math.cos(a)*r,.50+.97*r*math.sin(a),z)
    turn(BRONZE,[(-3.30,.52),(-3.30,.665),(-3.27,.69),(-3.17,.69),(-3.14,.655)],**ce);turn(LAPIS,[(-3.14,.655),(-2.92,.655)],**ce);turn(BRONZE,[(-2.92,.655),(-2.89,.69),(-2.78,.69),(-2.745,.665)],**ce);turn(LAPIS,[(-2.745,.665),(-2.60,.555)],**ce)
    for i in range(12 if LO else 36):
        a=i/(12 if LO else 36)*TAU;N=V(math.cos(a),math.sin(a),0)
        if not LO:turn(GOLD,[(-.030,.003),(-.018,.024),(0,.031),(.018,.024),(.030,.003)],el(a,.694,-2.835),7,True)
        if i%2 or LO:leaf(el(a,.672,-2.735),V(-N[0]*.62,-N[1]*.62,.78),N+V(0,0,.8),.17,.040,0,GOLD,.6,1.3,.7)
    tube(GOLD,[el(a,.668,-2.742) for a in np.linspace(0,TAU,15 if LO else 41)],.014,4 if LO else 6,True)
    for z,r,t in((-3.285,.672,.016),(-3.155,.678,.018),(-2.905,.678,.018)):tube(GOLD,[el(a,r,z) for a in np.linspace(0,TAU,15 if LO else 41)],t,4 if LO else 6,True)
    if not LO:
        k=14
        for i in range(k):
            a=i/k*TAU;h=TAU/k/2
            for s in(1,-1):tube(GOLD,[el(a+s*(t-.5)*2*h,.662,-3.13+.20*t) for t in np.linspace(0,1,4)],.009,3)
    K=9
    for i in range(K):
        a=(i+.5)/K*TAU+math.pi/2;o=lambda b,r,z:V(*el(b,r,z));N=V(math.cos(a),math.sin(a),0);Fw=nz(V(N[0]*.30,N[1]*.30,-1));up=nz(N+V(0,0,.30));sd=np.cross(Fw,up)
        gem(o(a,.690,-3.215),N,.050);q=o(a,.700,-3.29);leaf(q,Fw,up,.46,.125,.16,GOLD,.55,1.5,.62)
        for s in(1,-1):leaf(q+sd*s*.03+Fw*.04,Fw+sd*s*1.0,up,.25,.075,.16,GOLD,.55,1.5,.62);turn_=q+sd*s*.115+Fw*.02;tube(GOLD,[turn_+sd*s*.045*math.cos(t)*(1-t/9)+Fw*.045*math.sin(t)*(1-t/9)+up*.02 for t in np.linspace(0,6.5,5 if LO else 12)],.013,4)
        gem(q+Fw*.13+up*.035,up,.030);b=a+TAU/K/2;q=o(b,.695,-3.29);tube(GOLD,[q,q+Fw*.13],.016,5);turn(GEM,[(-.045,.004),(-.03,.034),(0,.046),(.03,.034),(.045,.004)],tuple(o(b,.725,-3.45)),6 if LO else 12,True)
        gem(o(b,.668,-3.03),V(math.cos(b),math.sin(b),0),.034)
    # 금으로 이어 붙인 마디: 골을 따라 한 바퀴. 마디의 반만 도는 부품이라 굽혀도 붙어 있다
    for f_,F in enumerate(CH):
        for k in(1,2):B.part=1+7*f_+(3 if k==1 else 5);tube(GOLD,loop(F['J'][k],nz(F['D'][k-1]+F['D'][k]),14 if LO else 34),.026,3 if LO else 5,True)
    # 반지: 첫 마디에 두른 넓은 금 띠. 중지에는 큰 보석
    for f_,F in enumerate(CH):
        B.part=1+7*f_+2;J0,J1=F['J'][0],F['J'][1];d=nz(J1-J0);R=[]
        for t,g in((.50,.0),(.505,.030),(.56,.040),(.68,.040),(.735,.030),(.74,.0)):
            c=J0+(J1-J0)*t;P=np.array(loop(c,d,12 if LO else 30));e=P-P.mean(0);R.append(P+e/np.linalg.norm(e,axis=1,keepdims=True)*g)
        net(GOLD,R,True);bk=nz(np.cross(F['A'][0],d));i=max(range(len(R[2])),key=lambda i:abs((R[2][i]-R[2].mean(0))@bk));RING.append((f_,R[2],bk))
        for sg in(1,-1):
            i=int(np.argmax((R[2]-R[2].mean(0))@bk*sg));p=(R[2][i]+R[3][i])/2;gem(p,bk*sg,.10 if f_==1 else .055)
    B.part=BASE
    # 몸통
    slab(CHAR,pq([(1042,385),(1205,385),(1205,486),(1042,486)]),.285,.035,trim=.016);slab(MARBLE,pq([(1022,378),(1050,352),(1085,350),(1100,366),(1200,364),(1208,392),(1022,392)]),.215,.03);slab(BRONZE,pq([(1050,374),(1196,374),(1202,384),(1044,384)]),.255,.012,trim=.010)
    # 해 문장
    for s in(1,-1):
        c=V(s*.292,Yp(434),Zp(1166));k=12 if LO else 20;turn(GOLD,[(-.012,.055),(.012,.055),(.020,.030),(.020,.001)] if s>0 else [(.012,.055),(-.012,.055),(-.020,.030),(-.020,.001)],tuple(c),k,False,'x')
        for i in range(8):
            a=i/8*TAU;l=.225 if i%4==0 else .15 if i%2==0 else .11;w=.020;d=V(0,math.sin(a),math.cos(a));e=V(0,math.cos(a),-math.sin(a));o=V(s*.016,0,0);A,Bb,C,D=c+d*.06+e*w,c+d*.06-e*w,c+d*l,c+d*.10+o;face(GOLD,[A,C,D],(s,*(e[1:]*.5)));face(GOLD,[Bb,D,C],(s,*(-e[1:]*.5)));face(GOLD,[A,D,Bb],(s,*(-d[1:]*.5)))
    # 월계수: 해 문장에서 왕좌를 감싸고 뒤로 흐른다
    for s in(1,-1):
        for pts_,k,l in((pq([(1190,432),(1250,412),(1330,406),(1420,402),(1500,384)]),8,.40),(pq([(1300,560),(1360,590),(1430,628),(1510,690)]),6,.36)):
            C=cat([(b[1],b[0]) for b in pts_],6);C=np.array([(s*(.285+.05*math.sin(3*i/len(C))),y,z) for i,(y,z) in enumerate(C)]);tube(GOLD,C,lambda t:.024-.012*t,4 if LO else 6)
            for i in range(k):
                u=(i+.6)/k*(len(C)-1.01);j=int(u);p=C[j]+(C[j+1]-C[j])*(u-j);d=nz(C[j+1]-C[j]);e=np.cross(V(s,0,0),d);g=l*(1-.35*i/k)
                for h in(1,-1):leaf(p,d+e*h*.62+V(s*.22,0,0),V(s,0,0),g,g*.27,-.12,GOLD,.45)
                if i%2 and not LO:turn(GEM,[(-.030,.003),(-.018,.022),(0,.030),(.018,.022),(.030,.003)],tuple(p+V(s*.035,0,0)),7,True)
            leaf(C[-1],C[-1]-C[-2],V(s,0,0),l*.75,l*.17,-.1)
        gem((s*.312,Yp(434),Zp(1166)),V(s,0,0),.062)
    # 가늠자 고리
    z=Zp(1128);y=Yp(352);box(BRONZE,(0,y+.02,z),(.26,.07,.20),.018);box(GOLD,(0,y+.058,z),(.20,.012,.15),.004)
    tube(BRONZE,[(.125*math.sin(a),y+.21-.125*math.cos(a),z) for a in np.linspace(-2.55,2.55,9 if LO else 25)],.030,T);
    for s in(1,-1):tube(GOLD,[(s*.115,y+.05,z),(s*.15,y+.13,z),(s*.158,y+.21,z)],.014,4)
    # 아래 난간, 방아쇠울
    slab(BRONZE,pq([(905,478),(1068,478),(1068,514),(935,514)]),.17,.02,trim=.012)
    if not LO:
        for i in range(6):
            for s in(1,-1):zz=Zp(950+i*19);tube(GOLD,[(s*.172,Yp(484),zz-.06),(s*.174,Yp(508),zz+.01),(s*.172,Yp(484),zz+.08)],.007,4)
    gd=pq([(1066,496),(1064,520),(1078,540),(1110,549),(1142,543),(1162,522),(1168,500)]);g3=cat([(a,b) for a,b in gd],5 if not LO else 2);tube(BRONZE,[(0,b,a) for a,b in g3],.034,T,flat=2.0);tube(GOLD,[(0,b-.026,a) for a,b in g3],.012,4,flat=2.4)
    # 손잡이: 대리석 몸, 앞은 손가락 골이 난 청동, 밑은 검은 대리석
    cen=cat([(.27,-.16),(.30,-.55),(.40,-1.02),(.57,-1.60)],4 if LO else 9);G=[];F=[];na=12 if LO else 30
    for i,(z,y) in enumerate(cen):
        t=i/(len(cen)-1);dz=.30-.045*math.sin(math.pi*min(1,t*1.3))+.10*float(ss(np.array(t),.6,1));dx=.185+.012*math.sin(t*6)+.02*float(ss(np.array(t),.8,1));a=np.arange(na+1)/na*TAU;e=2.5;k=(np.abs(np.cos(a))**e+np.abs(np.sin(a))**e)**(-1/e)
        dr=.36*t;G.append(np.stack([np.sin(a)*k*dx,y+np.cos(a)*k*dz*-.30,z+np.cos(a)*k*dz],-1))
        b=np.linspace(math.pi*.66,math.pi*1.34,7 if LO else 13);kk=(np.abs(np.cos(b))**e+np.abs(np.sin(b))**e)**(-1/e);gr=.030+.020*abs(math.sin(t*math.pi*3.6+.4));F.append(np.stack([np.sin(b)*kk*(dx+gr*.6),y-np.cos(b)*kk*(dz+gr)*.30,z+np.cos(b)*kk*(dz+gr)],-1))
    net(MARBLE,G,True);net(BRONZE,F,out=lambda G:G-np.array([[0,c[1],c[0]+.1] for c in cen])[:,None]);F=np.array(F)
    for j in(0,-1):tube(GOLD,F[:,j],.013,4 if LO else 6)
    slab(CHAR,pq([(1212,668),(1222,640),(1246,612),(1284,600),(1294,668)]),.235,.03,trim=.013);slab(BRONZE,pq([(1176,652),(1226,652),(1222,668),(1176,668)]),.225,.02,trim=.010)
    for s in(1,-1):
        for i in range(8):a=i/8*TAU;c=V(s*.236,Yp(640),Zp(1262));l=.11 if i%2==0 else .07;d=V(0,math.sin(a),math.cos(a));e=V(0,math.cos(a),-math.sin(a));o=V(s*.012,0,0);face(GOLD,[c+e*.016,c+d*l,c+o],(s,*(e[1:]*.4)));face(GOLD,[c-e*.016,c+o,c+d*l],(s,*(-e[1:]*.4)))
    # ---- 개머리: 왕좌이자 도시 ----
    def panel(r,cols,rows,x,dep=.05,m=MARBLE,**k): # 옆면에 붙는 아치 줄 [px0,px1,py0,py1]
        z0,z1,y1,y0=Zp(r[0]),Zp(r[1]),Yp(r[2]),Yp(r[3]);W,H=z1-z0,y1-y0
        for s in(1,-1):
            X=s*(x+dep);O=(X,y0,z1 if s>0 else z0);U=(0,0,-s);facade(m,O,U,(0,1,0),(s,0,0),W,H,cols,rows,dep,**k)
            for a,b,o in((( z0,y0),(z0,y1),(0,0,-1)),((z1,y0),(z1,y1),(0,0,1)),((z0,y1),(z1,y1),(0,1,0)),((z0,y0),(z1,y0),(0,-1,0))):face(m,[(X,a[1],a[0]),(X,b[1],b[0]),(X-s*dep,b[1],b[0]),(X-s*dep,a[1],a[0])],o)
    # 다리: 손잡이 위에서 개머리로. 아래는 둥글게 트였다
    ar=[(1290+48*math.cos(a),512-46*math.sin(a)) for a in np.linspace(0,math.pi,5 if LO else 11)]
    slab(MARBLE,pq([(1200,424),(1330,424),(1330,500)]+[(1338,512)]+ar+[(1236,520),(1200,500)]),.20,.03);panel((1212,1326,430,458),6 if LO else 9,1,.196,.035,n=3,wide=.6,lit=.35,tall=.70)
    slab(MARBLE,pq([(1196,416),(1332,416),(1332,428),(1196,428)]),.262,.012);
    # 볼 받침
    slab(CHAR,pq([(1294,430),(1296,404),(1326,386),(1388,386),(1402,402),(1406,430)]),.225,.05,trim=.014);panel((1296,1322,402,430),1,1,.215,.03,lit=1)
    # 몸채: 불 켜진 회랑
    slab(MARBLE,pq([(1325,430),(1478,430),(1478,664),(1452,664),(1444,622),(1424,582),(1392,556),(1330,545),(1322,520)]),.20,.03);panel((1342,1398,434,488),3,1,.196,.05,lit=1,wide=.62,mould=.010);panel((1402,1428,428,488),1,1,.196,.045,lit=.3,wide=.5);panel((1436,1476,446,512),1,1,.196,.055,lit=0,wide=.62,mould=.012);panel((1436,1476,518,578),1,1,.196,.055,lit=1,wide=.62,mould=.012);panel((1404,1432,500,540),1,1,.196,.04,lit=1,wide=.55)
    for x in(1340,1400,1431,1477):
        for s in(1,-1):
            zz=Zp(x);y0,y1=Yp(492 if x<1431 else 580),Yp(436);turn(MARBLE,[(y0,.034),(y0+.03,.034),(y0+.04,.022),(y1-.05,.020),(y1-.03,.032),(y1,.036)],(s*.262,0,zz),6 if LO else 10,False,'y')
    for a,b,c,x in((1332,1434,490,.275),(1428,1482,513,.285),(1428,1482,580,.285),(1330,1482,430,.285)):slab(MARBLE,pq([(a,c-3),(b,c-3),(b,c+5),(a,c+5)]),x,.010)
    panel((1448,1474,590,650),1,2,.196,.03,lit=.8,wide=.5)
    # 등판 위의 작은 지붕과 뾰족탑
    slab(MARBLE,pq([(1404,430),(1408,410),(1428,404),(1440,412),(1440,430)]),.17,.02);slab(MARBLE,pq([(1438,430),(1446,424),(1478,430),(1478,436),(1438,436)]),.24,.01)
    # 거꾸로 선 계단: 왕좌로 오르는 층계
    st=[(1326,548),(1326,560),(1362,560),(1362,580),(1376,580),(1376,599),(1390,599),(1390,616),(1402,616),(1402,634),(1412,634),(1412,664),(1444,664)]
    for i in range(6):
        x,y=[(1326,546),(1361,562),(1376,581),(1391,600),(1402,617),(1412,635)][i];x1=1440+i*2;h=17 if i<5 else 29;slab(CHAR,pq([(x,y),(x1,y),(x1,y+h),(x,y+h)]),.185-.004*i,.012,trim=.008)
    # 버트플레이트
    slab(CHAR,pq([(1478,436),(1494,438),(1503,446),(1506,560),(1506,650),(1500,676),(1486,678),(1472,668),(1478,640)]),.235,.04,trim=.018)
    # ---- 움직이는 것 ----
    B.part=TRIG;tube(BRONZE,[(0,b,a) for a,b in cat(pq([(1128,488),(1124,506),(1128,522),(1140,536)]),3 if LO else 6)],lambda t:.034-.016*t,T,flat=.9)
    B.part=BOLT;box(BRONZE,(.305,Yp(402),Zp(1120)),(.05,.06,.34),.012);tube(BRONZE,[(.31,Yp(402),Zp(1108)),(.42,Yp(402),Zp(1106)),(.47,Yp(404),Zp(1104))],lambda t:.026+.012*t,T);turn(GOLD,[(-.03,.02),(-.02,.044),(.02,.044),(.03,.02)],(.49,Yp(404),Zp(1104)),8 if LO else 12,True,'x')
    # 등불 탄창
    B.part=MAG;z0,z1,y1,y0=Zp(985),Zp(1045),Yp(512),Yp(580)
    slab(BRONZE,[(z0,y1+.12),(z1,y1+.12),(z1,y1-.05),(z0,y1-.05)],.125,.015,trim=.010);slab(BRONZE,[(z0-.03,y0+.09),(z1+.02,y0+.09),(z1,y0),(z0,y0-.02)],.14,.02,trim=.012);slab(LIGHT,[(z0+.06,y1),(z1-.06,y1),(z1-.06,y0+.04),(z0+.06,y0+.04)],.085,.02)
    for s in(1,-1):
        for z in(z0+.03,z1-.03,(z0+z1)/2):tube(BRONZE,[(s*.105,y1,z),(s*.105,y0+.06,z)],.018,5)
GROW=np.array([[1.22,0,0,0],[0,1.12,0,-.066],[0,0,1.14,4.75*.14],[0,0,0,1.]]) # 손이 커진 만큼 도시도
def stages():
    B.X=GROW.copy()
    T=5 if LO else 7
    # 1 등불: 손목 위
    B.part=LAMP;c=(.36,-4.62);y=.66;turn(BRONZE,[(0,.21),(.05,.21),(.07,.17),(.12,.17),(.12,.0)],(c[0],y,c[1]),6 if LO else 8,False,'y',a0=.39);turn(LIGHT,[(.14,.10),(.28,.115),(.42,.085),(.50,.02)],(c[0],y,c[1]),6 if LO else 10,True,'y',seed=0)
    for i in range(6):
        a=i/6*TAU+.2;tube(BRONZE,[(c[0]+.150*math.cos(a),y+.11,c[1]+.150*math.sin(a)),(c[0]+.150*math.cos(a),y+.50,c[1]+.150*math.sin(a))],.016,4)
        if not LO:b=a+TAU/12;tube(GOLD,[(c[0]+.150*math.cos(a+t*TAU/6),y+.50-.10*(1-math.sin(math.pi*t)),c[1]+.150*math.sin(a+t*TAU/6)) for t in np.linspace(0,1,7)],.009,4)
    turn(BRONZE,[(.49,.0),(.49,.19),(.52,.205),(.55,.19),(.66,.10),(.74,.055),(.78,.055),(.80,.075),(.83,.05),(.86,.015)],(c[0],y,c[1]),6 if LO else 12,False,'y',a0=.39);tube(GOLD,[(c[0]+.205*math.cos(a),y+.52,c[1]+.205*math.sin(a)) for a in np.linspace(0,TAU,9 if LO else 17)],.012,4,True);finial(c,y+.86,.07)
    # 2 계단: 팔뚝에서 손바닥을 지나 손가락 뿌리로 오른다
    B.part=STAIR;n=8 if LO else 15;z0,z1=-3.98,-5.42;x0,x1=-.50,-.02
    for i in range(n):
        za,zb=z0+(z1-z0)*i/n,z0+(z1-z0)*(i+1)/n;yt=.84+.50*(i+1)/n;zc=(za+zb)/2
        box(CITY,((x0+x1)/2,yt-.02,zc-.01),(x1-x0,.04,za-zb+.02),.008);face(LIGHT,[(x0+.05,yt-.055,za-.004),(x1-.05,yt-.055,za-.004),(x1-.05,yt-.042,za-.004),(x0+.05,yt-.042,za-.004)],(0,0,1),seed=i/n*.9);face(CITY,[(x0,yt-.09,za-.012),(x1,yt-.09,za-.012),(x1,yt-.03,za-.012),(x0,yt-.03,za-.012)],(0,0,1))
    # 옆벽: 아치 줄. 위가 층계를 따라 오른다
    for x,s in((x0,-1),(x1,1)):
        k=5 if LO else 8
        for i in range(k):
            za,zb=z0+(z1-z0)*i/k,z0+(z1-z0)*(i+1)/k;yb=.52;h=.84+.50*(i+.4)/k-yb-.05;facade(CITY,(x+s*.012,yb,za if s>0 else zb),(0,0,-1) if s>0 else (0,0,1),(0,1,0),(s,0,0),za-zb,h,1,1,.02,n=3,wide=.55,lit=1,low=.45,tall=.42)
        L=[(x,.84+.50*t+.13,z0+(z1-z0)*t) for t in np.linspace(0,1,9)];tube(CITY,L,.020,5)
        for i in range(n+1):t=i/n;tube(CITY,[(x,.84+.50*t,z0+(z1-z0)*t),(x,.84+.50*t+.13,z0+(z1-z0)*t)],.012 if i%4 else .024,4)
        for t in(0,.5,1):p=(x,.84+.50*t+.17,z0+(z1-z0)*t);turn(LIGHT,[(-.04,.005),(-.02,.028),(.02,.026),(.05,.003)],p,6,True,'y',seed=t*.8)
    # 3 다리와 집: 손바닥을 건너는 아치
    B.part=BRIDGE;zc=-4.72;w=.17;xa,xb=-.40,.52;top=lambda x:1.20+.13*(1-((x-(xa+xb)/2)/((xb-xa)/2))**2);r=.25;cx=0
    X=np.linspace(xa,xb,9 if LO else 19);ar=[(cx+r*1.05*math.cos(t),.86+r*math.sin(t)) for t in np.linspace(math.pi,0,7 if LO else 13)];poly=[(xa,.60),(cx-r*1.05,.60)]+ar+[(cx+r*1.05,.60),(xb,.60)]+[(x,top(x)) for x in X[::-1]]
    Xs=B.X.copy();R=np.eye(4);R[:3,:3]=[[0,0,1],[0,1,0],[-1,0,0]];R[:3,3]=(0,0,zc);B.X=Xs@R;slab(CITY,poly,w,.014,trim=.008);B.X=Xs
    for s in(1,-1):
        tube(CITY,[(x,top(x)+.10,zc+s*(w-.02)) for x in X],.018,4)
        for x in np.linspace(xa,xb,8 if LO else 13):tube(CITY,[(x,top(x)-.01,zc+s*(w-.02)),(x,top(x)+.10,zc+s*(w-.02))],.012,4)
        for x in(-.12,.26):turn(LIGHT,[(-.03,.004),(-.01,.024),(.02,.022),(.05,.003)],(x,top(x)+.16,zc+s*(w-.02)),6,True,'y',seed=.2)
    house((-.42,-4.66),.28,.34,.66,.68,(2,2),3,'gable',.26,.12,lit=.85);house((-.30,-5.02),.24,.24,.62,.46,(1,2),2,'hip',.2,.5,lit=.8);house((.62,-4.66),.36,.44,.60,.86,(2,3),3,'gable',.32,-.1,lit=.85);house((.90,-4.92),.26,.28,.66,.42,(1,2),2,'gable',.2,.4,lit=.8);house((.40,-5.12),.24,.26,.60,.44,(1,1),2,'hip',.18,-.3,lit=.9);tower((.80,-4.36),.10,.60,.80,3,.34);box(CITY,(.70,1.86,-4.80),(.06,.26,.06),.01);box(CITY,(-.42,1.62,-4.76),(.05,.2,.05),.01)
    # 4 쌍둥이 탑의 성문
    B.part=GATE;zc=-4.72
    for s in(1,-1):
        c=(s*.40+.02,zc);prism(CITY,c,.235,.55,1.72,4,math.pi/4,1,4,wide=.40,lit=.9,dep=.03,pointed=1,mould=0);house(c,.38,.38,.48,.20,(2,2),1,None,lit=.5);
        for y in(.98,1.36,1.72):box(CITY,(c[0],y,c[1]),(.375,.03,.375),.008)
        merlons(c[0],c[1],.165,.165,1.735);prism(CITY,c,.17,1.73,2.0,8 if not LO else 6,math.pi/8,1,1,wide=.5,lit=1,dep=.02);spire(c,.165,2.0,.52)
        for a,b in((1,1),(1,-1),(-1,1),(-1,-1)):q=(c[0]+a*.165,c[1]+b*.165);turn(CITY,[(1.0,.030),(1.74,.030),(1.76,.042),(1.80,.042)],(q[0],0,q[1]),6,False,'y');turn(ROOF,[(1.80,.044),(2.02,.002)],(q[0],0,q[1]),6,False,'y')
    r=.225;ar=[(.02+r*math.cos(t),1.02+r*1.25*math.sin(t)**.85) for t in np.linspace(math.pi,0,7 if LO else 15)];poly=[(-.24,.62),(.02-r,.62)]+ar+[(.02+r,.62),(.28,.62),(.28,1.56),(-.24,1.56)];Xs=B.X.copy();B.X=Xs@R;slab(CITY,poly,.12,.012,trim=.012);B.X=Xs
    for s in(1,-1):facade(CITY,(.24 if s<0 else -.20,1.36,zc+s*.135),(s,0,0),(0,1,0),(0,0,s),.44,.18,4,1,.02,n=3,lit=1)
    merlons(.02,zc,.2,.11,1.565);face(LIGHT,[(.02+(p[0]-.02)*.93,1.02+(p[1]-1.02)*.95,zc-.05) for p in ar if p[1]>=1.0],(0,0,1),seed=.05);face(LIGHT,[(.02+(p[0]-.02)*.93,1.02+(p[1]-1.02)*.95,zc+.05-.1) for p in ar if p[1]>=1.0],(0,0,-1),seed=.05)
    house((.86,-4.5),.26,.34,.60,.36,(1,2),2,'gable',.2,-.1);house((-.52,-5.0),.20,.26,.66,.32,(1,2),2,'gable',.18,.2);house((.66,-5.12),.26,.22,.60,.30,(2,1),1,'hip',.18,0)
    # 5 도시: 손바닥 한가운데의 성과 거리. 여덟 덩어리가 차례로 솟는다
    MID=np.eye(4);MID[0,3]=-.13;B.X=MID@GROW;B.part=TOWN+0;tower((.52,-4.84),.17,.55,1.42,5,.86);tower((.36,-4.70),.095,.55,1.18,4,.50);tower((.70,-4.70),.10,.55,1.26,4,.54);tower((.42,-5.03),.09,.55,.98,4,.46);tower((.68,-5.02),.09,.55,1.08,4,.44)
    B.part=TOWN+1;house((.52,-4.42),.50,.42,.55,.62,(3,3),2,'wall',lit=.95,pointed=1,mould=0);tower((.28,-4.22),.075,.55,.86,3,.34);tower((.77,-4.22),.075,.55,.92,3,.36);house((.52,-4.42),.30,.26,1.17,.30,(2,2),1,'gable',.24,lit=1)
    B.part=TOWN+2;house((.92,-4.92),.28,.44,.60,.52,(2,3),3,'gable',.26,.08);house((1.02,-4.52),.24,.30,.62,.36,(1,2),2,'hip',.2,-.1);tower((1.05,-4.74),.07,.6,.70,3,.32);dome((.93,-4.92),.001,.6)
    B.X=MID.copy();B.part=TOWN+3;house((.42,-3.98),.34,.34,.86,.36,(2,2),2,'dome');tower((.68,-3.94),.07,.84,.52,2,.30);house((.66,-4.12),.18,.2,.7,.38,(1,1),2,'gable',.16)
    B.part=TOWN+4;house((.10,-4.04),.24,.26,.94,.26,(2,2),1,'gable',.18);tower((.22,-3.90),.055,.90,.44,2,.26)
    B.X=MID@GROW;B.part=TOWN+5;house((.46,-5.36),.30,.26,.60,.40,(2,2),2,'gable',.22,-.1);house((.80,-5.30),.26,.26,.60,.34,(2,2),2,'hip',.18,.1);tower((.62,-5.38),.06,.6,.62,3,.26)
    B.X=GROW.copy();B.part=TOWN+6;tower((-.36,-4.72),.11,.60,.86,4,.46);house((-.33,-4.38),.26,.30,.60,.46,(2,2),2,'gable',.24);house((-.52,-4.78),.22,.28,.70,.32,(1,2),2,'gable',.2,.1);tower((-.47,-5.04),.065,.62,.52,2,.28)
    B.part=TOWN+7;house((-.32,-5.10),.24,.32,.58,.36,(1,2),2,'hip',.2);tower((-.24,-5.36),.055,.60,.44,2,.24);B.X=np.eye(4);house((-.36,-4.04),.24,.26,.80,.26,(2,2),1,'dome');tower((-.18,-3.94),.05,.90,.36,2,.22)
    B.X=np.eye(4)
    B.part=0
cnt=lambda:sum(len(i) for b in B.d.values() for i in b['I']);c0=0
for f_ in(sculpt,cloth,gun,stages):f_();print(f_.__name__,cnt()-c0);c0=cnt()
# ---------------------------------------------------------------- 그늘과 창가의 빛을 굽는다
D={m:{k:np.concatenate(b[k]) for k in('P','N','I','W','S')} for m,b in B.d.items()}
def pts(P,I,h=.018):
    A,E,F=P[I[:,0]],P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]];a=np.linalg.norm(np.cross(E,F),axis=1)/2;k=np.minimum(400,np.ceil(a/h/h*2).astype(int)+1);i=np.repeat(np.arange(len(I)),k);u,v=rng.random(len(i)),rng.random(len(i));f=u+v>1;u[f],v[f]=1-u[f],1-v[f];return A[i]+E[i]*u[:,None]+F[i]*v[:,None]
h=.02;lo=V(-2.1,-2.0,-9.4);shape=np.ceil((V(2.1,3.7,3.0)-lo)/h).astype(int)
def field(sel):
    G=np.ones(shape,bool)
    for m,b in D.items():
        t=b['I'][sel(b['W'][b['I'][:,0]])]
        if len(t):q=((pts(b['P'],t)-lo)/h).astype(int);q=np.clip(q,0,shape-1);G[q[:,0],q[:,1],q[:,2]]=False
    return distance_transform_edt(G).astype(np.float32)*h
def look(F,P):q=np.clip(((P-lo)/h).astype(int),0,shape-1);return F[q[:,0],q[:,1],q[:,2]]
is0=lambda w:(w<36)|(w>=48)
def shade(F,P,N):
    o=np.zeros(len(P));t=0
    for d in(.045,.09,.17,.30,.5):k=1/(1+d*5);o+=k*np.clip(look(F,P+N*(d+.01))/d,0,1);t+=k
    return np.clip(o/t*1.15-.08,0,1)
F0=field(is0)
for b in D.values():b['A']=shade(F0,b['P'],b['N']);b['L']=np.zeros(len(b['P']))
# 정으로 판 가는 골은 칸이 굵은 그늘에 안 잡힌다: 손의 거리장으로 바로 잰다
b=D[MARBLE];v=(b['S']==0)&(b['P'][:,2]<-2.6)
for e,k in((.035,.75),(.10,.5)):b['A'][v]*=1-(.35 if LO else 1)*k*np.clip(1.05-hand(b['P'][v]+b['N'][v]*e)/e,0,1)
for group in([36],[37],[38],[39],list(range(40,48))):
    F=field(lambda w:is0(w)|np.isin(w,group))
    for b in D.values():
        s=np.isin(b['W'],group)
        if s.any():b['A'][s]=shade(F,b['P'][s],b['N'][s])
# 빛: 불 켜진 창에서 가까운 겉면일수록 따뜻하다
Lb=D[LIGHT];c=Lb['P'][Lb['I']].mean(1);nn=Lb['N'][Lb['I'][:,0]];pw=Lb['W'][Lb['I'][:,0]];ar=np.linalg.norm(np.cross(Lb['P'][Lb['I'][:,1]]-Lb['P'][Lb['I'][:,0]],Lb['P'][Lb['I'][:,2]]-Lb['P'][Lb['I'][:,0]]),axis=1)/2
for m,b in D.items():
    if m==LIGHT:continue
    for g in np.unique(pw):
        s=(pw==g)|(((g>=40)&(g<48))&((pw>=40)&(pw<48)));w=b['W'];v=(np.floor(w)==g) if g>=36 else (w<36)
        if not v.any():continue
        T=cKDTree(c[s]);P,N=b['P'][v],b['N'][v];d,i=T.query(P,k=min(12,s.sum()),distance_upper_bound=.6);d=d.reshape(len(P),-1);i=i.reshape(len(P),-1);ok=np.isfinite(d);i=np.where(ok,i,0);e=c[s][i]+nn[s][i]*.05-P[:,None];l=np.linalg.norm(e,axis=2)+1e-6;q=ar[s][i]*np.clip((e*N[:,None]).sum(2)/l+.35,0,1.35)/(l*l+.004)*ok;b['L'][v]=1-np.exp(-q.sum(1)*2.2)
tot=0
for m in sorted(D):b=D[m];tot+=len(b['I']);print(m,len(b['P']),len(b['I']))
print('tri',tot,'vert',sum(len(b['P']) for b in D.values()))
# ---------------------------------------------------------------- 내보내기
def oct_(N):
    n=N/(np.abs(N).sum(1,keepdims=True)+1e-9);xy=n[:,:2].copy();neg=n[:,2]<0;s=np.where(xy>=0,1,-1);xy[neg]=((1-np.abs(xy[:,::-1]))*s)[neg];return np.round(xy*127).astype(np.int8)
out={}
for m,b in D.items():
    # 같은 꼭짓점을 합친다
    Q=np.round((b['P']-V(0,0,-3))*4600).astype(np.int16);O=oct_(b['N']);R=np.stack([np.round(np.clip(b['A'],0,1)*255),np.round(np.clip(b['L'],0,1)*255),np.round(np.clip(b['S']/2,0,1)*255)],1).astype(np.uint8);w=np.round(b['W']*1000).astype(np.uint16)
    K=np.concatenate([Q,O,R,w[:,None]],1).astype(np.int64);u,ix,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();I=inv[b['I']];I=I[(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,2]!=I[:,0])]
    # 쓰는 차례로 번호를 다시 매긴다
    seen,first=np.unique(I.ravel(),return_index=True);order=seen[np.argsort(first)];re=np.zeros(len(u),int);re[order]=np.arange(len(order));I=re[I];ix=ix[order]
    e=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode();out[m]=[len(ix),e(Q[ix]),e(O[ix]),e(R[ix]),e(w[ix]),e(I.astype(np.uint16))];assert len(ix)<65536
name='lo' if LO else 'hi';json.dump(out,open(name+'.json','w'));print('bytes',sum(len(x) for v in out.values() for x in v[1:]))
P=np.concatenate([D[m]['P'] for m in D]);N=np.concatenate([D[m]['N'] for m in D]);off=np.cumsum([0]+[len(D[m]['P']) for m in D]);I=np.concatenate([D[m]['I']+o for m,o in zip(D,off)]);M=np.concatenate([np.full(len(D[m]['P']),m) for m in D]);W=np.concatenate([D[m]['W'] for m in D]);A=np.concatenate([D[m]['A'] for m in D]);L=np.concatenate([D[m]['L'] for m in D])
json.dump(dict(P=P.round(4).ravel().tolist(),N=N.round(3).ravel().tolist(),I=I.ravel().tolist(),W=W.round(3).tolist(),M=M.tolist(),A=A.round(3).tolist(),L=L.round(3).tolist(),CH=[dict(J=[list(map(float,j)) for j in F['J']],A=[list(map(float,a)) for a in F['A']]) for F in CH]),open('mesh.json','w'))
