# 이어 붙는 대리석 결 그림: R 돌의 밝기(구름과 회색 결), G 금 간 줄(0 줄의 가운데 ~ 1 멀리), B 잔결, 크기 1024
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
N=1024;r=np.random.default_rng(11)
def noise(f,seed): # 되풀이되는 잡음
    g=np.random.default_rng(seed);k=np.fft.fftfreq(N)*N;K=np.hypot(*np.meshgrid(k,k));A=np.exp(-((K-f)/(f*.45))**2);z=np.fft.ifft2(np.fft.fft2(g.standard_normal((N,N)))*A).real;return z/z.std()
def fbm(f,n,s):return sum(noise(f*2**i,s+i)*.55**i for i in range(n))/sum(.55**i for i in range(n))
yy,xx=np.mgrid[0:N,0:N].astype(float)
def long(f,seed,q=.33,a=.6): # 한쪽으로 길게 늘인 잡음: 비스듬히 흐르는 결
    k=np.fft.fftfreq(N)*N;X,Y=np.meshgrid(k,k);u,v=X*np.cos(a)+Y*np.sin(a),-X*np.sin(a)+Y*np.cos(a);K=np.hypot(u/q,v);z=np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((N,N)))*np.exp(-((K-f)/(f*.5))**2)).real;return z/z.std()
wx,wy=fbm(3,5,1)*26,fbm(3,5,20)*26
def warp(a,k=1):return map_coordinates(a,[yy+wy*k,xx+wx*k],order=1,mode='wrap')
def vein(f,seed,thin,soft): # 가는 심과 한쪽으로 번진 그늘
    a=warp(long(f,seed));return np.exp(-np.abs(a)*thin)*.75+np.exp(-np.maximum(a,-a*4)*soft)*.38
amt=lambda s,b=.45:np.clip(b+.55*fbm(3,2,s),0,1)
R=.80+.055*fbm(3,6,40)-.62*vein(5,61,16,3.2)*amt(95)-.34*vein(10,81,17,5)*amt(96,.4)-.16*vein(21,83,13,7)*amt(97,.4)+.012*noise(170,99);R=np.clip(R,0,1)
# 금 간 줄: 보로노이의 모서리를 비틀고, 몇 줄은 지운다
def even(P): # 점을 고르게 밀어 작은 칸이 통째로 금 얼룩이 되는 것을 막는다
    g=np.stack(np.mgrid[0:N:8,0:N:8],-1).reshape(-1,2).astype(float);n=len(P)
    for _ in range(4):
        i=cKDTree(P%N,boxsize=N).query(g)[1];P=np.array([P[k]+(((g[i==k]-P[k]+N/2)%N)-N/2).mean(0) for k in range(n)])%N
    return P
from scipy.spatial import cKDTree
P=even(r.random((34,2))*N);Q=np.concatenate([P+[a,b] for a in(-N,0,N) for b in(-N,0,N)]);keep=r.random((34,34))<.74;keep&=keep.T
fx,fy=xx+fbm(5,4,120)*20,yy+fbm(5,4,140)*20;d,i=cKDTree(Q[:,::-1]).query(np.stack([fx,fy],-1).reshape(-1,2),k=2);i%=34;e=((d[:,1]-d[:,0])/2).reshape(N,N);on=keep[i[:,0],i[:,1]].reshape(N,N);w=2.4+2.2*np.clip(fbm(5,2,160),-1.4,1.6) # 굵어졌다 가늘어지며 끝난다
core=(e<w)&on
P2=even(r.random((90,2))*N);Q2=np.concatenate([P2+[a,b] for a in(-N,0,N) for b in(-N,0,N)]);d,i=cKDTree(Q2[:,::-1]).query(np.stack([fx,fy],-1).reshape(-1,2),k=2);i%=90;k2=r.random((90,90))<.26;k2&=k2.T;core|=((d[:,1]-d[:,0]).reshape(N,N)/2<.9+.5*np.clip(fbm(9,2,170),-1,1))&k2[i[:,0],i[:,1]].reshape(N,N)
T=np.tile(core,(3,3));D=distance_transform_edt(~T)[N:2*N,N:2*N]-0;In=distance_transform_edt(T)[N:2*N,N:2*N]
G=np.clip(.25+D/64-In/18,0,1) # .25 = 줄의 가장자리
B=np.clip(.5+.16*fbm(30,4,200)+.05*noise(260,210),0,1)
im=np.stack([R,gaussian_filter(G,.7,mode='wrap'),B],-1);Image.fromarray((im*255).astype(np.uint8)).save('marble.png');Image.fromarray((im*255).astype(np.uint8)).save('gun-ordohand.webp',quality=88,method=6)
