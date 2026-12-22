# lanes.py : the lanes the traffic drives on -> dist/zone/lanes.json, with a picture to look at (shots/lanes/*.png)
# The same roads, lane counts and lane widths that painted the streets (paint_in.pkl), so that a car keeps between the painted lines.
#  * a lane = a line in its own direction of travel (traffic keeps left), from one junction to the next; it ends at the painted stop line where there is one
#  * a link = the curve from the end of a lane through a junction to the start of another one: straight on, left, right; lawful by the one-way arrows
#  * links whose cars would touch know of each other, with the stretch of each where they do
#  * signals: every painted head belongs to one junction and one of its two streets
# python lanes.py [draw]      (the venv of D:/Projects/_tokyo: Shapely 2, OpenCV)
import pickle,json,math,collections,sys
import numpy as np,shapely,cv2
from shapely.geometry import LineString,Point,Polygon,MultiPoint
from shapely.ops import unary_union,substring
from shapely.strtree import STRtree
G='D:/Projects/_shibuya/pub55/dist/zone/'
R,car,solid,XW,fur,PLAY0=pickle.load(open('D:/Projects/_tokyo/layout/paint_in.pkl','rb'));Z=json.load(open(G+'zone.json',encoding='utf8'))
BX=Z['box'];INSIDE=shapely.box(*[v+(6 if i<2 else -6) for i,v in enumerate(BX)])
shapely.prepare(car);tight=car.buffer(-.7);shapely.prepare(tight)
RK={'motorway':4,'trunk':4,'primary':4,'secondary':3,'tertiary':2,'unclassified':1,'residential':1,'living_street':1,'service':0}
rank=lambda r:RK.get(r['k'].replace('_link',''),0)
SPEED={4:50,3:40,2:40,1:30,0:20}
hyp=math.hypot;wrap=lambda a:math.atan2(math.sin(a),math.cos(a));head=lambda a,b:math.atan2(b[0]-a[0],a[1]-b[1])   # 0 north, clockwise
D=lambda a:np.array((math.sin(a),-math.cos(a)));RT=lambda a:np.array((math.cos(a),math.sin(a)))                    # ahead, to the right
def speed(r):
    try:v=int(r['t'].get('maxspeed'))
    except(TypeError,ValueError):v=SPEED[rank(r)]
    return min(v,50)
# ---- which streets: no service lanes, no two-way street of a single lane that is too narrow for two cars to pass
def kept(r):return rank(r)>=1 and r['g'].length>1 and not(r['lanes']==1 and not r['ow'] and r['w']<5.4)
roads=[r for r in R if kept(r)]
def middle(r):   # number of lanes that run forward
    n=r['lanes']
    if r['ow']:return n
    if r.get('cl'):return r['cl']
    return n//2 if n%2==0 else n//2+1
def lanes(r,d):  # offsets to the right of the line of travel, from left to right
    n=r['lanes'];w=r['lw'] if n>1 else 3.5;t=n*w
    if n==1:
        if r['ow']:return [0.]
        return [-r['w']/4]
    o=[-t/2+(j+.5)*w for j in range(n)];m=middle(r)
    return o[:m] if d>0 else [-v for v in reversed(o[m:])]
# ---- pieces between junctions
arms=collections.Counter();pos={}
for r in roads:
    c=list(r['g'].coords)
    for i,nd in enumerate(r['nodes']):
        pos[nd]=c[i];arms[nd]+=(1 if i else 0)+(1 if i<len(c)-1 else 0)
P=[];at=collections.defaultdict(list)      # piece: road, nodes a and b, line
for r in roads:
    c=list(r['g'].coords);i0=0
    for i in range(1,len(c)):
        nd=r['nodes'][i]
        if i==len(c)-1 or arms[nd]>2:
            k=len(P);P.append(dict(r=r,a=r['nodes'][i0],b=nd,g=LineString(c[i0:i+1]),i=k));at[r['nodes'][i0]].append((k,1));at[nd].append((k,-1));i0=i
PAINT=[q[:5] for q in Z['paint']];stops=[(x/100,z/100,a/1000,l/100) for x,z,a,l,w in PAINT if w==40]
def stop_on(g,rad,flow=None):
    """stop lines across a street: distance along it, and whether they hold the traffic that runs along g"""
    out=[]
    for x,z,a,l in stops:
        p=Point(x,z);d=g.distance(p)
        if d>rad:continue
        s=g.project(p)
        if s<.2 or s>g.length-.2:continue
        q0,q1=g.interpolate(max(0,s-1)),g.interpolate(min(g.length,s+1));h=head((q0.x,q0.y),(q1.x,q1.y))
        if abs(math.cos(a-h))>.45:continue      # a is the bearing of the line itself: square to the street
        out.append((s,math.cos(a-(h+math.pi/2))>0,x,z,a,l))   # painted from the left kerb: its bearing is the driver's right hand
    return out
# ---- junctions: nodes joined by pieces so short that nobody can wait on them
par={}
def root(n):
    while par.setdefault(n,n)!=n:n=par[n]
    return n
big=lambda n:len(at[n])>2
for p in P:
    if big(p['a']) and big(p['b']) and p['a']!=p['b'] and p['g'].length<24:
        if p['g'].length>9 and stop_on(p['g'],p['r']['w']/2):continue
        par[root(p['a'])]=root(p['b']);p['inner']=True
J=collections.defaultdict(list)
for n in at:J[root(n)].append(n)
for p in P:p['inner']=p.get('inner') or root(p['a'])==root(p['b']) and p['g'].length<24
def body(p):return p['g'].buffer(p['r']['w']/2,cap_style='flat')
# ---- lanes, cut back at both ends
def line_of(p,d,o):
    g=p['g'] if d>0 else LineString(list(p['g'].coords)[::-1])
    if abs(o)<.01:return g
    q=g.offset_curve(o,join_style='round',quad_segs=6)
    if q.is_empty:return None
    if q.geom_type!='LineString':q=max(q.geoms,key=lambda l:l.length)
    a=g.interpolate(0);b=g.interpolate(min(1,g.length));h=head((a.x,a.y),(b.x,b.y));want=np.array((a.x,a.y))+RT(h)*o
    c=list(q.coords)
    if hyp(c[0][0]-want[0],c[0][1]-want[1])>hyp(c[-1][0]-want[0],c[-1][1]-want[1]):c=c[::-1]
    return LineString(c)
def smooth(c,sig=2.4,step=1.):
    """the bends of the map rounded off, the ends kept"""
    g=LineString(c);n=max(2,int(round(g.length/step)));q=np.array([g.interpolate(i/n,normalized=True).coords[0] for i in range(n+1)])
    if n<4:return q
    st=g.length/n;w=int(3*sig/st)+1;k=np.exp(-.5*(np.arange(-w,w+1)*st/sig)**2);k/=k.sum()
    pad=np.vstack([2*q[0]-q[1:w+1][::-1] if len(q)>w else np.repeat(q[:1],w,0),q,2*q[-1]-q[-w-1:-1][::-1] if len(q)>w else np.repeat(q[-1:],w,0)])
    o=np.stack([np.convolve(pad[:,i],k,'valid') for i in(0,1)],1);o[0]=q[0];o[-1]=q[-1];return o
L=[]          # lane: piece, direction, index from the left, points
for p in P:
    if p['inner']:continue
    r=p['r']
    for d in((1,) if r['ow'] else(1,-1)):
        off=lanes(r,d)
        for j,o in enumerate(off):
            g=line_of(p,d,o)
            if g is None:continue
            L.append(dict(p=p,d=d,j=j,n=len(off),o=o,g=g,r=r,from_=root(p['a'] if d>0 else p['b']),to=root(p['b'] if d>0 else p['a']),na=p['a'] if d>0 else p['b'],nb=p['b'] if d>0 else p['a'],stop=None,stops=[]))
bodies={p['i']:body(p) for p in P}
def others(k,p):   # the street surface of the other arms of a junction
    return unary_union([bodies[q] for n in J[k] for q,_ in at[n] if q!=p['i']] or [Polygon()])
_oth={}
def mouth(l,end):
    """how far from the end of the lane the other streets begin"""
    p=l['p'];k=l['to'] if end else l['from_'];key=(k,p['i'])
    if key not in _oth:_oth[key]=others(k,p);shapely.prepare(_oth[key])
    U=_oth[key];g=l['g'];S=g.length;s=0.
    two=len([1 for n in J[k] for _ in at[n]])==2      # the same street goes on
    if two:return None
    last=0.
    while s<min(S,60):
        q=g.interpolate(S-s if end else s)
        if U.distance(q)<1.2:last=s
        elif s-last>4:break
        s+=.5
    return last+.6
bylane=collections.defaultdict(list)
for l in L:
    g=l['g'];S=g.length;l['m0'],l['m1']=mouth(l,0),mouth(l,1)
    ss=[q for q in stop_on(g,l['r']['lw']*.9+.6 if l['r']['lanes']>1 else l['r']['w']/2) if q[1]];l['st']=ss
    e=S-(l['m1'] if l['m1'] is not None else 0);cut=None
    for s,_,x,z,a,ln in ss:
        if S-s<46 and l['m1'] is not None and s>=S-max(46,l['m1']) and (cut is None or s>cut) and S-s>=.5:cut=s
    if cut is not None and cut>3:
        # the last line before the junction; one further back belongs to a crossing in the street
        e=cut-.35;l['stop']=cut
    l['e']=max(0,min(S,e));l['b']=min(S,l['m0'] if l['m0'] is not None else 0)
    l['stops']=[s for s,*_ in ss if l['b']+6<s<l['e']-6]
print('streets',len(roads),'of',len(R),'pieces',len(P),'inner',sum(bool(p['inner']) for p in P),'junctions',sum(1 for k in J if sum(len(at[n]) for n in J[k])>2),'lanes',len(L))
print('lanes with a stop line',sum(l['stop'] is not None for l in L),'with one on the way',sum(bool(l['stops']) for l in L),'too short',sum(l['e']-l['b']<2 for l in L))
pickle.dump(dict(L=[{k:v for k,v in l.items() if k not in('p','r')}|dict(pi=l['p']['i'],rid=l['r']['id'],name=l['r'].get('name'),rank=rank(l['r']),w=l['r']['w'],lw=l['r']['lw'],v=speed(l['r'])) for l in L]),open('D:/Projects/_shibuya/tmp/lanes_a.pkl','wb'))
if 'draw' in sys.argv:
    K=6;W=int((BX[2]-BX[0])*K);H=int((BX[3]-BX[1])*K);im=np.full((H,W,3),40,np.uint8);T=lambda c:np.round((np.asarray(c)-(BX[0],BX[1]))*K).astype(np.int32)
    for g in(car.geoms if hasattr(car,'geoms') else [car]):
        cv2.fillPoly(im,[T(g.exterior.coords)]+[T(q.coords) for q in g.interiors],(92,92,92))
    for x,z,a,l,w in PAINT:
        x,z,a,l,w=x/100,z/100,a/1000,l/100,w/100;u=D(a)*l/2;cv2.line(im,tuple(T(np.array((x,z))-u)),tuple(T(np.array((x,z))+u)),(225,225,225),max(1,int(w*K)))
    for l in L:
        if l['e']-l['b']<1:continue
        c=T(substring(l['g'],l['b'],l['e']).coords);cv2.polylines(im,[c],False,(90,200,255) if l['d']>0 else (255,170,80),2,cv2.LINE_AA)
        cv2.circle(im,tuple(int(v) for v in c[-1]),4,(60,60,255) if l['stop'] is not None else (60,255,60),-1);cv2.circle(im,tuple(int(v) for v in c[0]),3,(255,255,0),1)
    import os;os.makedirs('D:/Projects/_shibuya/shots/lanes',exist_ok=True);cv2.imwrite('D:/Projects/_shibuya/shots/lanes/a.png',im);print(im.shape)
