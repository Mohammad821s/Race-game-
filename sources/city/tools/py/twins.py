# Walls of two different houses standing in the same plane and looking the same way: they flicker. Lists every pair.
import json,math,sys
Z=json.load(open('D:/Projects/Race-game-/dist/zone/zone.json',encoding='utf8'));B=Z['buildings'];G={}
def area(r): return sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r)))/2
E=[]
for bi,b in enumerate(B):
    if b.get('gone'): continue
    for ri,R in enumerate(b['rings']):
        c=[(p[0]/100,p[1]/100) for p in R['c']];n=len(c);s=1 if area(c)>0 else -1
        if ri: s=-s
        for i in range(n):
            p,q=c[i],c[(i+1)%n];L=math.hypot(q[0]-p[0],q[1]-p[1])
            if L<.6: continue
            u=((q[0]-p[0])/L,(q[1]-p[1])/L);N=(u[1]*s,-u[0]*s);e=(bi,ri,i,p,q,L,u,N,R['e'][i]);E.append(e)
            for k in range(int(L//6)+2):
                t=min(1,k*6/L);G.setdefault((int((p[0]+(q[0]-p[0])*t)//8),int((p[1]+(q[1]-p[1])*t)//8)),set()).add(len(E)-1)
seen=set();out=[]
for i,e in enumerate(E):
    near=set()
    for k in range(int(e[5]//4)+2):
        t=min(1,k*4/e[5]);x,z=e[3][0]+(e[4][0]-e[3][0])*t,e[3][1]+(e[4][1]-e[3][1])*t
        for dx in(-1,0,1):
            for dz in(-1,0,1): near|=G.get((int(x//8)+dx,int(z//8)+dz),set())
    for j in near:
        f=E[j]
        if j<=i or f[0]==e[0] and f[1]==e[1]: continue
        if e[7][0]*f[7][0]+e[7][1]*f[7][1]<.9995: continue
        d0=abs((f[3][0]-e[3][0])*e[7][0]+(f[3][1]-e[3][1])*e[7][1]);d1=abs((f[4][0]-e[3][0])*e[7][0]+(f[4][1]-e[3][1])*e[7][1])
        if max(d0,d1)>.12: continue
        a=sorted([(f[3][0]-e[3][0])*e[6][0]+(f[3][1]-e[3][1])*e[6][1],(f[4][0]-e[3][0])*e[6][0]+(f[4][1]-e[3][1])*e[6][1]]);lo,hi=max(0,a[0]),min(e[5],a[1])
        if hi-lo<.8: continue
        A,C=B[e[0]],B[f[0]];h0=max(A['mn'],C['mn'])/100;h1=min(A['h'],C['h'])/100
        ka,kc=e[8],f[8]
        va=ka[1]/100 if ka[0]==2 else A['mn']/100;vc=kc[1]/100 if kc[0]==2 else C['mn']/100
        if h1-max(va,vc,h0)<.6: continue
        out.append((round(hi-lo,1),round(h1-max(va,vc,h0),1),A['id'],A['st'],A['h']/100,A['mn']/100,ka,C['id'],C['st'],C['h']/100,C['mn']/100,kc,round(e[3][0]+e[6][0]*(lo+hi)/2,1),round(e[3][1]+e[6][1]*(lo+hi)/2,1),round(max(d0,d1),3)))
out.sort(key=lambda o:-o[0]*o[1]);print(len(out),'pairs, wall area',round(sum(o[0]*o[1] for o in out)),'m2')
for o in out[:60]: print(o)
