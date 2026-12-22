import pickle,json,math,collections
from shapely.geometry import Point
R,car,solid,XW,fur,PLAY0=pickle.load(open('D:/Projects/_tokyo/layout/paint_in.pkl','rb'))
c=collections.defaultdict(lambda:[0,0.])
for r in R:
    k=(r['k'],r['lanes'],'one' if r['ow'] else 'two',min(9,int(r['w'])));c[k][0]+=1;c[k][1]+=r['g'].length
for k,v in sorted(c.items()):
    if k[1]==1:print(k,v[0],round(v[1]))
N=collections.defaultdict(list)
for r in R:
    for i,nd in enumerate(r['nodes']):
        if i<len(r['nodes'])-1:N[nd].append((r,i,1))
        if i:N[nd].append((r,i,-1))
print('junctions',sum(len(a)>2 for a in N.values()),collections.Counter(len(a) for a in N.values()))
print('ends',sum(len(a)==1 for a in N.values()))
Z=json.load(open('D:/Projects/Race-game-/dist/zone/zone.json',encoding='utf8'))
print('names of big roads',collections.Counter((r['k'],r['name']) for r in R if r['k'] in('trunk','primary','secondary','tertiary')).most_common(40))
print('box',Z['box'],'view',[round(v) for v in PLAY0.bounds],Z['raster'],'closures',collections.Counter(q[4] for q in Z['closures']))
print('gates',len(Z['gates']),Z['gates'][:4])
