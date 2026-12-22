# laneb.py : the ways through the junctions, who gives way, the signals -> dist/zone/lanes.json (lanea.py makes the lines)
#  * a link = the curve from the end of a lane through a junction to the start of another one: straight on, left, right; lawful by the one-way arrows
#  * links whose cars would touch know of each other, with the stretch of each where they do, and which of the two gives way
#  * signals: every painted head belongs to one junction and one of its phases
# python laneb.py [draw] [write out.json]
from lanea import *
from shapely.geometry import box as rect
say=lambda *a:print(*a)
# ---- the map ends at its barriers: a street is cut 9 m before them, on either side
shut=[(LineString([(x-math.cos(a)*(w/2+1),z-math.sin(a)*(w/2+1)),(x+math.cos(a)*(w/2+1),z+math.sin(a)*(w/2+1))]),kind) for x,z,a,w,kind,_ in Z['closures']]
MID=rect(BX[0]+9,BX[1]+9,BX[2]-9,BX[3]-9)
for l in LIVE:
    g=LineString(l['g']);cuts=[]
    for q,kind in shut:
        if g.distance(q)<.3:cuts.append((g.project(g.intersection(q)) if g.intersects(q) else g.project(q.centroid),kind))
    for s in np.arange(0,l['S'],2.):      # the frame of the map as well
        p=at_s(l['g'],s);l.setdefault('ins',[]).append((s,MID.contains(Point(p))))
    ins=[s for s,i in l['ins'] if i]
    if not ins:l['gone']=1;continue
    b,e=l['b'],l['e'];l['edge0']=l['edge1']=0
    if min(ins)>b+1:b=min(ins);l['edge0']=1
    if max(ins)<e-3:e=max(ins);l['edge1']=1
    for s,kind in cuts:
        if s<b-1 or s>e+1:continue
        if kind=='edge':
            if s-b<e-s:b=max(b,s+9);l['edge0']=1
            else:e=min(e,s-9);l['edge1']=1
        else:l['shut']=1;l['gone']=1       # closed in the middle of the town: nobody drives there
    if free(l['nb']) and not l['edge1']:l['dead1']=1
    if free(l['na']) and not l['edge0']:l['dead0']=1
    l['b'],l['e']=b,e
    if l['edge1']:l['stop']=None
    if e-b<2.4:l['gone']=1
LIVE=[l for l in LIVE if not l.get('gone')]
# ---- junction by junction
into=collections.defaultdict(lambda:collections.defaultdict(list));outof=collections.defaultdict(lambda:collections.defaultdict(list))   # junction -> (chain, way) -> lanes from the left
for l in LIVE:
    if not free(l['nb']) and not l['edge1']:into[root(l['nb'])][(l['c'],l['d'])].append(l)
    if not free(l['na']) and not l['edge0']:outof[root(l['na'])][(l['c'],l['d'])].append(l)
def through(a,b):
    """from node a to node b over the short streets inside a junction: the list of (chain, way)"""
    Q=[(a,[])];seen={a}
    while Q:
        n,w=Q.pop(0)
        if n==b:return w
        for e,way in ends[n]:
            if e not in inner:continue
            c=C[e];q,d=(c['run'][0] if way>0 else c['run'][-1]);
            if way<0:d=-d
            if not lanes(P[q]['r'],d):continue
            m=c['b'] if way>0 else c['a']
            if m not in seen:seen.add(m);Q.append((m,w+[(e,way)]))
    return None
TURN={'left':'l','sharp_left':'l','slight_left':'l','through':'s','right':'r','sharp_right':'r','slight_right':'r','reverse':'','none':'','':'' }
def tags(l):
    """what the map says each lane of this approach is for"""
    r=l['r1'];d=l['e1'];t=r['t'];v=t.get('turn:lanes') if r['ow'] else t.get('turn:lanes:forward' if d>0 else 'turn:lanes:backward')
    if not v:return None
    v=[q.split(';') for q in v.split('|')];return v if len(v)==l['n'] else None
def outside(q):return LineString(q).difference(tight).length
def curve(l,m,s,th,via):
    """from the end of lane l to the point s of lane m"""
    p0=at_s(l['g'],l['e']);h0=way_at(l['g'],l['e'],None,2.);p1=at_s(m['g'],s);h1=way_at(m['g'],s,None,2.);th=wrap(h1-h0);T=[]
    if abs(th)<.5:T.append(hermite(p0,h0,p1,h1,1.))
    else:
        for big in((8.,11.,15.) if th<0 else(14.,18.,11.)):
            q=fillet(p0,h0,p1,h1,big)
            if q is not None:T.append(q)
        T.append(hermite(p0,h0,p1,h1,1.15))
    if via:
        mid=[]
        for e,way in via:
            c=C[e];run=c['run'] if way>0 else [(q,-x) for q,x in c['run'][::-1]];o=lanes(P[run[0][0]]['r'],run[0][1]);j=0 if th<-.4 else len(o)-1 if th>.4 else min(len(o)-1,l['j']);ps=[line_of(P[q],x,lanes(P[q]['r'],x)[min(j,len(lanes(P[q]['r'],x))-1)]) for q,x in run];mid.append(join(ps))
        g=np.vstack([p0[None],*[cut(q,min(4,cum(q)[-1]*.3),cum(q)[-1]-min(4,cum(q)[-1]*.3)) for q in mid],p1[None]])
        for sg in(2.5,4.):T.append(smooth(g,sg))
    best=None
    for q in T:
        q=smooth(q,1.1,.7);o=outside(q);r=tightest(q);S=float(cum(q)[-1]);c=9*max(0,o-.15)+4*max(0,6.4-r)**1.4+.12*S
        if best is None or c<best[0]:best=(c,q,o,r,S,th)
    return best
LK=[]
for k in list(into):
    I,O=into[k],outof.get(k,{});two=sum(1 for n in J[k] for e,_ in ends[n] if e not in inner)==2
    for (c,d),ls in I.items():
        ls.sort(key=lambda l:l['j']);l0=ls[len(ls)//2];h=way_at(l0['g'],l0['e'],None,4.);arm=[]
        for (c2,d2),ms in O.items():
            if c2==c and not(C[c]['a']==C[c]['b']):continue
            via=through(ls[0]['nb'],ms[0]['na'])
            if via is None:continue
            ms.sort(key=lambda l:l['j']);h2=way_at(ms[len(ms)//2]['g'],ms[len(ms)//2]['b'],None,4.);p,q=at_s(l0['g'],l0['e']),at_s(ms[len(ms)//2]['g'],ms[len(ms)//2]['b']);th=wrap(h2-h);across=float(np.dot(q-p,RT(h)));ahead=float(np.dot(q-p,D(h)))
            if abs(th)>2.65 and not two:continue            # no turning back
            arm.append(dict(ms=ms,th=th,via=via,across=across,ahead=ahead,rank=ms[0]['rank'],same=ms[0]['name']==ls[-1]['name'] and ms[0]['name'] is not None))
        if not arm:continue
        # which of them is straight on: little turn; the same street and the same size count
        S=[a for a in arm if abs(a['th'])<.8];s=min(S,key=lambda a:abs(a['th'])-.25*a['same']-.1*(a['rank']>=ls[0]['rank'])+.12*len([1 for b in arm if b is not a and abs(b['th'])<abs(a['th'])-.3]),default=None)
        for a in arm:a['t']='s' if a is s else 'l' if a['th']<(s['th'] if s else 0) else 'r'
        arm.sort(key=lambda a:a['th']);n=len(ls);A={'l':[a for a in arm if a['t']=='l'],'r':[a for a in arm if a['t']=='r'],'s':[a for a in arm if a['t']=='s']};use=[[] for _ in ls]      # per lane: (arm, number of its lane there)
        tg=tags(ls[0]) if not two else None
        def give(j,a,i):
            i=max(0,min(len(a['ms'])-1,i))
            if (a,i) not in use[j]:use[j].append((a,i))
        if n==1:
            for a in arm:
                m=len(a['ms'])
                if a['t']=='l':give(0,a,0)
                elif a['t']=='r':give(0,a,m-1)
                else:[give(0,a,i) for i in range(m)]
        elif tg:
            for j,w in enumerate(tg):
                for x in w:
                    u=TURN.get(x,'')
                    if not u:continue
                    c_=A[u] or (A['s'] if x.startswith('slight') else [])
                    if x.startswith('slight') and A['s'] and not A[u]:c_=A['s']
                    for a in c_:give(j,a,j if u!='r' else len(a['ms'])-(n-j))
            for j in range(n):
                if not use[j]:a=min(arm,key=lambda a:abs(a['th']));give(j,a,j-(n-len(a['ms'])) if j>=len(a['ms']) else j)
        elif A['s']:
            a=A['s'][0];m=len(a['ms']);lo,hi=0,n
            while hi-lo>m:
                if A['r'] and (n-hi)<=lo:hi-=1
                elif A['l']:lo+=1
                elif A['r']:hi-=1
                else:break
            if hi-lo>m:   # fewer lanes ahead and nobody turns off: the last ones join
                off_=[at_s(q['g'],q['b']) for q in a['ms']]
                for j in range(n):
                    p=at_s(ls[j]['g'],ls[j]['e']);give(j,a,min(range(m),key=lambda i:abs(float(np.dot(off_[i]-p,RT(h))))))
            else:
                side=0
                if hi-lo<m:      # more lanes ahead: find the shift that fits best
                    w=[(sum(abs(float(np.dot(at_s(a['ms'][i+z]['g'],a['ms'][i+z]['b'])-at_s(ls[lo+i]['g'],ls[lo+i]['e']),RT(h)))) for i in range(hi-lo)),z) for z in range(m-(hi-lo)+1)];side=min(w)[1]
                for i in range(hi-lo):give(lo+i,a,i+side)
                for i in range(side):give(lo,a,i)
                for i in range(hi-lo+side,m):give(hi-1,a,i)
            for q in A['l']:
                for j in range(max(1,lo)):give(j,q,j)
            for q in A['r']:
                for j in range(min(n-1,hi),n):give(j,q,len(q['ms'])-(n-j))
        else:
            x=n if not A['r'] else 0 if not A['l'] else max(1,round(n*len(A['l'][0]['ms'])/(len(A['l'][0]['ms'])+len(A['r'][0]['ms']))));x=min(x,n-1) if A['r'] and A['l'] else x
            for q in A['l']:
                for j in range(x):give(j,q,j)
            for q in A['r']:
                for j in range(x,n):give(j,q,len(q['ms'])-(n-j))
        for j,l in enumerate(ls):
            for a,i in use[j]:
                m=a['ms'][i];room=max(0,(m['e']-m['b'])*.45);best=None
                for x in ([1.,4.,8.,12.,16.,20.,24.] if two else [0.,1.5,3.,4.5,6.,8.,10.,12.,14.]):
                    if x>room and best is not None:break
                    b=curve(l,m,m['b']+min(x,room),a['th'],a['via'])
                    side=abs(float(np.dot(at_s(m['g'],m['b']+min(x,room))-at_s(l['g'],l['e']),RT(h)))) if two else 0
                    cost=b[0]+.35*x+(6*max(0,side*7-b[4]) if two else 0)
                    if best is None or cost<best[0]-1e-6:best=(cost,min(x,room),*b[1:])
                LK.append(dict(i=len(LK),k=k,a=l,b=m,t=a['t'],to=m['b']+best[1],q=best[2],out=best[3],r=best[4],S=best[5],th=best[6],two=two))
# every link into a lane ends at the same place
first=collections.defaultdict(float)
for x in LK:first[x['b']['i']]=max(first[x['b']['i']],x['to'])
for x in LK:
    m=x['b'];s=first[m['i']]
    if s-x['to']>.05:x['q']=np.vstack([x['q'][:-1],cut(m['g'],x['to'],s)]);x['S']=float(cum(x['q'])[-1])
    x['to']=s
for l in LIVE:
    if l['i'] in first:l['b']=first[l['i']]
# ---- prune: a lane without a way in or out, unless the map or the street ends there
alive={l['i'] for l in LIVE};gone=0
while True:
    outs=collections.Counter(x['a']['i'] for x in LK if x['b']['i'] in alive);ins=collections.Counter(x['b']['i'] for x in LK if x['a']['i'] in alive)
    bad={l['i'] for l in LIVE if l['i'] in alive and not((outs[l['i']] or l['edge1']) and (ins[l['i']] or l['edge0']))}
    if not bad:break
    alive-=bad;gone+=len(bad)
LV=[l for l in LIVE if l['i'] in alive];LK=[x for x in LK if x['a']['i'] in alive and x['b']['i'] in alive]
for i,x in enumerate(LK):x['i']=i
say('lanes',len(LV),'taken out',gone,'| links',len(LK),dict(collections.Counter(x['t'] for x in LK)),'| exits',sum(l['edge1'] for l in LV),'entries',sum(l['edge0'] for l in LV),'| %.1f km'%(sum(l['e']-l['b'] for l in LV)/1000),'| %.1f s'%(time.time()-T0))
for l in LIVE:
    if l['i'] not in alive and l['e']-l['b']>60:say('   out:',l['name'],[round(v) for v in at_s(l['g'],(l['b']+l['e'])/2)],round(l['e']-l['b']),'m','in' if ins[l['i']] else '-','out' if outs[l['i']] else '-')
bad=sorted(LK,key=lambda x:-x['out'])[:14];say('links off the asphalt (m)',[(round(x['out'],1),x['t'],*map(round,x['q'][len(x['q'])//2])) for x in bad if x['out']>.3])
bad=sorted(LK,key=lambda x:x['r'])[:16];say('tightest links',[(round(x['r'],1),x['t'],*map(round,x['q'][len(x['q'])//2])) for x in bad])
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
