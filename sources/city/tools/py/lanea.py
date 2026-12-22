# lanea.py : the lanes the traffic drives on, first half: the lines.  laneb.py makes the ways through the junctions and writes dist/zone/lanes.json
# The same roads, lane counts and lane widths that painted the streets (paint_in.pkl), so that a car keeps between the painted lines.
#  * a lane = a line in its own direction of travel (traffic keeps left), from one junction to the next; it ends at the painted stop line where there is one
# python lanea.py [draw]      (the venv of D:/Projects/_tokyo: Shapely 2, OpenCV)
import pickle,json,math,collections,sys,time,os
import numpy as np,shapely,cv2
from shapely.geometry import LineString,Point,Polygon,MultiPoint
from shapely.ops import unary_union,substring
from shapely.strtree import STRtree
T0=time.time()
G='D:/Projects/_shibuya/pub55/dist/zone/'
R,car,solid,XW,fur,PLAY0=pickle.load(open('D:/Projects/_tokyo/layout/paint_in.pkl','rb'));Z=json.load(open(G+'zone.json',encoding='utf8'))
BX=Z['box'];shapely.prepare(car);tight=car.buffer(-.95);shapely.prepare(tight)
RK={'motorway':4,'trunk':4,'primary':4,'secondary':3,'tertiary':2,'unclassified':1,'residential':1,'living_street':1,'service':0}
rank=lambda r:RK.get(r['k'].replace('_link',''),0)
SPEED={4:50,3:40,2:40,1:30,0:20}
hyp=math.hypot;wrap=lambda a:math.atan2(math.sin(a),math.cos(a));head=lambda a,b:math.atan2(b[0]-a[0],a[1]-b[1])   # 0 north, clockwise
D=lambda a:np.array((math.sin(a),-math.cos(a)));RT=lambda a:np.array((math.cos(a),math.sin(a)))                    # ahead, to the right
def speed(r):
    try:v=int(r['t'].get('maxspeed'))
    except(TypeError,ValueError):v=SPEED[rank(r)]
    return min(v,50) if rank(r)>1 else min(v,30)
# ---- which streets: no service lanes, no shopping street that is closed to cars from the afternoon on, no two-way street of a single lane too narrow for two cars to pass
SHUT=lambda r:'motor_vehicle:conditional' in r['t'] or r['t'].get('access')=='no' or r['t'].get('vehicle')=='no'
def kept(r):return rank(r)>=1 and r['g'].length>1 and not SHUT(r) and r['w']>=3.3 and not(r['lanes']==1 and not r['ow'] and r['w']<5.4)
roads=[r for r in R if kept(r)]
def middle(r):   # number of lanes that run forward
    n=r['lanes']
    if r['ow']:return n
    if r.get('cl'):return r['cl']
    return n//2 if n%2==0 else n//2+1
def lanes(r,d):  # offsets to the right of the line of travel, from left to right
    if d<0 and r['ow']:return []
    n=r['lanes'];w=r['lw'] if n>1 else 3.5;t=n*w
    if n==1:return [0.] if r['ow'] else [-r['w']/4]
    o=[-t/2+(j+.5)*w for j in range(n)];m=middle(r)
    return o[:m] if d>0 else [-v for v in reversed(o[m:])]
# ---- pieces between the nodes where streets meet
arms=collections.Counter();pos={}
for r in roads:
    c=list(r['g'].coords)
    for i,nd in enumerate(r['nodes']):pos[nd]=c[i];arms[nd]+=(1 if i else 0)+(1 if i<len(c)-1 else 0)
P=[];at=collections.defaultdict(list)      # piece: road, nodes a and b, line.  at: node -> (piece, the way that leaves the node)
for r in roads:
    c=list(r['g'].coords);i0=0
    for i in range(1,len(c)):
        nd=r['nodes'][i]
        if i==len(c)-1 or arms[nd]>2:
            k=len(P);P.append(dict(r=r,a=r['nodes'][i0],b=nd,g=LineString(c[i0:i+1]),i=k));at[r['nodes'][i0]].append((k,1));at[nd].append((k,-1));i0=i
def body(p):return p['g'].buffer(p['r']['w']/2,cap_style='flat')
bodies=[body(p) for p in P]
# ---- chains: pieces that follow one another with the same lanes are one street
def joint(n):   # the two pieces at a node where nothing but the name changes
    if len(at[n])!=2 or at[n][0][0]==at[n][1][0]:return False
    (p,d),(q,e)=at[n];p,q=P[p]['r'],P[q]['r'];return len(lanes(p,-d))==len(lanes(q,e)) and len(lanes(q,-e))==len(lanes(p,d))
JOINT={n:joint(n) for n in at}
C=[];of={}
for k in range(len(P)):
    if k in of:continue
    q,d=k,1;seen={k}
    while True:      # back to where it begins
        n=P[q]['a'] if d>0 else P[q]['b']
        if not JOINT[n]:break
        o,e=next(t for t in at[n] if t[0]!=q)
        if o in seen:break
        seen.add(o);q,d=o,-e
    run=[(q,d)];of[q]=len(C)
    while True:
        n=P[q]['b'] if d>0 else P[q]['a']
        if not JOINT[n]:break
        o,e=next(t for t in at[n] if t[0]!=q)
        if o in of:break
        q,d=o,e;run.append((q,d));of[q]=len(C)
    a=P[run[0][0]];b=P[run[-1][0]]
    C.append(dict(i=len(C),run=run,a=a['a'] if run[0][1]>0 else a['b'],b=b['b'] if run[-1][1]>0 else b['a'],len=sum(P[q]['g'].length for q,_ in run)))
ends=collections.defaultdict(list)          # node -> (chain, the way that leaves the node)
for c in C:ends[c['a']].append((c['i'],1));ends[c['b']].append((c['i'],-1))
# ---- lines
def seglen(q):return np.hypot(*np.diff(q,axis=0).T)
def cum(q):return np.concatenate([[0],np.cumsum(seglen(q))])
def at_s(q,s,S=None):
    S=cum(q) if S is None else S;s=max(0,min(S[-1],s));i=min(len(q)-2,max(0,int(np.searchsorted(S,s,'right'))-1));f=(s-S[i])/max(1e-9,S[i+1]-S[i]);return q[i]+(q[i+1]-q[i])*f
def cut(q,a,b):
    S=cum(q);a=max(0,a);b=min(S[-1],b);m=[p for p,s in zip(q,S) if a+1e-6<s<b-1e-6];return np.array([at_s(q,a,S),*m,at_s(q,b,S)])
def way_at(q,s,S=None,w=1.5):
    S=cum(q) if S is None else S;return head(at_s(q,max(0,s-w),S),at_s(q,min(S[-1],s+w),S))
def even(q,step=1.):
    S=cum(q);n=max(1,int(round(S[-1]/step)));return np.array([at_s(q,S[-1]*i/n,S) for i in range(n+1)])
def smooth(q,sig=2.4,step=.8):
    """the bends rounded off, the ends kept"""
    q=even(q,step)
    if len(q)<5:return q
    st=float(np.mean(seglen(q)));w=min(len(q)-1,int(3*sig/st)+1);k=np.exp(-.5*(np.arange(-w,w+1)*st/sig)**2);k/=k.sum()
    pad=np.vstack([2*q[0]-q[1:w+1][::-1],q,2*q[-1]-q[-w-1:-1][::-1]]);o=np.stack([np.convolve(pad[:,i],k,'valid') for i in(0,1)],1);o[0]=q[0];o[-1]=q[-1];return o
def tightest(q):
    """the smallest radius on a line"""
    q=even(q,1.)
    if len(q)<5:return 999.
    q=q[::2] if len(q)>8 else q;d=np.diff(q,axis=0);h=np.unwrap(np.arctan2(d[:,1],d[:,0]));l=np.hypot(*d.T);k=np.abs(np.diff(h))/((l[1:]+l[:-1])/2);return float(1/max(1e-3,k.max()))
def hermite(p0,h0,p1,h1,k=1.):
    p0,p1=np.array(p0),np.array(p1);l=hyp(*(p1-p0));n=max(3,int(l/.7));t=np.linspace(0,1,n+1)[:,None];m0,m1=D(h0)*l*k,D(h1)*l*k
    return (2*t**3-3*t**2+1)*p0+(t**3-2*t**2+t)*m0+(-2*t**3+3*t**2)*p1+(t**3-t**2)*m1
def fillet(p0,h0,p1,h1,big=16.):
    """straight on, an arc that touches both lines, straight on.  None when the two lines do not meet in front of the car"""
    p0,p1=np.array(p0),np.array(p1);a,b=D(h0),D(h1);th=wrap(h1-h0);w=p1-p0;det=a[0]*b[1]-a[1]*b[0]
    if abs(det)<.12:return None
    t=(w[0]*b[1]-w[1]*b[0])/det;X=p0+a*t;u=float(np.dot(p1-X,b))
    if t<=.3 or u<=.3:return None
    k=math.tan(abs(th)/2);T=min(t,u,big*k);r=T/k;s=X-a*T;sg=1 if th>0 else -1;c=s+RT(h0)*r*sg;n=max(3,int(abs(th)*r/.7));arc=[c-RT(h0+th*i/n)*r*sg for i in range(n+1)]
    return np.array([p0,*arc,p1]) if hyp(*(s-p0))>.05 and hyp(*(p1-arc[-1]))>.05 else np.array([p0,*arc]) if hyp(*(s-p0))>.05 else np.array([*arc,p1]) if hyp(*(p1-arc[-1]))>.05 else np.array(arc)
def line_of(p,d,o):
    g=p['g'] if d>0 else LineString(list(p['g'].coords)[::-1])
    if abs(o)<.01:return np.array(g.coords)
    q=g.offset_curve(o,join_style='round',quad_segs=6)
    if q.is_empty:return None
    if q.geom_type!='LineString':q=max(q.geoms,key=lambda l:l.length)
    a=g.coords[0];b=g.interpolate(min(1,g.length));h=head(a,(b.x,b.y));want=np.array(a)+RT(h)*o;c=np.array(q.coords)
    return c[::-1] if hyp(*(c[0]-want))>hyp(*(c[-1]-want)) else c
def join(parts):
    o=parts[0]
    for q in parts[1:]:
        g=hyp(*(q[0]-o[-1]))
        if g<.2:o=np.vstack([o[:-1],(o[-1]+q[0])/2,q[1:]]);continue
        lo,lq=cum(o)[-1],cum(q)[-1];k=min(max(3,g*7),24);a,b=min(k,lo*.42),min(k,lq*.42);u,v=cut(o,0,lo-a),cut(q,b,lq);o=np.vstack([u,hermite(u[-1],way_at(u,cum(u)[-1]),v[0],way_at(v,0))[1:-1],v])
    return o
# ---- lanes: chain, direction, number from the left, line
L=[]
for c in C:
    for d in(1,-1):
        run=c['run'] if d>0 else [(q,-e) for q,e in c['run'][::-1]];n=len(lanes(P[run[0][0]]['r'],run[0][1]))
        for j in range(n):
            parts=[line_of(P[q],e,lanes(P[q]['r'],e)[j]) for q,e in run]
            if any(p is None for p in parts):continue
            raw=join(parts)
            for sig in(2.4,3.2,4.2,5.4):
                g=smooth(raw,sig)
                if tightest(g)>=6:break
            r0,r1=P[run[0][0]]['r'],P[run[-1][0]]['r']
            L.append(dict(i=len(L),c=c['i'],d=d,j=j,n=n,g=g,S=float(cum(g)[-1]),na=c['a'] if d>0 else c['b'],nb=c['b'] if d>0 else c['a'],r0=r0,r1=r1,e0=run[0][1],e1=run[-1][1],rank=max(rank(P[q]['r']) for q,_ in run),v=min(speed(P[q]['r']) for q,_ in run),lw=min((P[q]['r']['lw'] if P[q]['r']['lanes']>1 else P[q]['r']['w']/(1 if P[q]['r']['ow'] else 2)) for q,_ in run),name=next((P[q]['r'].get('name') for q,_ in run if P[q]['r'].get('name')),None)))
# ---- painted stop lines on each lane
PAINT=[q[:5] for q in Z['paint']];stops=[(x/100,z/100,a/1000,l/100) for x,z,a,l,w in PAINT if w==40]
bars=[(LineString([(x-math.sin(a)*(l/2+.35),z+math.cos(a)*(l/2+.35)),(x+math.sin(a)*(l/2+.35),z-math.cos(a)*(l/2+.35))]),a) for x,z,a,l in stops];BT=STRtree([b for b,_ in bars])
for l in L:
    g=LineString(l['g']);S=cum(l['g']);l['st']=[]
    for i in BT.query(g,predicate='intersects'):
        b,a=bars[i]
        for p in getattr(g.intersection(b),'geoms',[g.intersection(b)]):
            if p.geom_type!='Point':continue
            s=g.project(p);h=way_at(l['g'],s,S)
            if math.cos(a-(h+math.pi/2))>.7:l['st'].append(s)     # painted from the left kerb: its bearing is the driver's right hand
    l['st'].sort()
# ---- junctions: nodes joined by streets so short that nobody can wait on them
par={}
def root(n):
    while par.setdefault(n,n)!=n:n=par[n]
    return n
LC=collections.defaultdict(list)
for l in L:LC[l['c']].append(l)
free=lambda n:len(ends[n])<2                  # a street that ends, or leaves the map
_oth={}
def others(k,c):     # the street surface of the other arms of a junction
    u=[]
    for n in J[k]:
        for e,way in ends[n]:
            if e!=c:u.append(bodies[C[e]['run'][0 if way>0 else -1][0]])
    return unary_union(u or [Polygon()])
def mouth(l,end):
    """how far from the end of the lane the other streets begin"""
    n=l['nb' if end else 'na'];k=root(n);key=(k,l['c'])
    if len(ends[n])<2:return None
    if sum(1 for m in J[k] for _ in ends[m])==2:return .5      # the same street goes on with another number of lanes
    if key not in _oth:_oth[key]=others(k,l['c']);shapely.prepare(_oth[key])
    U=_oth[key];g=LineString(l['g']);S=g.length;s=last=0.
    while s<min(S,60):
        q=g.interpolate(S-s if end else s)
        if U.distance(q)<1.3:last=s
        elif s-last>4:break
        s+=.5
    return last+.6
def trim(l):
    S=l['S'];m0,m1=mouth(l,0),mouth(l,1);l['stop']=None;e=S-(m1 or 0);l['b']=min(S,m0 or 0)
    if m1 is not None:
        c=[s for s in l['st'] if s>=S-max(46,m1) and S-s>=.5 and s>3]
        if c:l['stop']=c[-1];e=c[-1]-.35
    l['e']=max(0,min(S,e));l['way']=[s for s in l['st'] if l['b']+6<s<l['e']-7]
inner=set()
for c in C:
    if c['a']!=c['b'] and not free(c['a']) and not free(c['b']) and c['len']<24:
        if c['len']>9 and any(l['st'] for l in LC[c['i']]):continue
        inner.add(c['i'])
for turn in range(6):
    par.clear();[root(n) for n in list(ends)]
    for i in inner:par[root(C[i]['a'])]=root(C[i]['b'])
    J=collections.defaultdict(list);_oth.clear()
    for n in list(ends):J[root(n)].append(n)
    for c in C:
        if c['i'] not in inner and root(c['a'])==root(c['b']) and c['len']<30:inner.add(c['i'])
    for l in L:trim(l)
    more={l['c'] for l in L if l['c'] not in inner and l['e']-l['b']<(2.5 if l['stop'] is not None else 9) and not free(l['na']) and not free(l['nb'])}
    if not more:break
    inner|=more;print('  joined to a junction:',[(round(C[i]['len']),*map(round,at_s(LC[i][0]['g'],1e9))) for i in more])
LIVE=[l for l in L if l['c'] not in inner and l['e']-l['b']>=2.4]
K=6
TT=lambda c:np.round((np.asarray(c)-(BX[0],BX[1]))*K).astype(np.int32)
def picture():
    W=int((BX[2]-BX[0])*K);H=int((BX[3]-BX[1])*K);im=np.full((H,W,3),40,np.uint8)
    for g in(car.geoms if hasattr(car,'geoms') else [car]):cv2.fillPoly(im,[TT(g.exterior.coords)]+[TT(q.coords) for q in g.interiors],(92,92,92))
    for x,z,a,l,w in PAINT:
        x,z,a,l,w=x/100,z/100,a/1000,l/100,w/100;u=D(a)*l/2;cv2.line(im,tuple(int(v) for v in TT(np.array((x,z))-u)),tuple(int(v) for v in TT(np.array((x,z))+u)),(225,225,225),max(1,int(w*K)))
    return im
if __name__=='__main__':
    print('streets',len(roads),'of',len(R),'| chains',len(C),'inner',len(inner),'| junctions',sum(1 for k in J if sum(1 for n in J[k] for e,_ in ends[n] if e not in inner)>2),'| lanes',len(LIVE),'of',len(L),'%.1f km'%(sum(l['e']-l['b'] for l in LIVE)/1000),'| %.1f s'%(time.time()-T0))
    print('lanes that end at a stop line',sum(l['stop'] is not None for l in LIVE),'| with a line on the way',sum(bool(l['way']) for l in LIVE),'| tightest bends',sorted((round(tightest(l['g']),1),*map(int,at_s(l['g'],l['S']/2))) for l in LIVE)[:8])
    off=[(round(LineString(cut(l['g'],l['b'],l['e'])).difference(tight).length,1),*map(round,at_s(l['g'],(l['b']+l['e'])/2)),l['name'],round(l['lw'],1)) for l in LIVE];off=sorted((o for o in off if o[0]>1),key=lambda o:-o[0]);print('lanes that leave the asphalt',len(off),off[:14])
    if 'draw' in sys.argv:
        im=picture()
        for l in LIVE:
            c=TT(cut(l['g'],l['b'],l['e']));cv2.polylines(im,[c],False,(90,200,255) if l['d']>0 else (255,170,80),2,cv2.LINE_AA)
            cv2.circle(im,tuple(int(v) for v in c[-1]),4,(60,60,255) if l['stop'] is not None else (60,255,60),-1);cv2.circle(im,tuple(int(v) for v in c[0]),3,(255,255,0),1)
            for s in l['way']:cv2.circle(im,tuple(int(v) for v in TT(at_s(l['g'],s))),5,(255,60,255),-1)
        os.makedirs('D:/Projects/_shibuya/shots/lanes',exist_ok=True);cv2.imwrite('D:/Projects/_shibuya/shots/lanes/a.png',im);print(im.shape,'%.1f s'%(time.time()-T0))
