from sdf import *;import json,time
t=time.time();v,n,f=mesh(hand,(-2.5,-.45,-8.0),(2.2,2.35,-2.5),.022,26000,[.075,(tips,.052),(joints,.045),(tips,.034)]);w=weights(v);print(len(v),len(f),time.time()-t,v.min(0),v.max(0))
np.savez('hand.npz',v=v,n=n,f=f,w=w)
json.dump(dict(P=v.round(4).ravel().tolist(),N=n.round(3).ravel().tolist(),I=f.ravel().tolist(),W=w.round(3).tolist(),CH=[dict(J=[list(map(float,j)) for j in F['J']],A=[list(map(float,a)) for a in F['A']]) for F in CH]),open('hand.json','w'))
