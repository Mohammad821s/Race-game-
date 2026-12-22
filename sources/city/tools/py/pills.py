import json,sys
from shapely.geometry import Polygon,Point
from shapely.strtree import STRtree
z=json.load(open('D:/Projects/Race-game-/dist/zone/zone.json'))
B=[]
for i,b in enumerate(z['buildings']):
    for r in b['rings'][:1]:
        try:
            p=Polygon([(a/100,d/100) for a,d in r['c']]).buffer(0)
            if not p.is_empty:B.append((p,i))
        except Exception as e:pass
T=STRtree([p for p,_ in B])
from collections import Counter
C=Counter();out=[]
for n,(x,y,top,w,a,k) in enumerate(z['pill']):
    if k not in('col','foot'):C[k]+=1;continue
    hit=[]
    for j in T.query(Point(x,y).buffer(1.2)):
        p,i=B[j];b=z['buildings'][i]
        if p.buffer(1.0).contains(Point(x,y)):hit.append((i,b['id'],b['mn']/100,b['h']/100,b.get('y',0)/100,b.get('yt',0)/100,b.get('gone',0)))
    up=[h for h in hit if h[2]>.5 and not h[6]];gone=[h for h in hit if h[6]]
    kind=k+(' up' if up else ' gone' if gone else ' none');C[kind]+=1;out.append((n,x,y,top,kind,up[:2],gone[:1]))
print(C)
for o in out:
    if 'none' in o[4] or 'gone' in o[4]:print(o)
print('--- up')
for o in out:
    if ' up' in o[4]:print(o[0],o[1],o[2],'top',o[3],[(h[1],'under',round(h[5]+h[2],2)) for h in o[5]])
