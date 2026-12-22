# lanec.py : the ways through the junctions, who gives way, the signals -> lanes.json (lanea.py makes the lines)
#  * a link = the curve from the end of a lane through a junction to the start of another one: straight on, left, right; lawful by the one-way arrows and the map's turn tags
#  * links whose cars would touch know of each other, with the stretch of each where they do, and which of the two gives way
#  * signals: every painted head belongs to one junction and one of its phases
# python lanec.py [draw] [out.json]
from lanea import *
from shapely.geometry import box as rect
from scipy import ndimage
say=lambda *a:print(*a)
T1=time.time()
# ---- how far the kerb is, as a picture: 4 points to the metre
RX,RZ=BX[0]-160,BX[1]-160;RW,RH=int((BX[2]-BX[0]+320)*4),int((BX[3]-BX[1]+320)*4);_m=np.zeros((RH,RW),np.uint8)
_t=lambda c:np.round((np.asarray(c)-(RX,RZ))*4*16).astype(np.int32)
for g in(car.geoms if hasattr(car,'geoms') else [car]):cv2.fillPoly(_m,[_t(g.exterior.coords)]+[_t(q.coords) for q in g.interiors],1,shift=4)
KERB=cv2.distanceTransform(_m,cv2.DIST_L2,5)/4
def kerb(q):
    i=np.clip(np.round((q-(RX,RZ))*4).astype(int),0,(RW-1,RH-1));return KERB[i[:,1],i[:,0]]
def outside(q,need=.95):
    q=even(q,.5);return float((kerb(q)<need).sum()*.5)
# ---- the map ends at its barriers: a street is cut 9 m before them; what is closed in the middle of the town is not driven
shut=[(LineString([(x-math.cos(a)*(w/2+1),z-math.sin(a)*(w/2+1)),(x+math.cos(a)*(w/2+1),z+math.sin(a)*(w/2+1))]),kind) for x,z,a,w,kind,_ in Z['closures']]
MID=rect(BX[0]+9,BX[1]+9,BX[2]-9,BX[3]-9);rim=lambda p:min(p[0]-BX[0],BX[2]-p[0],p[1]-BX[1],BX[3]-p[1])
for l in LIVE:
    g=LineString(l['g']);l['edge0']=l['edge1']=0;s_=np.arange(0,l['S'],1.);ins=[s for s in s_ if MID.contains(Point(at_s(l['g'],s)))]
    if not ins:l['gone']=1;continue
    b,e=l['b'],l['e']
    if min(ins)>b+1:b=min(ins);l['edge0']=1
    if max(ins)<e-3:e=max(ins);l['edge1']=1
    for q,kind in shut:
        if g.distance(q)>.3:continue
        s=g.project(g.intersection(q).centroid if g.intersects(q) else q.centroid)
        if s<b-1 or s>e+1:continue
        if kind!='edge':l['gone']=1
        elif s-b<e-s:b=max(b,s+9);l['edge0']=1
        else:e=min(e,s-9);l['edge1']=1
    l['b'],l['e']=b,e
    if l['edge1']:l['stop']=None
    if e-b<2.4:l['gone']=1
LIVE=[l for l in LIVE if not l.get('gone')]
# ---- a stop line on the short street inside a junction: the lane that leads there goes on to it
byend=collections.defaultdict(list)
for l in LIVE:
    if not free(l['nb']) and not l['edge1']:byend[(l['nb'],l['c'],l['d'])].append(l)
for (n,c,d),ls in byend.items():
    if any(l['stop'] is not None for l in ls):continue
    ls.sort(key=lambda l:l['j']);h=way_at(ls[0]['g'],ls[0]['S'],None,4.)
    for e,way in ends[n]:
        if e not in inner:continue
        q=sorted((m for m in LC[e] if m['na']==n and m['st']),key=lambda m:m['j'])
        if len(q)!=len(ls) or abs(wrap(way_at(q[0]['g'],0,None,4.)-h))>.7:continue
        for l,m in zip(ls,q):
            g=smooth(join([l['g'],m['g']]),2.4);s=float(cum(g)[-1])-(m['S']-m['st'][-1]);l.update(g=g,S=float(cum(g)[-1]),e=s-.35,stop=s,nb=m['nb'])
        say('  goes on to its stop line:',ls[0]['name'],[round(v) for v in at_s(ls[0]['g'],ls[0]['e'])]);break
# ---- junction by junction
into=collections.defaultdict(lambda:collections.defaultdict(list));outof=collections.defaultdict(lambda:collections.defaultdict(list))   # junction -> (chain, way) -> lanes from the left
for l in LIVE:
    if not free(l['nb']) and not l['edge1']:into[root(l['nb'])][(l['c'],l['d'])].append(l)
    if not free(l['na']) and not l['edge0']:outof[root(l['na'])][(l['c'],l['d'])].append(l)
for t in(into,outof):
    for k in t:
        for ls in t[k].values():ls.sort(key=lambda l:l['j'])
def through(a,b):
    """from node a to node b over the short streets inside a junction: the list of (chain, way)"""
    Q=[(a,[])];seen={a}
    while Q:
        n,w=Q.pop(0)
        if n==b:return w
        for e,way in ends[n]:
            if e not in inner:continue
            c=C[e];q,d=c['run'][0] if way>0 else c['run'][-1]
            if not lanes(P[q]['r'],d if way>0 else -d):continue
            m=c['b'] if way>0 else c['a']
            if m not in seen:seen.add(m);Q.append((m,w+[(e,way)]))
    return None
ANG={'sharp_left':-2.2,'left':-1.57,'slight_left':-.5,'through':0.,'slight_right':.5,'right':1.57,'sharp_right':2.2}
def tags(l):
    """what the map says each lane of this approach is for: bearings"""
    r=l['r1'];t=r['t'];v=t.get('turn:lanes') if r['ow'] else t.get('turn:lanes:forward' if l['e1']>0 else 'turn:lanes:backward')
    if not v:return None
    v=[[ANG[x] for x in q.split(';') if x in ANG] for q in v.split('|')];return v if len(v)==l['n'] and all(v) else None
def bent(q):   # smallest radius of a line whose points lie evenly
    d=np.diff(q,axis=0);h=np.unwrap(np.arctan2(d[:,1],d[:,0]));l=np.hypot(*d.T);return float(1/max(1e-3,(np.abs(np.diff(h))/((l[1:]+l[:-1])/2+1e-6)).max())) if len(d)>1 else 999.
def foes(k,key):
    """where cars of the other approaches wait"""
    q=[at_s(l['g'],l['e']-d) for o,ls in into[k].items() if o!=key for l in ls for d in range(0,int(min(8,l['e']-l['b'])))];return np.array(q) if q else None
_foe={}
def curve(l,m,y,x,th,via,two):
    """from y m before the end of lane l to the point x m into lane m: the best of some shapes"""
    p0=at_s(l['g'],l['e']-y);h0=way_at(l['g'],l['e']-y,None,1.6);p1=at_s(m['g'],m['b']+x);h1=way_at(m['g'],m['b']+x,None,1.6);t=wrap(h1-h0);T=[]
    if abs(t)>.35 and not two:
        for big in((6.5,8.,10.,13.,17.) if t<0 else(9.,12.,15.,19.)):
            q=fillet(p0,h0,p1,h1,big)
            if q is not None:T.append((q,None))
    elif abs(t)>.05:
        for big in(22.,45.,90.,200.):
            q=fillet(p0,h0,p1,h1,big)
            if q is not None:T.append((q,None))
    for k in((.3,.45,.7,1.) if abs(t)<.35 else(.9,1.15)):q=hermite(p0,h0,p1,h1,k);T.append((q,bent(q)))
    if via:
        mid=[]
        for e,way in via:
            c=C[e];run=c['run'] if way>0 else [(q,-x_) for q,x_ in c['run'][::-1]];ps=[]
            for q,x_ in run:o=lanes(P[q]['r'],x_);ps.append(line_of(P[q],x_,o[0 if th<-.4 else len(o)-1 if th>.4 else min(len(o)-1,l['j'])]))
            mid.append(join(ps))
        g=np.vstack([p0[None],*[cut(q,min(5,cum(q)[-1]*.35),cum(q)[-1]-min(5,cum(q)[-1]*.35)) for q in mid],p1[None]]);q=smooth(g,3.2,.7);T.append((q,bent(q)))
    best=None
    for q,r in T:
        S=float(cum(q)[-1])
        if r is None:r=bent(even(q,1.4)) if S>4 else 99.
        dq=np.diff(even(q,1.),axis=0);tv=float(np.abs(np.diff(np.unwrap(np.arctan2(dq[:,1],dq[:,0])))).sum()) if len(dq)>1 else 0   # how much it winds beyond what it has to turn
        o=outside(q);c=12*max(0,o-.4)+5*max(0,6.3-r)**1.5+.55*(S-x-y)-.12*min(r,14)+9*max(0,tv-abs(t))+(.6*max(0,18-r) if abs(t)<.5 else 0)
        F=_foe.setdefault((l['c'],l['d']),foes(root(l['nb']),(l['c'],l['d'])))
        if F is not None:e_=even(q,1.);c+=16*max(0,2.45-float(np.sqrt(((e_[:,None]-F[None])**2).sum(2)).min()))
        if best is None or c<best[0]:best=(c,q,o,r,S)
    return best
def lat(p,o,h):return float(np.dot(p-o,RT(h)))
WANT=[]          # (in lane, out lane, kind, turn, short streets, joint)
for k in list(into):
    I,O=into[k],outof.get(k,{});two=sum(1 for n in J[k] for e,_ in ends[n] if e not in inner)==2;STR=collections.defaultdict(list)
    for (c,d),ls in I.items():
        l0=ls[len(ls)//2];h=way_at(l0['g'],l0['e'],None,4.);n=len(ls);arm=[]
        for key,ms in O.items():
            if key[0]==c and C[c]['a']!=C[c]['b']:continue
            via=through(ls[0]['nb'],ms[0]['na'])
            if via is None:continue
            m0=ms[len(ms)//2];h2=way_at(m0['g'],m0['b'],None,4.);th=wrap(h2-h)
            far_=wrap(way_at(m0['g'],min(m0['e'],m0['b']+14),None,4.)-way_at(l0['g'],max(l0['b'],l0['e']-14),None,4.))
            if (abs(th)>2.65 or abs(far_)>2.3) and not two:continue            # no turning back
            arm.append(dict(key=key,ms=ms,th=th,via=via,rank=ms[0]['rank'],same=ms[0]['name']==ls[-1]['name'] and ms[0]['name'] is not None))
        if not arm:continue
        arm.sort(key=lambda a:a['th']);S=[a for a in arm if abs(a['th'])<.85];s=min(S,key=lambda a:abs(a['th'])-.25*a['same']-.12*(a['rank']>=ls[0]['rank']),default=None)
        for a in arm:a['t']='s' if a is s else 'l' if a['th']<(s['th'] if s else 0) else 'r'
        lf=[a for a in arm if a['t']=='l'];rt=[a for a in arm if a['t']=='r'];use=[[] for _ in ls]
        tg=None if two else tags(ls[0])
        if tg:        # the map says it lane by lane
            tok=sorted({x for w in tg for x in w});pick={}
            if len(tok)==len(arm):pick=dict(zip(tok,arm))
            else:
                for x in tok:pick[x]=min(arm,key=lambda a:abs(a['th']-x))
            for j,w in enumerate(tg):
                for x in w:
                    if pick[x] not in use[j]:use[j].append(pick[x])
        elif n==1:use[0]=list(arm)
        elif s:
            m=len(s['ms']);lo,hi=0,n
            while hi-lo>m and(lf or rt):
                if rt and(n-hi<=lo or not lf):hi-=1
                else:lo+=1
                if hi-lo<=1:break
            for j in range(lo,hi):use[j].append(s)
            for a in lf:[use[j].append(a) for j in range(max(1,lo)) if len(a['ms'])>j or j==0]
            for a in rt:[use[j].append(a) for j in range(min(n-1,hi),n) if len(a['ms'])>n-1-j or j==n-1]
        else:
            x=n if not rt else 0 if not lf else min(n-1,max(1,round(n*len(lf[-1]['ms'])/(len(lf[-1]['ms'])+len(rt[0]['ms'])))))
            for a in lf:[use[j].append(a) for j in range(x)]
            for a in rt:[use[j].append(a) for j in range(x,n)]
        for j in range(n):
            if not use[j]:use[j].append(s or min(arm,key=lambda a:abs(a['th'])))
        for a in arm:
            js=[j for j in range(n) if a in use[j]];m=len(a['ms'])
            for z,j in enumerate(js):
                if a['t']=='s':STR[a['key']].append((ls[j],a))
                else:
                    i=min(z,m-1) if a['t']=='l' else max(0,m-len(js)+z);WANT.append((ls[j],a['ms'][i],a['t'],a['th'],a['via'],two))
    # straight on: all lanes that go into one street, side by side, in their order
    for key,q in STR.items():
        ms=O[key];m0=ms[len(ms)//2];o=at_s(m0['g'],m0['b']);h=way_at(m0['g'],m0['b'],None,4.);v=[lat(at_s(m['g'],m['b']),o,h) for m in ms]
        # where a lane would come out if it ran on along the way the whole approach is shifted
        q=sorted(q,key=lambda t:(lat(at_s(t[0]['g'],t[0]['e']),o,h)));u=[lat(at_s(t[0]['g'],t[0]['e']),o,h) for t in q];groups={(t[0]['c'],t[0]['d']) for t in q}
        if len(groups)==1 and not two:sh=(sum(v)/len(v))-(sum(u)/len(u)) if abs(len(u)-len(v))<1 else 0;u=[a+sh for a in u]
        N,M=len(q),len(ms);strict=N<=M;INF=1e9;B=[[INF]*M for _ in range(N)];F=[[0]*M for _ in range(N)]
        for a in range(N):
            for b in range(M):
                cst=abs(u[a]-v[b])**1.3;pr=[(B[a-1][z],z) for z in range(b if strict else b+1)] if a else [(0,-1)]
                if pr:w=min(pr);B[a][b]=cst+w[0];F[a][b]=w[1]
        b=min(range(M),key=lambda b:B[N-1][b]);got=[0]*N
        for a in range(N-1,-1,-1):got[a]=b;b=F[a][b]
        for a,(l,ar) in enumerate(q):WANT.append((l,ms[got[a]],'s',ar['th'],ar['via'],two))
        # a lane that nobody comes into is fed by its neighbour
        fed={got[a] for a in range(N)}|{ms.index(w[1]) for w in WANT if w[1] in ms and w[2]!='s'}
        for b in range(M):
            if b not in fed:
                a=min(range(N),key=lambda a:abs(got[a]-b));WANT.append((q[a][0],ms[b],'s',q[a][1]['th'],q[a][1]['via'],two))
LK=[]
for l,m,t,th,via,two in WANT:
    room=max(0,(m['e']-m['b'])*.45);back=0 if l['stop'] is not None else min(4.,(l['e']-l['b'])*.3);best=None
    if two:X=[4.,8.,12.,16.,20.,24.,30.]
    elif t=='s' and abs(th)<.35:X=[0.,3.,7.]
    else:X=[0.,2.,4.,6.,8.,10.,12.,14.,16.]
    for y in((0.,) if back<1 or t=='s' or two else(0.,back/2,back)):
        for x in X:
            x=min(x,room);b=curve(l,m,y,x,th,via,two);side=abs(lat(at_s(m['g'],m['b']+x),at_s(l['g'],l['e']),way_at(l['g'],l['e'],None,4.))) if two or t=='s' else 0
            cost=b[0]+.12*x+(1.2*max(0,side*(6 if two else 3)-b[4]) if side else 0)
            if best is None or cost<best[0]-1e-6:best=(cost,y,x,*b[1:])
            if x>=room:break
    LK.append(dict(i=len(LK),k=root(l['nb']),a=l,b=m,t=t,fr=l['e']-best[1],to=m['b']+best[2],q=best[3],out=best[4],r=best[5],S=best[6],th=th,two=two))
# every link out of a lane begins at the same place, every link into a lane ends at the same place
last={};first={}
for x in LK:i=x['a']['i'];last[i]=min(last.get(i,1e9),x['fr']);i=x['b']['i'];first[i]=max(first.get(i,0),x['to'])
for x in LK:
    l,m=x['a'],x['b'];q=smooth(x['q'],1.,.6);parts=[]
    if x['fr']-last[l['i']]>.05:parts.append(cut(l['g'],last[l['i']],x['fr'])[:-1])
    parts.append(q)
    if first[m['i']]-x['to']>.05:parts.append(cut(m['g'],x['to'],first[m['i']])[1:])
    x['q']=np.vstack(parts);x['S']=float(cum(x['q'])[-1]);x['r']=tightest(x['q']);x['out']=outside(x['q'],.9)
for l in LIVE:
    if l['i'] in first:l['b']=first[l['i']]
    if l['i'] in last:l['e']=last[l['i']]
# ---- a street that comes from a junction at the rim of the map comes from outside
hasin={x['b']['i'] for x in LK};hasout={x['a']['i'] for x in LK}
for l in LIVE:
    if l['i'] not in hasin and rim(at_s(l['g'],l['b']))<48:l['edge0']=1
    if l['i'] not in hasout and rim(at_s(l['g'],l['e']))<48:l['edge1']=1;l['stop']=None
LK=[x for x in LK if x['r']>=2.6 or x['t']=='s' and x['two']]
# ---- prune: a lane without a way in or out, unless the map ends there
alive={l['i'] for l in LIVE if l['e']-l['b']>1.5};gone=0
while True:
    outs=collections.Counter(x['a']['i'] for x in LK if x['b']['i'] in alive);ins=collections.Counter(x['b']['i'] for x in LK if x['a']['i'] in alive)
    bad={i for i in alive if not((outs[i] or L[i]['edge1']) and (ins[i] or L[i]['edge0']))}
    if not bad:break
    alive-=bad;gone+=len(bad)
LV=[l for l in LIVE if l['i'] in alive];LK=[x for x in LK if x['a']['i'] in alive and x['b']['i'] in alive]
for i,x in enumerate(LK):x['i']=i
if __name__=='__main__':
    say('lanes',len(LV),'taken out',gone,'| links',len(LK),dict(collections.Counter(x['t'] for x in LK)),'| exits',sum(l['edge1'] for l in LV),'entries',sum(l['edge0'] for l in LV),'| %.1f km'%(sum(l['e']-l['b'] for l in LV)/1000),'| %.1f s'%(time.time()-T0))
    bad=sorted(LK,key=lambda x:-x['out'])[:14];say('links off the asphalt (m)',[(round(x['out'],1),x['t'],*map(round,x['q'][len(x['q'])//2])) for x in bad if x['out']>.3])
    bad=sorted(LK,key=lambda x:x['r'])[:16];say('tightest links',[(round(x['r'],1),x['t'],*map(round,x['q'][len(x['q'])//2])) for x in bad],'under 5 m:',sum(x['r']<5 for x in LK))
    say('shortest lanes',[(round(l['e']-l['b'],1),*map(round,at_s(l['g'],l['e']))) for l in sorted(LV,key=lambda l:l['e']-l['b'])[:12]])
    pickle.dump(dict(LV=LV,LK=LK,J=dict(J)),open('D:/Projects/_shibuya/tmp/lanes_b.pkl','wb'))
    if 'draw' in sys.argv:
        im=picture();COL={'s':(255,255,255),'l':(120,255,120),'r':(255,120,255)}
        for l in LV:
            c=TT(cut(l['g'],l['b'],l['e']));cv2.polylines(im,[c],False,(90,200,255) if l['d']>0 else (255,170,80),2,cv2.LINE_AA)
            cv2.circle(im,tuple(int(v) for v in c[-1]),4,(60,60,255) if l['stop'] is not None else (60,255,60),-1);cv2.circle(im,tuple(int(v) for v in c[0]),3,(255,255,0),1)
            for s in l['way']:cv2.circle(im,tuple(int(v) for v in TT(at_s(l['g'],s))),5,(255,60,255),-1)
        for x in LK:cv2.polylines(im,[TT(x['q'])],False,COL[x['t']],1,cv2.LINE_AA)
        for x,z,a in Z['props']['signal']:
            p=np.array((x,z));f=a-math.pi/2;cv2.circle(im,tuple(int(v) for v in TT(p)),4,(0,165,255),-1);cv2.arrowedLine(im,tuple(int(v) for v in TT(p)),tuple(int(v) for v in TT(p+D(f)*4)),(0,165,255),1,cv2.LINE_AA)
        cv2.imwrite('D:/Projects/_shibuya/shots/lanes/b.png',im);say('drawn %.1f s'%(time.time()-T0))
