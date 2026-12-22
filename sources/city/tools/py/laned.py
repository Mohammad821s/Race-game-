# laned.py : second half of lanec.py: conflicts, right of way, signals -> lanes.json
# python laned.py [draw] [out.json]
from lanec import *
W=2.25                      # two cars whose middles come closer than this would touch
ROUND=44.
for l in LV:l['h1']=way_at(l['g'],l['e'],None,3.);l['p1']=at_s(l['g'],l['e'])
kinds=collections.defaultdict(set);KL=collections.defaultdict(list)
for x in LK:kinds[x['a']['i']].add(x['t']);KL[x['k']].append(x)
IN=collections.defaultdict(lambda:collections.defaultdict(list))                  # junction -> approach -> lanes
for i in {x['a']['i'] for x in LK}:l=L[i];IN[root(l['nb'])][(l['c'],l['d'])].append(l)
# ---- where the ways through a junction touch: each with the last metres of its lane before it and the first of the lane behind it
AHEAD=9.
def long(x):
    a,b=x['a'],x['b'];u=cut(a['g'],max(a['b'],a['e']-AHEAD),a['e']);v=cut(b['g'],b['b'],min(b['e'],b['b']+AHEAD));q=even(np.vstack([u[:-1],x['q'],v[1:]]),.6);return q,cum(q)-cum(u)[-1]
for x in LK:x['s'],x['cs']=long(x)
PAIRS=[]
for k,xs in KL.items():
    for i,x in enumerate(xs):
        for y in xs[i+1:]:
            d=np.hypot(x['s'][:,None,0]-y['s'][None,:,0],x['s'][:,None,1]-y['s'][None,:,1])<W
            if x['a'] is y['a']:d[x['cs']<0]=False;d[:,y['cs']<0]=False          # the same lane before it: they follow one another there
            if x['b'] is y['b']:d[x['cs']>x['S']]=False;d[:,y['cs']>y['S']]=False
            if (x['a']['c'],x['a']['d'])==(y['a']['c'],y['a']['d']):d[(x['cs']<0)]=False;d[:,(y['cs']<0)]=False
            if not d.any():continue
            a=np.where(d.any(1))[0];b=np.where(d.any(0))[0];PAIRS.append([x,y,x['cs'][a[0]],x['cs'][a[-1]],y['cs'][b[0]],y['cs'][b[-1]]])
# ---- signal heads: whom they look at
HEADS=[]          # (place, bearing of the traffic it is for)
for x,z,a in Z['props']['signal']:HEADS.append((np.array((x,z)),wrap(a+math.pi/2)))
def seen(p,h,ahead=(-7,62),side=17):
    """heads that a driver who waits at p, heading h, looks at; the nearest first"""
    o=[]
    for i,(q,w) in enumerate(HEADS):
        if abs(wrap(w-h))>.62:continue
        u,v=float(np.dot(q-p,D(h))),float(np.dot(q-p,RT(h)))
        if ahead[0]<u<ahead[1] and abs(v)<side+max(0,u)*.15:o.append((abs(u)+abs(v)*.5,i))
    return sorted(o)
OWN={}            # head -> (cost, junction, approach) or gate
for k,A in IN.items():
    for key,ls in A.items():
        m=ls[len(ls)//2]
        for c,i in seen(m['p1'],m['h1']):
            if i not in OWN or c<OWN[i][0]:OWN[i]=(c,k,key)
# crossings on the way that have a signal of their own
GATES=[]
for l in LV:
    for s in l['way']:
        if not(l['b']+3<s<l['e']-3):continue
        p=at_s(l['g'],s);h=way_at(l['g'],s);o=seen(p,h,(-5,24),14)
        if not o:continue
        g=next((g for g in GATES if hyp(*(g['p']-p))<24),None)
        if g is None:g=dict(p=p,on=[],heads=set());GATES.append(g)
        g['on'].append((l,s))
        for c,i in o:
            if i not in OWN or c<OWN[i][0]:OWN[i]=(c,'gate',next(q for q,w in enumerate(GATES) if w is g))
SIGNED=collections.defaultdict(set)
for i,(c,k,key) in OWN.items():
    if k!='gate':SIGNED[k].add(key)
# ---- phases: approaches whose ways cross do not go together; opposite ones do, who turns right waits
SIG=[]            # signals: start of green, length of green
JS={}
for k,A in IN.items():
    if k not in SIGNED:continue
    keys=list(A);hd={q:A[q][len(A[q])//2]['h1'] for q in keys};X=set()
    for x,y,*_ in PAIRS:
        if x['k']!=k:continue
        a,b=(x['a']['c'],x['a']['d']),(y['a']['c'],y['a']['d'])
        if a==b:continue
        if abs(wrap(hd[a]-hd[b]))>2.1 and 'r' in(x['t'],y['t']):continue
        if abs(wrap(hd[a]-hd[b]))<.5:
            if x['b'] is y['b'] or 's' not in(x['t'],y['t']):continue      # side by side: they join, one gives way
        X.add((a,b));X.add((b,a))
    wt=lambda q:max(l['rank'] for l in A[q])*10+len(A[q]);ph=[]
    for q in sorted(keys,key=wt,reverse=True):
        for p in ph:
            if not any((q,o) in X for o in p):p.append(q);break
        else:ph.append([q])
    JS[k]=ph
GRAND=next((k for k in JS if any(hyp(*(l['p1']))<48 for ls in IN[k].values() for l in ls)),None)
def signal(start,green):
    SIG.append((start%ROUND,green));return len(SIG)-1
JSIG={};center={}
for k,ph in JS.items():
    pts=[l['p1'] for ls in IN[k].values() for l in ls];center[k]=c=sum(pts)/len(pts);m=IN[k][ph[0][0]][0]['h1'];d=D(m);d=d if d[0]+.3*d[1]>0 else -d;off=float(np.dot(c,d))/10.5;n=len(ph)
    if k==GRAND:JSIG[k]=[signal(0,13),signal(16.5,13)];assert n==2,ph;continue
    if n==1:JSIG[k]=[signal(off,25)];continue
    w=[max(max(l['rank'] for l in IN[k][q])+.35*len(IN[k][q]) for q in p) for p in ph];tot=[.5*ROUND/n+.5*ROUND*v/sum(w) for v in w];t=off;JSIG[k]=[]
    for v in tot:JSIG[k].append(signal(t,v-4.6));t+=v
for l in LV:l['sig']=-1;l['gates']=[]
for k,ph in JS.items():
    for p,s in zip(ph,JSIG[k]):
        for q in p:
            for l in IN[k][q]:l['sig']=s
for g in GATES:
    near_=[l['sig'] for l,s in g['on'] if l['sig']>=0 and l['e']-s<55]
    g['s']=near_[0] if near_ else signal(float(g['p'][0]+g['p'][1])/10.5,26)
    for l,s in g['on']:l['gates'].append((s-.35,l['sig'] if l['sig']>=0 and l['e']-s<55 else g['s']))
# what each head shows: its own lens, the walkers beside its traffic, the walkers across it.  Six numbers: start and length, three times
show=[]
for i,(p,h) in enumerate(HEADS):
    o=OWN.get(i)
    if o is None:show.append(None);continue
    c,k,key=o
    if k=='gate':s=GATES[key]['s'];a=SIG[s];b=None
    else:
        q=next(j for j,p_ in enumerate(JS[k]) if key in p_);a=SIG[JSIG[k][q]];b=SIG[JSIG[k][(q+1)%len(JS[k])]] if len(JS[k])>1 else None
        if k==GRAND:show.append((*a,33,10.5,33,10.5));continue
    beside=(a[0],max(4,a[1]-4+4));across=(b[0],b[1]) if b else ((a[0]+a[1]+5)%ROUND,ROUND-a[1]-8.5)
    show.append((*a,*beside,*across))
none=[i for i,v in enumerate(show) if v is None]
for i in none:       # nobody drives towards it: it goes with the street beside it
    p,h=HEADS[i];j=min((j for j in range(len(HEADS)) if show[j]),key=lambda j:hyp(*(HEADS[j][0]-p))+(0 if abs(math.sin(HEADS[j][1]-h))<.6 else 25));same=abs(math.sin(HEADS[j][1]-h))<.6;v=show[j];show[i]=v if same else (v[4],max(6,v[5]-1),v[4],v[5],v[0],v[1])
# ---- stop signs, and who gives way
SG=[Point(p) for p,t in fur if t.get('highway')=='stop']
TOUCH=collections.defaultdict(set)          # approach -> approaches whose ways cross or meet its own
for x,y,*_ in PAIRS:
    a,b=(x['a']['c'],x['a']['d']),(y['a']['c'],y['a']['d'])
    if a!=b:TOUCH[a].add(b);TOUCH[b].add(a)
def weight(q,ls):return (max(l['rank'] for l in ls),any('s' in kinds[l['i']] for l in ls),len(ls),max(l['v'] for l in ls),sum(l['e']-l['b'] for l in ls)/len(ls))
for k,A in IN.items():
    best=max(A,key=lambda q:weight(q,A[q]));hb=A[best][0]['h1']
    for q,ls in A.items():
        turned=abs(math.sin(wrap(ls[0]['h1']-hb)))>.5          # it comes from the side: it stops at its line, whoever goes straight on does not
        for l in ls:
            sgn=any(p.distance(Point(l['p1']))<9 for p in SG);l['must']=int(l['sig']<0 and bool(TOUCH[q]) and (sgn or q!=best and (turned or weight(q,ls)[0]<weight(best,A[best])[0] and l['stop'] is not None)))
def gives(x,y):
    """0: only who is there first, 1: x gives way, 2: y gives way"""
    a,b=x['a'],y['a'];t={'s':0,'l':1,'r':2}
    if a is b:return 0
    if (a['c'],a['d'])==(b['c'],b['d']):return 1 if (t[x['t']],-a['j'])>(t[y['t']],-b['j']) else 2
    dh=wrap(b['h1']-a['h1'])
    if a['sig']>=0 and b['sig']>=0:
        if a['sig']!=b['sig']:return 0
        if x['t']!=y['t']:return 1 if t[x['t']]>t[y['t']] else 2
        return 1 if dh>0 else 2
    if (a['sig']<0)!=(b['sig']<0):return 1 if a['sig']<0 else 2
    if a['must']!=b['must']:return 1 if a['must'] else 2
    if a['rank']!=b['rank']:return 1 if a['rank']<b['rank'] else 2
    if x['two'] or abs(dh)<.6:return 1 if (t[x['t']],abs(x['th']),a['j'])>(t[y['t']],abs(y['th']),b['j']) else 2
    if x['t']!=y['t'] and abs(dh)>2.1:return 1 if t[x['t']]>t[y['t']] else 2
    if (x['t']=='s')!=(y['t']=='s') and a['name'] and x['b']['name']==a['name']:return 2
    if (x['t']=='s')!=(y['t']=='s') and b['name'] and y['b']['name']==b['name']:return 1
    return 1 if dh>0 else 2          # who comes from the left goes first
for p in PAIRS:p.append(gives(p[0],p[1]))
# ---- the file
def simple(q,tol=.03):return np.array(LineString(q).simplify(tol).coords)
def pack(q):q=np.round(np.asarray(q)*100).astype(int);d=np.vstack([q[:1],np.diff(q,axis=0)]);return [int(v) for v in d.ravel()]
num={l['i']:i for i,l in enumerate(LV)};same_=collections.defaultdict(dict)
for l in LV:same_[(l['c'],l['d'])][l['j']]=num[l['i']]
JN={k:i for i,k in enumerate(KL)}
out=dict(round=ROUND,sig=[[round(a,1),round(b,1)] for a,b in SIG],
 lanes=[dict(p=pack(simple(cut(l['g'],l['b'],l['e']))),v=l['v'],k=l['rank'],l=same_[(l['c'],l['d'])].get(l['j']-1,-1),r=same_[(l['c'],l['d'])].get(l['j']+1,-1),s=l['sig'],**({'m':1} if l.get('must') else {}),**({'g':[[round((s-l['b'])*100),q] for s,q in sorted(l['gates'])]} if l['gates'] else {}),**({'in':1} if l['edge0'] else {}),**({'out':1} if l['edge1'] else {})) for l in LV],
 links=[dict(a=num[x['a']['i']],b=num[x['b']['i']],t=x['t'],j=JN[x['k']],p=pack(simple(x['q'],.02))) for x in LK],
 meet=[v for x,y,a0,a1,b0,b1,f in PAIRS for v in(x['i'],y['i'],round(a0*10),round(a1*10),round(b0*10),round(b1*10),f)],
 heads=[[round(float(v),1) for v in q] for q in show])
if __name__=='__main__':
    say('lanes',len(LV),'| links',len(LK),dict(collections.Counter(x['t'] for x in LK)),'| exits',sum(l['edge1'] for l in LV),'entries',sum(l['edge0'] for l in LV),'| %.1f km'%(sum(l['e']-l['b'] for l in LV)/1000),'| %.1f s'%(time.time()-T0))
    say('pairs that touch',len(PAIRS),dict(collections.Counter(p[-1] for p in PAIRS)),'| signalled junctions',len(JS),'phases',dict(collections.Counter(len(p) for p in JS.values())),'| crossings with a signal of their own',len(GATES),'| heads with no traffic',len(none),'| stop signs',sum(l.get('must',0) for l in LV),'| painted lines without a rule',[(l['name'],*map(round,l['p1'])) for l in LV if l['stop'] is not None and l['sig']<0 and not l.get('must') and not l['edge1']])
    say('junctions with 3 phases or more',[(len(JS[k]),*map(round,center[k])) for k in JS if len(JS[k])>2]);say('the great crossing',[[IN[GRAND][q][0]['name'] for q in p] for p in JS[GRAND]])
    say('tightest links',[(round(x['r'],1),x['t'],*map(round,x['q'][len(x['q'])//2])) for x in sorted(LK,key=lambda x:x['r'])[:10]],'| off the asphalt',[(round(x['out'],1),x['t'],*map(round,x['q'][len(x['q'])//2])) for x in sorted(LK,key=lambda x:-x['out'])[:10] if x['out']>.3])
    js=json.dumps(out,separators=(',',':'));f=next((a for a in sys.argv[1:] if a.endswith('.json')),'D:/Projects/_shibuya/tmp/lanes.json');open(f,'w').write(js);import gzip;say(f,len(js),'bytes, packed',len(gzip.compress(js.encode())),{k:len(json.dumps(v,separators=(',',':'))) for k,v in out.items()})
    pickle.dump(dict(LV=LV,LK=LK,J=dict(J)),open('D:/Projects/_shibuya/tmp/lanes_b.pkl','wb'))
    if 'draw' in sys.argv:
        im=picture();COL={'s':(255,255,255),'l':(120,255,120),'r':(255,120,255)};PC=[(80,80,255),(255,200,60),(90,255,90),(255,90,255)];pt=lambda p:tuple(int(v) for v in TT(p))
        for l in LV:cv2.polylines(im,[TT(cut(l['g'],l['b'],l['e']))],False,(90,200,255) if l['d']>0 else (255,170,80),2,cv2.LINE_AA)
        for x in LK:cv2.polylines(im,[TT(x['q'])],False,COL[x['t']],1,cv2.LINE_AA)
        phase={s:i for v in JSIG.values() for i,s in enumerate(v)}
        for l in LV:
            p=pt(at_s(l['g'],l['e']));cv2.circle(im,p,6,PC[phase.get(l['sig'],0)] if l['sig']>=0 else (0,220,255) if l.get('must') else (170,170,170),-1)
            for s,q in l['gates']:cv2.circle(im,pt(at_s(l['g'],s)),6,(255,255,0),2)
        for i,(p,h) in enumerate(HEADS):
            o=OWN.get(i);col=(255,255,0) if o and o[1]=='gate' else PC[next(j for j,q in enumerate(JS[o[1]]) if o[2] in q)] if o else (0,0,0);cv2.circle(im,pt(p),6,col,-1);cv2.arrowedLine(im,pt(p),pt(p-D(h)*4),(0,165,255),1,cv2.LINE_AA)
        cv2.imwrite('D:/Projects/_shibuya/shots/lanes/b.png',im);say('drawn %.1f s'%(time.time()-T0))
