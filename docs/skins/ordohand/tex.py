# 이어 붙는 대리석 결 그림: R 돌의 밝기(구름과 회색 결), G 금 간 줄(0 줄의 가운데 ~ 1 멀리), B 잔결, 크기 1024
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
N=1024;r=np.random.default_rng(11)
def noise(f,seed): # 되풀이되는 잡음
    g=np.random.default_rng(seed);k=np.fft.fftfreq(N)*N;K=np.hypot(*np.meshgrid(k,k));A=np.exp(-((K-f)/(f*.45))**2);z=np.fft.ifft2(np.fft.fft2(g.standard_normal((N,N)))*A).real;return z/z.std()
def fbm(f,n,s):return sum(noise(f*2**i,s+i)*.55**i for i in range(n))/sum(.55**i for i in range(n))
yy,xx=np.mgrid[0:N,0:N].astype(float)
wx,wy=fbm(3,6,1)*38,fbm(3,6,20)*38
def warp(a,k=1):return map_coordinates(a,[yy+wy*k,xx+wx*k],order=1,mode='wrap')
cloud=fbm(3,7,40);v1=np.exp(-np.abs(warp(fbm(4,3,60)))*9);v2=np.exp(-np.abs(warp(fbm(8,3,80),1.4))*12)*np.clip(.5+fbm(4,2,90)*.6,0,1)
R=.70+.09*cloud-.30*v1*np.clip(.6+.5*fbm(3,2,95),0,1)-.16*v2+.025*noise(170,99);R=np.clip(R,0,1)
# 금 간 줄: 보로노이의 모서리를 비틀고, 몇 줄은 지운다
def even(P): # 점을 고르게 밀어 작은 칸이 통째로 금 얼룩이 되는 것을 막는다
    g=np.stack(np.mgrid[0:N:8,0:N:8],-1).reshape(-1,2).astype(float);n=len(P)
    for _ in range(4):
        i=cKDTree(P%N,boxsize=N).query(g)[1];P=np.array([P[k]+(((g[i==k]-P[k]+N/2)%N)-N/2).mean(0) for k in range(n)])%N
    return P
from scipy.spatial import cKDTree
P=even(r.random((34,2))*N);Q=np.concatenate([P+[a,b] for a in(-N,0,N) for b in(-N,0,N)]);keep=r.random((34,34))<.74;keep&=keep.T
fx,fy=xx+fbm(5,7,120)*17,yy+fbm(5,7,140)*17;d,i=cKDTree(Q[:,::-1]).query(np.stack([fx,fy],-1).reshape(-1,2),k=2);i%=34;e=((d[:,1]-d[:,0])/2).reshape(N,N);on=keep[i[:,0],i[:,1]].reshape(N,N);w=3.0+1.6*np.clip(fbm(6,3,160),-1.2,1.5)
core=(e<w)&on
P2=even(r.random((90,2))*N);Q2=np.concatenate([P2+[a,b] for a in(-N,0,N) for b in(-N,0,N)]);d,i=cKDTree(Q2[:,::-1]).query(np.stack([fx,fy],-1).reshape(-1,2),k=2);i%=90;k2=r.random((90,90))<.26;k2&=k2.T;core|=((d[:,1]-d[:,0]).reshape(N,N)/2<.9+.5*np.clip(fbm(9,2,170),-1,1))&k2[i[:,0],i[:,1]].reshape(N,N)
T=np.tile(core,(3,3));D=distance_transform_edt(~T)[N:2*N,N:2*N]-0;In=distance_transform_edt(T)[N:2*N,N:2*N]
G=np.clip(.25+D/64-In/18,0,1) # .25 = 줄의 가장자리
B=np.clip(.5+.20*fbm(24,5,200)+.05*noise(260,210),0,1)
im=np.stack([R,gaussian_filter(G,.7,mode='wrap'),B],-1);Image.fromarray((im*255).astype(np.uint8)).save('marble.png');Image.fromarray((im*255).astype(np.uint8)).save('gun-ordohand.webp',quality=88,method=6)
