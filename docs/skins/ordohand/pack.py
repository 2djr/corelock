import json
from sdf import CH
h=json.load(open('hi.json'));l=json.load(open('lo.json'))
c=[dict(J=[[round(float(x),4) for x in j] for j in F['J']],A=[round(float(x),5) for x in F['A'][0]]) for F in CH]
o='// 「황제의 왼손」의 모양(docs/skins/ordohand/build.py가 구움). chain: 손가락 다섯의 마디 자리와 굽는 축(검지, 중지, 약지, 새끼, 엄지). hi·lo: { 겉면 번호: [정점 수, 자리, 방향, 그늘·빛·차례, 부품, 면] }\nwindow.ordohandMesh = '+json.dumps(dict(chain=c,hi=h,lo=l),separators=(',',':'))+';\n'
open('/home/user/corelock/public/ordohandmesh.js','w').write(o);print(len(o))
