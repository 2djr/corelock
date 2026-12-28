from sdf import *;import json,time
t=time.time();v,n,f=mesh(hand,(-2.1,-.15,-7.6),(1.75,2.0,-2.5),.018,26000,[.062,(tips,.045),(joints,.045),(tips,.03)]);w=weights(v);print(len(v),len(f),time.time()-t,v.min(0),v.max(0))
np.savez('hand.npz',v=v,n=n,f=f,w=w)
json.dump(dict(P=v.round(4).ravel().tolist(),N=n.round(3).ravel().tolist(),I=f.ravel().tolist(),W=w.round(3).tolist(),CH=[dict(J=[list(map(float,j)) for j in F['J']],A=[list(map(float,a)) for a in F['A']]) for F in CH]),open('hand.json','w'))
