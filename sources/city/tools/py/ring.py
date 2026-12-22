# The real houses of the 150 m around the play area (OpenStreetMap, osm/ring.json) take the place of the invented blocks,
# and houses that OSM holds twice (outline and parts) or without a height get their true shape.  base/zone_v1649.json -> dist/zone/zone.json
import json,math,random,re,collections,pickle,sys
from shapely.geometry import *
from shapely.geometry.polygon import orient
from shapely.ops import unary_union,polygonize
from shapely.strtree import STRtree
import shapely
sys.stdout.reconfigure(encoding='utf8')
Z=json.load(open('D:/Projects/_shibuya/base/zone_v1649.json',encoding='utf8'))
LAT0,LON0=35.6595,139.70055;KX=math.cos(math.radians(LAT0))*111319.49;KZ=111194.93
P=lambda g:((g['lon']-LON0)*KX,-(g['lat']-LAT0)*KZ)
B=box(*Z['box']);VIEW=B.buffer(150,join_style='mitre')
roads,car,solid0,_x,_f,_p=pickle.load(open('D:/Projects/_tokyo/layout/paint_in.pkl','rb'))
T=lambda e:e.get('tags',{})
def num(s,d=None):
    m=re.search(r'-?\d+(\.\d+)?',str(s or ''));return float(m.group()) if m else d
def polys(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    return [p for q in getattr(g,'geoms',[]) for p in polys(q)]
def area(e):
    if e['type']=='way':
        c=[P(p) for p in e.get('geometry',[])];return Polygon(c).buffer(0) if len(c)>3 and c[0]==c[-1] else None
    if e['type']!='relation':return None
    way=lambda roles:[LineString([P(p) for p in m['geometry']]) for m in e['members'] if m['type']=='way' and m.get('role') in roles and len(m.get('geometry',[]))>1]
    o,i=way(('outer','outline','')),way(('inner',))
    if not o:return None
    a=unary_union(list(polygonize(unary_union(o))));b=unary_union(list(polygonize(unary_union(i)))) if i else Polygon();return a.difference(b).buffer(0)
# ---- the ground
t=Z['terrain'];d=[];a=0
for v in t['d']:a+=v;d.append(a/10)
def H(px,pz):
    X=min(max((px-t['x'])/t['cell'],0),t['w']-1.001);Y=min(max((pz-t['z'])/t['cell'],0),t['h']-1.001);i,j=int(X),int(Y);a,b=X-i,Y-j;k=j*t['w']+i;w=t['w']
    return ((d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+w]*(1-a)+d[k+w+1]*a)*b)/100
def tri(g):
    V=[];I=[];ix={}
    for s in shapely.constrained_delaunay_triangles(g).geoms:
        if s.area<1e-4:continue
        c=list(s.exterior.coords)[:3]
        if s.exterior.is_ccw:c=c[::-1]
        for q in c:
            k=(round(q[0]*100),round(q[1]*100))
            if k not in ix:ix[k]=len(V)//2;V+=k
            I.append(ix[k])
    return dict(v=V,i=I)
# ---- what stands already
old=[b for b in Z['buildings'] if not b['far']];assert all(not b['far'] for b in Z['buildings'][:len(old)])
poly=lambda b:Polygon([(x/100,z/100) for x,z in b['rings'][0]['c']],[[(x/100,z/100) for x,z in r['c']] for r in b['rings'][1:]]).buffer(0)
for b in old:b['_p']=poly(b)
changed=set();by=collections.defaultdict(list)
for b in old:by[b['id']].append(b)
def fix(i,**k):
    for b in by[i]:b.update(k);changed.add(id(b))
# Mark City: OSM has the outline (no height), two towers, a tower part and the station (no height). The outline is not a house of its own.
def fix1(b,**k):b.update(k);changed.add(id(b))
west,bridge,east=by[7544706]   # the outline: its west piece is the base under the office tower (that part starts at 15.6 m), the other two repeat houses that stand there
fix1(west,h=1640,n=5,st='retail');fix1(bridge,gone=1);fix1(east,gone=1);fix(54500467,gone=1);fix(904734439,h=1820,n=5,st='retail')
live=[b for b in old if not b.get('gone')]
# ---- the new ones, by the rules of _tokyo/tools/zone.py
full=[];parts=[]
for e in json.load(open('D:/Projects/_shibuya/osm/ring.json',encoding='utf8'))['elements']:
    tg=T(e);a=area(e)
    if a is None or a.is_empty or a.area<10 or tg.get('indoor') or tg.get('location')=='underground' or tg.get('layer','0').startswith('-') and not num(tg.get('building:levels')) and not num(tg.get('height')):continue
    (parts if 'building:part' in tg else full).append((a,tg,e['id']))
pu=unary_union([p[0] for p in parts]);items=[]
for a,tg,i in full:
    inside=[p for p in parts if p[0].intersection(a).area>.7*p[0].area]
    if inside and a.intersection(pu).area>.6*a.area and tg.get('building')!='roof':
        items+=[(p[0],{**tg,**p[1]},p[2]) for p in inside]+[(q,dict(tg),i) for q in polys(a.difference(pu.buffer(.1))) if q.area>25]
    else:items.append((a,tg,i))
STD=3.12;blds=[]
for a,tg,i in items:
    for p in polys(a):
        for s in polys(p.simplify(.35).buffer(0)):
            if s.area<=9:continue
            p2=orient(Polygon(s.exterior,[h for h in s.interiors if Polygon(h).area>6]),1)
            lv=num(tg.get('building:levels'));h=num(tg.get('height'));mn=num(tg.get('min_height')) or num(tg.get('building:min_level'),0)*STD
            blds.append(dict(p=p2,t=tg,id=i,kind=tg.get('building:part') or tg.get('building'),name=tg.get('name',''),lv=lv,H=h,src='levels' if lv else 'height' if h else 'estimated',mn=mn or 0))
tree=STRtree([b['p'] for b in blds])
for b in blds:
    if b['lv'] or b['H']:continue
    s=[]
    for j in tree.query(b['p'].buffer(12)):
        o=blds[j]
        if o is not b and o['src']=='levels' and o['p'].area>70:s.append((o['p'].intersection(b['p'].buffer(1.5)).area+1,o['lv']))
    ar=b['p'].area;base=round(sum(w*l for w,l in s)/sum(w for w,_ in s)) if s else random.Random(b['id']).choice([3,4,5,5,6,7])
    b['lv']=1 if ar<28 else 2 if ar<60 else min(base,5) if ar<110 else base if not s else max(4,base)
    if b['kind'] in('kiosk','roof'):b['lv']=1
lt=STRtree([b['_p'] for b in live]);known={b['id'] for b in old};carb=car.buffer(1.3);shapely.prepare(carb);new=[];drop=collections.Counter()
for b in blds:
    p=b['p']
    if b['id'] in known or not p.intersects(VIEW) or p.intersection(B).area>.3*p.area:drop['inside or known']+=1;continue
    for j in lt.query(p):p=p.difference(live[j]['_p'].buffer(.02))
    if b['mn']<3 and b['kind']!='roof' and p.intersects(carb):p=p.difference(carb)
    q=polys(p.buffer(-.15).buffer(.15,join_style='mitre'))
    if not q or max(x.area for x in q)<max(18,.5*b['p'].area):drop['cut away by roads']+=1;continue
    p=max(q,key=lambda x:x.area).simplify(.2);p=orient(Polygon(p.exterior,[h for h in p.interiors if Polygon(h).area>6]),1)
    if b['kind']=='roof' or b['mn']>=3 and num(b['t'].get('layer'),0):drop['roof or deck']+=1;continue
    r=random.Random(b['id']*7919+13);ar=p.area;lv=int(b['lv'] or max(1,round((b['H']-b['mn'])/3.3)));k=b['kind'];hh=b['H'] or lv*3.4+1.2
    if k=='kiosk' or ar<26 and lv<=1:st='kiosk'
    elif hh>=60:st='tower'
    elif k in('retail','commercial','department_store','supermarket','mall') and ar>700 or ar>2200:st='retail'
    elif hh>=30 or ar>650 or k=='office':st='office' if r.random()<.75 else 'retail'
    elif k in('apartments','residential','house','dormitory','detached'):st='apart' if lv>=3 else 'low'
    elif lv<=2:st='low'
    else:st='apart' if r.random()<.18 else 'pencil'
    h=max(2.8,hh);n=max(1,lv)
    if st=='kiosk':h=3.1;n=1
    new.append(dict(id=b['id'],st=st,h=h,n=n,mn=b['mn'],seed=r.randrange(1<<16),p=p,name=b['name'],kind=k,rs=b['t'].get('roof:shape'),col=b['t'].get('building:colour')))
# overlapping ones among the new: the later piece gives way
keep=[];nt=STRtree([b['p'] for b in new]);gone=set()
for i,b in enumerate(new):
    if i in gone:continue
    for j in nt.query(b['p']):
        if j!=i and j not in gone and new[j]['mn']<3 and b['mn']<3 and new[j]['p'].intersection(b['p']).area>.35*min(new[j]['p'].area,b['p'].area):
            k=j if new[j]['p'].area*new[j]['h']<b['p'].area*b['h'] else i;gone.add(k)
            if k==i:break
new=[b for i,b in enumerate(new) if i not in gone];drop['twice']=len(gone);print('new houses',len(new),dict(drop),collections.Counter(b['st'] for b in new))
# ---- edges
solids=[(b['_p'],b['h']/100,b['mn']/100,b) for b in live if b['st']!='roof']+[(b['p'],b['h'],b['mn'],b) for b in new];stt=STRtree([s[0] for s in solids])
pub=unary_union([r['g'].buffer(r['w']/2+(4 if r['k']=='service' else 17)) for r in roads]);shapely.prepare(pub)
def edges(ring,me):
    c=list(ring.coords);E=[]
    for (x0,z0),(x1,z1) in zip(c,c[1:]):
        L=math.hypot(x1-x0,z1-z0)
        if L<.05:E.append([2,9999]);continue
        nx,nz=(z1-z0)/L,-(x1-x0)/L;hit=[]
        for f in(.15,.5,.85):
            q=Point(x0+(x1-x0)*f+nx*.45,z0+(z1-z0)*f+nz*.45);h=0
            for j in stt.query(q):
                s=solids[j]
                if s[3] is not me and s[2]<3 and s[0].contains(q):h=max(h,s[1])
            hit.append(h)
        if sum(h>0 for h in hit)>=2:E.append([2,round(min(h for h in hit if h>0)*100)])
        else:
            q=Point((x0+x1)/2+nx*2.2,(z0+z1)/2+nz*2.2);E.append([0 if ring is me_ext and pub.contains(q) else 1,0])
    return E
near=STRtree([b['p'] for b in new]+[b['_p'] for b in old if id(b) in changed]);touched=0
for b in live:
    if not len(near.query(b['_p'].buffer(1.),predicate='intersects')):continue
    for ri,R in enumerate(b['rings']):
        me_ext=LinearRing([(x/100,z/100) for x,z in R['c']]);e=edges(me_ext,b)
        for i,(k,nh) in enumerate(e):
            was=R['e'][i]
            if was==[2,9999]:continue
            if k==2 and was!=[2,nh]:R['e'][i]=[2,nh];touched+=1
            elif k!=2 and was[0]==2:R['e'][i]=[k if ri==0 else 1,0];touched+=1
print('edges changed on standing houses',touched)
out=[]
for b in new:
    p=b['p'];rings=[]
    for g in[p.exterior,*p.interiors]:
        me_ext=g if g is not None and g.equals(p.exterior) else None;c=list(g.coords);rings.append(dict(c=[[round(x*100),round(z*100)] for x,z in c[:-1]],e=edges(g,b)))
    hs=[H((x0+(x1-x0)*k/n),(z0+(z1-z0)*k/n)) for (x0,z0),(x1,z1) in zip(p.exterior.coords,p.exterior.coords[1:]) for n in[max(1,int(math.hypot(x1-x0,z1-z0)/2))] for k in range(n)]
    c=p.centroid;out.append(dict(id=b['id'],st=b['st'],h=round(b['h']*100),n=b['n'],mn=round(b['mn']*100),seed=b['seed'],rings=rings,roof=None,cap=tri(p),av=0,x=round(c.x),z=round(c.y),name=b['name'] or None,lm=0,kind=b['kind'],rs=b['rs'],col=b['col'],far=1 if p.distance(B)>70 else 0,y=round(min(hs)*100),yt=round(max(hs)*100)))
# two walls in one plane, looking the same way: the lower house keeps its wall only above the other's roof
def twins():
    G=collections.defaultdict(list);n=0
    L=[(b,b['_p'] if '_p' in b else None,ri,i) for b in live for ri,R in enumerate(b['rings']) for i in range(len(R['c']))]
    seg=[]
    for b,p,ri,i in L:
        c=b['rings'][ri]['c'];(x0,z0),(x1,z1)=[(v[0]/100,v[1]/100) for v in(c[i],c[(i+1)%len(c)])];l=math.hypot(x1-x0,z1-z0)
        if l<.6:continue
        s=(b,ri,i,x0,z0,x1,z1,l,(z1-z0)/l,-(x1-x0)/l);seg.append(s)
        for k in range(int(l//6)+2):
            t=min(1,k*6/l);G[int((x0+(x1-x0)*t)//8),int((z0+(z1-z0)*t)//8)].append(len(seg)-1)
    for i,s in enumerate(seg):
        c=set()
        for k in range(int(s[7]//4)+2):
            t=min(1,k*4/s[7]);u,v=int((s[3]+(s[5]-s[3])*t)//8),int((s[4]+(s[6]-s[4])*t)//8)
            for q in(-1,0,1):
                for w in(-1,0,1):c.update(G.get((u+q,v+w),()))
        for j in c:
            o=seg[j]
            if o[0] is s[0] or s[8]*o[8]+s[9]*o[9]<.9995 or max(abs((o[3]-s[3])*s[8]+(o[4]-s[4])*s[9]),abs((o[5]-s[3])*s[8]+(o[6]-s[4])*s[9]))>.12:continue
            a=sorted([(o[3]-s[3])*-s[9]+(o[4]-s[4])*s[8],(o[5]-s[3])*-s[9]+(o[6]-s[4])*s[8]]);lap=min(s[7],a[1])-max(0,a[0]);A,C=s[0],o[0]
            if lap<.8*s[7] or (A['h'],A['id'])>=(C['h'],C['id']) or max(A['mn'],C['mn'])>=A['h'] or C['mn']>A['mn']+60:continue
            e=A['rings'][s[1]]['e'];k,nh=e[s[2]]
            if k==2 and nh>=A['h']:continue
            e[s[2]]=[2,C['h']];n+=1
    return n
print('double walls taken away',twins())
for b in old:b.pop('_p')
# Pillars reach what they carry. Under the two high bridges between houses (10 m and more over the lane) a pillar carries nothing: there it is a lit column with posters.
carry=[b for b in old if b['mn']>50 and not b.get('gone')];polys=[(Polygon([(x/100,z/100) for x,z in b['rings'][0]['c']]).buffer(1),b['yt']/100+b['mn']/100) for b in carry];seen=set();pill=[];moved=[0,0,0]
for p in Z['pill']:
    if p[5]=='col':
        if any((p[0]-q[0])**2+(p[1]-q[1])**2<1.4 for q in seen):moved[2]+=1;continue
        seen.add((p[0],p[1]));up=[y for q,y in polys if q.contains(Point(p[0],p[1]))];base=p[2]-4.5
        if up:
            y=min(up)
            if y-base>8.5:p=[p[0],p[1],round(base+3.1,2),p[3],p[4],'ad'];moved[1]+=1
            else:p=[p[0],p[1],round(y+.12,2),*p[3:]];moved[0]+=1
    pill.append(p)
print('pillars: reach up',moved[0],', poster columns',moved[1],', doubles gone',moved[2]);Z['pill']=pill
Z['buildings']=old+out;print('all',len(Z['buildings']),'far',sum(b['far'] for b in out),'k',collections.Counter(e[0] for b in out for r in b['rings'] for e in r['e']))
# The lines of the car parks (tools/lots.mjs), as white paint: [x, z, bearing, length, width]
lines={}
for x,z,a,n in json.load(open('D:/Projects/_shibuya/tools/lots.json'))['bays']:
    f=(math.sin(a),-math.cos(a));r=(math.cos(a),math.sin(a))
    for u,v,b,l in((1.25,0,a,500),(-1.25,0,a,500),(0,-2.5,a+math.pi/2,250)):
        X,Y=x+r[0]*u+f[0]*v,z+r[1]*u+f[1]*v;lines.setdefault((round(X*4),round(Y*4)),[round(X*100),round(Y*100),round(b%math.pi*1000),l,12,1])
Z['paint']+=list(lines.values());print('lines of car parks',len(lines))
# Tubes of light under every bridge and passage a street or a pavement runs through: [x cm, z cm, y cm, bearing in thousandths]
def tubes():
    ground=unary_union([Polygon([(x/100,z/100) for x,z in b['rings'][0]['c']]).buffer(0) for b in old if b['mn']<=50 and not b.get('gone') and b['st']!='roof']);out=[]
    def lay(poly,top,along=6.,across=5.):
        for g in(poly.geoms if hasattr(poly,'geoms') else [poly]):
            if g.is_empty or g.area<14:continue
            m=g.minimum_rotated_rectangle;c=list(m.exterior.coords);e=max(((math.hypot(c[i+1][0]-c[i][0],c[i+1][1]-c[i][1]),c[i],c[i+1]) for i in range(4)),key=lambda q:q[0]);a=math.atan2(e[2][0]-e[1][0],-(e[2][1]-e[1][1]));s,k=math.sin(a),math.cos(a);o=g.centroid;R=e[0]/2+6
            inner=g.buffer(-.8);n=int(R//along)+1
            for i in range(-n,n+1):
                for j in range(-8,9):
                    u,v=i*along,j*across;x,z=o.x+s*u+k*v,o.y-k*u+s*v;q=Point(x,z)
                    if not B.contains(q) or not inner.contains(q) or ground.intersects(q.buffer(.7)):continue
                    y=top(x,z)
                    if y is None or not 3.<y-H(x,z)<9.6:continue
                    out.append([round(x*100),round(z*100),round(y*100),round(a*1000)])
    for d in Z['decks']:
        if d['k']=='foot' and len(d['v'])<130:continue
        v=[(d['v'][i]/100,d['v'][i+1]/100,d['v'][i+2]/100) for i in range(0,len(d['v']),3)];T3=[[v[j] for j in d['i'][i:i+3]] for i in range(0,len(d['i']),3)];ps=[Polygon([(a,b) for a,b,_ in t]) for t in T3];tree=STRtree(ps);under=d['gd']/100
        def top(x,z):
            for j in tree.query(Point(x,z)):
                if ps[j].buffer(.01).contains(Point(x,z)):
                    (x0,z0,a),(x1,z1,b),(x2,z2,c)=T3[j];q=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2)
                    if abs(q)<1e-6:return a-under
                    w0=((z1-z2)*(x-x2)+(x2-x1)*(z-z2))/q;w1=((z2-z0)*(x-x2)+(x0-x2)*(z-z2))/q;return a*w0+b*w1+c*(1-w0-w1)-under
        whole=unary_union([q.buffer(.01) for q in ps]).intersection(B)
        # a long line is taken in pieces, so that the lamps follow its bends
        cells=[whole.intersection(box(x,z,x+40,z+40)) for x in range(int(B.bounds[0]),int(B.bounds[2]),40) for z in range(int(B.bounds[1]),int(B.bounds[3]),40)] if whole.area>900 else [whole]
        for c in cells:lay(c,top)
    for b in carry:lay(Polygon([(x/100,z/100) for x,z in b['rings'][0]['c']]).buffer(0),lambda x,z,y=b['yt']/100+b['mn']/100:y)
    # none closer than 3 m to another
    keep=[]
    for t in out:
        if all((t[0]-q[0])**2+(t[1]-q[1])**2>90000 for q in keep):keep.append(t)
    return keep
Z['tubes']=tubes();print('tubes of light',len(Z['tubes']))
s=json.dumps(Z,separators=(',',':'),ensure_ascii=False);open('D:/Projects/Race-game-/dist/zone/zone.json','w',encoding='utf8',newline='').write(s);print('zone.json',len(s.encode()))
