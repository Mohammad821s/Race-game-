import sys,io,contextlib,collections,math
sys.argv=['x']
src=open('lanes.py',encoding='utf8').read().split("L=[]          # lane")[0]
exec(compile(src,'lanes_a','exec'))
import numpy as np
print('pieces',len(P),'nodes',len(at))
C=collections.Counter(len(at[n]) for n in at);print('arms',sorted(C.items()))
print('piece lengths <8',sum(p['g'].length<8 for p in P),'<24',sum(p['g'].length<24 for p in P),'>60',sum(p['g'].length>60 for p in P))
rows=[]
for k,ns in J.items():
    if sum(len(at[n]) for n in ns)<=2:continue
    X=[pos[n] for n in ns];x=[q[0] for q in X];z=[q[1] for q in X]
    ext=max(max(x)-min(x),max(z)-min(z));arm=sum(1 for n in ns for q,_ in at[n] if not P[q]['inner'])
    rows.append((ext,len(ns),arm,round(sum(x)/len(x)),round(sum(z)/len(z)),sorted({P[q]['r'].get('name') or '-' for n in ns for q,_ in at[n]})))
rows.sort(key=lambda r:-r[0]);print('junctions',len(rows))
for r in rows[:28]:print('%.0f m, %d nodes, %d arms at %d,%d %s'%(r[0],r[1],r[2],r[3],r[4],' / '.join(r[5])[:90]))
# two-arm nodes: do lane counts agree
same=diff=0;D2=collections.Counter()
for n in at:
    if len(at[n])!=2:continue
    (p,e),(q,f)=at[n]
    if p==q:continue
    p,q=P[p],P[q]
    def cnt(pp,ee):   # lanes into the node, lanes out of it
        r=pp['r'];into=lanes(r,1 if ee<0 else -1) if not(r['ow'] and ee>0) else [];out=lanes(r,1 if ee>0 else -1) if not(r['ow'] and ee<0) else [];return len(into),len(out)
    a=cnt(p,e);b=cnt(q,f)
    D2[(a[0],b[1])]+=1;D2[(b[0],a[1])]+=1
print('two-arm joints (lanes in, lanes out):',sorted(D2.items(),key=lambda t:-t[1]))
