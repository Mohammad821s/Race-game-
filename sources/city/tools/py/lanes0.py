import pickle,json,math,collections
import shapely
R,car,solid,XW,fur,PLAY0=pickle.load(open('D:/Projects/_tokyo/layout/paint_in.pkl','rb'))
Z=json.load(open('D:/Projects/Race-game-/dist/zone/zone.json',encoding='utf8'))
net=Z['net'];ends=collections.defaultdict(list)
for i,n in enumerate(net):
    if n.get('ly',0)==0:ends[(n['c'][0][0],n['c'][0][1])].append(i)
miss=0;bad=0
for r in R:
    c=[(round(x,1),round(y,1)) for x,y in r['g'].coords];k=[i for i in ends.get(c[0],[]) if tuple(net[i]['c'][-1])==c[-1]]
    if not k:miss+=1;continue
    n=net[k[0]]
    if n['ln']!=r['lanes'] or abs(n['w']-r['w'])>.11 or bool(n['ow'])!=bool(r['ow']):bad+=1
print('roads',len(R),'not in the published net',miss,'other lanes or width',bad,'net on the ground',sum(1 for n in net if n.get('ly',0)==0))
print('view',PLAY0.bounds,'car area',round(car.area))
# tags that matter
c=collections.Counter()
for r in R:
    for k in r['t']:
        if k.startswith(('turn','lanes','maxspeed','oneway','lane_markings','change','placement','overtaking','busway','bus')):c[k]+=1
print(c)
print(collections.Counter(r['t'].get('maxspeed') for r in R))
print([(r['name'],r['lanes'],r['ow'],r['t'].get('lanes'),r['t'].get('lanes:forward'),r['t'].get('lanes:backward'),r.get('cl')) for r in R if r['lanes']>=3 and not r['ow']][:20])
print([(r['name'],r['lanes'],r['t'].get('turn:lanes'),r['t'].get('turn:lanes:forward'),r['t'].get('turn:lanes:backward')) for r in R if any(k.startswith('turn') for k in r['t'])])
